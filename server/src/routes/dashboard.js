const express = require('express');
const User = require('../models/User');
const Leave = require('../models/Leave');
const Attendance = require('../models/Attendance');
const Announcement = require('../models/Announcement');
const Training = require('../models/Training');
const { protect } = require('../middleware/auth');

const router = express.Router();

const getTodayKey = () => new Date().toISOString().slice(0, 10);

// GET /api/dashboard/stats
router.get('/stats', protect, async (req, res) => {
  try {
    const today = getTodayKey();
    const role = req.user.role;

    const recentAnnouncements = await Announcement.find({
      $or: [{ audience: 'all' }, { audience: role }],
    })
      .sort({ pinned: -1, createdAt: -1 })
      .limit(4)
      .populate('authorId', 'name role avatarColor');

    const myTodayAttendance = await Attendance.findOne({
      employeeId: req.user._id,
      date: today,
    });

    // Last 7 days attendance trend
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      last7Days.push(d.toISOString().slice(0, 10));
    }

    const totalEmployees = await User.countDocuments({ status: 'active' });
    const presentToday = await Attendance.countDocuments({
      date: today,
      status: { $in: ['present', 'late', 'half-day'] },
    });

    const attendanceTrendRaw = await Attendance.aggregate([
      { $match: { date: { $in: last7Days } } },
      {
        $group: {
          _id: '$date',
          present: {
            $sum: {
              $cond: [{ $in: ['$status', ['present', 'late', 'half-day']] }, 1, 0],
            },
          },
          late: {
            $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] },
          },
        },
      },
    ]);

    const trendMap = {};
    attendanceTrendRaw.forEach((row) => {
      trendMap[row._id] = row;
    });

    const attendanceTrend = last7Days.map((dateStr) => {
      const label = new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
        weekday: 'short',
      });
      return {
        date: dateStr,
        day: label,
        present: trendMap[dateStr]?.present || 0,
        late: trendMap[dateStr]?.late || 0,
      };
    });

    const departmentDistribution = await User.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $project: { name: '$_id', value: '$count', _id: 0 } },
    ]);

    if (role === 'hr') {
      const [pendingLeaves, activeTrainings, pendingLeaveList] = await Promise.all([
        Leave.countDocuments({ status: 'pending' }),
        Training.countDocuments({ status: { $in: ['upcoming', 'ongoing'] } }),
        Leave.find({ status: 'pending' })
          .sort({ createdAt: -1 })
          .limit(5)
          .populate('employeeId', 'name department designation avatarColor'),
      ]);

      return res.json({
        role,
        cards: {
          totalEmployees,
          presentToday,
          pendingLeaves,
          activeTrainings,
        },
        myTodayAttendance,
        recentAnnouncements,
        pendingLeaves: pendingLeaveList,
        attendanceTrend,
        departmentDistribution,
      });
    }

    if (role === 'manager') {
      const teamMembers = await User.find({
        $or: [{ managerId: req.user._id }, { department: req.user.department }],
        _id: { $ne: req.user._id },
        status: 'active',
      }).select('_id');
      const teamIds = teamMembers.map((m) => m._id);

      const [pendingTeamLeaves, presentTeamToday, myTrainings, pendingLeaveList] =
        await Promise.all([
          Leave.countDocuments({ employeeId: { $in: teamIds }, status: 'pending' }),
          Attendance.countDocuments({
            employeeId: { $in: teamIds },
            date: today,
            status: { $in: ['present', 'late', 'half-day'] },
          }),
          Training.countDocuments({
            $or: [{ createdBy: req.user._id }, { status: { $in: ['upcoming', 'ongoing'] } }],
          }),
          Leave.find({ employeeId: { $in: teamIds }, status: 'pending' })
            .sort({ createdAt: -1 })
            .limit(5)
            .populate('employeeId', 'name department designation avatarColor'),
        ]);

      return res.json({
        role,
        cards: {
          teamSize: teamIds.length,
          presentTeamToday,
          pendingLeaves: pendingTeamLeaves,
          activeTrainings: myTrainings,
        },
        myTodayAttendance,
        recentAnnouncements,
        pendingLeaves: pendingLeaveList,
        attendanceTrend,
        departmentDistribution,
      });
    }

    // Employee role
    const [myPendingLeaves, myApprovedLeaves, enrolledTrainings, recentLeaves] =
      await Promise.all([
        Leave.countDocuments({ employeeId: req.user._id, status: 'pending' }),
        Leave.countDocuments({ employeeId: req.user._id, status: 'approved' }),
        Training.countDocuments({ 'participants.userId': req.user._id }),
        Leave.find({ employeeId: req.user._id }).sort({ createdAt: -1 }).limit(5),
      ]);

    const balance = req.user.leaveBalance || { annual: 0, sick: 0, casual: 0 };
    const totalLeaveBalance = balance.annual + balance.sick + balance.casual;

    return res.json({
      role,
      cards: {
        totalLeaveBalance,
        myPendingLeaves,
        myApprovedLeaves,
        enrolledTrainings,
      },
      leaveBalance: balance,
      myTodayAttendance,
      recentAnnouncements,
      recentLeaves,
      attendanceTrend,
      departmentDistribution,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch dashboard stats.', error: err.message });
  }
});

module.exports = router;

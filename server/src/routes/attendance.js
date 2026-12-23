const express = require('express');
const Attendance = require('../models/Attendance');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const router = express.Router();

const getTodayKey = () => new Date().toISOString().slice(0, 10);

// GET /api/attendance/today
router.get('/today', protect, async (req, res) => {
  try {
    const record = await Attendance.findOne({
      employeeId: req.user._id,
      date: getTodayKey(),
    });
    res.json({ record: record || null });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load today attendance.', error: err.message });
  }
});

// POST /api/attendance/check-in
router.post('/check-in', protect, async (req, res) => {
  try {
    const today = getTodayKey();
    const existing = await Attendance.findOne({ employeeId: req.user._id, date: today });
    if (existing && existing.checkIn) {
      return res.status(400).json({ message: 'You have already checked in today.' });
    }

    const now = new Date();
    // Mark late if checking in after 9:30 AM local server time
    const minutes = now.getHours() * 60 + now.getMinutes();
    const status = minutes > 9 * 60 + 30 ? 'late' : 'present';

    const record = await Attendance.findOneAndUpdate(
      { employeeId: req.user._id, date: today },
      {
        employeeId: req.user._id,
        date: today,
        checkIn: now,
        status,
        notes: req.body.notes || '',
      },
      { upsert: true, new: true }
    );

    res.status(201).json({ record });
  } catch (err) {
    res.status(500).json({ message: 'Check-in failed.', error: err.message });
  }
});

// POST /api/attendance/check-out
router.post('/check-out', protect, async (req, res) => {
  try {
    const today = getTodayKey();
    const record = await Attendance.findOne({ employeeId: req.user._id, date: today });
    if (!record || !record.checkIn) {
      return res.status(400).json({ message: 'Please check in first.' });
    }
    if (record.checkOut) {
      return res.status(400).json({ message: 'You have already checked out today.' });
    }

    const now = new Date();
    const hours = Number(((now - record.checkIn) / (1000 * 60 * 60)).toFixed(2));
    record.checkOut = now;
    record.workHours = hours;
    if (hours < 4 && record.status !== 'late') {
      record.status = 'half-day';
    }
    if (req.body.notes) record.notes = req.body.notes;
    await record.save();

    res.json({ record });
  } catch (err) {
    res.status(500).json({ message: 'Check-out failed.', error: err.message });
  }
});

// GET /api/attendance
router.get('/', protect, async (req, res) => {
  try {
    const { scope, date, month, department } = req.query;
    const filter = {};

    if (date) {
      filter.date = date;
    } else if (month) {
      filter.date = { $regex: `^${month}` };
    }

    if (req.user.role === 'employee' || scope === 'mine') {
      filter.employeeId = req.user._id;
    } else if (req.user.role === 'manager') {
      const team = await User.find({
        $or: [{ managerId: req.user._id }, { department: req.user.department }],
      }).select('_id');
      const teamIds = team.map((t) => t._id);
      if (!teamIds.some((id) => id.toString() === req.user._id.toString())) {
        teamIds.push(req.user._id);
      }
      filter.employeeId = { $in: teamIds };
    } else if (req.user.role === 'hr' && department && department !== 'all') {
      const users = await User.find({ department }).select('_id');
      filter.employeeId = { $in: users.map((u) => u._id) };
    }

    const records = await Attendance.find(filter)
      .populate('employeeId', 'name email employeeId department designation avatarColor')
      .sort({ date: -1, checkIn: -1 })
      .limit(200);

    res.json({ records });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch attendance logs.', error: err.message });
  }
});

// GET /api/attendance/summary
router.get('/summary', protect, async (req, res) => {
  try {
    const currentMonth = req.query.month || new Date().toISOString().slice(0, 7);
    const records = await Attendance.find({
      employeeId: req.user._id,
      date: { $regex: `^${currentMonth}` },
    });

    const summary = records.reduce(
      (acc, r) => {
        if (r.status === 'present') acc.present += 1;
        else if (r.status === 'late') acc.late += 1;
        else if (r.status === 'half-day') acc.halfDay += 1;
        else if (r.status === 'absent') acc.absent += 1;
        acc.totalHours += r.workHours || 0;
        return acc;
      },
      { month: currentMonth, present: 0, late: 0, halfDay: 0, absent: 0, totalHours: 0 }
    );
    summary.totalHours = Number(summary.totalHours.toFixed(1));
    summary.daysLogged = records.length;

    res.json({ summary });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch summary.', error: err.message });
  }
});

module.exports = router;

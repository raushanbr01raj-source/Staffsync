const express = require('express');
const Leave = require('../models/Leave');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

const calculateDays = (startDate, endDate) => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffTime = end.getTime() - start.getTime();
  return Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;
};

// GET /api/leaves
router.get('/', protect, async (req, res) => {
  try {
    const { status, scope } = req.query;
    const filter = {};

    if (status && status !== 'all') filter.status = status;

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
    }

    const leaves = await Leave.find(filter)
      .populate('employeeId', 'name email employeeId department designation avatarColor')
      .populate('reviewedBy', 'name role')
      .sort({ createdAt: -1 });

    res.json({ leaves });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch leave requests.', error: err.message });
  }
});

// POST /api/leaves
router.post('/', protect, async (req, res) => {
  try {
    const { type, startDate, endDate, reason } = req.body;
    if (!type || !startDate || !endDate || !reason) {
      return res.status(400).json({ message: 'All leave fields are required.' });
    }

    const days = calculateDays(startDate, endDate);
    if (days < 1) {
      return res.status(400).json({ message: 'End date must be on or after start date.' });
    }

    if (type !== 'unpaid') {
      const balance = req.user.leaveBalance?.[type] ?? 0;
      if (days > balance) {
        return res.status(400).json({
          message: `Insufficient ${type} leave balance. Available: ${balance} day(s), requested: ${days} day(s).`,
        });
      }
    }

    const leave = await Leave.create({
      employeeId: req.user._id,
      type,
      startDate,
      endDate,
      days,
      reason: reason.trim(),
    });

    const populated = await Leave.findById(leave._id).populate(
      'employeeId',
      'name email employeeId department designation avatarColor'
    );

    res.status(201).json({ leave: populated });
  } catch (err) {
    res.status(500).json({ message: 'Failed to submit leave request.', error: err.message });
  }
});

// PATCH /api/leaves/:id/status (HR or Manager)
router.patch('/:id/status', protect, authorize('hr', 'manager'), async (req, res) => {
  try {
    const { status, reviewComment } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status must be approved or rejected.' });
    }

    const leave = await Leave.findById(req.params.id);
    if (!leave) {
      return res.status(404).json({ message: 'Leave request not found.' });
    }

    if (leave.status !== 'pending') {
      return res.status(400).json({ message: `Leave has already been ${leave.status}.` });
    }

    if (leave.employeeId.toString() === req.user._id.toString() && req.user.role !== 'hr') {
      return res.status(403).json({ message: 'Managers cannot approve their own leave requests.' });
    }

    // Deduct balance on approval
    if (status === 'approved' && leave.type !== 'unpaid') {
      const employee = await User.findById(leave.employeeId);
      if (employee) {
        const current = employee.leaveBalance?.[leave.type] ?? 0;
        employee.leaveBalance[leave.type] = Math.max(0, current - leave.days);
        employee.markModified('leaveBalance');
        await employee.save();
      }
    }

    leave.status = status;
    leave.reviewedBy = req.user._id;
    leave.reviewComment = reviewComment || '';
    leave.reviewedAt = new Date();
    await leave.save();

    const populated = await Leave.findById(leave._id)
      .populate('employeeId', 'name email employeeId department designation avatarColor')
      .populate('reviewedBy', 'name role');

    res.json({ leave: populated });
  } catch (err) {
    res.status(500).json({ message: 'Failed to review leave request.', error: err.message });
  }
});

// DELETE /api/leaves/:id (cancel own pending request or HR delete)
router.delete('/:id', protect, async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id);
    if (!leave) {
      return res.status(404).json({ message: 'Leave request not found.' });
    }

    const isOwner = leave.employeeId.toString() === req.user._id.toString();
    const isHR = req.user.role === 'hr';

    if (!isOwner && !isHR) {
      return res.status(403).json({ message: 'Not authorized to cancel this leave request.' });
    }
    if (leave.status !== 'pending' && !isHR) {
      return res.status(400).json({ message: 'Only pending leave requests can be cancelled.' });
    }

    await leave.deleteOne();
    res.json({ message: 'Leave request cancelled.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to cancel leave request.', error: err.message });
  }
});

module.exports = router;

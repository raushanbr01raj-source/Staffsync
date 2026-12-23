const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

const AVATAR_COLORS = ['#4F46E5', '#0EA5E9', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6', '#14B8A6'];

// GET /api/employees/managers/list
router.get('/managers/list', protect, async (req, res) => {
  try {
    const managers = await User.find({
      role: { $in: ['manager', 'hr'] },
      status: 'active',
    }).select('name email role department designation');
    res.json({ managers });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch managers.', error: err.message });
  }
});

// GET /api/employees
router.get('/', protect, async (req, res) => {
  try {
    const { search, department, role, status } = req.query;
    const filter = {};

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { employeeId: { $regex: search, $options: 'i' } },
        { designation: { $regex: search, $options: 'i' } },
      ];
    }
    if (department && department !== 'all') filter.department = department;
    if (role && role !== 'all') filter.role = role;
    if (status && status !== 'all') filter.status = status;

    const projection = req.user.role === 'hr' ? '-passwordHash' : '-passwordHash -salary';
    const employees = await User.find(filter)
      .select(projection)
      .populate('managerId', 'name email designation')
      .sort({ createdAt: -1 });

    res.json({ employees });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch employees.', error: err.message });
  }
});

// GET /api/employees/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const isSelf = req.user._id.toString() === req.params.id;
    const projection =
      req.user.role === 'hr' || isSelf ? '-passwordHash' : '-passwordHash -salary';

    const employee = await User.findById(req.params.id)
      .select(projection)
      .populate('managerId', 'name email designation');

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found.' });
    }
    res.json({ employee });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch employee.', error: err.message });
  }
});

// POST /api/employees (HR only)
router.post('/', protect, authorize('hr'), async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role,
      department,
      designation,
      phone,
      address,
      dateOfJoining,
      salary,
      managerId,
      leaveBalance,
    } = req.body;

    if (!name || !email) {
      return res.status(400).json({ message: 'Name and email are required.' });
    }

    const exists = await User.findOne({ email: email.toLowerCase().trim() });
    if (exists) {
      return res.status(409).json({ message: 'An employee with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password || 'Welcome@123', 10);
    const avatarColor = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

    const employee = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      role: role || 'employee',
      department: department || 'Engineering',
      designation: designation || 'Team Member',
      phone: phone || '',
      address: address || '',
      dateOfJoining: dateOfJoining || Date.now(),
      salary: Number(salary) || 0,
      managerId: managerId || null,
      leaveBalance: leaveBalance || { annual: 18, sick: 10, casual: 8 },
      avatarColor,
    });

    const populated = await User.findById(employee._id)
      .select('-passwordHash')
      .populate('managerId', 'name email designation');

    res.status(201).json({ employee: populated });
  } catch (err) {
    res.status(500).json({ message: 'Failed to create employee.', error: err.message });
  }
});

// PUT /api/employees/:id (HR full edit, self personal fields edit)
router.put('/:id', protect, async (req, res) => {
  try {
    const isHR = req.user.role === 'hr';
    const isSelf = req.user._id.toString() === req.params.id;

    if (!isHR && !isSelf) {
      return res.status(403).json({ message: 'Not authorized to update this employee.' });
    }

    const employee = await User.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found.' });
    }

    // Fields any user can update for themselves
    const personalFields = ['name', 'phone', 'address', 'emergencyContact'];
    personalFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        employee[field] = req.body[field];
      }
    });

    // HR-only fields
    if (isHR) {
      const hrFields = [
        'role',
        'department',
        'designation',
        'salary',
        'managerId',
        'dateOfJoining',
        'status',
        'leaveBalance',
      ];
      hrFields.forEach((field) => {
        if (req.body[field] !== undefined) {
          employee[field] = field === 'managerId' && !req.body[field] ? null : req.body[field];
        }
      });
    }

    await employee.save();
    const updated = await User.findById(employee._id)
      .select('-passwordHash')
      .populate('managerId', 'name email designation');

    res.json({ employee: updated });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update employee.', error: err.message });
  }
});

// DELETE /api/employees/:id (HR only)
router.delete('/:id', protect, authorize('hr'), async (req, res) => {
  try {
    if (req.user._id.toString() === req.params.id) {
      return res.status(400).json({ message: 'You cannot delete your own account.' });
    }
    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Employee not found.' });
    }
    res.json({ message: 'Employee removed successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete employee.', error: err.message });
  }
});

module.exports = router;

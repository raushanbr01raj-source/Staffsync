const express = require('express');
const Training = require('../models/Training');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// GET /api/trainings
router.get('/', protect, async (req, res) => {
  try {
    const { status, category } = req.query;
    const filter = {};
    if (status && status !== 'all') filter.status = status;
    if (category && category !== 'all') filter.category = category;

    const trainings = await Training.find(filter)
      .populate('createdBy', 'name role department')
      .populate('participants.userId', 'name email department designation avatarColor')
      .sort({ startDate: 1 });

    res.json({ trainings });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch trainings.', error: err.message });
  }
});

// POST /api/trainings (HR or Manager)
router.post('/', protect, authorize('hr', 'manager'), async (req, res) => {
  try {
    const { title, description, instructor, category, startDate, endDate, capacity, status } =
      req.body;

    if (!title || !description || !instructor || !startDate || !endDate) {
      return res.status(400).json({ message: 'Please fill all required training fields.' });
    }

    const training = await Training.create({
      title: title.trim(),
      description: description.trim(),
      instructor: instructor.trim(),
      category: category || 'Technical',
      startDate,
      endDate,
      capacity: Number(capacity) || 25,
      status: status || 'upcoming',
      createdBy: req.user._id,
    });

    const populated = await Training.findById(training._id)
      .populate('createdBy', 'name role department')
      .populate('participants.userId', 'name email department designation avatarColor');

    res.status(201).json({ training: populated });
  } catch (err) {
    res.status(500).json({ message: 'Failed to create training program.', error: err.message });
  }
});

// PUT /api/trainings/:id (HR or Manager)
router.put('/:id', protect, authorize('hr', 'manager'), async (req, res) => {
  try {
    const training = await Training.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    })
      .populate('createdBy', 'name role department')
      .populate('participants.userId', 'name email department designation avatarColor');

    if (!training) {
      return res.status(404).json({ message: 'Training program not found.' });
    }
    res.json({ training });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update training.', error: err.message });
  }
});

// DELETE /api/trainings/:id (HR or Manager)
router.delete('/:id', protect, authorize('hr', 'manager'), async (req, res) => {
  try {
    const deleted = await Training.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Training program not found.' });
    }
    res.json({ message: 'Training program deleted.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete training.', error: err.message });
  }
});

// POST /api/trainings/:id/enroll (toggle self-enrollment)
router.post('/:id/enroll', protect, async (req, res) => {
  try {
    const training = await Training.findById(req.params.id);
    if (!training) {
      return res.status(404).json({ message: 'Training program not found.' });
    }

    const idx = training.participants.findIndex(
      (p) => p.userId.toString() === req.user._id.toString()
    );

    if (idx !== -1) {
      training.participants.splice(idx, 1);
    } else {
      if (training.participants.length >= training.capacity) {
        return res.status(400).json({ message: 'This training program is at full capacity.' });
      }
      training.participants.push({
        userId: req.user._id,
        progress: 0,
        status: 'enrolled',
      });
    }

    await training.save();
    const populated = await Training.findById(training._id)
      .populate('createdBy', 'name role department')
      .populate('participants.userId', 'name email department designation avatarColor');

    res.json({ training: populated, enrolled: idx === -1 });
  } catch (err) {
    res.status(500).json({ message: 'Enrollment update failed.', error: err.message });
  }
});

// PATCH /api/trainings/:id/participants/:userId (Manager/HR updates progress)
router.patch(
  '/:id/participants/:userId',
  protect,
  authorize('hr', 'manager'),
  async (req, res) => {
    try {
      const { progress, status } = req.body;
      const training = await Training.findById(req.params.id);
      if (!training) {
        return res.status(404).json({ message: 'Training program not found.' });
      }

      const participant = training.participants.find(
        (p) => p.userId.toString() === req.params.userId
      );
      if (!participant) {
        return res.status(404).json({ message: 'Participant not found in this program.' });
      }

      if (progress !== undefined) participant.progress = Number(progress);
      if (status) participant.status = status;
      else if (participant.progress >= 100) participant.status = 'completed';
      else if (participant.progress > 0) participant.status = 'in-progress';

      await training.save();
      const populated = await Training.findById(training._id)
        .populate('createdBy', 'name role department')
        .populate('participants.userId', 'name email department designation avatarColor');

      res.json({ training: populated });
    } catch (err) {
      res.status(500).json({ message: 'Failed to update progress.', error: err.message });
    }
  }
);

module.exports = router;

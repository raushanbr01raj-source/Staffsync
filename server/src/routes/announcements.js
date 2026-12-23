const express = require('express');
const Announcement = require('../models/Announcement');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// GET /api/announcements
router.get('/', protect, async (req, res) => {
  try {
    const { category } = req.query;
    const filter = {};
    if (category && category !== 'all') filter.category = category;

    if (req.user.role !== 'hr') {
      filter.$or = [{ audience: 'all' }, { audience: req.user.role }];
    }

    const announcements = await Announcement.find(filter)
      .populate('authorId', 'name role designation avatarColor')
      .sort({ pinned: -1, createdAt: -1 });

    res.json({ announcements });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load announcements.', error: err.message });
  }
});

// POST /api/announcements (HR only)
router.post('/', protect, authorize('hr'), async (req, res) => {
  try {
    const { title, content, category, audience, pinned } = req.body;
    if (!title || !content) {
      return res.status(400).json({ message: 'Title and content are required.' });
    }

    const announcement = await Announcement.create({
      title: title.trim(),
      content: content.trim(),
      category: category || 'general',
      audience: audience || 'all',
      pinned: Boolean(pinned),
      authorId: req.user._id,
    });

    const populated = await Announcement.findById(announcement._id).populate(
      'authorId',
      'name role designation avatarColor'
    );

    res.status(201).json({ announcement: populated });
  } catch (err) {
    res.status(500).json({ message: 'Failed to create announcement.', error: err.message });
  }
});

// PUT /api/announcements/:id (HR only)
router.put('/:id', protect, authorize('hr'), async (req, res) => {
  try {
    const { title, content, category, audience, pinned } = req.body;
    const announcement = await Announcement.findByIdAndUpdate(
      req.params.id,
      { title, content, category, audience, pinned },
      { new: true, runValidators: true }
    ).populate('authorId', 'name role designation avatarColor');

    if (!announcement) {
      return res.status(404).json({ message: 'Announcement not found.' });
    }
    res.json({ announcement });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update announcement.', error: err.message });
  }
});

// PATCH /api/announcements/:id/pin (HR only)
router.patch('/:id/pin', protect, authorize('hr'), async (req, res) => {
  try {
    const announcement = await Announcement.findById(req.params.id);
    if (!announcement) {
      return res.status(404).json({ message: 'Announcement not found.' });
    }
    announcement.pinned = !announcement.pinned;
    await announcement.save();

    const populated = await Announcement.findById(announcement._id).populate(
      'authorId',
      'name role designation avatarColor'
    );
    res.json({ announcement: populated });
  } catch (err) {
    res.status(500).json({ message: 'Failed to toggle pin.', error: err.message });
  }
});

// DELETE /api/announcements/:id (HR only)
router.delete('/:id', protect, authorize('hr'), async (req, res) => {
  try {
    const deleted = await Announcement.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Announcement not found.' });
    }
    res.json({ message: 'Announcement deleted.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete announcement.', error: err.message });
  }
});

module.exports = router;

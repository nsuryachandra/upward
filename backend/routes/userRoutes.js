const express = require('express');
const bcrypt = require('bcrypt');
const { protect } = require('../middleware/auth');
const User = require('../models/User');
const { Course } = require('../models/Course');
const { Note, Enrollment } = require('../models/Learning');
const { Discussion } = require('../models/Engagement');
const { escapeRegex } = require('../utils/helpers');

const router = express.Router();

// PUT /api/v1/users/profile
router.put('/profile', protect, async (req, res, next) => {
  try {
    const { name, headline, bio, interests, dailyGoal, timezone } = req.body;
    const updates = {};

    if (name !== undefined) {
      if (!name.trim() || name.trim().length < 2) {
        return res.status(400).json({ message: 'Full name must be at least 2 characters.' });
      }
      updates.name = name.trim();
    }
    if (headline !== undefined) updates.headline = String(headline).trim().slice(0, 120);
    if (bio !== undefined) updates.bio = String(bio).trim().slice(0, 500);
    if (Array.isArray(interests)) {
      updates.interests = interests.map((i) => String(i).trim()).filter(Boolean).slice(0, 10);
    }
    if (dailyGoal !== undefined) {
      const parsed = Number(dailyGoal);
      if (Number.isNaN(parsed) || parsed < 1 || parsed > 20) {
        return res.status(400).json({ message: 'Daily goal must be between 1 and 20 lessons.' });
      }
      updates.dailyGoal = parsed;
    }
    if (timezone !== undefined && String(timezone).trim()) {
      updates.timezone = String(timezone).trim();
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    res.json({
      message: 'Profile updated successfully.',
      user: {
        _id: updated._id,
        name: updated.name,
        email: updated.email,
        role: updated.role,
        isActive: updated.isActive,
        avatarUrl: updated.avatarUrl,
        headline: updated.headline,
        bio: updated.bio,
        interests: updated.interests,
        dailyGoal: updated.dailyGoal,
        timezone: updated.timezone,
        currentStreak: updated.currentStreak,
        longestStreak: updated.longestStreak,
      },
    });
  } catch (error) {
    next(error);
  }
});

// PUT /api/v1/users/password
router.put('/password', protect, async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmNewPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new passwords are required.' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ message: 'New password must be at least 8 characters long.' });
    }
    if (confirmNewPassword !== undefined && newPassword !== confirmNewPassword) {
      return res.status(400).json({ message: 'New passwords do not match.' });
    }

    const user = await User.findById(req.user._id).select('+passwordHash');
    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ message: 'Password updated successfully.' });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/users/search?q=... — Role-scoped global search
router.get('/search', protect, async (req, res, next) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q || q.length < 2) {
      return res.json({ courses: [], notes: [], discussions: [], users: [] });
    }

    const regex = new RegExp(escapeRegex(q), 'i');
    const role = req.user.role;

    let courseQuery = { status: 'published', $or: [{ title: regex }, { subtitle: regex }, { category: regex }] };
    if (role === 'instructor') {
      courseQuery = { instructor: req.user._id, $or: [{ title: regex }, { category: regex }] };
    } else if (role === 'admin') {
      courseQuery = { $or: [{ title: regex }, { category: regex }] };
    }

    const courses = await Course.find(courseQuery)
      .select('title category difficulty status artworkTheme')
      .limit(5);

    let notes = [];
    let discussions = [];
    let users = [];

    if (role === 'student') {
      notes = await Note.find({ owner: req.user._id, $or: [{ title: regex }, { content: regex }] })
        .select('title course updatedAt')
        .limit(5);
      const enrolledIds = await Enrollment.distinct('course', { student: req.user._id });
      discussions = await Discussion.find({
        course: { $in: enrolledIds },
        $or: [{ title: regex }, { content: regex }],
      })
        .select('title course createdAt')
        .limit(5);
    } else if (role === 'instructor') {
      const ownCourseIds = await Course.distinct('_id', { instructor: req.user._id });
      discussions = await Discussion.find({
        course: { $in: ownCourseIds },
        $or: [{ title: regex }, { content: regex }],
      })
        .select('title course createdAt')
        .limit(5);
    } else if (role === 'admin') {
      users = await User.find({ $or: [{ name: regex }, { email: regex }] })
        .select('name email role isActive')
        .limit(5);
    }

    res.json({ courses, notes, discussions, users });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

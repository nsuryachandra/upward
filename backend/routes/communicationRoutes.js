const express = require('express');
const User = require('../models/User');
const { Course } = require('../models/Course');
const { Enrollment } = require('../models/Learning');
const { Notification, Announcement } = require('../models/Communication');
const { protect, requireRole, validateObjectId, isValidObjectId } = require('../middleware/auth');
const { createNotification } = require('../utils/helpers');

const notificationRoutes = express.Router();
const announcementRoutes = express.Router();

// ==========================================
// NOTIFICATIONS (/api/v1/notifications)
// ==========================================

// GET /api/v1/notifications — User's notifications + unread count
notificationRoutes.get('/', protect, async (req, res, next) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ recipient: req.user._id }).sort({ createdAt: -1 }).limit(50),
      Notification.countDocuments({ recipient: req.user._id, isRead: false }),
    ]);

    res.json({ notifications, unreadCount });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/v1/notifications/read-all
notificationRoutes.patch('/read-all', protect, async (req, res, next) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { $set: { isRead: true } }
    );
    res.json({ message: 'All notifications marked as read.' });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/v1/notifications/:notificationId/read
notificationRoutes.patch('/:notificationId/read', protect, validateObjectId('notificationId'), async (req, res, next) => {
  try {
    const notif = await Notification.findOneAndUpdate(
      { _id: req.params.notificationId, recipient: req.user._id },
      { $set: { isRead: true } },
      { new: true }
    );
    if (!notif) return res.status(404).json({ message: 'Notification not found.' });
    res.json({ notification: notif });
  } catch (error) {
    next(error);
  }
});

// ==========================================
// ANNOUNCEMENTS (/api/v1/announcements)
// ==========================================

// GET /api/v1/announcements — Role-scoped announcements
announcementRoutes.get('/', protect, async (req, res, next) => {
  try {
    let filter = {};
    if (req.user.role === 'student') {
      const enrolledIds = await Enrollment.distinct('course', { student: req.user._id });
      filter = {
        $or: [{ scope: 'platform' }, { scope: 'course', course: { $in: enrolledIds } }],
      };
    } else if (req.user.role === 'instructor') {
      filter = {
        $or: [{ scope: 'platform' }, { author: req.user._id }],
      };
    }

    const announcements = await Announcement.find(filter)
      .populate('author', 'name role')
      .populate('course', 'title')
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ announcements });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/announcements — Instructor (course) or Admin (platform)
announcementRoutes.post('/', protect, requireRole('instructor', 'admin'), async (req, res, next) => {
  try {
    const { title, content, scope, courseId, priority } = req.body;
    if (!title || !title.trim() || !content || !content.trim()) {
      return res.status(400).json({ message: 'Announcement title and content are required.' });
    }

    let finalScope = scope === 'platform' ? 'platform' : 'course';
    if (req.user.role === 'instructor') {
      finalScope = 'course';
      if (!isValidObjectId(courseId)) {
        return res.status(400).json({ message: 'Valid courseId is required.', code: 'INVALID_ID' });
      }
      const course = await Course.findById(courseId);
      if (!course || String(course.instructor) !== String(req.user._id)) {
        return res.status(403).json({ message: 'You can only publish announcements for your own courses.' });
      }
    }

    if (finalScope === 'course' && !isValidObjectId(courseId)) {
      return res.status(400).json({ message: 'Select a valid course for course-level announcements.' });
    }

    const announcement = await Announcement.create({
      author: req.user._id,
      scope: finalScope,
      course: finalScope === 'course' ? courseId : null,
      title: title.trim(),
      content: content.trim(),
      priority: priority === 'important' ? 'important' : 'normal',
    });

    if (finalScope === 'course') {
      const enrollments = await Enrollment.find({ course: courseId }).select('student');
      for (const enr of enrollments) {
        await createNotification({
          recipient: enr.student,
          type: 'announcement',
          title: `Course Announcement: ${announcement.title}`,
          message: announcement.content.slice(0, 140),
          link: '/student',
        });
      }
    } else {
      const activeUsers = await User.find({ isActive: true, _id: { $ne: req.user._id } }).select('_id role');
      for (const u of activeUsers) {
        const link = u.role === 'instructor' ? '/instructor/announcements' : '/student';
        await createNotification({
          recipient: u._id,
          type: 'announcement',
          title: `Platform Announcement: ${announcement.title}`,
          message: announcement.content.slice(0, 140),
          link,
        });
      }
    }

    const populated = await Announcement.findById(announcement._id)
      .populate('author', 'name role')
      .populate('course', 'title');

    res.status(201).json({ message: 'Announcement published.', announcement: populated });
  } catch (error) {
    next(error);
  }
});

// PUT /api/v1/announcements/:id
announcementRoutes.put('/:id', protect, requireRole('instructor', 'admin'), validateObjectId('id'), async (req, res, next) => {
  try {
    const ann = await Announcement.findById(req.params.id);
    if (!ann) return res.status(404).json({ message: 'Announcement not found.' });

    if (String(ann.author) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You can only edit your own announcements.' });
    }

    if (req.body.title && req.body.title.trim()) ann.title = req.body.title.trim();
    if (req.body.content && req.body.content.trim()) ann.content = req.body.content.trim();
    if (req.body.priority) ann.priority = req.body.priority === 'important' ? 'important' : 'normal';

    await ann.save();
    const populated = await Announcement.findById(ann._id)
      .populate('author', 'name role')
      .populate('course', 'title');
    res.json({ message: 'Announcement updated.', announcement: populated });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/v1/announcements/:id
announcementRoutes.delete('/:id', protect, requireRole('instructor', 'admin'), validateObjectId('id'), async (req, res, next) => {
  try {
    const ann = await Announcement.findById(req.params.id);
    if (!ann) return res.status(404).json({ message: 'Announcement not found.' });

    if (String(ann.author) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You can only delete your own announcements.' });
    }

    await ann.deleteOne();
    res.json({ message: 'Announcement deleted.' });
  } catch (error) {
    next(error);
  }
});

module.exports = { notificationRoutes, announcementRoutes };

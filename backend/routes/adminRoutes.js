const express = require('express');
const bcrypt = require('bcrypt');
const User = require('../models/User');
const { Course, Category } = require('../models/Course');
const { Enrollment } = require('../models/Learning');
const { Discussion, Review } = require('../models/Engagement');
const { Certificate, ActivityLog } = require('../models/Platform');
const { protect, requireRole, validateObjectId, isValidObjectId } = require('../middleware/auth');
const { escapeRegex, recalculateCourseRating } = require('../utils/helpers');

const router = express.Router();

// All routes in this file require admin role
router.use(protect, requireRole('admin'));

async function logAdminAction(actorId, action, targetType, targetId, details = '') {
  try {
    await ActivityLog.create({
      actor: actorId,
      action,
      targetType,
      targetId: String(targetId || ''),
      details,
    });
  } catch (err) {
    console.error('Activity log error:', err.message);
  }
}

// GET /api/v1/admin/dashboard — Platform statistics & category analytics
router.get('/dashboard', async (req, res, next) => {
  try {
    const [
      totalUsers,
      studentCount,
      instructorCount,
      adminCount,
      activeUsers,
      publishedCourses,
      draftCourses,
      archivedCourses,
      totalEnrollments,
      completedCourses,
      issuedCertificates,
      reportedDiscussions,
      reportedReviews,
      recentLogs,
    ] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'instructor' }),
      User.countDocuments({ role: 'admin' }),
      User.countDocuments({ isActive: true }),
      Course.countDocuments({ status: 'published' }),
      Course.countDocuments({ status: 'draft' }),
      Course.countDocuments({ status: 'archived' }),
      Enrollment.countDocuments({}),
      Enrollment.countDocuments({ status: 'completed' }),
      Certificate.countDocuments({}),
      Discussion.countDocuments({
        $or: [{ isReported: true }, { 'replies.isReported': true }],
      }),
      Review.countDocuments({ isReported: true }),
      ActivityLog.find({}).populate('actor', 'name email').sort({ createdAt: -1 }).limit(8),
    ]);

    const coursesByCategory = await Course.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    res.json({
      stats: {
        totalUsers,
        studentCount,
        instructorCount,
        adminCount,
        activeUsers,
        publishedCourses,
        draftCourses,
        archivedCourses,
        totalEnrollments,
        completedCourses,
        issuedCertificates,
        reportedContent: reportedDiscussions + reportedReviews,
      },
      coursesByCategory: coursesByCategory.map((c) => ({ category: c._id, count: c.count })),
      recentLogs,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/admin/users
router.get('/users', async (req, res, next) => {
  try {
    const { search, role, status } = req.query;
    const filter = {};
    if (role && role !== 'all') filter.role = role;
    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;
    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ name: regex }, { email: regex }];
    }

    const users = await User.find(filter)
      .select('-bookmarks -savedCourses -earnedAchievements')
      .sort({ createdAt: -1 });
    res.json({ users });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/admin/users — Create authorized Instructor or Admin account
router.post('/users', async (req, res, next) => {
  try {
    const { name, email, password, role, headline } = req.body;
    if (!name || !name.trim() || !email || !password || password.length < 8) {
      return res.status(400).json({
        message: 'Name, valid email, and password (min 8 chars) are required.',
      });
    }
    if (!['student', 'instructor', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role selected.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'A user with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role,
      headline: (headline || '').trim(),
      isActive: true,
    });

    await logAdminAction(
      req.user._id,
      'Created user account',
      'User',
      user._id,
      `Created ${role} account for ${user.email}`
    );

    res.status(201).json({
      message: `${role.charAt(0).toUpperCase() + role.slice(1)} account created.`,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        headline: user.headline,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/v1/admin/users/:userId — Manage user info, role, and active status
router.patch('/users/:userId', validateObjectId('userId'), async (req, res, next) => {
  try {
    const targetUser = await User.findById(req.params.userId);
    if (!targetUser) return res.status(404).json({ message: 'User not found.' });

    const { name, role, isActive, headline } = req.body;

    if (targetUser.role === 'admin' && targetUser.isActive) {
      const willDemote = role !== undefined && role !== 'admin';
      const willDeactivate = isActive === false;
      if (willDemote || willDeactivate) {
        const activeAdminCount = await User.countDocuments({ role: 'admin', isActive: true });
        if (activeAdminCount <= 1) {
          return res.status(400).json({
            message: 'Cannot demote or deactivate the last active administrator.',
            code: 'LAST_ADMIN_PROTECTED',
          });
        }
      }
    }

    const changes = [];
    if (name !== undefined && name.trim()) {
      targetUser.name = name.trim();
      changes.push(`name="${targetUser.name}"`);
    }
    if (headline !== undefined) targetUser.headline = String(headline).trim();
    if (role !== undefined && ['student', 'instructor', 'admin'].includes(role)) {
      if (targetUser.role !== role) {
        changes.push(`role ${targetUser.role} -> ${role}`);
        targetUser.role = role;
      }
    }
    if (isActive !== undefined) {
      if (targetUser.isActive !== Boolean(isActive)) {
        changes.push(`isActive=${Boolean(isActive)}`);
        targetUser.isActive = Boolean(isActive);
      }
    }

    await targetUser.save();

    if (changes.length > 0) {
      await logAdminAction(
        req.user._id,
        'Updated user account',
        'User',
        targetUser._id,
        `${targetUser.email}: ${changes.join(', ')}`
      );
    }

    res.json({
      message: 'User updated successfully.',
      user: {
        _id: targetUser._id,
        name: targetUser.name,
        email: targetUser.email,
        role: targetUser.role,
        isActive: targetUser.isActive,
        headline: targetUser.headline,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/admin/courses
router.get('/courses', async (req, res, next) => {
  try {
    const { search, category, status } = req.query;
    const filter = {};
    if (category && category !== 'All') filter.category = category;
    if (status && status !== 'all') filter.status = status;
    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ title: regex }, { category: regex }];
    }

    const courses = await Course.find(filter)
      .populate('instructor', 'name email')
      .sort({ updatedAt: -1 });
    res.json({ courses });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/v1/admin/courses/:courseId/status — Admin archives or restores a course
router.patch('/courses/:courseId/status', validateObjectId('courseId'), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['draft', 'published', 'archived'].includes(status)) {
      return res.status(400).json({ message: 'Invalid course status.' });
    }

    const course = await Course.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: 'Course not found.' });

    const prevStatus = course.status;
    course.status = status;
    await course.save();

    await logAdminAction(
      req.user._id,
      `Changed course status to ${status}`,
      'Course',
      course._id,
      `"${course.title}" (${prevStatus} -> ${status})`
    );

    res.json({ message: `Course marked as ${status}.`, course });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/admin/categories
router.get('/categories', async (req, res, next) => {
  try {
    const categories = await Category.find({}).sort({ name: 1 });
    res.json({ categories });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/admin/categories
router.post('/categories', async (req, res, next) => {
  try {
    const { name, description } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Category name is required.' });
    }
    const slug = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const category = await Category.create({
      name: name.trim(),
      slug,
      description: (description || '').trim(),
    });

    await logAdminAction(req.user._id, 'Created category', 'Category', category._id, category.name);
    res.status(201).json({ message: 'Category created.', category });
  } catch (error) {
    next(error);
  }
});

// PUT /api/v1/admin/categories/:categoryId — Cascades name renames to existing Course docs
router.put('/categories/:categoryId', validateObjectId('categoryId'), async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.categoryId);
    if (!category) return res.status(404).json({ message: 'Category not found.' });

    const oldName = category.name;
    const newName = req.body.name && req.body.name.trim() ? req.body.name.trim() : oldName;

    if (newName !== oldName) {
      category.name = newName;
      category.slug = newName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    }
    if (req.body.description !== undefined) category.description = String(req.body.description).trim();
    if (req.body.isActive !== undefined) category.isActive = Boolean(req.body.isActive);

    await category.save();

    // Cascade category name changes so existing courses remain consistent
    let updatedCoursesCount = 0;
    if (newName !== oldName) {
      const updateResult = await Course.updateMany(
        { category: oldName },
        { $set: { category: newName } }
      );
      updatedCoursesCount = updateResult.modifiedCount || 0;
    }

    await logAdminAction(
      req.user._id,
      'Updated category',
      'Category',
      category._id,
      newName !== oldName
        ? `${oldName} -> ${newName} (${updatedCoursesCount} courses updated)`
        : category.name
    );

    res.json({ message: 'Category updated.', category, updatedCoursesCount });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/v1/admin/categories/:categoryId
router.delete('/categories/:categoryId', validateObjectId('categoryId'), async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.categoryId);
    if (!category) return res.status(404).json({ message: 'Category not found.' });

    const inUse = await Course.countDocuments({ category: category.name });
    if (inUse > 0) {
      return res.status(400).json({
        message: `Cannot delete "${category.name}" because ${inUse} course(s) use it. Deactivate it instead.`,
      });
    }

    await category.deleteOne();
    await logAdminAction(req.user._id, 'Deleted category', 'Category', req.params.categoryId, category.name);
    res.json({ message: 'Category deleted.' });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/admin/moderation — Reported discussions, replies & reviews
router.get('/moderation', async (req, res, next) => {
  try {
    const [discussions, reviews] = await Promise.all([
      Discussion.find({
        $or: [{ isReported: true }, { 'replies.isReported': true }],
      })
        .populate('author', 'name email')
        .populate('course', 'title')
        .populate('replies.author', 'name email')
        .sort({ updatedAt: -1 }),
      Review.find({ isReported: true })
        .populate('student', 'name email')
        .populate('course', 'title')
        .sort({ updatedAt: -1 }),
    ]);

    res.json({ reportedDiscussions: discussions, reportedReviews: reviews });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/admin/moderation/resolve — Dismiss report or remove inappropriate content
router.post('/moderation/resolve', async (req, res, next) => {
  try {
    const { targetType, targetId, replyId, decision } = req.body;
    if (!['dismiss', 'remove'].includes(decision)) {
      return res.status(400).json({ message: 'Moderation decision must be dismiss or remove.' });
    }
    if (!isValidObjectId(targetId)) {
      return res.status(400).json({ message: 'Valid targetId is required.', code: 'INVALID_ID' });
    }

    if (targetType === 'review') {
      const review = await Review.findById(targetId);
      if (!review) return res.status(404).json({ message: 'Review not found.' });

      if (decision === 'remove') {
        const courseId = review.course;
        await review.deleteOne();
        await recalculateCourseRating(courseId);
      } else {
        review.isReported = false;
        review.reportReason = '';
        review.reportedBy = [];
        await review.save();
      }
      await logAdminAction(req.user._id, `Moderation (${decision}) review`, 'Review', targetId);
      return res.json({ message: `Review report ${decision === 'remove' ? 'removed' : 'dismissed'}.` });
    }

    if (targetType === 'discussion') {
      const disc = await Discussion.findById(targetId);
      if (!disc) return res.status(404).json({ message: 'Discussion not found.' });

      if (replyId) {
        const reply = disc.replies.id(replyId);
        if (!reply) return res.status(404).json({ message: 'Reply not found.' });
        if (decision === 'remove') {
          reply.deleteOne();
        } else {
          reply.isReported = false;
          reply.reportReason = '';
          reply.reportedBy = [];
        }
        await disc.save();
      } else {
        if (decision === 'remove') {
          await disc.deleteOne();
        } else {
          disc.isReported = false;
          disc.reportReason = '';
          disc.reportedBy = [];
          await disc.save();
        }
      }

      await logAdminAction(
        req.user._id,
        `Moderation (${decision}) discussion${replyId ? ' reply' : ''}`,
        'Discussion',
        targetId
      );
      return res.json({ message: `Discussion report ${decision === 'remove' ? 'removed' : 'dismissed'}.` });
    }

    res.status(400).json({ message: 'Invalid moderation targetType.' });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/admin/activity-logs
router.get('/activity-logs', async (req, res, next) => {
  try {
    const logs = await ActivityLog.find({})
      .populate('actor', 'name email role')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ logs });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

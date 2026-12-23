const express = require('express');
const BADGE_DEFINITIONS = require('../config/badges');
const User = require('../models/User');
const { Course } = require('../models/Course');
const { Enrollment } = require('../models/Learning');
const { Discussion } = require('../models/Engagement');
const { protect, requireRole, validateObjectId, isValidObjectId } = require('../middleware/auth');
const { escapeRegex, sanitizeTextInput, createNotification } = require('../utils/helpers');
const {
  computeUserAchievementMetrics,
  checkAndAwardAchievements,
} = require('../utils/learningProgress');

const discussionRoutes = express.Router();
const achievementRoutes = express.Router();

// ==========================================
// COURSE DISCUSSIONS & Q&A (/api/v1/discussions)
// ==========================================

async function verifyCourseDiscussionAccess(user, courseId) {
  if (!isValidObjectId(courseId)) {
    return { error: { status: 400, message: 'Valid courseId is required.' } };
  }
  const course = await Course.findById(courseId);
  if (!course) return { error: { status: 404, message: 'Course not found.' } };

  if (user.role === 'admin') return { course, isInstructor: false };
  if (String(course.instructor) === String(user._id)) return { course, isInstructor: true };

  const enrollment = await Enrollment.findOne({ student: user._id, course: course._id });
  if (!enrollment) {
    return {
      error: {
        status: 403,
        message: 'Enroll in this course to access its discussions.',
        code: 'ENROLLMENT_REQUIRED',
      },
    };
  }
  return { course, isInstructor: false };
}

// GET /api/v1/discussions — Discussions across user's accessible courses
discussionRoutes.get('/', protect, async (req, res, next) => {
  try {
    const { courseId, lessonId, search, sort = 'recent', resolved } = req.query;

    let allowedCourseIds = [];
    if (req.user.role === 'student') {
      allowedCourseIds = await Enrollment.distinct('course', { student: req.user._id });
    } else if (req.user.role === 'instructor') {
      allowedCourseIds = await Course.distinct('_id', { instructor: req.user._id });
    } else if (req.user.role === 'admin') {
      allowedCourseIds = await Course.distinct('_id', {});
    }

    const filter = { course: { $in: allowedCourseIds } };
    if (courseId) {
      if (!allowedCourseIds.some((id) => String(id) === String(courseId))) {
        return res.status(403).json({ message: 'You do not have access to this course discussion.' });
      }
      filter.course = courseId;
    }
    if (lessonId) filter.lesson = lessonId;
    if (resolved === 'true') filter.isResolved = true;
    if (resolved === 'false') filter.isResolved = false;

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ title: regex }, { content: regex }];
    }

    const sortObj = sort === 'oldest' ? { isPinned: -1, createdAt: 1 } : { isPinned: -1, createdAt: -1 };

    const discussions = await Discussion.find(filter)
      .populate('author', 'name role avatarUrl')
      .populate('course', 'title')
      .populate('lesson', 'title')
      .populate('replies.author', 'name role avatarUrl')
      .sort(sortObj);

    res.json({ discussions });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/discussions — Create a discussion thread
discussionRoutes.post('/', protect, async (req, res, next) => {
  try {
    const { courseId, lessonId, title, content } = req.body;
    const access = await verifyCourseDiscussionAccess(req.user, courseId);
    if (access.error) {
      return res.status(access.error.status).json({ message: access.error.message });
    }

    if (!title || !title.trim() || !content || !content.trim()) {
      return res.status(400).json({ message: 'Discussion title and content are required.' });
    }
    if (lessonId && !isValidObjectId(lessonId)) {
      return res.status(400).json({ message: 'Invalid lessonId.', code: 'INVALID_ID' });
    }

    const discussion = await Discussion.create({
      course: courseId,
      lesson: lessonId || null,
      author: req.user._id,
      title: sanitizeTextInput(title.trim()),
      content: sanitizeTextInput(content.trim()),
    });

    const populated = await Discussion.findById(discussion._id)
      .populate('author', 'name role avatarUrl')
      .populate('course', 'title')
      .populate('lesson', 'title');

    if (String(access.course.instructor) !== String(req.user._id)) {
      await createNotification({
        recipient: access.course.instructor,
        type: 'discussion',
        title: `New discussion in ${access.course.title}`,
        message: `${req.user.name} asked: "${discussion.title}"`,
        link: '/instructor/discussions',
      });
    }

    res.status(201).json({ message: 'Discussion posted.', discussion: populated });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/discussions/:discussionId/replies — Add a reply
discussionRoutes.post('/:discussionId/replies', protect, validateObjectId('discussionId'), async (req, res, next) => {
  try {
    const discussion = await Discussion.findById(req.params.discussionId);
    if (!discussion) return res.status(404).json({ message: 'Discussion not found.' });

    const access = await verifyCourseDiscussionAccess(req.user, discussion.course);
    if (access.error) {
      return res.status(access.error.status).json({ message: access.error.message });
    }

    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Reply content is required.' });
    }

    discussion.replies.push({
      author: req.user._id,
      content: sanitizeTextInput(content.trim()),
      isInstructorReply: access.isInstructor,
    });
    await discussion.save();

    if (String(discussion.author) !== String(req.user._id)) {
      await createNotification({
        recipient: discussion.author,
        type: 'discussion',
        title: `New reply on "${discussion.title}"`,
        message: `${req.user.name} replied to your discussion.`,
        link: '/student/discussions',
      });
    }

    const populated = await Discussion.findById(discussion._id)
      .populate('author', 'name role avatarUrl')
      .populate('course', 'title')
      .populate('lesson', 'title')
      .populate('replies.author', 'name role avatarUrl');

    res.status(201).json({ message: 'Reply added.', discussion: populated });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/v1/discussions/:discussionId/accept/:replyId — Accept an answer (no self-accept)
discussionRoutes.patch(
  '/:discussionId/accept/:replyId',
  protect,
  validateObjectId('discussionId'),
  async (req, res, next) => {
    try {
      const discussion = await Discussion.findById(req.params.discussionId);
      if (!discussion) return res.status(404).json({ message: 'Discussion not found.' });

      const course = await Course.findById(discussion.course);
      const isCourseInstructor = course && String(course.instructor) === String(req.user._id);
      const isThreadAuthor = String(discussion.author) === String(req.user._id);

      if (!isCourseInstructor && !isThreadAuthor) {
        return res.status(403).json({
          message: 'Only the discussion author or course instructor can accept an answer.',
        });
      }

      const targetReply = discussion.replies.id(req.params.replyId);
      if (!targetReply) return res.status(404).json({ message: 'Reply not found.' });

      if (String(targetReply.author) === String(req.user._id)) {
        return res.status(400).json({
          message: 'You cannot accept your own reply as the accepted answer.',
        });
      }

      for (const r of discussion.replies) {
        r.isAccepted = String(r._id) === String(targetReply._id);
      }
      discussion.isResolved = true;
      discussion.acceptedReplyId = targetReply._id;
      await discussion.save();

      await checkAndAwardAchievements(targetReply.author);

      await createNotification({
        recipient: targetReply.author,
        type: 'discussion',
        title: 'Your answer was accepted!',
        message: `Your reply on "${discussion.title}" was marked as the accepted solution.`,
        link: '/student/discussions',
      });

      const populated = await Discussion.findById(discussion._id)
        .populate('author', 'name role avatarUrl')
        .populate('course', 'title')
        .populate('lesson', 'title')
        .populate('replies.author', 'name role avatarUrl');

      res.json({ message: 'Answer accepted.', discussion: populated });
    } catch (error) {
      next(error);
    }
  }
);

// PATCH /api/v1/discussions/:discussionId/moderate — Instructor pins/resolves discussion
discussionRoutes.patch('/:discussionId/moderate', protect, validateObjectId('discussionId'), async (req, res, next) => {
  try {
    const discussion = await Discussion.findById(req.params.discussionId);
    if (!discussion) return res.status(404).json({ message: 'Discussion not found.' });

    const course = await Course.findById(discussion.course);
    const isOwnerInstructor = course && String(course.instructor) === String(req.user._id);
    if (!isOwnerInstructor && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only the course instructor or admin can moderate this discussion.' });
    }

    if (req.body.isPinned !== undefined) discussion.isPinned = Boolean(req.body.isPinned);
    if (req.body.isResolved !== undefined) discussion.isResolved = Boolean(req.body.isResolved);
    await discussion.save();

    res.json({ message: 'Discussion updated.', discussion });
  } catch (error) {
    next(error);
  }
});

// PUT /api/v1/discussions/:discussionId — Edit own discussion post
discussionRoutes.put('/:discussionId', protect, validateObjectId('discussionId'), async (req, res, next) => {
  try {
    const discussion = await Discussion.findById(req.params.discussionId);
    if (!discussion) return res.status(404).json({ message: 'Discussion not found.' });

    if (String(discussion.author) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only edit your own posts.' });
    }

    if (req.body.title && req.body.title.trim()) {
      discussion.title = sanitizeTextInput(req.body.title.trim());
    }
    if (req.body.content && req.body.content.trim()) {
      discussion.content = sanitizeTextInput(req.body.content.trim());
    }
    await discussion.save();

    res.json({ message: 'Discussion updated.', discussion });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/v1/discussions/:discussionId — Delete own post (or instructor/admin moderation)
discussionRoutes.delete('/:discussionId', protect, validateObjectId('discussionId'), async (req, res, next) => {
  try {
    const discussion = await Discussion.findById(req.params.discussionId);
    if (!discussion) return res.status(404).json({ message: 'Discussion not found.' });

    const course = await Course.findById(discussion.course);
    const isAuthor = String(discussion.author) === String(req.user._id);
    const isCourseInstructor = course && String(course.instructor) === String(req.user._id);

    if (!isAuthor && !isCourseInstructor && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You do not have permission to delete this discussion.' });
    }

    await discussion.deleteOne();
    res.json({ message: 'Discussion deleted.' });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/discussions/:discussionId/report — Report inappropriate discussion or reply
discussionRoutes.post('/:discussionId/report', protect, validateObjectId('discussionId'), async (req, res, next) => {
  try {
    const { reason, replyId } = req.body;
    const discussion = await Discussion.findById(req.params.discussionId);
    if (!discussion) return res.status(404).json({ message: 'Discussion not found.' });

    if (!reason || !reason.trim()) {
      return res.status(400).json({ message: 'Please provide a reason for reporting.' });
    }

    if (replyId) {
      const reply = discussion.replies.id(replyId);
      if (!reply) return res.status(404).json({ message: 'Reply not found.' });
      reply.isReported = true;
      reply.reportReason = reason.trim();
      if (!reply.reportedBy.some((id) => String(id) === String(req.user._id))) {
        reply.reportedBy.push(req.user._id);
      }
    } else {
      discussion.isReported = true;
      discussion.reportReason = reason.trim();
      if (!discussion.reportedBy.some((id) => String(id) === String(req.user._id))) {
        discussion.reportedBy.push(req.user._id);
      }
    }

    await discussion.save();
    res.json({ message: 'Content reported to moderators for review.' });
  } catch (error) {
    next(error);
  }
});

// ==========================================
// BADGES & ACHIEVEMENTS (/api/v1/achievements)
// ==========================================

// GET /api/v1/achievements — All 16 achievements with unlock status & live progress
achievementRoutes.get('/', protect, requireRole('student'), async (req, res, next) => {
  try {
    await checkAndAwardAchievements(req.user._id);
    const freshUser = await User.findById(req.user._id);
    const metrics = await computeUserAchievementMetrics(req.user._id);

    const earnedMap = new Map(
      (freshUser.earnedAchievements || []).map((a) => [a.code, a])
    );

    const achievements = BADGE_DEFINITIONS.map((def) => {
      const earned = earnedMap.get(def.code);
      const currentValue = Math.min(metrics[def.metric] || 0, def.target);
      const progressPercent = Math.round((currentValue / def.target) * 100);

      return {
        ...def,
        unlocked: Boolean(earned),
        earnedAt: earned ? earned.earnedAt : null,
        currentValue,
        progressPercent: earned ? 100 : progressPercent,
      };
    });

    const unlockedCount = achievements.filter((a) => a.unlocked).length;

    res.json({
      total: achievements.length,
      unlockedCount,
      lockedCount: achievements.length - unlockedCount,
      overallPercent: Math.round((unlockedCount / achievements.length) * 100),
      achievements,
      recentEarned: [...(freshUser.earnedAchievements || [])]
        .sort((a, b) => new Date(b.earnedAt) - new Date(a.earnedAt))
        .slice(0, 4),
    });
  } catch (error) {
    next(error);
  }
});

module.exports = { discussionRoutes, achievementRoutes };

const express = require('express');
const { Course } = require('../models/Course');
const { Enrollment } = require('../models/Learning');
const { PracticeActivity, PracticeSubmission } = require('../models/Assessment');
const { UploadedFile } = require('../models/Platform');
const { protect, requireRole, validateObjectId, isValidObjectId } = require('../middleware/auth');
const {
  buildStudentCurriculumState,
  buildBatchCurriculumStates,
  recalculateEnrollmentProgress,
  recordLearningActivity,
  checkAndAwardAchievements,
} = require('../utils/learningProgress');
const { createNotification } = require('../utils/helpers');

const practiceRoutes = express.Router();
const submissionRoutes = express.Router();

// ==========================================
// PRACTICE ACTIVITIES (/api/v1/practice)
// ==========================================

// GET /api/v1/practice — Practice Lab list
practiceRoutes.get('/', protect, async (req, res, next) => {
  try {
    const { courseId, status } = req.query;

    if (req.user.role === 'instructor') {
      const ownCourses = await Course.find({ instructor: req.user._id }).select('_id title');
      const ownIds = ownCourses.map((c) => c._id);
      const filter = { course: courseId ? courseId : { $in: ownIds } };
      if (courseId && !ownIds.some((id) => String(id) === String(courseId))) {
        return res.status(403).json({ message: 'You can only view practice activities in your own courses.' });
      }
      const activities = await PracticeActivity.find(filter)
        .populate('course', 'title artworkTheme')
        .sort({ createdAt: -1 });
      return res.json({ activities });
    }

    if (req.user.role === 'student') {
      const enrollments = await Enrollment.find({ student: req.user._id }).select('course');
      const enrolledIds = enrollments.map((e) => e.course);

      const filter = { course: { $in: enrolledIds } };
      if (courseId) {
        if (!enrolledIds.some((id) => String(id) === String(courseId))) {
          return res.status(403).json({ message: 'You are not enrolled in that course.' });
        }
        filter.course = courseId;
      }

      const [activities, submissions] = await Promise.all([
        PracticeActivity.find(filter)
          .populate('course', 'title artworkTheme modules')
          .sort({ order: 1, createdAt: -1 }),
        PracticeSubmission.find({ student: req.user._id }).sort({ createdAt: -1 }),
      ]);

      const latestSubMap = new Map();
      for (const sub of submissions) {
        const key = String(sub.activity);
        if (!latestSubMap.has(key)) latestSubMap.set(key, sub);
      }

      const uniqueCourseIds = [...new Set(activities.map((a) => String(a.course?._id)).filter(Boolean))];
      const statesMap = await buildBatchCurriculumStates(uniqueCourseIds, req.user._id);
      const lockMap = new Map();
      for (const state of statesMap.values()) {
        for (const item of state.orderedItems || []) {
          if (item.itemType === 'practice') {
            lockMap.set(item.id, { isLocked: item.isLocked, blockedBy: item.blockedBy });
          }
        }
      }

      let enriched = activities.map((act) => {
        const latest = latestSubMap.get(String(act._id));
        const lockInfo = lockMap.get(String(act._id)) || { isLocked: false, blockedBy: null };
        return {
          ...act.toObject(),
          submissionStatus: latest ? latest.status : 'not_started',
          latestSubmission: latest || null,
          isLocked: lockInfo.isLocked,
          blockedBy: lockInfo.blockedBy,
        };
      });

      if (status && status !== 'all') {
        enriched = enriched.filter((a) => a.submissionStatus === status);
      }

      return res.json({ activities: enriched });
    }

    const activities = await PracticeActivity.find({}).populate('course', 'title').sort({ createdAt: -1 });
    res.json({ activities });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/practice/:activityId — Single practice activity + submission history
practiceRoutes.get('/:activityId', protect, validateObjectId('activityId'), async (req, res, next) => {
  try {
    const activity = await PracticeActivity.findById(req.params.activityId).populate(
      'course',
      'title instructor modules status'
    );
    if (!activity) return res.status(404).json({ message: 'Practice activity not found.' });

    const isOwner = String(activity.course.instructor) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      const enrollment = await Enrollment.findOne({
        student: req.user._id,
        course: activity.course._id,
      });
      if (!enrollment) {
        return res.status(403).json({
          message: 'Please enroll in this course to access this practice activity.',
          code: 'ENROLLMENT_REQUIRED',
        });
      }

      const state = await buildStudentCurriculumState(activity.course._id, req.user._id);
      const item = state?.orderedItems?.find(
        (i) => i.itemType === 'practice' && i.id === String(activity._id)
      );
      if (item && item.isLocked) {
        return res.status(403).json({
          message: 'Complete the required prerequisite before opening this practice activity.',
          code: 'LESSON_LOCKED',
          blockedBy: item.blockedBy,
        });
      }
    }

    const submissions =
      req.user.role === 'student'
        ? await PracticeSubmission.find({
            activity: activity._id,
            student: req.user._id,
          }).sort({ attemptNumber: -1 })
        : await PracticeSubmission.find({ activity: activity._id })
            .populate('student', 'name email avatarUrl')
            .sort({ createdAt: -1 });

    res.json({ activity, submissions });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/practice — Instructor creates a practice activity
practiceRoutes.post('/', protect, requireRole('instructor'), async (req, res, next) => {
  try {
    const {
      courseId,
      moduleId,
      lessonId,
      title,
      activityType,
      instructions,
      referenceExample,
      submissionFormat,
      maxScore,
      isRequired,
      dueDate,
    } = req.body;

    if (!isValidObjectId(courseId)) {
      return res.status(400).json({ message: 'Valid courseId is required.', code: 'INVALID_ID' });
    }

    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found.' });
    if (String(course.instructor) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only create activities in your own courses.' });
    }
    if (!title || !title.trim() || !instructions || !instructions.trim()) {
      return res.status(400).json({ message: 'Activity title and instructions are required.' });
    }

    const count = await PracticeActivity.countDocuments({ course: course._id });

    const activity = await PracticeActivity.create({
      course: course._id,
      moduleId: moduleId || null,
      lessonId: lessonId || null,
      instructor: req.user._id,
      title: title.trim(),
      activityType: activityType || 'coding',
      instructions: instructions.trim(),
      referenceExample: referenceExample || '',
      submissionFormat: submissionFormat || 'any',
      maxScore: maxScore !== undefined ? Number(maxScore) : 100,
      isRequired: isRequired !== undefined ? Boolean(isRequired) : true,
      order: count + 1,
      dueDate: dueDate || null,
    });

    if (course.status === 'published') {
      const enrollments = await Enrollment.find({ course: course._id }).select('student');
      for (const enr of enrollments) {
        await createNotification({
          recipient: enr.student,
          type: 'practice',
          title: `New practice activity in ${course.title}`,
          message: `"${activity.title}" has been added to Practice Lab.`,
          link: `/student/practice/${activity._id}`,
        });
      }
    }

    res.status(201).json({ message: 'Practice activity created.', activity });
  } catch (error) {
    next(error);
  }
});

// PUT /api/v1/practice/:activityId — Instructor updates a practice activity
practiceRoutes.put('/:activityId', protect, requireRole('instructor'), validateObjectId('activityId'), async (req, res, next) => {
  try {
    const activity = await PracticeActivity.findById(req.params.activityId);
    if (!activity) return res.status(404).json({ message: 'Practice activity not found.' });
    if (String(activity.instructor) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only update your own practice activities.' });
    }

    const allowed = [
      'title',
      'moduleId',
      'lessonId',
      'activityType',
      'instructions',
      'referenceExample',
      'submissionFormat',
      'maxScore',
      'isRequired',
      'dueDate',
    ];
    for (const key of allowed) {
      if (req.body[key] !== undefined) activity[key] = req.body[key];
    }

    await activity.save();
    res.json({ message: 'Practice activity updated.', activity });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/v1/practice/:activityId — Instructor deletes a practice activity
practiceRoutes.delete('/:activityId', protect, requireRole('instructor'), validateObjectId('activityId'), async (req, res, next) => {
  try {
    const activity = await PracticeActivity.findById(req.params.activityId);
    if (!activity) return res.status(404).json({ message: 'Practice activity not found.' });
    if (String(activity.instructor) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only delete your own practice activities.' });
    }

    await PracticeSubmission.deleteMany({ activity: activity._id });
    await activity.deleteOne();
    res.json({ message: 'Practice activity deleted.' });
  } catch (error) {
    next(error);
  }
});

// ==========================================
// PRACTICE SUBMISSIONS & EVALUATION (/api/v1/submissions)
// ==========================================

// POST /api/v1/submissions — Student submits or retries a practice activity
submissionRoutes.post('/', protect, requireRole('student'), async (req, res, next) => {
  try {
    const { activityId, textAnswer, codeAnswer, fileId, remarks } = req.body;
    if (!isValidObjectId(activityId)) {
      return res.status(400).json({ message: 'Valid activityId is required.', code: 'INVALID_ID' });
    }

    const activity = await PracticeActivity.findById(activityId);
    if (!activity) return res.status(404).json({ message: 'Practice activity not found.' });

    const enrollment = await Enrollment.findOne({ student: req.user._id, course: activity.course });
    if (!enrollment) {
      return res.status(403).json({
        message: 'You must enroll in the course before submitting.',
        code: 'ENROLLMENT_REQUIRED',
      });
    }

    const state = await buildStudentCurriculumState(activity.course, req.user._id);
    const item = state?.orderedItems?.find(
      (i) => i.itemType === 'practice' && i.id === String(activity._id)
    );
    if (item && item.isLocked) {
      return res.status(403).json({
        message: 'Complete the required prerequisite before submitting this practice activity.',
        code: 'LESSON_LOCKED',
        blockedBy: item.blockedBy,
      });
    }

    const hasText = Boolean(textAnswer && textAnswer.trim());
    const hasCode = Boolean(codeAnswer && codeAnswer.trim());
    let fileName = '';
    let validFileId = null;

    if (fileId) {
      if (!isValidObjectId(fileId)) {
        return res.status(400).json({ message: 'Invalid uploaded file reference.' });
      }
      const uploaded = await UploadedFile.findById(fileId);
      if (
        !uploaded ||
        String(uploaded.owner) !== String(req.user._id) ||
        uploaded.purpose !== 'practice_submission' ||
        String(uploaded.course) !== String(activity.course)
      ) {
        return res.status(400).json({ message: 'Invalid uploaded file reference for this course.' });
      }
      validFileId = uploaded._id;
      fileName = uploaded.originalName;
    }

    if (!hasText && !hasCode && !validFileId) {
      return res.status(400).json({
        message: 'Provide a text response, code solution, or attach a file before submitting.',
      });
    }

    const prevCount = await PracticeSubmission.countDocuments({
      activity: activity._id,
      student: req.user._id,
    });

    const submission = await PracticeSubmission.create({
      activity: activity._id,
      course: activity.course,
      student: req.user._id,
      textAnswer: (textAnswer || '').trim(),
      codeAnswer: codeAnswer || '',
      fileId: validFileId,
      fileName,
      remarks: (remarks || '').trim(),
      status: 'submitted',
      attemptNumber: prevCount + 1,
    });

    await recordLearningActivity(req.user._id, 'practice');

    await createNotification({
      recipient: activity.instructor,
      type: 'practice',
      title: `New submission for "${activity.title}"`,
      message: `${req.user.name} submitted attempt #${submission.attemptNumber}.`,
      link: '/instructor/submissions',
    });

    res.status(201).json({
      message: 'Practice submission received for instructor review.',
      submission,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/submissions/instructor — Instructor views submissions for their own courses
submissionRoutes.get('/instructor', protect, requireRole('instructor'), async (req, res, next) => {
  try {
    const { status, courseId } = req.query;
    const ownCourses = await Course.find({ instructor: req.user._id }).select('_id');
    const ownIds = ownCourses.map((c) => c._id);

    const filter = { course: { $in: ownIds } };
    if (courseId) {
      if (!ownIds.some((id) => String(id) === String(courseId))) {
        return res.status(403).json({ message: 'Access denied for this course.' });
      }
      filter.course = courseId;
    }
    if (status && status !== 'all') {
      filter.status = status;
    }

    const submissions = await PracticeSubmission.find(filter)
      .populate('student', 'name email avatarUrl')
      .populate('activity', 'title activityType maxScore instructions submissionFormat')
      .populate('course', 'title')
      .sort({ createdAt: -1 });

    res.json({ submissions });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/v1/submissions/:submissionId/evaluate — Instructor evaluates a submission
submissionRoutes.patch(
  '/:submissionId/evaluate',
  protect,
  requireRole('instructor'),
  validateObjectId('submissionId'),
  async (req, res, next) => {
    try {
      const { status, feedback, score } = req.body;
      if (!['under_review', 'needs_improvement', 'completed'].includes(status)) {
        return res.status(400).json({ message: 'Invalid evaluation decision status.' });
      }

      const submission = await PracticeSubmission.findById(req.params.submissionId).populate('activity');
      if (!submission) return res.status(404).json({ message: 'Submission not found.' });

      const course = await Course.findById(submission.course);
      if (!course || String(course.instructor) !== String(req.user._id)) {
        return res.status(403).json({ message: 'You can only evaluate submissions for your own courses.' });
      }

      if (score !== undefined && score !== null && score !== '') {
        const numericScore = Number(score);
        const maxScore = submission.activity?.maxScore ?? 100;
        if (Number.isNaN(numericScore) || numericScore < 0 || numericScore > maxScore) {
          return res.status(400).json({ message: `Score must be between 0 and ${maxScore}.` });
        }
        submission.score = numericScore;
      }

      submission.status = status;
      submission.feedback = (feedback || '').trim();
      submission.reviewedBy = req.user._id;
      submission.reviewedAt = new Date();
      await submission.save();

      await recalculateEnrollmentProgress(submission.student, submission.course);
      await checkAndAwardAchievements(submission.student);

      const statusLabel =
        status === 'completed'
          ? 'approved'
          : status === 'needs_improvement'
            ? 'marked for improvement'
            : 'under review';

      await createNotification({
        recipient: submission.student,
        type: 'feedback',
        title: `Feedback on "${submission.activity?.title || 'Practice Activity'}"`,
        message: `Your submission was ${statusLabel}.${submission.feedback ? ` Feedback: ${submission.feedback}` : ''}`,
        link: `/student/practice/${submission.activity?._id || ''}`,
      });

      res.json({
        message: 'Evaluation saved and learner notified.',
        submission,
      });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = { practiceRoutes, submissionRoutes };

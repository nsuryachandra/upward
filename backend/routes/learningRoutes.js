const express = require('express');
const { Course } = require('../models/Course');
const { Lesson, Enrollment } = require('../models/Learning');
const { PracticeSubmission, QuizAttempt } = require('../models/Assessment');
const { protect, requireRole, validateObjectId, isValidObjectId } = require('../middleware/auth');
const {
  buildStudentCurriculumState,
  buildBatchCurriculumStates,
  recalculateEnrollmentProgress,
  recordLearningActivity,
  checkAndAwardAchievements,
} = require('../utils/learningProgress');
const { createNotification } = require('../utils/helpers');

const lessonRoutes = express.Router();
const enrollmentRoutes = express.Router();

// ==========================================
// LESSONS ROUTES (/api/v1/lessons)
// ==========================================

// GET /api/v1/lessons/course/:courseId — List lessons (instructor owner, admin, or enrolled student)
lessonRoutes.get('/course/:courseId', protect, validateObjectId('courseId'), async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: 'Course not found.' });

    const isOwner = String(course.instructor) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      const enrollment = await Enrollment.findOne({ student: req.user._id, course: course._id });
      if (!enrollment) {
        return res.status(403).json({
          message: 'Please enroll in this course to access its curriculum.',
          code: 'ENROLLMENT_REQUIRED',
        });
      }
    }

    const lessons = await Lesson.find({ course: course._id }).sort({ order: 1, createdAt: 1 });
    res.json({ lessons });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/lessons/:lessonId — Full lesson content with sequential lock enforcement
lessonRoutes.get('/:lessonId', protect, validateObjectId('lessonId'), async (req, res, next) => {
  try {
    const lesson = await Lesson.findById(req.params.lessonId);
    if (!lesson) return res.status(404).json({ message: 'Lesson not found.' });

    const course = await Course.findById(lesson.course).populate('instructor', 'name headline avatarUrl');
    if (!course) return res.status(404).json({ message: 'Course not found.' });

    const isOwner = String(course.instructor._id) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (isOwner || isAdmin) {
      return res.json({ lesson, course, isLocked: false, isCompleted: false });
    }

    if (course.status !== 'published') {
      return res.status(404).json({
        message: 'This course is currently unavailable.',
        code: 'COURSE_UNAVAILABLE',
      });
    }

    const enrollment = await Enrollment.findOne({ student: req.user._id, course: course._id });
    if (!enrollment) {
      return res.status(403).json({
        message: 'You must enroll in this course before viewing lessons.',
        code: 'ENROLLMENT_REQUIRED',
      });
    }

    const state = await buildStudentCurriculumState(course._id, req.user._id);
    const currentItem = state.orderedItems.find(
      (i) => i.itemType === 'lesson' && i.id === String(lesson._id)
    );

    if (currentItem && currentItem.isLocked) {
      return res.status(403).json({
        message: 'This lesson is locked until you complete the preceding prerequisite.',
        code: 'LESSON_LOCKED',
        blockedBy: currentItem.blockedBy,
      });
    }

    enrollment.lastAccessedLesson = lesson._id;
    enrollment.lastAccessedAt = new Date();
    await enrollment.save();

    res.json({
      lesson,
      course,
      isLocked: false,
      isCompleted: currentItem ? currentItem.isCompleted : false,
      curriculumItems: state.orderedItems,
      progressPercent: state.progressPercent,
      isEligibleForCertificate: state.isEligibleForCertificate,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/lessons — Instructor creates a lesson
lessonRoutes.post('/', protect, requireRole('instructor'), async (req, res, next) => {
  try {
    const {
      courseId,
      moduleId,
      title,
      contentType,
      textContent,
      codeExample,
      videoType,
      videoUrl,
      videoFileId,
      resources,
      durationMinutes,
      isRequired,
      isPreview,
    } = req.body;

    if (!isValidObjectId(courseId) || !isValidObjectId(moduleId)) {
      return res.status(400).json({ message: 'Valid courseId and moduleId are required.', code: 'INVALID_ID' });
    }

    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found.' });
    if (String(course.instructor) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only add lessons to your own courses.' });
    }

    const mod = course.modules.id(moduleId);
    if (!mod) return res.status(404).json({ message: 'Target module not found in this course.' });

    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Lesson title is required.' });
    }

    const existingCount = await Lesson.countDocuments({ course: course._id, moduleId: mod._id });

    const lesson = await Lesson.create({
      course: course._id,
      moduleId: mod._id,
      title: title.trim(),
      order: existingCount + 1,
      contentType: contentType || 'text',
      textContent: textContent || '',
      codeExample: codeExample || { language: 'javascript', code: '', explanation: '' },
      videoType: videoType || 'none',
      videoUrl: videoUrl || '',
      videoFileId: videoFileId || null,
      resources: Array.isArray(resources) ? resources : [],
      durationMinutes: Number(durationMinutes) || 10,
      isRequired: isRequired !== undefined ? Boolean(isRequired) : true,
      isPreview: Boolean(isPreview),
    });

    if (course.status === 'published') {
      const enrollments = await Enrollment.find({ course: course._id }).select('student');
      for (const enr of enrollments) {
        await createNotification({
          recipient: enr.student,
          type: 'content',
          title: `New lesson in ${course.title}`,
          message: `"${lesson.title}" has been added to ${mod.title}.`,
          link: `/student/learn/${course._id}/${lesson._id}`,
        });
      }
    }

    res.status(201).json({ message: 'Lesson created.', lesson });
  } catch (error) {
    next(error);
  }
});

// PUT /api/v1/lessons/:lessonId — Instructor updates a lesson
lessonRoutes.put('/:lessonId', protect, requireRole('instructor'), validateObjectId('lessonId'), async (req, res, next) => {
  try {
    const lesson = await Lesson.findById(req.params.lessonId);
    if (!lesson) return res.status(404).json({ message: 'Lesson not found.' });

    const course = await Course.findById(lesson.course);
    if (!course || String(course.instructor) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only update lessons in your own courses.' });
    }

    if (req.body.moduleId !== undefined) {
      if (!isValidObjectId(req.body.moduleId) || !course.modules.id(req.body.moduleId)) {
        return res.status(400).json({
          message: 'Target moduleId does not exist in this course.',
          code: 'INVALID_MODULE_ID',
        });
      }
    }

    const allowed = [
      'title',
      'moduleId',
      'contentType',
      'textContent',
      'codeExample',
      'videoType',
      'videoUrl',
      'videoFileId',
      'resources',
      'durationMinutes',
      'isRequired',
      'isPreview',
    ];
    for (const key of allowed) {
      if (req.body[key] !== undefined) lesson[key] = req.body[key];
    }

    await lesson.save();
    res.json({ message: 'Lesson updated.', lesson });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/v1/lessons/reorder — Reorder lessons inside a module
lessonRoutes.patch('/reorder', protect, requireRole('instructor'), async (req, res, next) => {
  try {
    const { courseId, orderedLessonIds } = req.body;
    if (!isValidObjectId(courseId)) {
      return res.status(400).json({ message: 'Valid courseId is required.', code: 'INVALID_ID' });
    }

    const course = await Course.findById(courseId);
    if (!course || String(course.instructor) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Unauthorized course access.' });
    }

    if (!Array.isArray(orderedLessonIds)) {
      return res.status(400).json({ message: 'orderedLessonIds array is required.' });
    }

    for (let i = 0; i < orderedLessonIds.length; i += 1) {
      await Lesson.findOneAndUpdate(
        { _id: orderedLessonIds[i], course: course._id },
        { $set: { order: i + 1 } }
      );
    }

    const lessons = await Lesson.find({ course: course._id }).sort({ order: 1 });
    res.json({ message: 'Lessons reordered.', lessons });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/v1/lessons/:lessonId — Instructor deletes a lesson
lessonRoutes.delete('/:lessonId', protect, requireRole('instructor'), validateObjectId('lessonId'), async (req, res, next) => {
  try {
    const lesson = await Lesson.findById(req.params.lessonId);
    if (!lesson) return res.status(404).json({ message: 'Lesson not found.' });

    const course = await Course.findById(lesson.course);
    if (!course || String(course.instructor) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only delete lessons in your own courses.' });
    }

    await lesson.deleteOne();
    res.json({ message: 'Lesson removed.' });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/lessons/:lessonId/complete — Student completes a lesson
lessonRoutes.post('/:lessonId/complete', protect, requireRole('student'), validateObjectId('lessonId'), async (req, res, next) => {
  try {
    const lesson = await Lesson.findById(req.params.lessonId);
    if (!lesson) return res.status(404).json({ message: 'Lesson not found.' });

    const enrollment = await Enrollment.findOne({ student: req.user._id, course: lesson.course });
    if (!enrollment) {
      return res.status(403).json({
        message: 'You must be enrolled in this course to complete lessons.',
        code: 'ENROLLMENT_REQUIRED',
      });
    }

    const state = await buildStudentCurriculumState(lesson.course, req.user._id);
    const currentItem = state.orderedItems.find(
      (i) => i.itemType === 'lesson' && i.id === String(lesson._id)
    );

    if (currentItem && currentItem.isLocked) {
      return res.status(403).json({
        message: 'Complete the required prerequisite before completing this lesson.',
        code: 'LESSON_LOCKED',
        blockedBy: currentItem.blockedBy,
      });
    }

    const alreadyCompleted = (enrollment.completedLessons || []).some(
      (c) => String(c.lesson) === String(lesson._id)
    );

    let streakInfo = null;
    if (!alreadyCompleted) {
      enrollment.completedLessons.push({ lesson: lesson._id, completedAt: new Date() });
      enrollment.lastAccessedLesson = lesson._id;
      enrollment.lastAccessedAt = new Date();
      await enrollment.save();

      streakInfo = await recordLearningActivity(req.user._id, 'lesson');
    }

    const progressResult = await recalculateEnrollmentProgress(req.user._id, lesson.course);
    const newlyUnlockedBadges = await checkAndAwardAchievements(req.user._id);
    const updatedState = await buildStudentCurriculumState(lesson.course, req.user._id);

    res.json({
      message: alreadyCompleted ? 'Lesson was already completed.' : 'Lesson marked as complete.',
      alreadyCompleted,
      progressPercent: progressResult ? progressResult.progressPercent : state.progressPercent,
      justCompletedCourse: progressResult ? progressResult.justCompletedCourse : false,
      isEligibleForCertificate: progressResult ? progressResult.isEligibleForCertificate : false,
      streakInfo,
      newlyUnlockedBadges,
      curriculumItems: updatedState.orderedItems,
    });
  } catch (error) {
    next(error);
  }
});

// ==========================================
// ENROLLMENTS ROUTES (/api/v1/enrollments)
// ==========================================

// POST /api/v1/enrollments — Student enrolls in a published course (free)
enrollmentRoutes.post('/', protect, requireRole('student'), async (req, res, next) => {
  try {
    const { courseId } = req.body;
    if (!isValidObjectId(courseId)) {
      return res.status(400).json({ message: 'Valid courseId is required.', code: 'INVALID_ID' });
    }

    const course = await Course.findById(courseId);
    if (!course || course.status !== 'published') {
      return res.status(404).json({ message: 'Published course not found.' });
    }

    const existing = await Enrollment.findOne({ student: req.user._id, course: course._id });
    if (existing) {
      return res.status(409).json({
        message: 'You are already enrolled in this course.',
        code: 'ALREADY_ENROLLED',
        enrollment: existing,
      });
    }

    const firstLesson = await Lesson.findOne({ course: course._id }).sort({ order: 1, createdAt: 1 });

    const enrollment = await Enrollment.create({
      student: req.user._id,
      course: course._id,
      lastAccessedLesson: firstLesson ? firstLesson._id : null,
      lastAccessedAt: new Date(),
      progressPercent: 0,
      status: 'active',
    });

    await Course.findByIdAndUpdate(course._id, { $inc: { enrollmentCount: 1 } });

    res.status(201).json({
      message: `Enrolled in ${course.title}.`,
      enrollment,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/enrollments/my — Student's My Learning list (uses batched curriculum calculation)
enrollmentRoutes.get('/my', protect, requireRole('student'), async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const query = { student: req.user._id };
    if (status === 'active' || status === 'completed') {
      query.status = status;
    }

    const enrollments = await Enrollment.find(query)
      .populate({
        path: 'course',
        populate: { path: 'instructor', select: 'name avatarUrl' },
      })
      .populate('lastAccessedLesson', 'title contentType durationMinutes')
      .sort({ lastAccessedAt: -1, updatedAt: -1 });

    const validCourseIds = enrollments.filter((e) => e.course).map((e) => e.course._id);
    const statesMap = await buildBatchCurriculumStates(validCourseIds, req.user._id);

    const filtered = [];
    for (const enr of enrollments) {
      if (!enr.course) continue;
      if (search && search.trim()) {
        const s = search.trim().toLowerCase();
        if (
          !enr.course.title.toLowerCase().includes(s) &&
          !enr.course.category.toLowerCase().includes(s)
        ) {
          continue;
        }
      }
      const state = statesMap.get(String(enr.course._id));
      const firstLesson = state?.lessons?.[0] || null;

      filtered.push({
        _id: enr._id,
        course: enr.course,
        status: enr.status,
        progressPercent: state ? state.progressPercent : enr.progressPercent,
        completedRequiredCount: state ? state.completedRequiredCount : 0,
        requiredCount: state ? state.requiredCount : 0,
        completedLessonCount: enr.completedLessons?.length || 0,
        totalLessonCount: state?.lessons?.length || 0,
        lastAccessedLesson: enr.lastAccessedLesson || firstLesson,
        firstLessonId: firstLesson ? firstLesson._id : null,
        lastAccessedAt: enr.lastAccessedAt,
        completedAt: enr.completedAt,
        enrolledAt: enr.createdAt,
        isEligibleForCertificate: state ? state.isEligibleForCertificate : false,
      });
    }

    res.json({ enrollments: filtered });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/enrollments/course/:courseId/learners — Instructor views enrolled learners
enrollmentRoutes.get(
  '/course/:courseId/learners',
  protect,
  requireRole('instructor'),
  validateObjectId('courseId'),
  async (req, res, next) => {
    try {
      const course = await Course.findById(req.params.courseId);
      if (!course) return res.status(404).json({ message: 'Course not found.' });
      if (String(course.instructor) !== String(req.user._id)) {
        return res.status(403).json({ message: 'You can only view learners in your own courses.' });
      }

      const enrollments = await Enrollment.find({ course: course._id })
        .populate('student', 'name email avatarUrl currentStreak')
        .sort({ updatedAt: -1 });

      const [submissions, attempts] = await Promise.all([
        PracticeSubmission.find({ course: course._id }).populate('activity', 'title'),
        QuizAttempt.find({ course: course._id, status: { $ne: 'in_progress' } }).populate('quiz', 'title'),
      ]);

      const learners = enrollments.map((enr) => {
        const sid = String(enr.student?._id);
        const learnerSubs = submissions.filter((s) => String(s.student) === sid);
        const learnerAttempts = attempts.filter((a) => String(a.student) === sid);
        const avgQuiz =
          learnerAttempts.length > 0
            ? Math.round(
                learnerAttempts.reduce((sum, a) => sum + (a.percentage || 0), 0) /
                  learnerAttempts.length
              )
            : null;

        return {
          _id: enr._id,
          student: enr.student,
          progressPercent: enr.progressPercent,
          status: enr.status,
          completedLessonsCount: enr.completedLessons?.length || 0,
          practiceSubmissionsCount: learnerSubs.length,
          quizAttemptsCount: learnerAttempts.length,
          averageQuizScore: avgQuiz,
          lastAccessedAt: enr.lastAccessedAt,
          enrolledAt: enr.createdAt,
          completedAt: enr.completedAt,
          recentFeedback: learnerSubs
            .filter((s) => s.feedback)
            .slice(0, 3)
            .map((s) => ({
              activityTitle: s.activity?.title || 'Practice Activity',
              status: s.status,
              feedback: s.feedback,
              reviewedAt: s.reviewedAt,
            })),
        };
      });

      res.json({ course: { _id: course._id, title: course.title }, learners });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = { lessonRoutes, enrollmentRoutes };

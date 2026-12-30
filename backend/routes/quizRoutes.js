const express = require('express');
const { Course } = require('../models/Course');
const { Enrollment } = require('../models/Learning');
const { Quiz, QuizAttempt } = require('../models/Assessment');
const { protect, requireRole, validateObjectId, isValidObjectId } = require('../middleware/auth');
const {
  buildStudentCurriculumState,
  buildBatchCurriculumStates,
  recalculateEnrollmentProgress,
  recordLearningActivity,
  checkAndAwardAchievements,
} = require('../utils/learningProgress');
const { createNotification } = require('../utils/helpers');

const quizRoutes = express.Router();
const attemptRoutes = express.Router();

function stripAnswersForStudent(quiz) {
  const obj = quiz.toObject();
  obj.questions = (obj.questions || []).map((q) => ({
    _id: q._id,
    questionText: q.questionText,
    questionType: q.questionType,
    options: q.options,
    marks: q.marks,
  }));
  return obj;
}

function gradeAttempt(quiz, submittedAnswers = []) {
  const answerMap = new Map(
    submittedAnswers.map((a) => [String(a.questionId), a.selectedOptionIndex])
  );

  let obtainedMarks = 0;
  let maxMarks = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  const cleanedAnswers = [];

  for (const q of quiz.questions) {
    const marks = q.marks || 1;
    maxMarks += marks;
    const selected = answerMap.has(String(q._id)) ? answerMap.get(String(q._id)) : null;

    if (selected === null || selected === undefined || selected === -1) {
      unansweredCount += 1;
      cleanedAnswers.push({ questionId: q._id, selectedOptionIndex: null });
    } else if (Number(selected) === q.correctOptionIndex) {
      obtainedMarks += marks;
      correctCount += 1;
      cleanedAnswers.push({ questionId: q._id, selectedOptionIndex: Number(selected) });
    } else {
      incorrectCount += 1;
      cleanedAnswers.push({ questionId: q._id, selectedOptionIndex: Number(selected) });
    }
  }

  const percentage = maxMarks > 0 ? Math.round((obtainedMarks / maxMarks) * 100) : 0;
  const passed = percentage >= quiz.passingPercentage;

  return {
    cleanedAnswers,
    obtainedMarks,
    maxMarks,
    percentage,
    passed,
    correctCount,
    incorrectCount,
    unansweredCount,
  };
}

// ==========================================
// QUIZZES & ASSESSMENTS (/api/v1/quizzes)
// ==========================================

// GET /api/v1/quizzes — List quizzes (answers never leaked to students)
quizRoutes.get('/', protect, async (req, res, next) => {
  try {
    const { courseId } = req.query;

    if (req.user.role === 'instructor') {
      const ownCourses = await Course.find({ instructor: req.user._id }).select('_id');
      const ownIds = ownCourses.map((c) => c._id);
      const filter = { course: courseId ? courseId : { $in: ownIds } };
      if (courseId && !ownIds.some((id) => String(id) === String(courseId))) {
        return res.status(403).json({ message: 'You can only view quizzes in your own courses.' });
      }
      const quizzes = await Quiz.find(filter)
        .populate('course', 'title artworkTheme')
        .sort({ createdAt: -1 });
      return res.json({ quizzes });
    }

    if (req.user.role === 'student') {
      const enrollments = await Enrollment.find({ student: req.user._id }).select('course');
      const enrolledIds = enrollments.map((e) => e.course);

      const filter = { course: { $in: enrolledIds }, isAvailable: true };
      if (courseId) {
        if (!enrolledIds.some((id) => String(id) === String(courseId))) {
          return res.status(403).json({ message: 'You are not enrolled in that course.' });
        }
        filter.course = courseId;
      }

      const [quizzes, attempts] = await Promise.all([
        Quiz.find(filter).populate('course', 'title artworkTheme').sort({ order: 1, createdAt: -1 }),
        QuizAttempt.find({ student: req.user._id }).sort({ attemptNumber: -1 }),
      ]);

      const uniqueCourseIds = [...new Set(quizzes.map((q) => String(q.course?._id)).filter(Boolean))];
      const statesMap = await buildBatchCurriculumStates(uniqueCourseIds, req.user._id);
      const lockMap = new Map();
      for (const state of statesMap.values()) {
        for (const item of state.orderedItems || []) {
          if (item.itemType === 'quiz') {
            lockMap.set(item.id, { isLocked: item.isLocked, blockedBy: item.blockedBy });
          }
        }
      }

      const enriched = quizzes.map((q) => {
        const qAttempts = attempts.filter((a) => String(a.quiz) === String(q._id));
        const gradedAttempts = qAttempts.filter((a) => a.status !== 'in_progress');
        const bestScore =
          gradedAttempts.length > 0
            ? Math.max(...gradedAttempts.map((a) => a.percentage))
            : null;
        const passed = qAttempts.some((a) => a.passed);
        const lockInfo = lockMap.get(String(q._id)) || { isLocked: false, blockedBy: null };

        return {
          _id: q._id,
          title: q.title,
          description: q.description,
          quizType: q.quizType,
          course: q.course,
          durationMinutes: q.durationMinutes,
          passingPercentage: q.passingPercentage,
          maxAttempts: q.maxAttempts,
          isRequired: q.isRequired,
          questionCount: q.questions?.length || 0,
          totalMarks: (q.questions || []).reduce((sum, item) => sum + (item.marks || 1), 0),
          attemptsUsed: qAttempts.length,
          bestScore,
          passed,
          isLocked: lockInfo.isLocked,
          blockedBy: lockInfo.blockedBy,
        };
      });

      return res.json({ quizzes: enriched });
    }

    const quizzes = await Quiz.find({}).populate('course', 'title').sort({ createdAt: -1 });
    res.json({ quizzes });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/quizzes/:quizId — Quiz details (answers hidden for students)
quizRoutes.get('/:quizId', protect, validateObjectId('quizId'), async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId).populate('course', 'title instructor');
    if (!quiz) return res.status(404).json({ message: 'Assessment not found.' });

    const isOwner = String(quiz.course.instructor) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (isOwner || isAdmin) {
      return res.json({ quiz, attempts: [] });
    }

    if (!quiz.isAvailable) {
      return res.status(403).json({
        message: 'This assessment is currently unavailable.',
        code: 'ASSESSMENT_UNAVAILABLE',
      });
    }

    const enrollment = await Enrollment.findOne({
      student: req.user._id,
      course: quiz.course._id,
    });
    if (!enrollment) {
      return res.status(403).json({
        message: 'Please enroll in this course before accessing this assessment.',
        code: 'ENROLLMENT_REQUIRED',
      });
    }

    const state = await buildStudentCurriculumState(quiz.course._id, req.user._id);
    const item = state?.orderedItems?.find(
      (i) => i.itemType === 'quiz' && i.id === String(quiz._id)
    );
    if (item && item.isLocked) {
      return res.status(403).json({
        message: 'Complete the required prerequisite before taking this assessment.',
        code: 'LESSON_LOCKED',
        blockedBy: item.blockedBy,
      });
    }

    const attempts = await QuizAttempt.find({
      quiz: quiz._id,
      student: req.user._id,
    }).sort({ attemptNumber: -1 });

    const safeQuiz = stripAnswersForStudent(quiz);
    safeQuiz.totalMarks = (quiz.questions || []).reduce((sum, q) => sum + (q.marks || 1), 0);
    safeQuiz.questionCount = quiz.questions?.length || 0;
    delete safeQuiz.questions;

    res.json({
      quiz: safeQuiz,
      attempts,
      attemptsUsed: attempts.length,
      attemptsRemaining: Math.max(0, quiz.maxAttempts - attempts.length),
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/quizzes — Instructor creates a quiz
quizRoutes.post('/', protect, requireRole('instructor'), async (req, res, next) => {
  try {
    const {
      courseId,
      moduleId,
      lessonId,
      title,
      description,
      instructions,
      quizType,
      durationMinutes,
      passingPercentage,
      maxAttempts,
      isRequired,
      isAvailable,
      questions,
    } = req.body;

    if (!isValidObjectId(courseId)) {
      return res.status(400).json({ message: 'Valid courseId is required.', code: 'INVALID_ID' });
    }

    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found.' });
    if (String(course.instructor) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only create assessments in your own courses.' });
    }
    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Assessment title is required.' });
    }
    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ message: 'Add at least one question to the assessment.' });
    }

    const count = await Quiz.countDocuments({ course: course._id });

    const quiz = await Quiz.create({
      course: course._id,
      moduleId: moduleId || null,
      lessonId: lessonId || null,
      instructor: req.user._id,
      title: title.trim(),
      description: (description || '').trim(),
      instructions: (instructions || '').trim() || undefined,
      quizType: quizType || 'module_quiz',
      durationMinutes: Number(durationMinutes) || 15,
      passingPercentage: Number(passingPercentage) || 70,
      maxAttempts: Number(maxAttempts) || 3,
      isRequired: isRequired !== undefined ? Boolean(isRequired) : true,
      isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : true,
      order: count + 1,
      questions,
    });

    if (course.status === 'published' && quiz.isAvailable) {
      const enrollments = await Enrollment.find({ course: course._id }).select('student');
      for (const enr of enrollments) {
        await createNotification({
          recipient: enr.student,
          type: 'assessment',
          title: `New assessment in ${course.title}`,
          message: `"${quiz.title}" is now available.`,
          link: `/student/assessments/${quiz._id}`,
        });
      }
    }

    res.status(201).json({ message: 'Assessment created.', quiz });
  } catch (error) {
    next(error);
  }
});

// PUT /api/v1/quizzes/:quizId — Instructor updates a quiz
quizRoutes.put('/:quizId', protect, requireRole('instructor'), validateObjectId('quizId'), async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) return res.status(404).json({ message: 'Assessment not found.' });
    if (String(quiz.instructor) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only update your own assessments.' });
    }

    if (req.body.questions !== undefined && (!Array.isArray(req.body.questions) || req.body.questions.length === 0)) {
      return res.status(400).json({ message: 'Assessment must include at least one question.' });
    }

    const allowed = [
      'title',
      'description',
      'instructions',
      'moduleId',
      'lessonId',
      'quizType',
      'durationMinutes',
      'passingPercentage',
      'maxAttempts',
      'isRequired',
      'isAvailable',
      'questions',
    ];
    for (const key of allowed) {
      if (req.body[key] !== undefined) quiz[key] = req.body[key];
    }

    await quiz.save();
    res.json({ message: 'Assessment updated.', quiz });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/v1/quizzes/:quizId — Instructor deletes a quiz
quizRoutes.delete('/:quizId', protect, requireRole('instructor'), validateObjectId('quizId'), async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) return res.status(404).json({ message: 'Assessment not found.' });
    if (String(quiz.instructor) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only delete your own assessments.' });
    }

    await QuizAttempt.deleteMany({ quiz: quiz._id });
    await quiz.deleteOne();
    res.json({ message: 'Assessment deleted.' });
  } catch (error) {
    next(error);
  }
});

// ==========================================
// SERVER-TIMED QUIZ ATTEMPTS (/api/v1/attempts)
// ==========================================

// POST /api/v1/attempts/start — Student starts or resumes active attempt
attemptRoutes.post('/start', protect, requireRole('student'), async (req, res, next) => {
  try {
    const { quizId } = req.body;
    if (!isValidObjectId(quizId)) {
      return res.status(400).json({ message: 'Valid quizId is required.', code: 'INVALID_ID' });
    }

    const quiz = await Quiz.findById(quizId).populate('course', 'title');
    if (!quiz) return res.status(404).json({ message: 'Assessment not found.' });
    if (!quiz.isAvailable || !quiz.questions || quiz.questions.length === 0) {
      return res.status(403).json({
        message: 'This assessment is currently unavailable.',
        code: 'ASSESSMENT_UNAVAILABLE',
      });
    }

    const enrollment = await Enrollment.findOne({ student: req.user._id, course: quiz.course._id });
    if (!enrollment) {
      return res.status(403).json({
        message: 'Please enroll in this course before starting this assessment.',
        code: 'ENROLLMENT_REQUIRED',
      });
    }

    const state = await buildStudentCurriculumState(quiz.course._id, req.user._id);
    const item = state?.orderedItems?.find(
      (i) => i.itemType === 'quiz' && i.id === String(quiz._id)
    );
    if (item && item.isLocked) {
      return res.status(403).json({
        message: 'Complete the required prerequisite before starting this assessment.',
        code: 'LESSON_LOCKED',
        blockedBy: item.blockedBy,
      });
    }

    const existingAttempts = await QuizAttempt.find({
      quiz: quiz._id,
      student: req.user._id,
    }).sort({ attemptNumber: 1 });

    const safeQuestions = quiz.questions.map((q) => ({
      _id: q._id,
      questionText: q.questionText,
      questionType: q.questionType,
      options: q.options,
      marks: q.marks,
    }));

    const active = existingAttempts.find((a) => a.status === 'in_progress');
    if (active) {
      if (Date.now() <= active.expiresAt.getTime()) {
        return res.json({
          attempt: {
            _id: active._id,
            attemptNumber: active.attemptNumber,
            startedAt: active.startedAt,
            expiresAt: active.expiresAt,
            serverNow: new Date(),
            answers: active.answers,
          },
          quiz: {
            _id: quiz._id,
            title: quiz.title,
            course: quiz.course,
            durationMinutes: quiz.durationMinutes,
            passingPercentage: quiz.passingPercentage,
            questions: safeQuestions,
          },
        });
      }
      // Finalize expired attempt on backend before enforcing maxAttempts
      const graded = gradeAttempt(quiz, active.answers);
      active.status = 'expired';
      active.submittedAt = active.expiresAt;
      active.answers = graded.cleanedAnswers;
      active.obtainedMarks = graded.obtainedMarks;
      active.maxMarks = graded.maxMarks;
      active.percentage = graded.percentage;
      active.passed = graded.passed;
      active.correctCount = graded.correctCount;
      active.incorrectCount = graded.incorrectCount;
      active.unansweredCount = graded.unansweredCount;
      await active.save();
    }

    if (existingAttempts.length >= quiz.maxAttempts) {
      return res.status(403).json({
        message: `You have reached the maximum of ${quiz.maxAttempts} attempts for this assessment.`,
        code: 'ATTEMPT_LIMIT_REACHED',
      });
    }

    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + quiz.durationMinutes * 60 * 1000);

    const attempt = await QuizAttempt.create({
      quiz: quiz._id,
      course: quiz.course._id,
      student: req.user._id,
      attemptNumber: existingAttempts.length + 1,
      startedAt,
      expiresAt,
      status: 'in_progress',
      maxMarks: quiz.questions.reduce((sum, q) => sum + (q.marks || 1), 0),
    });

    res.status(201).json({
      attempt: {
        _id: attempt._id,
        attemptNumber: attempt.attemptNumber,
        startedAt: attempt.startedAt,
        expiresAt: attempt.expiresAt,
        serverNow: new Date(),
        answers: [],
      },
      quiz: {
        _id: quiz._id,
        title: quiz.title,
        course: quiz.course,
        durationMinutes: quiz.durationMinutes,
        passingPercentage: quiz.passingPercentage,
        questions: safeQuestions,
      },
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/attempts/:attemptId/submit — Backend grades & prevents duplicate submission
attemptRoutes.post('/:attemptId/submit', protect, requireRole('student'), validateObjectId('attemptId'), async (req, res, next) => {
  try {
    const attempt = await QuizAttempt.findById(req.params.attemptId);
    if (!attempt) return res.status(404).json({ message: 'Assessment attempt not found.' });
    if (String(attempt.student) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Unauthorized attempt access.' });
    }
    if (attempt.status !== 'in_progress') {
      return res.status(409).json({
        message: 'This assessment attempt has already been submitted.',
        code: 'ALREADY_SUBMITTED',
      });
    }

    const quiz = await Quiz.findById(attempt.quiz);
    if (!quiz) return res.status(404).json({ message: 'Assessment not found.' });

    const now = Date.now();
    const isExpired = now > attempt.expiresAt.getTime() + 5000;

    const submittedAnswers = Array.isArray(req.body.answers) ? req.body.answers : attempt.answers;
    const graded = gradeAttempt(quiz, submittedAnswers);

    attempt.status = isExpired ? 'expired' : 'submitted';
    attempt.submittedAt = new Date();
    attempt.answers = graded.cleanedAnswers;
    attempt.obtainedMarks = graded.obtainedMarks;
    attempt.maxMarks = graded.maxMarks;
    attempt.percentage = graded.percentage;
    attempt.passed = graded.passed;
    attempt.correctCount = graded.correctCount;
    attempt.incorrectCount = graded.incorrectCount;
    attempt.unansweredCount = graded.unansweredCount;
    await attempt.save();

    await recordLearningActivity(req.user._id, 'quiz');
    const progressResult = await recalculateEnrollmentProgress(req.user._id, quiz.course);
    const newlyUnlockedBadges = await checkAndAwardAchievements(req.user._id);

    const reviewQuestions = quiz.questions.map((q) => {
      const userAns = graded.cleanedAnswers.find((a) => String(a.questionId) === String(q._id));
      return {
        _id: q._id,
        questionText: q.questionText,
        questionType: q.questionType,
        options: q.options,
        correctOptionIndex: q.correctOptionIndex,
        selectedOptionIndex: userAns ? userAns.selectedOptionIndex : null,
        isCorrect: userAns ? userAns.selectedOptionIndex === q.correctOptionIndex : false,
        marks: q.marks,
        explanation: q.explanation,
      };
    });

    res.json({
      message: isExpired
        ? 'Time expired — your assessment was automatically submitted.'
        : 'Assessment submitted and graded.',
      attempt,
      reviewQuestions,
      progressPercent: progressResult?.progressPercent ?? 0,
      newlyUnlockedBadges,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/attempts/:attemptId/result — Review a completed attempt
attemptRoutes.get('/:attemptId/result', protect, requireRole('student'), validateObjectId('attemptId'), async (req, res, next) => {
  try {
    const attempt = await QuizAttempt.findById(req.params.attemptId);
    if (!attempt) return res.status(404).json({ message: 'Attempt not found.' });
    if (String(attempt.student) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Unauthorized access to attempt results.' });
    }
    if (attempt.status === 'in_progress') {
      return res.status(403).json({
        message: 'Results are available only after submitting the assessment.',
      });
    }

    const quiz = await Quiz.findById(attempt.quiz).populate('course', 'title');
    if (!quiz) return res.status(404).json({ message: 'Assessment not found.' });

    const reviewQuestions = quiz.questions.map((q) => {
      const userAns = (attempt.answers || []).find((a) => String(a.questionId) === String(q._id));
      return {
        _id: q._id,
        questionText: q.questionText,
        questionType: q.questionType,
        options: q.options,
        correctOptionIndex: q.correctOptionIndex,
        selectedOptionIndex: userAns ? userAns.selectedOptionIndex : null,
        isCorrect: userAns ? userAns.selectedOptionIndex === q.correctOptionIndex : false,
        marks: q.marks,
        explanation: q.explanation,
      };
    });

    res.json({
      attempt,
      quiz: {
        _id: quiz._id,
        title: quiz.title,
        course: quiz.course,
        passingPercentage: quiz.passingPercentage,
        maxAttempts: quiz.maxAttempts,
      },
      reviewQuestions,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = { quizRoutes, attemptRoutes };

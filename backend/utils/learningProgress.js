const BADGE_DEFINITIONS = require('../config/badges');
const User = require('../models/User');
const { Course } = require('../models/Course');
const { Lesson, Enrollment } = require('../models/Learning');
const { PracticeActivity, PracticeSubmission, Quiz, QuizAttempt } = require('../models/Assessment');
const { Discussion, DailyActivity } = require('../models/Engagement');
const { Certificate } = require('../models/Platform');
const {
  getDateStringInTimezone,
  getPreviousDateString,
  createNotification,
} = require('./helpers');

/**
 * Shared pure assembler that computes ordered items, lock states, progress %,
 * and certificate eligibility for one course from pre-fetched Mongoose documents.
 */
function assembleCourseState(
  course,
  lessons,
  activities,
  quizzes,
  enrollment,
  approvedActivitySet,
  passedQuizSet
) {
  const completedLessonSet = new Set(
    (enrollment?.completedLessons || []).map((c) => String(c.lesson))
  );

  const sortedModules = [...(course.modules || [])].sort((a, b) => a.order - b.order);
  const orderedItems = [];

  for (const mod of sortedModules) {
    const modId = String(mod._id);
    const modLessons = lessons.filter((l) => String(l.moduleId) === modId);

    for (const lesson of modLessons) {
      orderedItems.push({
        itemType: 'lesson',
        id: String(lesson._id),
        title: lesson.title,
        moduleId: modId,
        moduleTitle: mod.title,
        isRequired: lesson.isRequired !== false,
        isCompleted: completedLessonSet.has(String(lesson._id)),
      });

      const lessonActivities = activities.filter(
        (a) => a.lessonId && String(a.lessonId) === String(lesson._id)
      );
      for (const act of lessonActivities) {
        orderedItems.push({
          itemType: 'practice',
          id: String(act._id),
          title: act.title,
          moduleId: modId,
          moduleTitle: mod.title,
          isRequired: act.isRequired !== false,
          isCompleted: approvedActivitySet.has(String(act._id)),
        });
      }

      const lessonQuizzes = quizzes.filter(
        (q) => q.lessonId && String(q.lessonId) === String(lesson._id)
      );
      for (const qz of lessonQuizzes) {
        orderedItems.push({
          itemType: 'quiz',
          id: String(qz._id),
          title: qz.title,
          moduleId: modId,
          moduleTitle: mod.title,
          isRequired: qz.isRequired !== false,
          isCompleted: passedQuizSet.has(String(qz._id)),
        });
      }
    }

    const modActivities = activities.filter(
      (a) => !a.lessonId && a.moduleId && String(a.moduleId) === modId
    );
    for (const act of modActivities) {
      orderedItems.push({
        itemType: 'practice',
        id: String(act._id),
        title: act.title,
        moduleId: modId,
        moduleTitle: mod.title,
        isRequired: act.isRequired !== false,
        isCompleted: approvedActivitySet.has(String(act._id)),
      });
    }

    const modQuizzes = quizzes.filter(
      (q) => !q.lessonId && q.moduleId && String(q.moduleId) === modId
    );
    for (const qz of modQuizzes) {
      orderedItems.push({
        itemType: 'quiz',
        id: String(qz._id),
        title: qz.title,
        moduleId: modId,
        moduleTitle: mod.title,
        isRequired: qz.isRequired !== false,
        isCompleted: passedQuizSet.has(String(qz._id)),
      });
    }
  }

  const looseActivities = activities.filter((a) => !a.moduleId && !a.lessonId);
  for (const act of looseActivities) {
    orderedItems.push({
      itemType: 'practice',
      id: String(act._id),
      title: act.title,
      moduleId: null,
      moduleTitle: 'Course Capstone',
      isRequired: act.isRequired !== false,
      isCompleted: approvedActivitySet.has(String(act._id)),
    });
  }

  const looseQuizzes = quizzes.filter((q) => !q.moduleId && !q.lessonId);
  for (const qz of looseQuizzes) {
    orderedItems.push({
      itemType: 'quiz',
      id: String(qz._id),
      title: qz.title,
      moduleId: null,
      moduleTitle: 'Final Assessment',
      isRequired:
        qz.isRequired !== false || (course.requireFinalQuiz && qz.quizType === 'final_assessment'),
      isCompleted: passedQuizSet.has(String(qz._id)),
    });
  }

  // Sequential unlock determination
  let firstIncompleteRequired = null;
  for (const item of orderedItems) {
    if (course.requireSequential && firstIncompleteRequired && !item.isCompleted) {
      item.isLocked = true;
      item.blockedBy = {
        itemType: firstIncompleteRequired.itemType,
        id: firstIncompleteRequired.id,
        title: firstIncompleteRequired.title,
      };
    } else {
      item.isLocked = false;
      item.blockedBy = null;
    }

    if (item.isRequired && !item.isCompleted && !firstIncompleteRequired) {
      firstIncompleteRequired = item;
    }
  }

  const requiredItems = orderedItems.filter((i) => i.isRequired);
  const completedRequiredCount = requiredItems.filter((i) => i.isCompleted).length;
  const totalRequiredCount = requiredItems.length;

  const progressPercent =
    totalRequiredCount > 0 ? Math.round((completedRequiredCount / totalRequiredCount) * 100) : 0;

  const isEligibleForCertificate =
    totalRequiredCount > 0 && completedRequiredCount === totalRequiredCount;

  return {
    course,
    orderedItems,
    requiredCount: totalRequiredCount,
    completedRequiredCount,
    progressPercent,
    isEligibleForCertificate,
    lessons,
    activities,
    quizzes,
    enrollment,
  };
}

/**
 * Builds curriculum lock state and progress for a single course.
 */
async function buildStudentCurriculumState(courseId, studentId) {
  const course = await Course.findById(courseId);
  if (!course) return null;

  const [lessons, activities, quizzes, enrollment] = await Promise.all([
    Lesson.find({ course: courseId }).sort({ order: 1, createdAt: 1 }),
    PracticeActivity.find({ course: courseId }).sort({ order: 1, createdAt: 1 }),
    Quiz.find({ course: courseId, isAvailable: true }).sort({ order: 1, createdAt: 1 }),
    studentId ? Enrollment.findOne({ course: courseId, student: studentId }) : null,
  ]);

  let approvedActivitySet = new Set();
  let passedQuizSet = new Set();

  if (studentId) {
    const [approvedSubs, passedAttempts] = await Promise.all([
      PracticeSubmission.find({ course: courseId, student: studentId, status: 'completed' }).select('activity'),
      QuizAttempt.find({ course: courseId, student: studentId, passed: true }).select('quiz'),
    ]);

    approvedActivitySet = new Set(approvedSubs.map((s) => String(s.activity)));
    passedQuizSet = new Set(passedAttempts.map((a) => String(a.quiz)));
  }

  return assembleCourseState(
    course,
    lessons,
    activities,
    quizzes,
    enrollment,
    approvedActivitySet,
    passedQuizSet
  );
}

/**
 * Batch-loads curriculum states for multiple enrolled courses in constant query count (avoids N+1 loops).
 * Returns a Map keyed by string courseId.
 */
async function buildBatchCurriculumStates(courseIds, studentId) {
  const result = new Map();
  const uniqueIds = [...new Set((courseIds || []).map((id) => String(id)).filter(Boolean))];
  if (uniqueIds.length === 0) return result;

  const [courses, lessons, activities, quizzes, enrollments, approvedSubs, passedAttempts] =
    await Promise.all([
      Course.find({ _id: { $in: uniqueIds } }),
      Lesson.find({ course: { $in: uniqueIds } }).sort({ order: 1, createdAt: 1 }),
      PracticeActivity.find({ course: { $in: uniqueIds } }).sort({ order: 1, createdAt: 1 }),
      Quiz.find({ course: { $in: uniqueIds }, isAvailable: true }).sort({ order: 1, createdAt: 1 }),
      studentId ? Enrollment.find({ course: { $in: uniqueIds }, student: studentId }) : [],
      studentId
        ? PracticeSubmission.find({
            course: { $in: uniqueIds },
            student: studentId,
            status: 'completed',
          }).select('course activity')
        : [],
      studentId
        ? QuizAttempt.find({ course: { $in: uniqueIds }, student: studentId, passed: true }).select(
            'course quiz'
          )
        : [],
    ]);

  const approvedActivitySet = new Set(approvedSubs.map((s) => String(s.activity)));
  const passedQuizSet = new Set(passedAttempts.map((a) => String(a.quiz)));
  const enrollmentMap = new Map(enrollments.map((e) => [String(e.course), e]));

  for (const course of courses) {
    const cid = String(course._id);
    const cLessons = lessons.filter((l) => String(l.course) === cid);
    const cActivities = activities.filter((a) => String(a.course) === cid);
    const cQuizzes = quizzes.filter((q) => String(q.course) === cid);

    result.set(
      cid,
      assembleCourseState(
        course,
        cLessons,
        cActivities,
        cQuizzes,
        enrollmentMap.get(cid) || null,
        approvedActivitySet,
        passedQuizSet
      )
    );
  }

  return result;
}

/**
 * Recalculates and persists course progress on the student's Enrollment document.
 */
async function recalculateEnrollmentProgress(studentId, courseId) {
  const state = await buildStudentCurriculumState(courseId, studentId);
  if (!state || !state.enrollment) return null;

  const enrollment = state.enrollment;
  enrollment.progressPercent = state.progressPercent;

  let justCompletedCourse = false;
  if (state.isEligibleForCertificate && enrollment.status !== 'completed') {
    enrollment.status = 'completed';
    enrollment.completedAt = new Date();
    justCompletedCourse = true;
  } else if (!state.isEligibleForCertificate && enrollment.status === 'completed') {
    enrollment.status = 'active';
    enrollment.completedAt = null;
  }

  await enrollment.save();

  if (justCompletedCourse) {
    await createNotification({
      recipient: studentId,
      type: 'certificate',
      title: `Course completed: ${state.course.title}`,
      message: 'You have completed all required learning items and are now eligible to generate your certificate.',
      link: '/student/certificates',
    });
  }

  return {
    enrollment,
    justCompletedCourse,
    progressPercent: state.progressPercent,
    isEligibleForCertificate: state.isEligibleForCertificate,
  };
}

/**
 * Records a genuine learning activity for today in the user's timezone and updates streaks.
 */
async function recordLearningActivity(userId, actionType) {
  const user = await User.findById(userId);
  if (!user) return null;

  const todayStr = getDateStringInTimezone(new Date(), user.timezone || 'Asia/Kolkata');
  const yesterdayStr = getPreviousDateString(todayStr);

  const incFields = { totalActions: 1 };
  if (actionType === 'lesson') incFields.lessonsCompleted = 1;
  if (actionType === 'quiz') incFields.quizzesCompleted = 1;
  if (actionType === 'practice') incFields.practicesSubmitted = 1;

  await DailyActivity.findOneAndUpdate(
    { user: userId, dateStr: todayStr },
    { $inc: incFields },
    { upsert: true, new: true }
  );

  if (user.lastActivityDate !== todayStr) {
    if (user.lastActivityDate === yesterdayStr) {
      user.currentStreak = (user.currentStreak || 0) + 1;
    } else {
      user.currentStreak = 1;
    }
    if (user.currentStreak > (user.longestStreak || 0)) {
      user.longestStreak = user.currentStreak;
    }
    user.lastActivityDate = todayStr;
    await user.save();
  }

  return {
    todayStr,
    currentStreak: user.currentStreak,
    longestStreak: user.longestStreak,
  };
}

/**
 * Computes real metrics for a user across MongoDB collections.
 */
async function computeUserAchievementMetrics(userId) {
  const user = await User.findById(userId);
  if (!user) return null;

  const [
    enrollments,
    passedQuizIds,
    perfectAttemptCount,
    approvedPracticeIds,
    discussionsWithAccepted,
    certificatesCount,
  ] = await Promise.all([
    Enrollment.find({ student: userId }).select('completedLessons status'),
    QuizAttempt.distinct('quiz', { student: userId, passed: true }),
    QuizAttempt.countDocuments({ student: userId, percentage: 100 }),
    PracticeSubmission.distinct('activity', { student: userId, status: 'completed' }),
    Discussion.find({ 'replies.author': userId, 'replies.isAccepted': true }).select('replies'),
    Certificate.countDocuments({ student: userId }),
  ]);

  const distinctLessonIds = new Set();
  let coursesCompleted = 0;
  for (const enr of enrollments) {
    if (enr.status === 'completed') coursesCompleted += 1;
    for (const item of enr.completedLessons || []) {
      distinctLessonIds.add(String(item.lesson));
    }
  }

  let acceptedAnswers = 0;
  for (const disc of discussionsWithAccepted) {
    const hasAccepted = (disc.replies || []).some(
      (r) => String(r.author) === String(userId) && r.isAccepted
    );
    if (hasAccepted) acceptedAnswers += 1;
  }

  return {
    lessonsCompleted: distinctLessonIds.size,
    perfectQuizzes: perfectAttemptCount,
    passedQuizzes: passedQuizIds.length,
    longestStreak: Math.max(user.longestStreak || 0, user.currentStreak || 0),
    coursesCompleted,
    approvedPractices: approvedPracticeIds.length,
    acceptedAnswers,
    certificatesEarned: certificatesCount,
  };
}

/**
 * Evaluates all 16 official achievements and persists newly unlocked ones without duplicates.
 */
async function checkAndAwardAchievements(userId) {
  const user = await User.findById(userId);
  if (!user) return [];

  const metrics = await computeUserAchievementMetrics(userId);
  if (!metrics) return [];

  const alreadyEarnedCodes = new Set((user.earnedAchievements || []).map((a) => a.code));
  const newlyUnlocked = [];

  for (const badge of BADGE_DEFINITIONS) {
    if (alreadyEarnedCodes.has(badge.code)) continue;
    const currentVal = metrics[badge.metric] || 0;
    if (currentVal >= badge.target) {
      const earnedEntry = {
        code: badge.code,
        title: badge.title,
        category: badge.category,
        rarity: badge.rarity,
        description: badge.description,
        earnedAt: new Date(),
      };
      user.earnedAchievements.push(earnedEntry);
      newlyUnlocked.push(earnedEntry);
      alreadyEarnedCodes.add(badge.code);
    }
  }

  if (newlyUnlocked.length > 0) {
    await user.save();
    for (const badge of newlyUnlocked) {
      await createNotification({
        recipient: userId,
        type: 'achievement',
        title: `Achievement Unlocked: ${badge.title}`,
        message: badge.description,
        link: '/student/achievements',
      });
    }
  }

  return newlyUnlocked;
}

module.exports = {
  buildStudentCurriculumState,
  buildBatchCurriculumStates,
  recalculateEnrollmentProgress,
  recordLearningActivity,
  computeUserAchievementMetrics,
  checkAndAwardAchievements,
};

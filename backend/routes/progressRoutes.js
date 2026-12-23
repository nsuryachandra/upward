const express = require('express');
const { Course } = require('../models/Course');
const { Enrollment, Note } = require('../models/Learning');
const { PracticeActivity, PracticeSubmission, Quiz, QuizAttempt } = require('../models/Assessment');
const { Discussion, DailyActivity } = require('../models/Engagement');
const { Announcement } = require('../models/Communication');
const { Certificate } = require('../models/Platform');
const { protect, requireRole } = require('../middleware/auth');
const { buildBatchCurriculumStates } = require('../utils/learningProgress');
const { getDateStringInTimezone, getPreviousDateString } = require('../utils/helpers');

const progressRoutes = express.Router();
const activityRoutes = express.Router();

// ==========================================
// PROGRESS & DASHBOARDS (/api/v1/progress)
// ==========================================

// GET /api/v1/progress/student-dashboard — Consolidated real Student Dashboard
progressRoutes.get('/student-dashboard', protect, requireRole('student'), async (req, res, next) => {
  try {
    const userId = req.user._id;
    const enrollments = await Enrollment.find({ student: userId })
      .populate({
        path: 'course',
        populate: { path: 'instructor', select: 'name avatarUrl' },
      })
      .populate('lastAccessedLesson', 'title durationMinutes contentType')
      .sort({ lastAccessedAt: -1 });

    const enrolledCourseIds = enrollments.filter((e) => e.course).map((e) => e.course._id);
    const statesMap = await buildBatchCurriculumStates(enrolledCourseIds, userId);

    const activeEnrollments = [];
    const enrolledCategories = new Set();

    for (const enr of enrollments) {
      if (!enr.course) continue;
      enrolledCategories.add(enr.course.category);
      const state = statesMap.get(String(enr.course._id));
      const firstLesson = state?.lessons?.[0] || null;
      activeEnrollments.push({
        _id: enr._id,
        course: enr.course,
        status: enr.status,
        progressPercent: state ? state.progressPercent : enr.progressPercent,
        completedRequiredCount: state ? state.completedRequiredCount : 0,
        requiredCount: state ? state.requiredCount : 0,
        lastAccessedLesson: enr.lastAccessedLesson || firstLesson,
        firstLessonId: firstLesson ? firstLesson._id : null,
        lastAccessedAt: enr.lastAccessedAt,
      });
    }

    const tz = req.user.timezone || 'Asia/Kolkata';
    const todayStr = getDateStringInTimezone(new Date(), tz);
    const yesterdayStr = getPreviousDateString(todayStr);
    const last7Dates = [];
    let cursor = todayStr;
    for (let i = 0; i < 7; i += 1) {
      last7Dates.unshift(cursor);
      cursor = getPreviousDateString(cursor);
    }

    const [dailyRecords, allActivities, mySubmissions, allQuizzes, myAttempts, latestAnnouncements, notesCount] =
      await Promise.all([
        DailyActivity.find({ user: userId, dateStr: { $in: last7Dates } }),
        PracticeActivity.find({ course: { $in: enrolledCourseIds } })
          .populate('course', 'title artworkTheme')
          .sort({ dueDate: 1, createdAt: -1 }),
        PracticeSubmission.find({ student: userId, course: { $in: enrolledCourseIds } }),
        Quiz.find({ course: { $in: enrolledCourseIds }, isAvailable: true })
          .populate('course', 'title')
          .select('title quizType durationMinutes passingPercentage course maxAttempts'),
        QuizAttempt.find({ student: userId, course: { $in: enrolledCourseIds } }),
        Announcement.find({
          $or: [{ scope: 'platform' }, { scope: 'course', course: { $in: enrolledCourseIds } }],
        })
          .populate('author', 'name role')
          .populate('course', 'title')
          .sort({ createdAt: -1 })
          .limit(4),
        Note.countDocuments({ owner: userId }),
      ]);

    const dailyMap = new Map(dailyRecords.map((d) => [d.dateStr, d]));
    const weeklyActivity = last7Dates.map((dStr) => {
      const rec = dailyMap.get(dStr);
      const dt = new Date(`${dStr}T00:00:00Z`);
      const label = dt.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
      return {
        dateStr: dStr,
        day: label,
        lessons: rec?.lessonsCompleted || 0,
        quizzes: rec?.quizzesCompleted || 0,
        practices: rec?.practicesSubmitted || 0,
        totalActions: rec?.totalActions || 0,
      };
    });

    const todayRec = dailyMap.get(todayStr);

    const subByAct = new Map();
    for (const s of mySubmissions) {
      subByAct.set(String(s.activity), s);
    }
    const upcomingPractice = allActivities
      .filter((a) => subByAct.get(String(a._id))?.status !== 'completed')
      .slice(0, 4)
      .map((a) => ({
        _id: a._id,
        title: a.title,
        activityType: a.activityType,
        course: a.course,
        dueDate: a.dueDate,
        submissionStatus: subByAct.get(String(a._id))?.status || 'not_started',
      }));

    const passedQuizSet = new Set(myAttempts.filter((a) => a.passed).map((a) => String(a.quiz)));
    const upcomingAssessments = allQuizzes
      .filter((q) => !passedQuizSet.has(String(q._id)))
      .slice(0, 4);

    // Simple category/interest-based course recommendations
    const interestCats = [...new Set([...(req.user.interests || []), ...enrolledCategories])];
    let recommendedCourses = await Course.find({
      status: 'published',
      _id: { $nin: enrolledCourseIds },
      ...(interestCats.length > 0 ? { category: { $in: interestCats } } : {}),
    })
      .populate('instructor', 'name')
      .sort({ averageRating: -1, enrollmentCount: -1 })
      .limit(3);

    if (recommendedCourses.length < 3) {
      const excludeIds = [...enrolledCourseIds, ...recommendedCourses.map((c) => c._id)];
      const fallback = await Course.find({
        status: 'published',
        _id: { $nin: excludeIds },
      })
        .populate('instructor', 'name')
        .sort({ enrollmentCount: -1, createdAt: -1 })
        .limit(3 - recommendedCourses.length);
      recommendedCourses = [...recommendedCourses, ...fallback];
    }

    const activeStreak =
      req.user.lastActivityDate &&
      req.user.lastActivityDate !== todayStr &&
      req.user.lastActivityDate !== yesterdayStr
        ? 0
        : req.user.currentStreak || 0;

    const savedCount = (req.user.savedCourses?.length || 0) + (req.user.bookmarks?.length || 0);

    res.json({
      continueLearning:
        activeEnrollments.filter((e) => e.status === 'active')[0] || activeEnrollments[0] || null,
      recentEnrollments: activeEnrollments.slice(0, 4),
      dailyGoal: {
        target: req.user.dailyGoal || 2,
        completedToday: todayRec?.lessonsCompleted || 0,
        actionsToday: todayRec?.totalActions || 0,
      },
      streak: {
        current: activeStreak,
        longest: req.user.longestStreak || 0,
      },
      weeklyActivity,
      recentAchievements: [...(req.user.earnedAchievements || [])]
        .sort((a, b) => new Date(b.earnedAt) - new Date(a.earnedAt))
        .slice(0, 4),
      recommendedCourses,
      upcomingPractice,
      upcomingAssessments,
      latestAnnouncements,
      quickCounts: {
        notesCount,
        savedCount,
        enrolledCount: activeEnrollments.length,
        completedCoursesCount: activeEnrollments.filter((e) => e.status === 'completed').length,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/progress/analytics — Full Student Learning Progress & Analytics
progressRoutes.get('/analytics', protect, requireRole('student'), async (req, res, next) => {
  try {
    const userId = req.user._id;
    const enrollments = await Enrollment.find({ student: userId })
      .populate('course', 'title category difficulty modules artworkTheme')
      .sort({ updatedAt: -1 });

    const enrolledIds = enrollments.filter((e) => e.course).map((e) => e.course._id);
    const statesMap = await buildBatchCurriculumStates(enrolledIds, userId);

    const courseProgress = [];
    let totalCompletedLessons = 0;
    let totalLessonsAcrossEnrolled = 0;

    for (const enr of enrollments) {
      if (!enr.course) continue;
      const state = statesMap.get(String(enr.course._id));
      const moduleBreakdown = (enr.course.modules || [])
        .sort((a, b) => a.order - b.order)
        .map((mod) => {
          const items = (state?.orderedItems || []).filter(
            (i) => i.moduleId === String(mod._id) && i.isRequired
          );
          const done = items.filter((i) => i.isCompleted).length;
          return {
            moduleId: mod._id,
            title: mod.title,
            completed: done,
            total: items.length,
            percent: items.length > 0 ? Math.round((done / items.length) * 100) : 0,
          };
        });

      const compLessons = enr.completedLessons?.length || 0;
      const totLessons = state?.lessons?.length || 0;
      totalCompletedLessons += compLessons;
      totalLessonsAcrossEnrolled += totLessons;

      courseProgress.push({
        courseId: enr.course._id,
        title: enr.course.title,
        category: enr.course.category,
        status: enr.status,
        progressPercent: state ? state.progressPercent : enr.progressPercent,
        completedLessons: compLessons,
        totalLessons: totLessons,
        completedRequired: state ? state.completedRequiredCount : 0,
        totalRequired: state ? state.requiredCount : 0,
        completedAt: enr.completedAt,
        modules: moduleBreakdown,
      });
    }

    const [activities, submissions, attempts, certificates, dailyLogs] = await Promise.all([
      PracticeActivity.find({ course: { $in: enrolledIds } }).select('_id'),
      PracticeSubmission.find({ student: userId }).sort({ createdAt: -1 }),
      QuizAttempt.find({ student: userId, status: { $ne: 'in_progress' } })
        .populate('quiz', 'title passingPercentage')
        .populate('course', 'title')
        .sort({ submittedAt: -1 }),
      Certificate.find({ student: userId }).sort({ issuedAt: -1 }),
      DailyActivity.find({ user: userId }).sort({ dateStr: -1 }).limit(14),
    ]);

    const approvedActivityIds = new Set(
      submissions.filter((s) => s.status === 'completed').map((s) => String(s.activity))
    );
    const completedPracticeCount = approvedActivityIds.size;
    const pendingPracticeCount = Math.max(0, activities.length - completedPracticeCount);

    const averageQuizScore =
      attempts.length > 0
        ? Math.round(attempts.reduce((sum, a) => sum + (a.percentage || 0), 0) / attempts.length)
        : null;

    const overallProgress =
      courseProgress.length > 0
        ? Math.round(
            courseProgress.reduce((sum, c) => sum + c.progressPercent, 0) / courseProgress.length
          )
        : 0;

    res.json({
      summary: {
        overallProgress,
        enrolledCourses: courseProgress.length,
        completedCourses: courseProgress.filter((c) => c.status === 'completed').length,
        completedLessons: totalCompletedLessons,
        remainingLessons: Math.max(0, totalLessonsAcrossEnrolled - totalCompletedLessons),
        completedPractice: completedPracticeCount,
        pendingPractice: pendingPracticeCount,
        quizAttempts: attempts.length,
        averageQuizScore,
        certificatesEarned: certificates.length,
      },
      courseProgress,
      quizPerformance: attempts.slice(0, 12).map((a) => ({
        _id: a._id,
        quizTitle: a.quiz?.title || 'Assessment',
        courseTitle: a.course?.title || '',
        percentage: a.percentage,
        passed: a.passed,
        obtainedMarks: a.obtainedMarks,
        maxMarks: a.maxMarks,
        submittedAt: a.submittedAt,
      })),
      dailyActivityHistory: [...dailyLogs].reverse(),
      completionHistory: courseProgress.filter((c) => c.status === 'completed'),
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/progress/instructor-dashboard — Instructor Dashboard & Course Analytics
progressRoutes.get('/instructor-dashboard', protect, requireRole('instructor'), async (req, res, next) => {
  try {
    const courses = await Course.find({ instructor: req.user._id }).sort({ updatedAt: -1 });
    const courseIds = courses.map((c) => c._id);

    const [enrollments, pendingSubmissions, recentSubmissions, attempts, discussions] =
      await Promise.all([
        Enrollment.find({ course: { $in: courseIds } }),
        PracticeSubmission.countDocuments({
          course: { $in: courseIds },
          status: { $in: ['submitted', 'under_review'] },
        }),
        PracticeSubmission.find({ course: { $in: courseIds } })
          .populate('student', 'name avatarUrl')
          .populate('activity', 'title')
          .populate('course', 'title')
          .sort({ createdAt: -1 })
          .limit(6),
        QuizAttempt.find({ course: { $in: courseIds }, status: { $ne: 'in_progress' } }),
        Discussion.find({ course: { $in: courseIds } })
          .populate('author', 'name')
          .populate('course', 'title')
          .sort({ createdAt: -1 })
          .limit(5),
      ]);

    const courseAnalytics = courses.map((c) => {
      const cid = String(c._id);
      const cEnr = enrollments.filter((e) => String(e.course) === cid);
      const cAttempts = attempts.filter((a) => String(a.course) === cid);
      const avgProg =
        cEnr.length > 0
          ? Math.round(cEnr.reduce((sum, e) => sum + (e.progressPercent || 0), 0) / cEnr.length)
          : 0;
      const avgQuiz =
        cAttempts.length > 0
          ? Math.round(cAttempts.reduce((sum, a) => sum + (a.percentage || 0), 0) / cAttempts.length)
          : null;

      return {
        _id: c._id,
        title: c.title,
        category: c.category,
        status: c.status,
        enrollments: cEnr.length,
        completions: cEnr.filter((e) => e.status === 'completed').length,
        averageProgress: avgProg,
        averageQuizScore: avgQuiz,
        averageRating: c.averageRating,
        reviewCount: c.reviewCount,
      };
    });

    res.json({
      stats: {
        totalCourses: courses.length,
        publishedCourses: courses.filter((c) => c.status === 'published').length,
        draftCourses: courses.filter((c) => c.status === 'draft').length,
        totalEnrollments: enrollments.length,
        completedEnrollments: enrollments.filter((e) => e.status === 'completed').length,
        pendingPracticeReviews: pendingSubmissions,
      },
      courseAnalytics,
      recentSubmissions,
      recentDiscussions: discussions,
    });
  } catch (error) {
    next(error);
  }
});

// ==========================================
// LEARNING STREAKS & ACTIVITY CALENDAR (/api/v1/activity)
// ==========================================

// GET /api/v1/activity/streaks — Learning streaks, daily goal & 12-week calendar
activityRoutes.get('/streaks', protect, requireRole('student'), async (req, res, next) => {
  try {
    const tz = req.user.timezone || 'Asia/Kolkata';
    const todayStr = getDateStringInTimezone(new Date(), tz);
    const yesterdayStr = getPreviousDateString(todayStr);

    let activeStreak = req.user.currentStreak || 0;
    if (
      req.user.lastActivityDate &&
      req.user.lastActivityDate !== todayStr &&
      req.user.lastActivityDate !== yesterdayStr
    ) {
      activeStreak = 0;
    }

    const dates = [];
    let cursor = todayStr;
    for (let i = 0; i < 84; i += 1) {
      dates.unshift(cursor);
      cursor = getPreviousDateString(cursor);
    }

    const records = await DailyActivity.find({
      user: req.user._id,
      dateStr: { $in: dates },
    });
    const recMap = new Map(records.map((r) => [r.dateStr, r]));

    const calendar = dates.map((dStr) => {
      const r = recMap.get(dStr);
      return {
        dateStr: dStr,
        lessonsCompleted: r?.lessonsCompleted || 0,
        quizzesCompleted: r?.quizzesCompleted || 0,
        practicesSubmitted: r?.practicesSubmitted || 0,
        totalActions: r?.totalActions || 0,
      };
    });

    const todayRec = recMap.get(todayStr);

    res.json({
      todayStr,
      dailyGoal: req.user.dailyGoal || 2,
      completedToday: todayRec?.lessonsCompleted || 0,
      actionsToday: todayRec?.totalActions || 0,
      currentStreak: activeStreak,
      longestStreak: req.user.longestStreak || 0,
      lastActivityDate: req.user.lastActivityDate || null,
      weeklyStrip: calendar.slice(-7),
      calendar,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = { progressRoutes, activityRoutes };

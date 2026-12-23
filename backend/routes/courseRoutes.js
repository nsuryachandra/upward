const express = require('express');
const { Course, Category } = require('../models/Course');
const { Lesson, Enrollment } = require('../models/Learning');
const { PracticeActivity, Quiz } = require('../models/Assessment');
const { Review } = require('../models/Engagement');
const { protect, optionalAuth, requireRole, validateObjectId, isValidObjectId } = require('../middleware/auth');
const { escapeRegex, recalculateCourseRating } = require('../utils/helpers');
const { buildStudentCurriculumState } = require('../utils/learningProgress');

const courseRoutes = express.Router();
const reviewRoutes = express.Router();

// ==========================================
// COURSE CATALOG, BUILDER & MODULE ROUTES (/api/v1/courses)
// ==========================================

// GET /api/v1/courses/categories — Public active categories
courseRoutes.get('/categories', async (req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true }).sort({ name: 1 });
    res.json({ categories });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/courses — Public published course library
courseRoutes.get('/', async (req, res, next) => {
  try {
    const { search, category, difficulty, sort = 'newest', limit = 50, page = 1 } = req.query;
    const filter = { status: 'published' };

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ title: regex }, { subtitle: regex }, { description: regex }, { category: regex }];
    }
    if (category && category !== 'All') filter.category = category;
    if (difficulty && difficulty !== 'All') filter.difficulty = difficulty;

    let sortObj = { createdAt: -1 };
    if (sort === 'popular') sortObj = { enrollmentCount: -1, createdAt: -1 };
    if (sort === 'rating') sortObj = { averageRating: -1, reviewCount: -1 };
    if (sort === 'title') sortObj = { title: 1 };

    const safeLimit = Math.min(Number(limit) || 24, 60);
    const safePage = Math.max(Number(page) || 1, 1);

    const [courses, total] = await Promise.all([
      Course.find(filter)
        .populate('instructor', 'name headline avatarUrl')
        .sort(sortObj)
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit),
      Course.countDocuments(filter),
    ]);

    const courseIds = courses.map((c) => c._id);
    const lessons = await Lesson.find({ course: { $in: courseIds } }).select('course');
    const countMap = new Map();
    for (const l of lessons) {
      const key = String(l.course);
      countMap.set(key, (countMap.get(key) || 0) + 1);
    }

    const enriched = courses.map((c) => ({
      ...c.toObject(),
      moduleCount: c.modules?.length || 0,
      lessonCount: countMap.get(String(c._id)) || 0,
    }));

    res.json({
      courses: enriched,
      total,
      page: safePage,
      pages: Math.ceil(total / safeLimit),
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/courses/instructor/mine — Instructor's own courses (must precede /:courseId)
courseRoutes.get('/instructor/mine', protect, requireRole('instructor'), async (req, res, next) => {
  try {
    const courses = await Course.find({ instructor: req.user._id }).sort({ updatedAt: -1 });
    const courseIds = courses.map((c) => c._id);

    const [lessons, activities, quizzes] = await Promise.all([
      Lesson.find({ course: { $in: courseIds } }).select('course'),
      PracticeActivity.find({ course: { $in: courseIds } }).select('course'),
      Quiz.find({ course: { $in: courseIds } }).select('course'),
    ]);

    const countBy = (docs, id) => docs.filter((d) => String(d.course) === String(id)).length;

    const enriched = courses.map((c) => ({
      ...c.toObject(),
      moduleCount: c.modules?.length || 0,
      lessonCount: countBy(lessons, c._id),
      activityCount: countBy(activities, c._id),
      quizCount: countBy(quizzes, c._id),
    }));

    res.json({ courses: enriched });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/courses/:courseId — Course details (public if published; owner/admin if draft/archived)
courseRoutes.get('/:courseId', optionalAuth, validateObjectId('courseId'), async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.courseId).populate(
      'instructor',
      'name headline bio avatarUrl'
    );
    if (!course) return res.status(404).json({ message: 'Course not found.' });

    const isOwner = req.user && String(course.instructor._id) === String(req.user._id);
    const isAdmin = req.user && req.user.role === 'admin';

    if (course.status !== 'published' && !isOwner && !isAdmin) {
      return res.status(404).json({
        message: 'This course is currently unavailable.',
        code: 'COURSE_UNAVAILABLE',
      });
    }

    const [lessons, activities, quizzes, reviews] = await Promise.all([
      Lesson.find({ course: course._id })
        .select('title moduleId order contentType durationMinutes isRequired isPreview')
        .sort({ order: 1, createdAt: 1 }),
      PracticeActivity.find({ course: course._id })
        .select('title moduleId lessonId activityType isRequired order dueDate')
        .sort({ order: 1 }),
      Quiz.find({ course: course._id, ...(isOwner || isAdmin ? {} : { isAvailable: true }) })
        .select('title moduleId lessonId quizType durationMinutes passingPercentage isRequired isAvailable order questions')
        .sort({ order: 1 }),
      Review.find({ course: course._id })
        .populate('student', 'name avatarUrl')
        .sort({ createdAt: -1 }),
    ]);

    let enrollment = null;
    let curriculumState = null;
    let isSaved = false;

    if (req.user) {
      isSaved = (req.user.savedCourses || []).some((id) => String(id) === String(course._id));
      enrollment = await Enrollment.findOne({ student: req.user._id, course: course._id });
      if (enrollment) {
        curriculumState = await buildStudentCurriculumState(course._id, req.user._id);
      }
    }

    const sanitizedQuizzes = quizzes.map((q) => ({
      _id: q._id,
      title: q.title,
      moduleId: q.moduleId,
      lessonId: q.lessonId,
      quizType: q.quizType,
      durationMinutes: q.durationMinutes,
      passingPercentage: q.passingPercentage,
      isRequired: q.isRequired,
      isAvailable: q.isAvailable,
      questionCount: q.questions?.length || 0,
    }));

    res.json({
      course: {
        ...course.toObject(),
        moduleCount: course.modules?.length || 0,
        lessonCount: lessons.length,
      },
      lessons,
      activities,
      quizzes: sanitizedQuizzes,
      reviews,
      isSaved,
      enrollment,
      curriculumItems: curriculumState ? curriculumState.orderedItems : null,
      isEligibleForCertificate: curriculumState ? curriculumState.isEligibleForCertificate : false,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/courses — Instructor creates a new draft course
courseRoutes.post('/', protect, requireRole('instructor'), async (req, res, next) => {
  try {
    const {
      title,
      subtitle,
      description,
      category,
      difficulty,
      estimatedDuration,
      artworkTheme,
      learningObjectives,
      prerequisites,
      requireSequential,
      requireFinalQuiz,
    } = req.body;

    if (!title || title.trim().length < 4) {
      return res.status(400).json({ message: 'Course title must be at least 4 characters.' });
    }
    if (!description || !description.trim()) {
      return res.status(400).json({ message: 'Course description is required.' });
    }
    if (!category || !category.trim()) {
      return res.status(400).json({ message: 'Please select a course category.' });
    }

    const course = await Course.create({
      title: title.trim(),
      subtitle: (subtitle || '').trim(),
      description: description.trim(),
      category: category.trim(),
      difficulty: difficulty || 'Beginner',
      estimatedDuration: (estimatedDuration || '4 hours').trim(),
      artworkTheme: artworkTheme || 'teal',
      instructor: req.user._id,
      learningObjectives: Array.isArray(learningObjectives)
        ? learningObjectives.map((s) => String(s).trim()).filter(Boolean)
        : [],
      prerequisites: Array.isArray(prerequisites)
        ? prerequisites.map((s) => String(s).trim()).filter(Boolean)
        : [],
      requireSequential: requireSequential !== undefined ? Boolean(requireSequential) : true,
      requireFinalQuiz: Boolean(requireFinalQuiz),
      status: 'draft',
    });

    res.status(201).json({ message: 'Course created as draft.', course });
  } catch (error) {
    next(error);
  }
});

// PUT /api/v1/courses/:courseId — Instructor updates own course
courseRoutes.put('/:courseId', protect, requireRole('instructor'), validateObjectId('courseId'), async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: 'Course not found.' });
    if (String(course.instructor) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only modify your own courses.' });
    }

    const allowedFields = [
      'title',
      'subtitle',
      'description',
      'category',
      'difficulty',
      'estimatedDuration',
      'artworkTheme',
      'learningObjectives',
      'prerequisites',
      'requireSequential',
      'requireFinalQuiz',
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) course[field] = req.body[field];
    }

    await course.save();
    res.json({ message: 'Course updated successfully.', course });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/courses/:courseId/modules — Add a module
courseRoutes.post('/:courseId/modules', protect, requireRole('instructor'), validateObjectId('courseId'), async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: 'Course not found.' });
    if (String(course.instructor) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only modify your own courses.' });
    }

    const { title, description } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Module title is required.' });
    }

    const nextOrder = (course.modules || []).length + 1;
    course.modules.push({
      title: title.trim(),
      description: (description || '').trim(),
      order: nextOrder,
    });
    await course.save();

    res.status(201).json({ message: 'Module added.', course });
  } catch (error) {
    next(error);
  }
});

// PUT /api/v1/courses/:courseId/modules/:moduleId — Rename/edit a module
courseRoutes.put('/:courseId/modules/:moduleId', protect, requireRole('instructor'), validateObjectId('courseId'), async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: 'Course not found.' });
    if (String(course.instructor) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only modify your own courses.' });
    }

    const mod = course.modules.id(req.params.moduleId);
    if (!mod) return res.status(404).json({ message: 'Module not found.' });

    if (req.body.title && req.body.title.trim()) mod.title = req.body.title.trim();
    if (req.body.description !== undefined) mod.description = String(req.body.description).trim();

    await course.save();
    res.json({ message: 'Module updated.', course });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/v1/courses/:courseId/modules/reorder — Reorder modules safely
courseRoutes.patch('/:courseId/modules/reorder', protect, requireRole('instructor'), validateObjectId('courseId'), async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: 'Course not found.' });
    if (String(course.instructor) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only modify your own courses.' });
    }

    const { orderedModuleIds } = req.body;
    if (!Array.isArray(orderedModuleIds)) {
      return res.status(400).json({ message: 'orderedModuleIds array is required.' });
    }

    orderedModuleIds.forEach((modId, index) => {
      const mod = course.modules.id(modId);
      if (mod) mod.order = index + 1;
    });

    course.modules.sort((a, b) => a.order - b.order);
    await course.save();

    res.json({ message: 'Modules reordered.', course });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/v1/courses/:courseId/modules/:moduleId — Safe module deletion
courseRoutes.delete('/:courseId/modules/:moduleId', protect, requireRole('instructor'), validateObjectId('courseId'), async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: 'Course not found.' });
    if (String(course.instructor) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only modify your own courses.' });
    }

    const mod = course.modules.id(req.params.moduleId);
    if (!mod) return res.status(404).json({ message: 'Module not found.' });

    const lessonCount = await Lesson.countDocuments({ course: course._id, moduleId: mod._id });
    if (lessonCount > 0) {
      return res.status(400).json({
        message: 'Remove or move all lessons inside this module before deleting it.',
      });
    }

    mod.deleteOne();
    course.modules.sort((a, b) => a.order - b.order).forEach((m, idx) => {
      m.order = idx + 1;
    });
    await course.save();

    res.json({ message: 'Module removed.', course });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/v1/courses/:courseId/status — Publish / Unpublish / Archive with validation
courseRoutes.patch('/:courseId/status', protect, requireRole('instructor'), validateObjectId('courseId'), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['draft', 'published', 'archived'].includes(status)) {
      return res.status(400).json({ message: 'Invalid course status.' });
    }

    const course = await Course.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: 'Course not found.' });
    if (String(course.instructor) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only change status of your own courses.' });
    }

    if (status === 'published') {
      const errors = [];
      if (!course.title || course.title.trim().length < 4) errors.push('Course title is required.');
      if (!course.description || course.description.trim().length < 20) {
        errors.push('Course description must be at least 20 characters.');
      }
      if (!course.modules || course.modules.length === 0) {
        errors.push('Add at least one module before publishing.');
      }
      const lessons = await Lesson.find({ course: course._id });
      if (lessons.length === 0) {
        errors.push('Add at least one lesson before publishing.');
      }
      if (course.requireFinalQuiz) {
        const finalQuiz = await Quiz.findOne({ course: course._id, quizType: 'final_assessment', isAvailable: true });
        if (!finalQuiz || finalQuiz.questions.length === 0) {
          errors.push('A valid final assessment with questions is required when Final Quiz requirement is enabled.');
        }
      }
      const quizzes = await Quiz.find({ course: course._id });
      for (const q of quizzes) {
        if (q.isAvailable && (!q.questions || q.questions.length === 0)) {
          errors.push(`Quiz "${q.title}" must have at least one question.`);
        }
      }

      if (errors.length > 0) {
        return res.status(400).json({
          message: 'Course cannot be published until required items are complete.',
          errors,
        });
      }
    }

    course.status = status;
    await course.save();

    res.json({ message: `Course status updated to ${status}.`, course });
  } catch (error) {
    next(error);
  }
});

// ==========================================
// COURSE REVIEWS (/api/v1/reviews)
// ==========================================

// POST /api/v1/reviews — Enrolled student posts a review
reviewRoutes.post('/', protect, requireRole('student'), async (req, res, next) => {
  try {
    const { courseId, rating, comment } = req.body;
    if (!isValidObjectId(courseId)) {
      return res.status(400).json({ message: 'Valid courseId is required.', code: 'INVALID_ID' });
    }

    const enrollment = await Enrollment.findOne({ student: req.user._id, course: courseId });
    if (!enrollment) {
      return res.status(403).json({
        message: 'Only enrolled learners can review this course.',
        code: 'ENROLLMENT_REQUIRED',
      });
    }

    const numericRating = Number(rating);
    if (Number.isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5 stars.' });
    }

    const existing = await Review.findOne({ course: courseId, student: req.user._id });
    if (existing) {
      return res.status(409).json({
        message: 'You have already reviewed this course. You can edit your existing review.',
      });
    }

    const review = await Review.create({
      course: courseId,
      student: req.user._id,
      rating: numericRating,
      comment: (comment || '').trim(),
    });

    await recalculateCourseRating(courseId);
    const populated = await Review.findById(review._id).populate('student', 'name avatarUrl');
    res.status(201).json({ message: 'Review submitted.', review: populated });
  } catch (error) {
    next(error);
  }
});

// PUT /api/v1/reviews/:reviewId — Edit own review
reviewRoutes.put('/:reviewId', protect, requireRole('student'), validateObjectId('reviewId'), async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.reviewId);
    if (!review) return res.status(404).json({ message: 'Review not found.' });
    if (String(review.student) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only edit your own review.' });
    }

    if (req.body.rating !== undefined) {
      const r = Number(req.body.rating);
      if (Number.isNaN(r) || r < 1 || r > 5) {
        return res.status(400).json({ message: 'Rating must be between 1 and 5.' });
      }
      review.rating = r;
    }
    if (req.body.comment !== undefined) {
      review.comment = String(req.body.comment).trim();
    }

    await review.save();
    await recalculateCourseRating(review.course);
    const populated = await Review.findById(review._id).populate('student', 'name avatarUrl');
    res.json({ message: 'Review updated.', review: populated });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/v1/reviews/:reviewId — Delete own review (or admin)
reviewRoutes.delete('/:reviewId', protect, validateObjectId('reviewId'), async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.reviewId);
    if (!review) return res.status(404).json({ message: 'Review not found.' });
    if (String(review.student) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You do not have permission to delete this review.' });
    }

    const courseId = review.course;
    await review.deleteOne();
    await recalculateCourseRating(courseId);
    res.json({ message: 'Review deleted.' });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/reviews/:reviewId/report — Report an inappropriate review
reviewRoutes.post('/:reviewId/report', protect, validateObjectId('reviewId'), async (req, res, next) => {
  try {
    const { reason } = req.body;
    const review = await Review.findById(req.params.reviewId);
    if (!review) return res.status(404).json({ message: 'Review not found.' });
    if (!reason || !reason.trim()) {
      return res.status(400).json({ message: 'Please provide a reason for reporting.' });
    }

    review.isReported = true;
    review.reportReason = reason.trim();
    if (!review.reportedBy.some((id) => String(id) === String(req.user._id))) {
      review.reportedBy.push(req.user._id);
    }

    await review.save();
    res.json({ message: 'Review reported to platform moderators.' });
  } catch (error) {
    next(error);
  }
});

module.exports = { courseRoutes, reviewRoutes };

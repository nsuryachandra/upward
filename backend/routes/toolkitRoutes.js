const express = require('express');
const User = require('../models/User');
const { Course } = require('../models/Course');
const { Lesson, Enrollment, Note, StudyTask } = require('../models/Learning');
const { PracticeActivity } = require('../models/Assessment');
const { protect, validateObjectId, isValidObjectId } = require('../middleware/auth');
const { escapeRegex } = require('../utils/helpers');

const noteRoutes = express.Router();
const savedRoutes = express.Router();
const plannerRoutes = express.Router();

// ==========================================
// PERSONAL NOTES (/api/v1/notes)
// ==========================================

// GET /api/v1/notes — Private personal notes for current user only
noteRoutes.get('/', protect, async (req, res, next) => {
  try {
    const { search, courseId, lessonId } = req.query;
    const filter = { owner: req.user._id };

    if (courseId) filter.course = courseId;
    if (lessonId) filter.lesson = lessonId;
    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ title: regex }, { content: regex }, { tags: regex }];
    }

    const notes = await Note.find(filter)
      .populate('course', 'title')
      .populate('lesson', 'title')
      .sort({ updatedAt: -1 });

    res.json({ notes });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/notes
noteRoutes.post('/', protect, async (req, res, next) => {
  try {
    const { title, content, courseId, lessonId, tags } = req.body;
    if (!title || !title.trim() || !content || !content.trim()) {
      return res.status(400).json({ message: 'Note title and content are required.' });
    }
    if (courseId && !isValidObjectId(courseId)) {
      return res.status(400).json({ message: 'Invalid courseId.', code: 'INVALID_ID' });
    }
    if (lessonId && !isValidObjectId(lessonId)) {
      return res.status(400).json({ message: 'Invalid lessonId.', code: 'INVALID_ID' });
    }

    const note = await Note.create({
      owner: req.user._id,
      course: courseId || null,
      lesson: lessonId || null,
      title: title.trim(),
      content: content.trim(),
      tags: Array.isArray(tags) ? tags.map((t) => String(t).trim()).filter(Boolean) : [],
    });

    const populated = await Note.findById(note._id)
      .populate('course', 'title')
      .populate('lesson', 'title');

    res.status(201).json({ message: 'Note saved.', note: populated });
  } catch (error) {
    next(error);
  }
});

// PUT /api/v1/notes/:noteId
noteRoutes.put('/:noteId', protect, validateObjectId('noteId'), async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.noteId);
    if (!note) return res.status(404).json({ message: 'Note not found.' });
    if (String(note.owner) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only edit your own private notes.' });
    }

    if (req.body.title !== undefined && req.body.title.trim()) note.title = req.body.title.trim();
    if (req.body.content !== undefined && req.body.content.trim()) note.content = req.body.content.trim();
    if (Array.isArray(req.body.tags)) {
      note.tags = req.body.tags.map((t) => String(t).trim()).filter(Boolean);
    }

    await note.save();
    const populated = await Note.findById(note._id)
      .populate('course', 'title')
      .populate('lesson', 'title');

    res.json({ message: 'Note updated.', note: populated });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/v1/notes/:noteId
noteRoutes.delete('/:noteId', protect, validateObjectId('noteId'), async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.noteId);
    if (!note) return res.status(404).json({ message: 'Note not found.' });
    if (String(note.owner) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only delete your own private notes.' });
    }

    await note.deleteOne();
    res.json({ message: 'Note deleted.' });
  } catch (error) {
    next(error);
  }
});

// ==========================================
// SAVED COURSES & BOOKMARKS (/api/v1/saved)
// ==========================================

// GET /api/v1/saved — Saved courses & bookmarked lessons/resources
savedRoutes.get('/', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .populate({
        path: 'savedCourses',
        match: { status: 'published' },
        populate: { path: 'instructor', select: 'name' },
      })
      .populate('bookmarks.course', 'title artworkTheme')
      .populate('bookmarks.lesson', 'title durationMinutes contentType');

    res.json({
      savedCourses: (user.savedCourses || []).filter(Boolean),
      bookmarks: user.bookmarks || [],
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/saved/courses/:courseId — Toggle save/wishlist course
savedRoutes.post('/courses/:courseId', protect, validateObjectId('courseId'), async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.courseId);
    if (!course || course.status !== 'published') {
      return res.status(404).json({ message: 'Course not found.' });
    }

    const alreadySaved = (req.user.savedCourses || []).some(
      (id) => String(id) === String(course._id)
    );

    if (alreadySaved) {
      await User.findByIdAndUpdate(req.user._id, {
        $pull: { savedCourses: course._id },
      });
      return res.json({ saved: false, message: 'Removed from saved courses.' });
    }

    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { savedCourses: course._id },
    });
    res.json({ saved: true, message: 'Course saved to your library.' });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/saved/bookmarks — Bookmark lesson or resource (validates course, lesson & access)
savedRoutes.post('/bookmarks', protect, async (req, res, next) => {
  try {
    const { itemType, courseId, lessonId, title, subtitle, resourceUrl } = req.body;
    if (!itemType || !courseId || !lessonId || !title) {
      return res.status(400).json({ message: 'Bookmark details are incomplete.' });
    }
    if (!['lesson', 'resource'].includes(itemType)) {
      return res.status(400).json({ message: 'Bookmark itemType must be lesson or resource.' });
    }
    if (!isValidObjectId(courseId) || !isValidObjectId(lessonId)) {
      return res.status(400).json({ message: 'Valid courseId and lessonId are required.', code: 'INVALID_ID' });
    }

    const [course, lesson] = await Promise.all([
      Course.findById(courseId),
      Lesson.findOne({ _id: lessonId, course: courseId }),
    ]);
    if (!course || !lesson) {
      return res.status(404).json({ message: 'Target lesson does not exist in this course.' });
    }

    const isOwnerOrAdmin =
      req.user.role === 'admin' || String(course.instructor) === String(req.user._id);
    if (!isOwnerOrAdmin) {
      if (course.status !== 'published') {
        return res.status(404).json({ message: 'Course is currently unavailable.' });
      }
      const enrollment = await Enrollment.findOne({ student: req.user._id, course: course._id });
      if (!enrollment) {
        return res.status(403).json({
          message: 'Enroll in this course before bookmarking its lessons.',
          code: 'ENROLLMENT_REQUIRED',
        });
      }
    }

    const user = await User.findById(req.user._id);
    const duplicate = (user.bookmarks || []).find(
      (b) =>
        b.itemType === itemType &&
        String(b.lesson) === String(lessonId) &&
        (itemType === 'lesson' || b.title === title)
    );

    if (duplicate) {
      return res.status(409).json({
        message: 'This item is already bookmarked.',
        code: 'DUPLICATE_BOOKMARK',
      });
    }

    user.bookmarks.push({
      itemType,
      course: courseId,
      lesson: lessonId,
      title: title.trim(),
      subtitle: subtitle || '',
      resourceUrl: resourceUrl || '',
    });
    await user.save();

    res.status(201).json({
      message: 'Bookmarked successfully.',
      bookmarks: user.bookmarks,
    });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/v1/saved/bookmarks/:bookmarkId
savedRoutes.delete('/bookmarks/:bookmarkId', protect, validateObjectId('bookmarkId'), async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { bookmarks: { _id: req.params.bookmarkId } },
    });
    res.json({ message: 'Bookmark removed.' });
  } catch (error) {
    next(error);
  }
});

// ==========================================
// STUDY PLANNER (/api/v1/planner)
// ==========================================

// GET /api/v1/planner — Personal study tasks + course practice dates
plannerRoutes.get('/', protect, async (req, res, next) => {
  try {
    const tasks = await StudyTask.find({ owner: req.user._id })
      .populate('course', 'title artworkTheme')
      .sort({ dueDate: 1, createdAt: -1 });

    let courseEvents = [];
    if (req.user.role === 'student') {
      const enrolledCourseIds = await Enrollment.distinct('course', { student: req.user._id });
      const activitiesWithDue = await PracticeActivity.find({
        course: { $in: enrolledCourseIds },
        dueDate: { $ne: null },
      })
        .populate('course', 'title')
        .select('title course dueDate activityType');

      courseEvents = activitiesWithDue.map((act) => ({
        _id: act._id,
        title: act.title,
        course: act.course,
        dueDate: act.dueDate,
        eventType: 'practice',
        activityType: act.activityType,
      }));
    }

    res.json({ tasks, courseEvents });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/planner — Create a personal study task
plannerRoutes.post('/', protect, async (req, res, next) => {
  try {
    const { title, description, dueDate, courseId } = req.body;
    if (!title || !title.trim() || !dueDate) {
      return res.status(400).json({ message: 'Task title and due date are required.' });
    }
    if (courseId && !isValidObjectId(courseId)) {
      return res.status(400).json({ message: 'Invalid courseId.', code: 'INVALID_ID' });
    }

    const task = await StudyTask.create({
      owner: req.user._id,
      course: courseId || null,
      title: title.trim(),
      description: (description || '').trim(),
      dueDate: new Date(dueDate),
    });

    const populated = await StudyTask.findById(task._id).populate('course', 'title artworkTheme');
    res.status(201).json({ message: 'Study task added.', task: populated });
  } catch (error) {
    next(error);
  }
});

// PUT /api/v1/planner/:taskId — Update task or toggle completion
plannerRoutes.put('/:taskId', protect, validateObjectId('taskId'), async (req, res, next) => {
  try {
    const task = await StudyTask.findById(req.params.taskId);
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    if (String(task.owner) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only update your own study tasks.' });
    }
    if (req.body.courseId && !isValidObjectId(req.body.courseId)) {
      return res.status(400).json({ message: 'Invalid courseId.', code: 'INVALID_ID' });
    }

    if (req.body.title !== undefined && req.body.title.trim()) task.title = req.body.title.trim();
    if (req.body.description !== undefined) task.description = String(req.body.description).trim();
    if (req.body.dueDate !== undefined) task.dueDate = new Date(req.body.dueDate);
    if (req.body.courseId !== undefined) task.course = req.body.courseId || null;
    if (req.body.isCompleted !== undefined) {
      task.isCompleted = Boolean(req.body.isCompleted);
      task.completedAt = task.isCompleted ? new Date() : null;
    }

    await task.save();
    const populated = await StudyTask.findById(task._id).populate('course', 'title artworkTheme');
    res.json({ message: 'Study task updated.', task: populated });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/v1/planner/:taskId
plannerRoutes.delete('/:taskId', protect, validateObjectId('taskId'), async (req, res, next) => {
  try {
    const task = await StudyTask.findById(req.params.taskId);
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    if (String(task.owner) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only delete your own study tasks.' });
    }

    await task.deleteOne();
    res.json({ message: 'Study task deleted.' });
  } catch (error) {
    next(error);
  }
});

module.exports = { noteRoutes, savedRoutes, plannerRoutes };

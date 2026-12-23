const express = require('express');
const fs = require('fs');
const fsPromises = require('fs/promises');
const path = require('path');
const User = require('../models/User');
const { Course } = require('../models/Course');
const { Enrollment } = require('../models/Learning');
const { UploadedFile } = require('../models/Platform');
const { protect, optionalAuth, requireRole, validateObjectId } = require('../middleware/auth');
const { UPLOAD_ROOT, createUploader } = require('../middleware/upload');

const router = express.Router();

const uploadAvatar = createUploader('avatar');
const uploadThumbnail = createUploader('thumbnail');
const uploadVideo = createUploader('lesson_video');
const uploadResource = createUploader('lesson_resource');
const uploadSubmission = createUploader('practice_submission');

function resolveSafeUploadPath(relativePath) {
  const resolved = path.resolve(UPLOAD_ROOT, relativePath);
  if (!resolved.startsWith(UPLOAD_ROOT + path.sep) && resolved !== UPLOAD_ROOT) {
    return null;
  }
  return resolved;
}

async function safeDeleteFile(fileId) {
  if (!fileId) return;
  try {
    const doc = await UploadedFile.findById(fileId);
    if (!doc) return;
    const absPath = resolveSafeUploadPath(doc.relativePath);
    if (absPath) {
      await fsPromises.unlink(absPath).catch(() => {});
    }
    await doc.deleteOne();
  } catch (err) {
    console.error('File cleanup warning:', err.message);
  }
}

async function saveFileRecord(req, purpose, extra = {}) {
  const folder = path.basename(path.dirname(req.file.path));
  const relativePath = path.join(folder, req.file.filename);
  return UploadedFile.create({
    owner: req.user._id,
    course: extra.course || null,
    purpose,
    originalName: req.file.originalname,
    storedName: req.file.filename,
    mimeType: req.file.mimetype,
    size: req.file.size,
    relativePath,
    isPublic: Boolean(extra.isPublic),
  });
}

// POST /api/v1/files/avatar — Upload profile picture
router.post('/avatar', protect, uploadAvatar.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Please select an image file.' });

    const oldAvatarId = req.user.avatarFileId;
    const record = await saveFileRecord(req, 'avatar', { isPublic: true });
    const avatarUrl = `/api/v1/files/${record._id}/stream`;

    await User.findByIdAndUpdate(req.user._id, {
      $set: { avatarUrl, avatarFileId: record._id },
    });

    if (oldAvatarId) await safeDeleteFile(oldAvatarId);

    res.status(201).json({
      message: 'Profile picture updated.',
      file: record,
      avatarUrl,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/files/thumbnail/:courseId — Upload course thumbnail
router.post(
  '/thumbnail/:courseId',
  protect,
  requireRole('instructor'),
  validateObjectId('courseId'),
  uploadThumbnail.single('file'),
  async (req, res, next) => {
    try {
      if (!req.file) return res.status(400).json({ message: 'Please select a thumbnail image.' });

      const course = await Course.findById(req.params.courseId);
      if (!course) return res.status(404).json({ message: 'Course not found.' });
      if (String(course.instructor) !== String(req.user._id)) {
        return res.status(403).json({ message: 'You can only update thumbnails for your own courses.' });
      }

      const oldThumbId = course.thumbnailFileId;
      const record = await saveFileRecord(req, 'thumbnail', { course: course._id, isPublic: true });
      const thumbnailUrl = `/api/v1/files/${record._id}/stream`;

      course.thumbnailUrl = thumbnailUrl;
      course.thumbnailFileId = record._id;
      await course.save();

      if (oldThumbId) await safeDeleteFile(oldThumbId);

      res.status(201).json({
        message: 'Course thumbnail updated.',
        file: record,
        thumbnailUrl,
      });
    } catch (error) {
      next(error);
    }
  }
);

// POST /api/v1/files/lesson-video/:courseId — Instructor uploads a lesson video
router.post(
  '/lesson-video/:courseId',
  protect,
  requireRole('instructor'),
  validateObjectId('courseId'),
  uploadVideo.single('file'),
  async (req, res, next) => {
    try {
      if (!req.file) return res.status(400).json({ message: 'Please select a video file.' });

      const course = await Course.findById(req.params.courseId);
      if (!course) return res.status(404).json({ message: 'Course not found.' });
      if (String(course.instructor) !== String(req.user._id)) {
        return res.status(403).json({ message: 'You can only upload videos for your own courses.' });
      }

      const record = await saveFileRecord(req, 'lesson_video', { course: course._id, isPublic: false });
      res.status(201).json({
        message: 'Video uploaded.',
        file: record,
        streamUrl: `/api/v1/files/${record._id}/stream`,
      });
    } catch (error) {
      next(error);
    }
  }
);

// POST /api/v1/files/lesson-resource/:courseId — Instructor uploads PDF, PPT, DOC, etc.
router.post(
  '/lesson-resource/:courseId',
  protect,
  requireRole('instructor'),
  validateObjectId('courseId'),
  uploadResource.single('file'),
  async (req, res, next) => {
    try {
      if (!req.file) return res.status(400).json({ message: 'Please select a resource file.' });

      const course = await Course.findById(req.params.courseId);
      if (!course) return res.status(404).json({ message: 'Course not found.' });
      if (String(course.instructor) !== String(req.user._id)) {
        return res.status(403).json({ message: 'You can only upload resources for your own courses.' });
      }

      const record = await saveFileRecord(req, 'lesson_resource', { course: course._id, isPublic: false });
      res.status(201).json({
        message: 'Learning resource uploaded.',
        file: record,
        downloadUrl: `/api/v1/files/${record._id}/download`,
        streamUrl: `/api/v1/files/${record._id}/stream`,
      });
    } catch (error) {
      next(error);
    }
  }
);

// POST /api/v1/files/practice-submission/:courseId — Student uploads a practice submission file
router.post(
  '/practice-submission/:courseId',
  protect,
  requireRole('student'),
  validateObjectId('courseId'),
  uploadSubmission.single('file'),
  async (req, res, next) => {
    try {
      if (!req.file) return res.status(400).json({ message: 'Please select a file to upload.' });

      const enrollment = await Enrollment.findOne({
        student: req.user._id,
        course: req.params.courseId,
      });
      if (!enrollment) {
        return res.status(403).json({
          message: 'Enroll in this course before uploading practice submissions.',
          code: 'ENROLLMENT_REQUIRED',
        });
      }

      const record = await saveFileRecord(req, 'practice_submission', {
        course: req.params.courseId,
        isPublic: false,
      });
      res.status(201).json({
        message: 'Submission file uploaded.',
        file: record,
      });
    } catch (error) {
      next(error);
    }
  }
);

async function authorizeFileAccess(fileDoc, user) {
  if (fileDoc.isPublic) return true;
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (String(fileDoc.owner) === String(user._id)) return true;

  if (fileDoc.course) {
    const course = await Course.findById(fileDoc.course);
    if (course && String(course.instructor) === String(user._id)) {
      return true;
    }

    if (fileDoc.purpose === 'practice_submission') {
      return false;
    }

    const enrollment = await Enrollment.findOne({ student: user._id, course: fileDoc.course });
    if (enrollment) return true;
  }

  return false;
}

// GET /api/v1/files/:fileId/stream — Inline streaming (blocks untrusted submission files!)
router.get('/:fileId/stream', optionalAuth, validateObjectId('fileId'), async (req, res, next) => {
  try {
    const fileDoc = await UploadedFile.findById(req.params.fileId);
    if (!fileDoc) return res.status(404).json({ message: 'File not found.' });

    // Prevent arbitrary HTML/JS/code submissions from executing inline in browser
    if (fileDoc.purpose === 'practice_submission') {
      return res.status(403).json({
        message: 'Practice submission files cannot be streamed inline. Use the download endpoint instead.',
        code: 'INLINE_STREAM_FORBIDDEN',
      });
    }

    const allowed = await authorizeFileAccess(fileDoc, req.user);
    if (!allowed) {
      return res.status(req.user ? 403 : 401).json({
        message: req.user
          ? 'You do not have permission to access this file.'
          : 'Authentication required to access this file.',
      });
    }

    const absPath = resolveSafeUploadPath(fileDoc.relativePath);
    if (!absPath) return res.status(400).json({ message: 'Invalid file path.' });

    let stats;
    try {
      stats = await fsPromises.stat(absPath);
    } catch {
      return res.status(404).json({ message: 'File is missing from storage.' });
    }

    const range = req.headers.range;
    if (range && fileDoc.mimeType.startsWith('video/')) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : stats.size - 1;

      if (Number.isNaN(start) || start >= stats.size || end >= stats.size) {
        return res.status(416).setHeader('Content-Range', `bytes */${stats.size}`).end();
      }

      const chunkSize = end - start + 1;
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${stats.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': fileDoc.mimeType,
      });

      const stream = fs.createReadStream(absPath, { start, end });
      stream.on('error', (err) => {
        console.error('Stream read error:', err.message);
        if (!res.headersSent) res.status(500).end();
      });
      return stream.pipe(res);
    }

    res.setHeader('Content-Type', fileDoc.mimeType);
    res.setHeader('Content-Length', stats.size);
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(fileDoc.originalName)}"`);

    const readStream = fs.createReadStream(absPath);
    readStream.on('error', (err) => {
      console.error('Stream read error:', err.message);
      if (!res.headersSent) {
        res.status(500).json({ message: 'Error reading file stream.' });
      }
    });
    readStream.pipe(res);
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/files/:fileId/download — Protected attachment download via Node.js stream
router.get('/:fileId/download', protect, validateObjectId('fileId'), async (req, res, next) => {
  try {
    const fileDoc = await UploadedFile.findById(req.params.fileId);
    if (!fileDoc) return res.status(404).json({ message: 'File not found.' });

    const allowed = await authorizeFileAccess(fileDoc, req.user);
    if (!allowed) {
      return res.status(403).json({ message: 'You do not have permission to download this file.' });
    }

    const absPath = resolveSafeUploadPath(fileDoc.relativePath);
    if (!absPath) return res.status(400).json({ message: 'Invalid file path.' });

    let stats;
    try {
      stats = await fsPromises.stat(absPath);
    } catch {
      return res.status(404).json({ message: 'File is missing from storage.' });
    }

    res.setHeader('Content-Type', fileDoc.mimeType);
    res.setHeader('Content-Length', stats.size);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(fileDoc.originalName)}"`
    );

    const readStream = fs.createReadStream(absPath);
    readStream.on('error', (err) => {
      console.error('Download stream error:', err.message);
      if (!res.headersSent) {
        res.status(500).json({ message: 'Failed to stream file download.' });
      }
    });
    readStream.pipe(res);
  } catch (error) {
    next(error);
  }
});

module.exports = router;

const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const UPLOAD_ROOT = path.resolve(__dirname, '..', 'uploads');

const PURPOSE_CONFIG = {
  avatar: {
    folder: 'avatars',
    maxSize: 5 * 1024 * 1024, // 5 MB
    allowedMimes: ['image/jpeg', 'image/png', 'image/webp'],
    allowedExts: ['.jpg', '.jpeg', '.png', '.webp'],
  },
  thumbnail: {
    folder: 'thumbnails',
    maxSize: 5 * 1024 * 1024, // 5 MB
    allowedMimes: ['image/jpeg', 'image/png', 'image/webp'],
    allowedExts: ['.jpg', '.jpeg', '.png', '.webp'],
  },
  lesson_video: {
    folder: 'videos',
    maxSize: 50 * 1024 * 1024, // 50 MB
    allowedMimes: ['video/mp4', 'video/webm', 'video/ogg'],
    allowedExts: ['.mp4', '.webm', '.ogv', '.ogg'],
  },
  lesson_resource: {
    folder: 'resources',
    maxSize: 20 * 1024 * 1024, // 20 MB
    allowedMimes: [
      'application/pdf',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
      'application/zip',
      'application/x-zip-compressed',
      'image/png',
      'image/jpeg',
    ],
    allowedExts: ['.pdf', '.ppt', '.pptx', '.doc', '.docx', '.txt', '.zip', '.png', '.jpg', '.jpeg'],
  },
  practice_submission: {
    folder: 'submissions',
    maxSize: 15 * 1024 * 1024, // 15 MB
    allowedMimes: [
      'application/pdf',
      'text/plain',
      'application/json',
      'application/javascript',
      'text/javascript',
      'text/x-python',
      'application/zip',
      'application/x-zip-compressed',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/png',
      'image/jpeg',
      'application/octet-stream',
    ],
    allowedExts: ['.pdf', '.txt', '.js', '.jsx', '.py', '.json', '.md', '.zip', '.doc', '.docx', '.png', '.jpg', '.jpeg'],
  },
};

function createUploader(purpose) {
  const config = PURPOSE_CONFIG[purpose];
  if (!config) {
    throw new Error(`Unknown upload purpose: ${purpose}`);
  }

  const targetDir = path.join(UPLOAD_ROOT, config.folder);
  fs.mkdirSync(targetDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, targetDir);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const safeName = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ext}`;
      cb(null, safeName);
    },
  });

  const fileFilter = (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mimeOk = config.allowedMimes.includes(file.mimetype);
    const extOk = config.allowedExts.includes(ext);

    if (!extOk || (!mimeOk && file.mimetype !== 'application/octet-stream')) {
      const error = new Error(
        `Unsupported file type (${ext || file.mimetype}). Allowed extensions: ${config.allowedExts.join(', ')}`
      );
      error.code = 'INVALID_FILE_TYPE';
      return cb(error, false);
    }
    cb(null, true);
  };

  return multer({
    storage,
    fileFilter,
    limits: {
      fileSize: config.maxSize,
    },
  });
}

module.exports = {
  UPLOAD_ROOT,
  createUploader,
};

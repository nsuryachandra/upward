function errorHandler(err, req, res, next) {
  // Handle Multer file upload errors
  if (err && err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        message: 'Uploaded file exceeds the maximum allowed size limit.',
        code: 'FILE_TOO_LARGE',
      });
    }
    return res.status(400).json({
      message: err.message || 'File upload failed.',
      code: 'UPLOAD_ERROR',
    });
  }

  // Invalid file type thrown from multer fileFilter
  if (err && err.code === 'INVALID_FILE_TYPE') {
    return res.status(400).json({
      message: err.message,
      code: 'INVALID_FILE_TYPE',
    });
  }

  // Mongoose validation error
  if (err && err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      message: details[0] || 'Validation error.',
      errors: details,
      code: 'VALIDATION_ERROR',
    });
  }

  // Mongoose duplicate key error
  if (err && err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'record';
    return res.status(409).json({
      message: `A record with this ${field} already exists.`,
      code: 'DUPLICATE_RECORD',
    });
  }

  // Mongoose cast error
  if (err && err.name === 'CastError') {
    return res.status(400).json({
      message: 'Invalid ID or parameter format.',
      code: 'INVALID_PARAMETER',
    });
  }

  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) {
    console.error('Server error:', err.message);
  }

  res.status(statusCode).json({
    message: statusCode >= 500 ? 'An unexpected server error occurred. Please try again.' : err.message,
    code: err.code || 'SERVER_ERROR',
  });
}

module.exports = errorHandler;

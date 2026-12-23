require('dotenv').config({ path: require('path').join(__dirname, '.env') });

// Validate critical startup configuration immediately before loading modules
if (!process.env.JWT_SECRET || !process.env.JWT_SECRET.trim()) {
  console.error('Startup failed: JWT_SECRET environment variable must be configured.');
  process.exit(1);
}

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');
const connectDatabase = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const { courseRoutes, reviewRoutes } = require('./routes/courseRoutes');
const { lessonRoutes, enrollmentRoutes } = require('./routes/learningRoutes');
const { noteRoutes, savedRoutes, plannerRoutes } = require('./routes/toolkitRoutes');
const { practiceRoutes, submissionRoutes } = require('./routes/practiceRoutes');
const { quizRoutes, attemptRoutes } = require('./routes/quizRoutes');
const { progressRoutes, activityRoutes } = require('./routes/progressRoutes');
const { discussionRoutes, achievementRoutes } = require('./routes/engagementRoutes');
const { notificationRoutes, announcementRoutes } = require('./routes/communicationRoutes');
const certificateRoutes = require('./routes/certificateRoutes');
const fileRoutes = require('./routes/fileRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

// CORS configured for credentialed HTTP-only cookie requests
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

// Reject disallowed cross-origin requests with HTTP 403 before CORS runs
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const referer = req.headers.referer;
  if (origin && !allowedOrigins.includes(origin)) {
    return res.status(403).json({
      message: 'Forbidden cross-origin request.',
      code: 'FORBIDDEN_ORIGIN',
    });
  }
  if (!origin && referer && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    try {
      const refOrigin = new URL(referer).origin;
      if (!allowedOrigins.includes(refOrigin)) {
        return res.status(403).json({
          message: 'Forbidden cross-origin referer.',
          code: 'FORBIDDEN_ORIGIN',
        });
      }
    } catch {
      return res.status(403).json({ message: 'Invalid referer header.' });
    }
  }
  next();
});

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Concise request logger (never logs cookies, headers, tokens, or passwords)
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${duration}ms)`);
  });
  next();
});

// Health check endpoint
app.get('/api/v1/health', (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    status: dbReady ? 'ok' : 'degraded',
    database: dbReady ? 'connected' : 'disconnected',
  });
});

// Return 503 cleanly if MongoDB is unavailable during API requests
app.use('/api/v1', (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      message: 'Database service is temporarily unavailable. Please try again shortly.',
      code: 'SERVICE_UNAVAILABLE',
    });
  }
  next();
});

// Mount API v1 route groups cleanly (all existing paths preserved)
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/courses', courseRoutes);
app.use('/api/v1/lessons', lessonRoutes);
app.use('/api/v1/enrollments', enrollmentRoutes);
app.use('/api/v1/progress', progressRoutes);
app.use('/api/v1/practice', practiceRoutes);
app.use('/api/v1/submissions', submissionRoutes);
app.use('/api/v1/quizzes', quizRoutes);
app.use('/api/v1/attempts', attemptRoutes);
app.use('/api/v1/achievements', achievementRoutes);
app.use('/api/v1/activity', activityRoutes);
app.use('/api/v1/certificates', certificateRoutes);
app.use('/api/v1/discussions', discussionRoutes);
app.use('/api/v1/notes', noteRoutes);
app.use('/api/v1/saved', savedRoutes);
app.use('/api/v1/planner', plannerRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/announcements', announcementRoutes);
app.use('/api/v1/reviews', reviewRoutes);
app.use('/api/v1/files', fileRoutes);
app.use('/api/v1/admin', adminRoutes);

// 404 handler for unknown API routes
app.use('/api/v1/*', (req, res) => {
  res.status(404).json({ message: 'Requested API endpoint was not found.' });
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

connectDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Upward API server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start Upward server:', err.message);
    process.exit(1);
  });

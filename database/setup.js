const path = require('path');

const backendDir = path.resolve(__dirname, '..', 'backend');
const dotenv = require(path.join(backendDir, 'node_modules', 'dotenv'));
const mongoose = require(path.join(backendDir, 'node_modules', 'mongoose'));
const connectDatabase = require(path.join(backendDir, 'config', 'db'));

dotenv.config({ path: path.join(backendDir, '.env') });

// Load all 7 grouped Mongoose model modules to register all 19 collections and schema indexes
const User = require(path.join(backendDir, 'models', 'User'));
const { Course, Category } = require(path.join(backendDir, 'models', 'Course'));
const { Lesson, Enrollment, Note, StudyTask } = require(path.join(backendDir, 'models', 'Learning'));
const { PracticeActivity, PracticeSubmission, Quiz, QuizAttempt } = require(
  path.join(backendDir, 'models', 'Assessment')
);
const { Discussion, Review, DailyActivity } = require(path.join(backendDir, 'models', 'Engagement'));
const { Notification, Announcement } = require(path.join(backendDir, 'models', 'Communication'));
const { Certificate, UploadedFile, ActivityLog } = require(
  path.join(backendDir, 'models', 'Platform')
);

const models = [
  User,
  Category,
  Course,
  Lesson,
  Enrollment,
  PracticeActivity,
  PracticeSubmission,
  Quiz,
  QuizAttempt,
  Discussion,
  Note,
  StudyTask,
  Notification,
  Announcement,
  Certificate,
  Review,
  DailyActivity,
  UploadedFile,
  ActivityLog,
];

async function setupDatabase() {
  await connectDatabase();
  console.log(`Database connected: ${mongoose.connection.name}`);

  console.log('Initializing collections and syncing schema indexes (non-destructive)...');
  for (const Model of models) {
    await Model.createCollection().catch(() => {});
    await Model.syncIndexes();
    const count = await Model.countDocuments();
    console.log(`  - ${Model.collection.collectionName.padEnd(22)} (${count} documents)`);
  }

  console.log('\nDatabase setup complete. All 19 collections and schema indexes are ready.');
  await mongoose.disconnect();
}

setupDatabase().catch((err) => {
  console.error('Database setup failed:', err.message);
  process.exit(1);
});

const mongoose = require('mongoose');

const bookmarkSchema = new mongoose.Schema(
  {
    itemType: {
      type: String,
      enum: ['lesson', 'resource'],
      required: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    lesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lesson',
      required: true,
    },
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, default: '' },
    resourceUrl: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const earnedAchievementSchema = new mongoose.Schema(
  {
    code: { type: String, required: true },
    title: { type: String, required: true },
    category: { type: String, required: true },
    rarity: { type: String, default: 'Common' },
    description: { type: String, required: true },
    earnedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ['student', 'instructor', 'admin'],
      default: 'student',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    avatarUrl: {
      type: String,
      default: '',
    },
    avatarFileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'UploadedFile',
      default: null,
    },
    headline: {
      type: String,
      default: '',
      maxlength: 120,
    },
    bio: {
      type: String,
      default: '',
      maxlength: 500,
    },
    interests: {
      type: [String],
      default: [],
    },
    dailyGoal: {
      type: Number,
      default: 2,
      min: 1,
      max: 20,
    },
    timezone: {
      type: String,
      default: 'Asia/Kolkata',
    },
    currentStreak: {
      type: Number,
      default: 0,
    },
    longestStreak: {
      type: Number,
      default: 0,
    },
    lastActivityDate: {
      type: String,
      default: '',
    },
    savedCourses: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Course',
      },
    ],
    bookmarks: {
      type: [bookmarkSchema],
      default: [],
    },
    earnedAchievements: {
      type: [earnedAchievementSchema],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);

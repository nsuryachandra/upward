const mongoose = require('mongoose');

const replySchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    content: {
      type: String,
      required: [true, 'Reply content is required'],
      trim: true,
      maxlength: 3000,
    },
    isInstructorReply: { type: Boolean, default: false },
    isAccepted: { type: Boolean, default: false },
    isReported: { type: Boolean, default: false },
    reportReason: { type: String, default: '' },
    reportedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

const discussionSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    lesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lesson',
      default: null,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Discussion title is required'],
      trim: true,
      maxlength: 160,
    },
    content: {
      type: String,
      required: [true, 'Discussion content is required'],
      trim: true,
      maxlength: 5000,
    },
    isPinned: { type: Boolean, default: false },
    isResolved: { type: Boolean, default: false },
    acceptedReplyId: { type: mongoose.Schema.Types.ObjectId, default: null },
    replies: { type: [replySchema], default: [] },
    isReported: { type: Boolean, default: false },
    reportReason: { type: String, default: '' },
    reportedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

discussionSchema.index({ course: 1, isPinned: -1, createdAt: -1 });

const reviewSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      trim: true,
      maxlength: 1200,
      default: '',
    },
    isReported: { type: Boolean, default: false },
    reportReason: { type: String, default: '' },
    reportedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

reviewSchema.index({ course: 1, student: 1 }, { unique: true });

const dailyActivitySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    dateStr: { type: String, required: true },
    lessonsCompleted: { type: Number, default: 0, min: 0 },
    quizzesCompleted: { type: Number, default: 0, min: 0 },
    practicesSubmitted: { type: Number, default: 0, min: 0 },
    totalActions: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

dailyActivitySchema.index({ user: 1, dateStr: 1 }, { unique: true });

const Discussion = mongoose.model('Discussion', discussionSchema);
const Review = mongoose.model('Review', reviewSchema);
const DailyActivity = mongoose.model('DailyActivity', dailyActivitySchema);

module.exports = { Discussion, Review, DailyActivity };

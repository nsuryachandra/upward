const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    resourceType: {
      type: String,
      enum: ['pdf', 'ppt', 'doc', 'link', 'file'],
      default: 'file',
    },
    url: { type: String, default: '' },
    fileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'UploadedFile',
      default: null,
    },
    originalName: { type: String, default: '' },
    size: { type: Number, default: 0 },
  },
  { _id: true }
);

const lessonSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    moduleId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Lesson title is required'],
      trim: true,
      maxlength: 140,
    },
    order: {
      type: Number,
      required: true,
      min: 1,
    },
    contentType: {
      type: String,
      enum: ['text', 'video', 'code', 'document'],
      default: 'text',
    },
    textContent: { type: String, default: '' },
    codeExample: {
      language: { type: String, default: 'javascript' },
      code: { type: String, default: '' },
      explanation: { type: String, default: '' },
    },
    videoType: {
      type: String,
      enum: ['url', 'upload', 'none'],
      default: 'none',
    },
    videoUrl: { type: String, default: '' },
    videoFileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'UploadedFile',
      default: null,
    },
    resources: {
      type: [resourceSchema],
      default: [],
    },
    durationMinutes: {
      type: Number,
      default: 10,
      min: 1,
    },
    isRequired: { type: Boolean, default: true },
    isPreview: { type: Boolean, default: false },
  },
  { timestamps: true }
);

lessonSchema.index({ course: 1, order: 1 });

const completedLessonSchema = new mongoose.Schema(
  {
    lesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lesson',
      required: true,
    },
    completedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const enrollmentSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    completedLessons: {
      type: [completedLessonSchema],
      default: [],
    },
    lastAccessedLesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lesson',
      default: null,
    },
    lastAccessedAt: {
      type: Date,
      default: Date.now,
    },
    progressPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    status: {
      type: String,
      enum: ['active', 'completed'],
      default: 'active',
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

enrollmentSchema.index({ student: 1, course: 1 }, { unique: true });
enrollmentSchema.index({ course: 1 });

const noteSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      default: null,
    },
    lesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lesson',
      default: null,
    },
    title: {
      type: String,
      required: [true, 'Note title is required'],
      trim: true,
      maxlength: 140,
    },
    content: {
      type: String,
      required: [true, 'Note content is required'],
    },
    tags: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

noteSchema.index({ owner: 1, updatedAt: -1 });

const studyTaskSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      default: null,
    },
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      maxlength: 140,
    },
    description: {
      type: String,
      default: '',
      maxlength: 500,
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required'],
    },
    isCompleted: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

studyTaskSchema.index({ owner: 1, dueDate: 1 });

const Lesson = mongoose.model('Lesson', lessonSchema);
const Enrollment = mongoose.model('Enrollment', enrollmentSchema);
const Note = mongoose.model('Note', noteSchema);
const StudyTask = mongoose.model('StudyTask', studyTaskSchema);

module.exports = { Lesson, Enrollment, Note, StudyTask };

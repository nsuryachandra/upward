const mongoose = require('mongoose');

const practiceActivitySchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    moduleId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    lessonId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lesson',
      default: null,
    },
    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Activity title is required'],
      trim: true,
      maxlength: 140,
    },
    activityType: {
      type: String,
      enum: ['concept', 'coding', 'practical', 'mini-project'],
      default: 'coding',
    },
    instructions: {
      type: String,
      required: [true, 'Instructions are required'],
    },
    referenceExample: { type: String, default: '' },
    submissionFormat: {
      type: String,
      enum: ['text', 'code', 'file', 'any'],
      default: 'any',
    },
    maxScore: { type: Number, default: 100, min: 0 },
    isRequired: { type: Boolean, default: true },
    order: { type: Number, default: 1 },
    dueDate: { type: Date, default: null },
  },
  { timestamps: true }
);

practiceActivitySchema.index({ course: 1, order: 1 });

const practiceSubmissionSchema = new mongoose.Schema(
  {
    activity: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PracticeActivity',
      required: true,
    },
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
    textAnswer: { type: String, default: '' },
    codeAnswer: { type: String, default: '' },
    fileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'UploadedFile',
      default: null,
    },
    fileName: { type: String, default: '' },
    remarks: { type: String, default: '', maxlength: 500 },
    status: {
      type: String,
      enum: ['submitted', 'under_review', 'needs_improvement', 'completed'],
      default: 'submitted',
    },
    score: { type: Number, default: null, min: 0 },
    feedback: { type: String, default: '' },
    attemptNumber: { type: Number, default: 1, min: 1 },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

practiceSubmissionSchema.index({ course: 1, student: 1, createdAt: -1 });

const questionSchema = new mongoose.Schema(
  {
    questionText: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
    },
    questionType: {
      type: String,
      enum: ['mcq', 'true_false'],
      default: 'mcq',
    },
    options: {
      type: [String],
      validate: {
        validator: function (arr) {
          return Array.isArray(arr) && arr.length >= 2;
        },
        message: 'A question must have at least 2 options',
      },
    },
    correctOptionIndex: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: function (val) {
          return Array.isArray(this.options) && Number.isInteger(val) && val < this.options.length;
        },
        message: 'correctOptionIndex must reference an existing option.',
      },
    },
    marks: { type: Number, default: 1, min: 1 },
    explanation: { type: String, default: '' },
  },
  { _id: true }
);

const quizSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    moduleId: { type: mongoose.Schema.Types.ObjectId, default: null },
    lessonId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson', default: null },
    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Quiz title is required'],
      trim: true,
      maxlength: 140,
    },
    description: { type: String, default: '' },
    instructions: {
      type: String,
      default: 'Read each question carefully and select the best answer before the timer expires.',
    },
    quizType: {
      type: String,
      enum: ['lesson_check', 'module_quiz', 'final_assessment'],
      default: 'module_quiz',
    },
    durationMinutes: { type: Number, default: 15, min: 1, max: 180 },
    passingPercentage: { type: Number, default: 70, min: 1, max: 100 },
    maxAttempts: { type: Number, default: 3, min: 1, max: 20 },
    isRequired: { type: Boolean, default: true },
    isAvailable: { type: Boolean, default: true },
    order: { type: Number, default: 1 },
    questions: { type: [questionSchema], default: [] },
  },
  { timestamps: true }
);

quizSchema.index({ course: 1, order: 1 });

const answerSchema = new mongoose.Schema(
  {
    questionId: { type: mongoose.Schema.Types.ObjectId, required: true },
    selectedOptionIndex: { type: Number, default: null },
  },
  { _id: false }
);

const quizAttemptSchema = new mongoose.Schema(
  {
    quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    attemptNumber: { type: Number, required: true, min: 1 },
    startedAt: { type: Date, required: true, default: Date.now },
    expiresAt: { type: Date, required: true },
    submittedAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ['in_progress', 'submitted', 'expired'],
      default: 'in_progress',
    },
    answers: { type: [answerSchema], default: [] },
    obtainedMarks: { type: Number, default: 0, min: 0 },
    maxMarks: { type: Number, default: 0, min: 0 },
    percentage: { type: Number, default: 0, min: 0, max: 100 },
    passed: { type: Boolean, default: false },
    correctCount: { type: Number, default: 0, min: 0 },
    incorrectCount: { type: Number, default: 0, min: 0 },
    unansweredCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

quizAttemptSchema.index({ student: 1, quiz: 1 });

const PracticeActivity = mongoose.model('PracticeActivity', practiceActivitySchema);
const PracticeSubmission = mongoose.model('PracticeSubmission', practiceSubmissionSchema);
const Quiz = mongoose.model('Quiz', quizSchema);
const QuizAttempt = mongoose.model('QuizAttempt', quizAttemptSchema);

module.exports = { PracticeActivity, PracticeSubmission, Quiz, QuizAttempt };

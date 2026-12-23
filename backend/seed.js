require('dotenv').config();
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const fsPromises = require('fs/promises');
const path = require('path');
const connectDatabase = require('./config/db');

const User = require('./models/User');
const { Course, Category } = require('./models/Course');
const { Lesson, Enrollment, Note, StudyTask } = require('./models/Learning');
const { PracticeActivity, PracticeSubmission, Quiz, QuizAttempt } = require('./models/Assessment');
const { Discussion, Review, DailyActivity } = require('./models/Engagement');
const { Notification, Announcement } = require('./models/Communication');
const { Certificate, UploadedFile, ActivityLog } = require('./models/Platform');
const { recalculateEnrollmentProgress, checkAndAwardAchievements } = require('./utils/learningProgress');
const { getDateStringInTimezone, getPreviousDateString } = require('./utils/helpers');

const DEMO_CATEGORIES = [
  { name: 'Backend Engineering', slug: 'backend-engineering', description: 'Server-side architecture, Node.js, APIs, and distributed fundamentals.' },
  { name: 'Databases & Storage', slug: 'databases-storage', description: 'Document databases, schema modeling, indexing, and data persistence.' },
  { name: 'Programming Languages', slug: 'programming-languages', description: 'Core JavaScript, Python, and clean software craftsmanship.' },
  { name: 'Security & Auth', slug: 'security-auth', description: 'Authentication, password hashing, JWT, and role-based access control.' },
  { name: 'Computer Science', slug: 'computer-science', description: 'Data structures, algorithms, and problem-solving foundations.' },
  { name: 'Developer Tooling', slug: 'developer-tooling', description: 'Version control, Git workflows, and collaborative engineering.' },
];

async function seed() {
  const shouldReset = process.argv.includes('--reset');
  const isConfirmed = process.argv.includes('--confirm') || process.env.ALLOW_SEED_RESET === 'true';
  await connectDatabase();
  const dbName = mongoose.connection.name;
  console.log(`Target database: ${dbName}`);

  const existingUsers = await User.countDocuments({});
  if (existingUsers > 0 && !shouldReset) {
    console.log('Database already contains data. Skipping seed to preserve existing records.');
    console.log('To explicitly reset demonstration data on a non-production database, pass --reset --confirm.');
    await mongoose.disconnect();
    return;
  }

  if (shouldReset) {
    if (!isConfirmed) {
      console.error(`Refusing destructive reset on "${dbName}" without explicit --confirm flag.`);
      await mongoose.disconnect();
      process.exit(1);
    }

    console.log(`Resetting database "${dbName}" (--reset --confirm provided)...`);
    // Clean up uploaded files tracked in MongoDB before wiping metadata
    const trackedFiles = await UploadedFile.find({});
    const uploadRoot = path.resolve(__dirname, 'uploads');
    for (const fileDoc of trackedFiles) {
      const targetPath = path.resolve(uploadRoot, fileDoc.relativePath);
      if (targetPath.startsWith(uploadRoot + path.sep)) {
        await fsPromises.unlink(targetPath).catch(() => {});
      }
    }

    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Course.deleteMany({}),
      Lesson.deleteMany({}),
      Enrollment.deleteMany({}),
      PracticeActivity.deleteMany({}),
      PracticeSubmission.deleteMany({}),
      Quiz.deleteMany({}),
      QuizAttempt.deleteMany({}),
      Discussion.deleteMany({}),
      Note.deleteMany({}),
      StudyTask.deleteMany({}),
      Announcement.deleteMany({}),
      Notification.deleteMany({}),
      Certificate.deleteMany({}),
      Review.deleteMany({}),
      DailyActivity.deleteMany({}),
      UploadedFile.deleteMany({}),
      ActivityLog.deleteMany({}),
    ]);
  }

  const demoPasswordHash = await bcrypt.hash('UpwardDemo!2026', 10);

  // 1. Seed Categories
  await Category.insertMany(DEMO_CATEGORIES);

  // 2. Seed Users (Admin, Instructors, Students)
  const admin = await User.create({
    name: 'Aarav Mehta (Demo Admin)',
    email: 'admin@upward.demo',
    passwordHash: demoPasswordHash,
    role: 'admin',
    headline: 'Platform Administrator',
    bio: 'Managing course quality, categories, and learner safety across Upward.',
    isActive: true,
  });

  const instructorOne = await User.create({
    name: 'Dr. Kavita Rao',
    email: 'kavita.instructor@upward.demo',
    passwordHash: demoPasswordHash,
    role: 'instructor',
    headline: 'Backend Systems Educator & Software Architect',
    bio: 'Teaches practical Node.js, REST API architecture, and MongoDB fundamentals.',
    isActive: true,
  });

  const instructorTwo = await User.create({
    name: 'Rohan Kulkarni',
    email: 'rohan.instructor@upward.demo',
    passwordHash: demoPasswordHash,
    role: 'instructor',
    headline: 'Senior Full-Stack Engineer & CS Mentor',
    bio: 'Focused on JavaScript, Python, data structures, and clean developer workflows.',
    isActive: true,
  });

  const studentOne = await User.create({
    name: 'Ananya Sharma',
    email: 'student@upward.demo',
    passwordHash: demoPasswordHash,
    role: 'student',
    headline: 'Computer Science Undergraduate',
    bio: 'Building practical backend engineering skills one module at a time.',
    interests: ['Backend Engineering', 'Databases & Storage', 'Security & Auth'],
    dailyGoal: 2,
    timezone: 'Asia/Kolkata',
    isActive: true,
  });

  const studentTwo = await User.create({
    name: 'Vikram Nair',
    email: 'vikram.student@upward.demo',
    passwordHash: demoPasswordHash,
    role: 'student',
    headline: 'Aspiring Software Developer',
    bio: 'Exploring full-stack web development and core computer science.',
    interests: ['Programming Languages', 'Computer Science'],
    dailyGoal: 2,
    timezone: 'Asia/Kolkata',
    isActive: true,
  });

  // 3. Seed 8 Educational Courses
  const courseConfigs = [
    {
      title: 'Node.js Fundamentals',
      subtitle: 'Master asynchronous I/O, modules, streams, and building reliable server runtimes.',
      description:
        'A hands-on foundation in Node.js covering the event loop, CommonJS modules, npm dependency management, file system promises, and readable/writable streams used in production backend applications.',
      category: 'Backend Engineering',
      difficulty: 'Beginner',
      estimatedDuration: '5 hours',
      artworkTheme: 'teal',
      instructor: instructorOne._id,
      learningObjectives: [
        'Understand how Node.js executes asynchronous non-blocking I/O via the event loop',
        'Use built-in modules including fs/promises, path, and stream cleanly',
        'Build modular Express.js servers with middleware and centralized error handling',
        'Stream large files safely without loading entire payloads into memory',
      ],
      prerequisites: ['Basic familiarity with JavaScript syntax and functions'],
      modules: [
        { title: 'Runtime & Module Architecture', description: 'Understanding V8, event loop phases, and module resolution.', order: 1 },
        { title: 'Asynchronous Files & Streams', description: 'Working with promises, async/await, and Node.js readable streams.', order: 2 },
      ],
      lessons: [
        {
          modIndex: 0,
          title: 'How Node.js Executes JavaScript Outside the Browser',
          contentType: 'text',
          durationMinutes: 12,
          textContent:
            'Node.js pairs the V8 JavaScript engine with libuv to handle non-blocking I/O operations.\n\nInstead of spawning a new OS thread for every incoming HTTP request, Node.js delegates file reads, network calls, and timers to the system kernel and processes callbacks on a single-threaded event loop.\n\nKey takeaways:\n1. CPU-heavy synchronous loops block the event loop and delay every other user.\n2. Asynchronous APIs (fs/promises, database queries) keep the server responsive under concurrent load.\n3. Always prefer async/await with try/catch blocks for predictable error handling.',
        },
        {
          modIndex: 0,
          title: 'Working with Built-In Modules & Path Safety',
          contentType: 'code',
          durationMinutes: 15,
          textContent:
            'Built-in modules such as path and fs/promises require zero external packages. Whenever resolving file paths from user input or IDs, always normalize and verify that the final path stays inside your intended base directory.',
          codeExample: {
            language: 'javascript',
            code: `const path = require('path');\nconst fs = require('fs/promises');\n\nconst UPLOAD_ROOT = path.resolve(__dirname, 'uploads');\n\nasync function readSafeFile(relativeName) {\n  const resolved = path.resolve(UPLOAD_ROOT, relativeName);\n  if (!resolved.startsWith(UPLOAD_ROOT + path.sep)) {\n    throw new Error('Invalid file path traversal attempt');\n  }\n  return fs.readFile(resolved, 'utf8');\n}`,
            explanation:
              'path.resolve() normalizes ".." segments so checking startsWith(UPLOAD_ROOT + path.sep) reliably prevents directory traversal.',
          },
        },
        {
          modIndex: 1,
          title: 'Streaming Files Efficiently with Readable Streams',
          contentType: 'code',
          durationMinutes: 18,
          textContent:
            'When serving PDFs, videos, or large exports, reading the entire file into memory with fs.readFile() wastes RAM. Readable streams read small chunks and pipe them directly to the HTTP response.',
          codeExample: {
            language: 'javascript',
            code: `const fs = require('fs');\n\nfunction streamDownload(req, res, filePath) {\n  const stream = fs.createReadStream(filePath);\n  stream.on('error', (err) => {\n    console.error('Stream error:', err.message);\n    if (!res.headersSent) res.status(500).json({ message: 'Stream failed' });\n  });\n  stream.pipe(res);\n}`,
            explanation:
              'Always attach an error listener to your stream before calling pipe(res) so missing files do not crash the Node.js process.',
          },
        },
      ],
      practice: {
        modIndex: 1,
        title: 'Build a Safe File Stream Utility',
        activityType: 'coding',
        instructions:
          'Write a Node.js function `serveTextFile(baseDir, fileName, res)` that resolves a safe path, checks file existence with `fs/promises.stat`, and streams the file with proper error handling.',
        referenceExample: 'const resolved = path.resolve(baseDir, fileName);',
        submissionFormat: 'code',
      },
      quiz: {
        modIndex: 1,
        title: 'Node.js Runtime & Streams Check',
        quizType: 'final_assessment',
        durationMinutes: 10,
        passingPercentage: 70,
        questions: [
          {
            questionText: 'Why should large file downloads use fs.createReadStream() instead of fs.readFile()?',
            questionType: 'mcq',
            options: [
              'Streams bypass HTTP headers automatically',
              'Streams process data in small chunks without buffering the entire file in memory',
              'Streams compress files into ZIP format by default',
              'fs.readFile() cannot read binary files',
            ],
            correctOptionIndex: 1,
            marks: 2,
            explanation: 'Streams keep memory usage constant regardless of file size by piping chunks sequentially.',
          },
          {
            questionText: 'Blocking synchronous operations on the main thread can stall all concurrent requests in Node.js.',
            questionType: 'true_false',
            options: ['True', 'False'],
            correctOptionIndex: 0,
            marks: 1,
            explanation: 'JavaScript executes on a single main event loop thread, so synchronous blocking delays other callbacks.',
          },
          {
            questionText: 'Which built-in Node.js module helps prevent directory traversal by normalizing paths?',
            questionType: 'mcq',
            options: ['crypto', 'path', 'events', 'os'],
            correctOptionIndex: 1,
            marks: 2,
            explanation: 'path.resolve() resolves relative segments so you can verify the path remains within a root directory.',
          },
        ],
      },
    },
    {
      title: 'MongoDB Essentials',
      subtitle: 'Design clean document schemas, relationships, and CRUD APIs with Mongoose.',
      description:
        'Learn practical MongoDB document modeling, when to embed vs reference ObjectIds, schema validation, unique compound indexes, and clean Mongoose queries for real applications.',
      category: 'Databases & Storage',
      difficulty: 'Beginner',
      estimatedDuration: '4.5 hours',
      artworkTheme: 'emerald',
      instructor: instructorOne._id,
      learningObjectives: [
        'Model application data cleanly with Mongoose schemas and validation rules',
        'Decide between embedded subdocuments and ObjectId references',
        'Prevent duplicate records using unique compound indexes',
        'Use atomic update operators ($set, $inc, $addToSet, $pull) safely',
      ],
      prerequisites: ['Node.js Fundamentals or equivalent JavaScript experience'],
      modules: [
        { title: 'Document Modeling & Schemas', description: 'Designing collections, validations, and timestamps.', order: 1 },
        { title: 'Queries & Atomic Updates', description: 'CRUD operations, populate, and safe update operators.', order: 2 },
      ],
      lessons: [
        {
          modIndex: 0,
          title: 'Embedding vs. Referencing in MongoDB',
          contentType: 'text',
          durationMinutes: 14,
          textContent:
            'In MongoDB, data that is always read together—such as course modules inside a Course document or quiz questions inside a Quiz—can be embedded cleanly.\n\nBy contrast, records that grow independently or need independent querying—such as Enrollments, QuizAttempts, or Notifications—belong in separate collections linked with ObjectId references.',
        },
        {
          modIndex: 1,
          title: 'Preventing Duplicates with Compound Indexes & $addToSet',
          contentType: 'code',
          durationMinutes: 16,
          textContent:
            'Database-level uniqueness protects your application even under simultaneous requests. Combine compound unique indexes with atomic operators like $addToSet and $pull.',
          codeExample: {
            language: 'javascript',
            code: `enrollmentSchema.index({ student: 1, course: 1 }, { unique: true });\n\n// Adding a course to savedCourses without duplicates:\nawait User.findByIdAndUpdate(userId, { $addToSet: { savedCourses: courseId } });`,
            explanation: 'Compound unique indexes guarantee a student can never enroll twice in the same course.',
          },
        },
      ],
      practice: {
        modIndex: 1,
        title: 'Design an Enrollment & Progress Schema',
        activityType: 'concept',
        instructions:
          'Describe the fields and indexes you would include in a Mongoose Enrollment schema to prevent duplicate enrollments and track completed lessons without creating a separate collection per lesson completion.',
        submissionFormat: 'text',
      },
      quiz: {
        modIndex: 1,
        title: 'MongoDB Schema & Operations Quiz',
        quizType: 'final_assessment',
        durationMinutes: 10,
        passingPercentage: 70,
        questions: [
          {
            questionText: 'Which Mongoose update operator adds a value to an array only if it does not already exist?',
            questionType: 'mcq',
            options: ['$push', '$addToSet', '$set', '$inc'],
            correctOptionIndex: 1,
            marks: 2,
            explanation: '$addToSet prevents duplicate entries in array fields.',
          },
          {
            questionText: 'Storing sensitive password hashes with `select: false` helps keep them out of standard queries.',
            questionType: 'true_false',
            options: ['True', 'False'],
            correctOptionIndex: 0,
            marks: 1,
            explanation: 'select: false excludes the field unless explicitly requested with .select("+passwordHash").',
          },
        ],
      },
    },
    {
      title: 'REST API Development',
      subtitle: 'Craft predictable Express.js endpoints, status codes, and validation layers.',
      description:
        'Build clean, maintainable REST APIs using Express.js routers, middleware pipelines, proper HTTP status codes, query filtering, and centralized error handling.',
      category: 'Backend Engineering',
      difficulty: 'Intermediate',
      estimatedDuration: '6 hours',
      artworkTheme: 'cobalt',
      instructor: instructorOne._id,
      learningObjectives: [
        'Structure RESTful resources using standard HTTP verbs and status codes',
        'Validate route parameters, query filters, and request payloads',
        'Implement centralized Express error middleware without leaking stack traces',
      ],
      prerequisites: ['Node.js Fundamentals'],
      modules: [
        { title: 'Resource Design & HTTP Semantics', description: 'URIs, HTTP verbs, and accurate status codes.', order: 1 },
        { title: 'Middleware & Error Handling', description: 'Request lifecycle and centralized error responses.', order: 2 },
      ],
      lessons: [
        {
          modIndex: 0,
          title: 'Choosing Accurate HTTP Status Codes',
          contentType: 'text',
          durationMinutes: 12,
          textContent:
            'Consistent status codes make frontend integration effortless:\n• 200 OK / 201 Created for successful reads and creations\n• 400 Bad Request for validation failures\n• 401 Unauthorized when authentication is missing or expired\n• 403 Forbidden when an authenticated user lacks permission\n• 404 Not Found for missing resources\n• 409 Conflict for duplicate enrollments or emails',
        },
        {
          modIndex: 1,
          title: 'Centralized Error Handling Middleware in Express',
          contentType: 'code',
          durationMinutes: 14,
          textContent:
            'Express recognizes error-handling middleware by its four-argument signature: (err, req, res, next). Keep controllers concise by calling next(error) and formatting responses in one place.',
          codeExample: {
            language: 'javascript',
            code: `function errorHandler(err, req, res, next) {\n  if (err.name === 'ValidationError') {\n    return res.status(400).json({ message: err.message });\n  }\n  res.status(err.statusCode || 500).json({\n    message: err.statusCode < 500 ? err.message : 'Internal server error',\n  });\n}`,
            explanation: 'Never send raw stack traces to clients in API responses.',
          },
        },
      ],
      practice: {
        modIndex: 1,
        title: 'Write an ObjectId Validation Middleware',
        activityType: 'coding',
        instructions:
          'Implement an Express middleware factory `validateObjectId(paramName)` using `mongoose.Types.ObjectId.isValid` that returns HTTP 400 with a clear JSON message when invalid.',
        submissionFormat: 'code',
      },
      quiz: {
        modIndex: 1,
        title: 'REST API Semantics Check',
        quizType: 'final_assessment',
        durationMinutes: 8,
        passingPercentage: 70,
        questions: [
          {
            questionText: 'Which HTTP status code should be returned when a signed-in Student attempts to access an Admin-only endpoint?',
            questionType: 'mcq',
            options: ['401 Unauthorized', '403 Forbidden', '404 Not Found', '409 Conflict'],
            correctOptionIndex: 1,
            marks: 2,
            explanation: '401 means unauthenticated; 403 means authenticated but lacking required role/permission.',
          },
          {
            questionText: 'Express error-handling middleware requires 4 parameters: (err, req, res, next).',
            questionType: 'true_false',
            options: ['True', 'False'],
            correctOptionIndex: 0,
            marks: 1,
            explanation: 'Express inspects function.length to distinguish error handlers from regular middleware.',
          },
        ],
      },
    },
    {
      title: 'Backend Authentication and Security',
      subtitle: 'Implement bcrypt hashing, HTTP-only JWT sessions, RBAC, and safe uploads.',
      description:
        'Learn practical backend security principles: password hashing with bcrypt, JWT verification, HTTP-only cookies, role-based access control, rate limiting, and safe file upload validation.',
      category: 'Security & Auth',
      difficulty: 'Intermediate',
      estimatedDuration: '5.5 hours',
      artworkTheme: 'slate',
      instructor: instructorOne._id,
      learningObjectives: [
        'Hash and verify passwords safely using bcrypt',
        'Issue and verify JWT tokens in HTTP-only cookies',
        'Enforce role-based access control and ownership checks on the server',
      ],
      prerequisites: ['REST API Development'],
      modules: [
        { title: 'Password Hashing & JWT Sessions', description: 'Protecting user credentials and session tokens.', order: 1 },
        { title: 'Authorization & Input Hardening', description: 'RBAC middleware, rate limits, and safe updates.', order: 2 },
      ],
      lessons: [
        {
          modIndex: 0,
          title: 'Why Plaintext Passwords Are Never Stored',
          contentType: 'text',
          durationMinutes: 12,
          textContent:
            'Always hash passwords using an adaptive one-way hashing function like bcrypt with an automatic per-user salt. Even if a database backup is exposed, attackers cannot reverse bcrypt hashes into plaintext passwords.',
        },
        {
          modIndex: 1,
          title: 'Preventing Mass Assignment & Role Escalation',
          contentType: 'code',
          durationMinutes: 15,
          textContent:
            'Never pass req.body directly into User.create(req.body) or findByIdAndUpdate(id, req.body). Explicitly whitelist allowed fields so users cannot inject role: "admin".',
          codeExample: {
            language: 'javascript',
            code: `// Safe explicit field selection\nconst { name, email, password } = req.body;\nconst user = await User.create({\n  name: name.trim(),\n  email: email.trim().toLowerCase(),\n  passwordHash,\n  role: 'student', // Enforced by server\n});`,
            explanation: 'Hardcoding role: "student" on public registration makes privilege escalation impossible.',
          },
        },
      ],
      practice: {
        modIndex: 1,
        title: 'Audit an Express Profile Update Endpoint',
        activityType: 'practical',
        instructions:
          'Explain three security flaws if an update endpoint runs `User.findByIdAndUpdate(req.params.id, req.body)` without middleware checks, and show the corrected version.',
        submissionFormat: 'text',
      },
      quiz: {
        modIndex: 1,
        title: 'Security & RBAC Verification',
        quizType: 'final_assessment',
        durationMinutes: 10,
        passingPercentage: 70,
        questions: [
          {
            questionText: 'Where should public registration determine the new user role?',
            questionType: 'mcq',
            options: [
              'From a hidden input field on the frontend form',
              'Hardcoded on the backend as "student"',
              'From a query parameter in the URL',
              'From localStorage',
            ],
            correctOptionIndex: 1,
            marks: 2,
            explanation: 'The server must enforce the default student role and never trust role values sent by clients.',
          },
        ],
      },
    },
    {
      title: 'JavaScript Programming',
      subtitle: 'Write clean modern ES6+ JavaScript with closures, promises, and array mastery.',
      description:
        'Build a rock-solid command of modern JavaScript—scope, closures, array transformations, async/await, and clean functional patterns for both frontend React and backend Node.js.',
      category: 'Programming Languages',
      difficulty: 'Beginner',
      estimatedDuration: '6 hours',
      artworkTheme: 'amber',
      instructor: instructorTwo._id,
      learningObjectives: [
        'Use destructuring, spread/rest, and higher-order array methods fluently',
        'Understand lexical scope, closures, and reference vs value semantics',
        'Handle asynchronous workflows cleanly with Promises and async/await',
      ],
      prerequisites: ['None — ideal starting point for web developers'],
      modules: [
        { title: 'Core Language & Closures', description: 'Variables, scope, and functions as first-class values.', order: 1 },
        { title: 'Async Patterns & Collections', description: 'Promises, Map, Set, and immutable updates.', order: 2 },
      ],
      lessons: [
        {
          modIndex: 0,
          title: 'Understanding Closures in Practice',
          contentType: 'code',
          durationMinutes: 12,
          textContent:
            'A closure occurs when an inner function remembers variables from its outer lexical scope even after the outer function has returned.',
          codeExample: {
            language: 'javascript',
            code: `function createCounter(initial = 0) {\n  let count = initial;\n  return {\n    increment: () => ++count,\n    value: () => count,\n  };\n}`,
            explanation: 'count remains private inside createCounter while still accessible to increment() and value().',
          },
        },
        {
          modIndex: 1,
          title: 'Combining Promise.all for Concurrent Operations',
          contentType: 'text',
          durationMinutes: 12,
          textContent:
            'When two independent asynchronous operations do not depend on each other, awaiting them sequentially doubles wait time. Use Promise.all([taskA(), taskB()]) to execute them concurrently.',
        },
      ],
      practice: {
        modIndex: 1,
        title: 'Transform Course Analytics with Array Methods',
        activityType: 'coding',
        instructions:
          'Write a function that accepts an array of quiz attempts `{ quizTitle, score, passed }` and returns the average score rounded to the nearest integer.',
        submissionFormat: 'code',
      },
      quiz: {
        modIndex: 1,
        title: 'Modern JavaScript Knowledge Check',
        quizType: 'final_assessment',
        durationMinutes: 10,
        passingPercentage: 70,
        questions: [
          {
            questionText: 'What does Array.prototype.map() always return?',
            questionType: 'mcq',
            options: [
              'A single accumulated number',
              'A new array of the same length as the input array',
              'The original array mutated in place',
              'A boolean',
            ],
            correctOptionIndex: 1,
            marks: 2,
            explanation: 'map() creates a brand-new array by applying the callback to each element.',
          },
        ],
      },
    },
    {
      title: 'Python Programming',
      subtitle: 'Learn readable Pythonic code, data containers, file handling, and OOP basics.',
      description:
        'A structured introduction to Python covering clean syntax, lists and dictionaries, list comprehensions, context managers, and object-oriented design.',
      category: 'Programming Languages',
      difficulty: 'Beginner',
      estimatedDuration: '5 hours',
      artworkTheme: 'terracotta',
      instructor: instructorTwo._id,
      learningObjectives: [
        'Write idiomatic Python functions, comprehensions, and modules',
        'Choose between lists, tuples, sets, and dictionaries effectively',
        'Manage files safely using `with` context managers',
      ],
      prerequisites: ['None'],
      modules: [
        { title: 'Python Foundations', description: 'Control flow, functions, and collections.', order: 1 },
      ],
      lessons: [
        {
          modIndex: 0,
          title: 'Dictionaries, Sets, and Comprehensions',
          contentType: 'code',
          durationMinutes: 14,
          textContent:
            'Python dictionaries offer O(1) average lookup by key, while sets efficiently eliminate duplicate elements.',
          codeExample: {
            language: 'python',
            code: `scores = [("Ananya", 92), ("Vikram", 85), ("Riya", 98)]\nhigh_achievers = [name for name, score in scores if score >= 90]\nprint(high_achievers)`,
            explanation: 'List comprehensions express filtering and mapping cleanly in a single readable line.',
          },
        },
      ],
      practice: {
        modIndex: 0,
        title: 'Word Frequency Counter in Python',
        activityType: 'coding',
        instructions: 'Write a Python function `word_counts(text)` that returns a dictionary mapping each lowercase word to its count.',
        submissionFormat: 'code',
      },
      quiz: {
        modIndex: 0,
        title: 'Python Basics Quiz',
        quizType: 'final_assessment',
        durationMinutes: 8,
        passingPercentage: 70,
        questions: [
          {
            questionText: 'Python sets automatically preserve duplicate elements.',
            questionType: 'true_false',
            options: ['True', 'False'],
            correctOptionIndex: 1,
            marks: 1,
            explanation: 'Sets store only unique elements.',
          },
        ],
      },
    },
    {
      title: 'Data Structures Fundamentals',
      subtitle: 'Analyze complexity and implement stacks, queues, trees, and hash maps.',
      description:
        'Understand Big-O time and space trade-offs and master core data structures needed for technical interviews and efficient software systems.',
      category: 'Computer Science',
      difficulty: 'Intermediate',
      estimatedDuration: '7 hours',
      artworkTheme: 'cobalt',
      instructor: instructorTwo._id,
      learningObjectives: [
        'Evaluate algorithms using Big-O time and space complexity',
        'Implement stacks, queues, linked lists, and binary trees',
        'Apply hash tables to optimize lookups from O(n) to O(1)',
      ],
      prerequisites: ['JavaScript Programming or Python Programming'],
      modules: [
        { title: 'Complexity & Linear Structures', description: 'Big-O analysis, stacks, and queues.', order: 1 },
      ],
      lessons: [
        {
          modIndex: 0,
          title: 'Time Complexity & Hash Maps in Everyday Code',
          contentType: 'text',
          durationMinutes: 16,
          textContent:
            'Replacing nested loops (O(n²)) with a Map or Set lookup (O(n)) is one of the highest-impact optimizations in backend development—for example when matching completed lesson IDs against curriculum items.',
        },
      ],
      practice: {
        modIndex: 0,
        title: 'Valid Parentheses Stack Check',
        activityType: 'coding',
        instructions: 'Using a stack, write a function `isBalanced(str)` that checks whether brackets `()[]{}` are properly nested.',
        submissionFormat: 'code',
      },
      quiz: {
        modIndex: 0,
        title: 'Data Structures Check',
        quizType: 'final_assessment',
        durationMinutes: 10,
        passingPercentage: 70,
        questions: [
          {
            questionText: 'Which data structure follows Last-In, First-Out (LIFO) ordering?',
            questionType: 'mcq',
            options: ['Queue', 'Stack', 'Hash Table', 'Binary Heap'],
            correctOptionIndex: 1,
            marks: 2,
            explanation: 'A stack pushes and pops elements from the top in LIFO order.',
          },
        ],
      },
    },
    {
      title: 'Git and Version Control',
      subtitle: 'Collaborate confidently with branches, clean commits, merges, and pull requests.',
      description:
        'Learn how Git tracks snapshots, how to craft focused commits, resolve merge conflicts calmly, and follow team branching workflows.',
      category: 'Developer Tooling',
      difficulty: 'Beginner',
      estimatedDuration: '3 hours',
      artworkTheme: 'teal',
      instructor: instructorTwo._id,
      learningObjectives: [
        'Stage, commit, and inspect repository history accurately',
        'Create feature branches and merge changes cleanly',
        'Resolve merge conflicts without losing teammate work',
      ],
      prerequisites: ['None'],
      modules: [
        { title: 'Core Git Workflow', description: 'Commits, branching, and conflict resolution.', order: 1 },
      ],
      lessons: [
        {
          modIndex: 0,
          title: 'Commits, Branches, and Clean History',
          contentType: 'text',
          durationMinutes: 10,
          textContent:
            'A Git branch is a lightweight movable pointer to a commit. Always create a dedicated branch for each feature, write descriptive imperative commit messages, and never commit `.env` secrets or `node_modules`.',
        },
      ],
      practice: {
        modIndex: 0,
        title: 'Write a Clean .gitignore & Branch Plan',
        activityType: 'practical',
        instructions: 'List the essential entries for a Node.js + Vite `.gitignore` file and describe how you would recover if you accidentally staged `.env`.',
        submissionFormat: 'text',
      },
      quiz: {
        modIndex: 0,
        title: 'Git Workflow Assessment',
        quizType: 'final_assessment',
        durationMinutes: 8,
        passingPercentage: 70,
        questions: [
          {
            questionText: 'Which command unstages a file without discarding your working directory edits?',
            questionType: 'mcq',
            options: ['git reset --hard', 'git restore --staged <file>', 'git rm -rf', 'git clean -fd'],
            correctOptionIndex: 1,
            marks: 2,
            explanation: 'git restore --staged removes the file from the staging area while keeping your local edits intact.',
          },
        ],
      },
    },
  ];

  const createdCourses = [];
  for (const cfg of courseConfigs) {
    const course = await Course.create({
      title: cfg.title,
      subtitle: cfg.subtitle,
      description: cfg.description,
      category: cfg.category,
      difficulty: cfg.difficulty,
      estimatedDuration: cfg.estimatedDuration,
      artworkTheme: cfg.artworkTheme,
      instructor: cfg.instructor,
      learningObjectives: cfg.learningObjectives,
      prerequisites: cfg.prerequisites,
      modules: cfg.modules,
      status: 'published',
      requireSequential: true,
      requireFinalQuiz: true,
    });

    const createdLessons = [];
    for (let i = 0; i < cfg.lessons.length; i += 1) {
      const lCfg = cfg.lessons[i];
      const mod = course.modules[lCfg.modIndex];
      const lesson = await Lesson.create({
        course: course._id,
        moduleId: mod._id,
        title: lCfg.title,
        order: i + 1,
        contentType: lCfg.contentType,
        textContent: lCfg.textContent,
        codeExample: lCfg.codeExample || { language: 'javascript', code: '', explanation: '' },
        durationMinutes: lCfg.durationMinutes,
        isRequired: true,
      });
      createdLessons.push(lesson);
    }

    const pMod = course.modules[cfg.practice.modIndex];
    const practice = await PracticeActivity.create({
      course: course._id,
      moduleId: pMod._id,
      instructor: cfg.instructor,
      title: cfg.practice.title,
      activityType: cfg.practice.activityType,
      instructions: cfg.practice.instructions,
      referenceExample: cfg.practice.referenceExample || '',
      submissionFormat: cfg.practice.submissionFormat,
      maxScore: 100,
      isRequired: true,
      order: 1,
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    const qMod = course.modules[cfg.quiz.modIndex];
    const quiz = await Quiz.create({
      course: course._id,
      moduleId: qMod._id,
      instructor: cfg.instructor,
      title: cfg.quiz.title,
      quizType: cfg.quiz.quizType,
      durationMinutes: cfg.quiz.durationMinutes,
      passingPercentage: cfg.quiz.passingPercentage,
      maxAttempts: 3,
      isRequired: true,
      isAvailable: true,
      order: 1,
      questions: cfg.quiz.questions,
    });

    createdCourses.push({ course, lessons: createdLessons, practice, quiz });
  }

  // 4. Create realistic demonstration activity for Student One (Ananya)
  // Enroll in Node.js Fundamentals (partial progress) and Git and Version Control (completed + certified!)
  const nodePkg = createdCourses[0];
  const mongoPkg = createdCourses[1];
  const gitPkg = createdCourses[7];

  // Partial progress in Node.js Fundamentals
  const nodeEnrollment = await Enrollment.create({
    student: studentOne._id,
    course: nodePkg.course._id,
    completedLessons: [{ lesson: nodePkg.lessons[0]._id, completedAt: new Date(Date.now() - 86400000) }],
    lastAccessedLesson: nodePkg.lessons[1]._id,
    lastAccessedAt: new Date(),
  });
  await Course.findByIdAndUpdate(nodePkg.course._id, { $inc: { enrollmentCount: 1 } });
  await recalculateEnrollmentProgress(studentOne._id, nodePkg.course._id);

  // Completed Git and Version Control + Certificate
  await Enrollment.create({
    student: studentOne._id,
    course: gitPkg.course._id,
    completedLessons: [{ lesson: gitPkg.lessons[0]._id, completedAt: new Date(Date.now() - 2 * 86400000) }],
    lastAccessedLesson: gitPkg.lessons[0]._id,
    lastAccessedAt: new Date(Date.now() - 86400000),
  });
  await Course.findByIdAndUpdate(gitPkg.course._id, { $inc: { enrollmentCount: 1 } });

  await PracticeSubmission.create({
    activity: gitPkg.practice._id,
    course: gitPkg.course._id,
    student: studentOne._id,
    textAnswer: 'Include node_modules/, .env, dist/, uploads/* in .gitignore. Run `git restore --staged .env` to unstage safely.',
    status: 'completed',
    score: 95,
    feedback: 'Clear and accurate .gitignore strategy.',
    attemptNumber: 1,
    reviewedBy: instructorTwo._id,
    reviewedAt: new Date(Date.now() - 86400000),
  });

  await QuizAttempt.create({
    quiz: gitPkg.quiz._id,
    course: gitPkg.course._id,
    student: studentOne._id,
    attemptNumber: 1,
    startedAt: new Date(Date.now() - 86400000 - 120000),
    expiresAt: new Date(Date.now() - 86400000 + 360000),
    submittedAt: new Date(Date.now() - 86400000),
    status: 'submitted',
    answers: [{ questionId: gitPkg.quiz.questions[0]._id, selectedOptionIndex: 1 }],
    obtainedMarks: 2,
    maxMarks: 2,
    percentage: 100,
    passed: true,
    correctCount: 1,
    incorrectCount: 0,
    unansweredCount: 0,
  });

  await recalculateEnrollmentProgress(studentOne._id, gitPkg.course._id);

  await Certificate.create({
    certificateId: 'UPW-2026-DEMO0001',
    student: studentOne._id,
    course: gitPkg.course._id,
    studentName: studentOne.name,
    courseTitle: gitPkg.course.title,
    instructorName: instructorTwo.name,
    issuedAt: new Date(Date.now() - 86400000),
  });

  // Also enroll in MongoDB Essentials with 0% so student sees a fresh course
  await Enrollment.create({
    student: studentOne._id,
    course: mongoPkg.course._id,
    lastAccessedLesson: mongoPkg.lessons[0]._id,
  });
  await Course.findByIdAndUpdate(mongoPkg.course._id, { $inc: { enrollmentCount: 1 } });

  // Student Two enrolls in Node.js and posts a review & discussion
  await Enrollment.create({
    student: studentTwo._id,
    course: nodePkg.course._id,
    lastAccessedLesson: nodePkg.lessons[0]._id,
  });
  await Course.findByIdAndUpdate(nodePkg.course._id, { $inc: { enrollmentCount: 1 } });

  await Review.create({
    course: gitPkg.course._id,
    student: studentOne._id,
    rating: 5,
    comment: 'Concise explanations and a practical exercise on keeping secrets out of Git history.',
  });
  await Course.findByIdAndUpdate(gitPkg.course._id, {
    $set: { averageRating: 5, reviewCount: 1 },
  });

  await Discussion.create({
    course: nodePkg.course._id,
    lesson: nodePkg.lessons[1]._id,
    author: studentOne._id,
    title: 'Why check UPLOAD_ROOT + path.sep instead of just startsWith(UPLOAD_ROOT)?',
    content:
      'In the path safety code example, why do we append path.sep before checking startsWith? Could a sibling folder like uploads_private match otherwise?',
    isPinned: true,
    replies: [
      {
        author: instructorOne._id,
        content:
          'Exactly right! Without path.sep, a sibling folder named "uploads-backup" would match startsWith("/app/uploads"). Adding path.sep guarantees the target is strictly inside the uploads folder.',
        isInstructorReply: true,
        isAccepted: true,
      },
    ],
    isResolved: true,
  });

  // Demo personal note & study task for Student One
  await Note.create({
    owner: studentOne._id,
    course: nodePkg.course._id,
    lesson: nodePkg.lessons[0]._id,
    title: 'Event Loop & Non-Blocking I/O Summary',
    content: 'Remember: never run CPU-heavy synchronous loops inside Express route handlers. Offload I/O to async/await promises and stream large files.',
    tags: ['nodejs', 'event-loop'],
  });

  await StudyTask.create({
    owner: studentOne._id,
    course: nodePkg.course._id,
    title: 'Complete Streaming Files lesson and Practice Lab',
    description: 'Practice writing fs.createReadStream with proper error event listener.',
    dueDate: new Date(Date.now() + 2 * 86400000),
  });

  // Daily activity & 3-day demo streak for Ananya
  const tz = 'Asia/Kolkata';
  const today = getDateStringInTimezone(new Date(), tz);
  const yest = getPreviousDateString(today);
  const twoDaysAgo = getPreviousDateString(yest);

  await DailyActivity.insertMany([
    { user: studentOne._id, dateStr: twoDaysAgo, lessonsCompleted: 1, quizzesCompleted: 0, practicesSubmitted: 0, totalActions: 1 },
    { user: studentOne._id, dateStr: yest, lessonsCompleted: 1, quizzesCompleted: 1, practicesSubmitted: 1, totalActions: 3 },
    { user: studentOne._id, dateStr: today, lessonsCompleted: 1, quizzesCompleted: 0, practicesSubmitted: 0, totalActions: 1 },
  ]);

  await User.findByIdAndUpdate(studentOne._id, {
    $set: {
      currentStreak: 3,
      longestStreak: 3,
      lastActivityDate: today,
      savedCourses: [createdCourses[2].course._id],
    },
  });

  // Evaluate and award real earned achievements for Student One
  await checkAndAwardAchievements(studentOne._id);

  // Seed Announcements
  await Announcement.create({
    author: admin._id,
    scope: 'platform',
    title: 'Welcome to Upward Learning Management System (Demo Environment)',
    content:
      'Explore published courses, track daily study goals, practice hands-on exercises, and earn verifiable completion certificates.',
    priority: 'important',
  });

  await Announcement.create({
    author: instructorOne._id,
    scope: 'course',
    course: nodePkg.course._id,
    title: 'Module 2 Practice Lab Now Open',
    content: 'Complete the Streaming Files lesson to unlock the Practice Lab activity on safe file streaming.',
    priority: 'normal',
  });

  await Notification.create({
    recipient: studentOne._id,
    type: 'announcement',
    title: 'Welcome to Upward',
    message: 'Your demonstration student workspace is ready. Continue learning Node.js Fundamentals!',
    link: '/student',
  });

  await ActivityLog.create({
    actor: admin._id,
    action: 'Initialized demonstration environment',
    targetType: 'System',
    details: 'Seeded 8 educational courses, demo accounts, and initial learning records.',
  });

  console.log('Demonstration data seeded successfully!');
  console.log('Demo Accounts (Password for all: UpwardDemo!2026):');
  console.log('  Student:    student@upward.demo');
  console.log('  Instructor: kavita.instructor@upward.demo');
  console.log('  Admin:      admin@upward.demo');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});

# Upward — Learning Management System

**Tagline:** Learning Management System  
**Course Context:** Backend Development Fundamentals (BDF) — Undergraduate B.Tech CSE Project

---

## 1. Project Overview & Academic Objective

**Upward** is a full-stack Learning Management System (LMS) designed to look and behave like a modern educational SaaS platform while keeping its backend and database implementation clean, understandable, and firmly grounded in core Node.js, Express.js, MongoDB, and Mongoose fundamentals.

Its academic objective is to demonstrate practical full-stack engineering—authentication, role-based access control, REST API design, file uploads and Node.js streaming, PDF generation, schema modeling, and genuine MongoDB persistence—without unnecessary enterprise complexity.

---

## 2. Technology Stack

- **Frontend:** React 18, JavaScript & JSX, Vite, Tailwind CSS v4, React Router v6, Framer Motion, Recharts, Lucide React
- **Backend:** Node.js, Express.js, JavaScript (CommonJS), `bcrypt`, `jsonwebtoken`, `cookie-parser`, `express-rate-limit`, `multer`, `pdfkit`, `dotenv`, `cors`, plus built-in `fs`, `fs/promises`, `path`, `crypto`
- **Database:** MongoDB & Mongoose (`^8.9.5`) supporting local MongoDB or MongoDB Atlas

---

## 3. Existing LMS Modules (`16` Complete Modules) & User Roles

### Roles
- **Student:** Discovers and enrolls in free published courses, progresses sequentially through lessons, completes Practice Lab tasks, takes server-timed quizzes, earns 16 achievements and daily streaks, generates/downloads PDF certificates, writes reviews/notes/bookmarks, manages study planner tasks, and joins course discussions.
- **Instructor:** Builds courses, modules, lessons, video/document resources, practice activities, and quizzes; previews/publishes courses; evaluates student practice submissions; views learner progress & analytics; moderates own course discussions; publishes/edits course announcements.
- **Admin:** Manages platform users and roles (protecting the last active administrator), manages course categories (cascading category renames), archives/restores courses, resolves moderation reports, publishes/edits platform announcements, views platform analytics, and audits `ActivityLog`.

### Modules Overview
1. **Authentication & Account Management** (student-only registration, login, logout, profile photo, password change)
2. **Personalized Learning Dashboard** (Continue Learning, goal, streak, weekly Recharts bar chart)
3. **Course Discovery & Library** (search, category/difficulty/sort filters, course detail, reviews & reporting)
4. **My Learning** (in-progress/completed filtering, resume pointer)
5. **Interactive Learning Workspace** (sequential lock rules, text, code examples, HTTP Range videos, PDF preview, distraction-free toggle, integrated notes & Q&A)
6. **Practice Lab & Activities** (text/code/file submissions, instructor grading, feedback & retries)
7. **Quizzes & Knowledge Checks** (server-enforced timers `expiresAt`, pre-submit answer stripping, backend grading)
8. **Learning Progress & Analytics** (Recharts analytics & unified progress calculation)
9. **Badges & Achievements** (16 custom SVG achievements checked dynamically on backend milestones)
10. **Learning Streaks & Daily Goals** (timezone-aware daily activity tracking + 84-day activity calendar)
11. **Certificates & Verification** (backend eligibility gate, PDFKit A4 download stream, public `/verify/:certificateId`)
12. **Course Discussions & Community** (threads, replies, non-self accepted answers, pinning & reporting)
13. **Personal Learning Toolkit** (private notes, saved courses & bookmarks, study planner)
14. **Instructor Course Studio** (builder, publish validation, learners roster, evaluation queue)
15. **Notifications & Announcements** (MongoDB notifications with unread counter + course/platform announcements)
16. **Platform Administration** (users, categories, course oversight, moderation, activity logs)

---

## 4. Final Project Structure

```text
Upward/
├── backend/
│   ├── config/
│   │   ├── db.js                  # Mongoose connection helper
│   │   └── badges.js              # Static metadata for all 16 badges
│   ├── middleware/
│   │   ├── auth.js                # protect, optionalAuth, requireRole, ObjectId checks
│   │   ├── errorHandler.js        # Centralized Multer / Mongoose / HTTP error handler
│   │   └── upload.js              # Purpose-scoped Multer disk storage & MIME/ext validation
│   ├── models/
│   │   ├── User.js                # User (learners, instructors, admins, bookmarks, badges)
│   │   ├── Course.js              # Course, Category
│   │   ├── Learning.js            # Lesson, Enrollment, Note, StudyTask
│   │   ├── Assessment.js          # PracticeActivity, PracticeSubmission, Quiz, QuizAttempt
│   │   ├── Engagement.js          # Discussion, Review, DailyActivity
│   │   ├── Communication.js       # Notification, Announcement
│   │   └── Platform.js            # Certificate, UploadedFile, ActivityLog
│   ├── routes/
│   │   ├── authRoutes.js          # /api/v1/auth
│   │   ├── userRoutes.js          # /api/v1/users
│   │   ├── courseRoutes.js        # /api/v1/courses & /api/v1/reviews
│   │   ├── learningRoutes.js      # /api/v1/lessons & /api/v1/enrollments
│   │   ├── toolkitRoutes.js       # /api/v1/notes, /api/v1/saved, /api/v1/planner
│   │   ├── practiceRoutes.js      # /api/v1/practice & /api/v1/submissions
│   │   ├── quizRoutes.js          # /api/v1/quizzes & /api/v1/attempts
│   │   ├── progressRoutes.js      # /api/v1/progress & /api/v1/activity
│   │   ├── engagementRoutes.js    # /api/v1/discussions & /api/v1/achievements
│   │   ├── communicationRoutes.js # /api/v1/notifications & /api/v1/announcements
│   │   ├── certificateRoutes.js   # /api/v1/certificates
│   │   ├── fileRoutes.js          # /api/v1/files
│   │   └── adminRoutes.js         # /api/v1/admin
│   ├── utils/
│   │   ├── helpers.js             # Regex escape, timezone strings, rating recalc, notifications
│   │   ├── learningProgress.js    # Unified curriculum state, batch calculator, streaks, badges
│   │   └── certificatePdf.js      # PDFKit A4 landscape certificate generator
│   ├── uploads/                   # Local disk storage organized by purpose
│   ├── .env.example
│   ├── package.json
│   ├── seed.js                    # Safe educational demonstration data seeder
│   └── server.js                  # Express entrypoint & middleware pipeline
├── database/
│   └── setup.js                   # Explicit 19-collection & index initializer
├── frontend/                      # React + Vite + Tailwind CSS v4 client workspace
├── Upward.postman_collection.json # Complete Postman REST API demonstration collection
├── SKILL.md                       # UI/UX craft and light-theme design guidelines
└── README.md
```

---

## 5. Backend Architecture & Request Lifecycle

Incoming requests flow sequentially through `backend/server.js`:
1. Startup check validates `JWT_SECRET` before connecting MongoDB and binding `PORT`.
2. `cors()` + state-changing `Origin`/`Referer` check validate browser requests.
3. `express.json()`, `express.urlencoded()`, `cookieParser()`, and concise request logging run.
4. `/api/v1/health` reports server & database readiness; `/api/v1` middleware returns HTTP `503` if MongoDB disconnects.
5. Route groups execute `protect` (verifying JWT + checking live `User.isActive` in MongoDB), `requireRole(...)`, and `validateObjectId(...)` before running direct Mongoose queries and returning JSON.
6. Unknown `/api/v1/*` paths return `404`; thrown errors flow cleanly to `errorHandler.js` without exposing stack traces.

---

## 6. MongoDB Setup, Collections & Relationships

### Connection Configuration (`backend/.env.example`)
Copy `backend/.env.example` to `backend/.env` and configure:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/upward_lms
JWT_SECRET=replace_with_a_long_random_secret_string_for_upward_lms
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```
Both local MongoDB (`mongodb://127.0.0.1:27017/upward_lms`) and MongoDB Atlas SRV URIs are supported via `MONGODB_URI`.

### Collections (`19` Collections Grouped Across `7` Model Files)
| Model File | Registered Mongoose Models & MongoDB Collections | Key Unique Constraints & Relationships |
|---|---|---|
| `User.js` | `User` (`users`) | Unique `email`; `passwordHash` (`select: false`); `bookmarks`, `earnedAchievements` |
| `Course.js` | `Course` (`courses`), `Category` (`categories`) | Unique `Category.name` & `slug`; `Course.instructor -> User`, embedded `modules` |
| `Learning.js` | `Lesson` (`lessons`), `Enrollment` (`enrollments`), `Note` (`notes`), `StudyTask` (`studytasks`) | Unique compound `{ student, course }` on `Enrollment`; `Lesson.course -> Course` |
| `Assessment.js` | `PracticeActivity` (`practiceactivities`), `PracticeSubmission` (`practicesubmissions`), `Quiz` (`quizzes`), `QuizAttempt` (`quizattempts`) | Activities & quizzes link to `Course` & optional `Lesson`; attempts store server `expiresAt` |
| `Engagement.js` | `Discussion` (`discussions`), `Review` (`reviews`), `DailyActivity` (`dailyactivities`) | Unique `{ course, student }` on `Review`; unique `{ user, dateStr }` on `DailyActivity` |
| `Communication.js` | `Notification` (`notifications`), `Announcement` (`announcements`) | Recipient/course scoped feeds indexed by `recipient`/`scope` + `createdAt` |
| `Platform.js` | `Certificate` (`certificates`), `UploadedFile` (`uploadedfiles`), `ActivityLog` (`activitylogs`) | Unique `certificateId` & `{ student, course }` on `Certificate` |

Inspect the database visually in **MongoDB Compass** using your `MONGODB_URI` (`upward_lms`).

---

## 7. Installation, Database Initialization & Running Locally

### Prerequisites
- **Node.js** v18+ and **npm**
- **MongoDB** Community Server running locally (or valid MongoDB Atlas URI in `backend/.env`)

### 1. Install Dependencies
```bash
cd backend
npm install

cd ../frontend
npm install
```

### 2. Initialize Collections & Indexes (Non-Destructive)
From the `Upward/` project root:
```bash
node database/setup.js
```
*(Safe to run repeatedly: creates missing collections, syncs indexes, and preserves all existing data.)*

### 3. Seed Demonstration Data (Optional)
```bash
cd backend
npm run seed
```
- **Safe by default:** `npm run seed` checks `User.countDocuments()` and skips seeding if records already exist.
- **Explicit reset guard:** Resetting wipes seeded collections and tracked uploads; it requires passing `--reset --confirm` intentionally (never run against production/saved work unless you specifically want a fresh demo reset):
  ```bash
  node seed.js --reset --confirm
  ```

### 4. Start Backend & Frontend
Open two terminals inside `Upward/`:
```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — Frontend Client (http://localhost:5173, proxies /api -> :5000)
cd frontend
npm run dev
```

Production frontend bundle check:
```bash
cd frontend
npm run build
```

---

## 8. Demonstration Accounts *(Seed Data)*

Password for all seeded demo accounts: `UpwardDemo!2026`

| Role | Email | Role Scope |
|---|---|---|
| **Student** | `student@upward.demo` | Active learner with 3 enrollments, 3-day streak, notes & certificate |
| **Student (2)** | `vikram.student@upward.demo` | Additional student record for leaderboard/discussions |
| **Instructor** | `kavita.instructor@upward.demo` | Owns backend/database courses & pending submission reviews |
| **Instructor (2)** | `rohan.instructor@upward.demo` | Owns Python/CS/Git courses |
| **Admin** | `admin@upward.demo` | Platform oversight, categories, moderation & activity logs |

---

## 9. Important REST API Endpoints (`/api/v1`) & Postman Testing

Import [`Upward.postman_collection.json`](Upward.postman_collection.json) directly into Postman. Postman's cookie jar automatically retains the `upward_token` HTTP-only cookie after **Login** or **Register**.

| Prefix | Domain | Key Operations |
|---|---|---|
| `/api/v1/health` | Health | `GET` live MongoDB readyState check |
| `/api/v1/auth` | Auth | `POST /register` (student only), `POST /login`, `POST /logout`, `GET /me` |
| `/api/v1/users` | Users | `PUT /profile`, `PUT /password`, `GET /search` |
| `/api/v1/courses` & `/reviews` | Courses | Catalog filter/sort, instructor builder, module reorder, publish validation, reviews |
| `/api/v1/lessons` & `/enrollments` | Learning | Enrollment (`409` dup guard), sequential lesson lock (`403 LESSON_LOCKED`), completion |
| `/api/v1/notes`, `/saved`, `/planner` | Toolkit | Private notes, wishlist/bookmarks (with enrollment verification), study planner |
| `/api/v1/practice` & `/submissions` | Practice | Activities CRUD, student text/code/file submissions, instructor evaluation & feedback |
| `/api/v1/quizzes` & `/attempts` | Assessments | Quizzes CRUD, server-timed attempt start, backend grading, post-submit review |
| `/api/v1/progress` & `/activity` | Analytics | Batched dashboards, module progress, Recharts metrics, 84-day streak heatmap |
| `/api/v1/discussions` & `/achievements` | Engagement | Threaded Q&A, non-self answer acceptance, 16 backend-evaluated badges |
| `/api/v1/notifications` & `/announcements` | Comms | Unread alerts, course/platform announcement create/edit/delete |
| `/api/v1/certificates` | Credentials | Eligibility check, PDFKit download stream, public `GET /verify/:certificateId` |
| `/api/v1/files` | File I/O | Purpose-scoped Multer upload, HTTP `Range` (`206`) video streaming, stream download |
| `/api/v1/admin` | Admin | Users/roles (last-admin guard), category CRUD (+ cascade rename), moderation, logs |

---

## 10. Authentication, RBAC & File Streaming Architecture

- **Authentication:** `bcrypt` (cost 10) password hashing; `passwordHash` marked `select: false`; JWT signed with `JWT_SECRET` and delivered strictly via `HttpOnly` cookie (`SameSite=Lax` default); `protect` middleware verifies account existence & active status (`user.isActive`) against MongoDB on every request.
- **Authorization:** Role middleware (`requireRole('admin')`, `requireRole('instructor')`, `requireRole('student')`) paired with per-resource ownership checks (`course.instructor === req.user._id`, `note.owner === req.user._id`).
- **File System & Streams (`fileRoutes.js` & `upload.js`):** Files save outside webroot under `backend/uploads/<purpose>/` using randomized `crypto.randomBytes` names, path traversal guards (`resolveSafeUploadPath`), HTTP `206` byte-range streaming for lesson videos, strict `403` blocking of inline `/stream` on uploaded practice submissions (requiring authenticated `Content-Disposition: attachment` `/download`), and `PDFDocument.pipe(res)` for certificates.

---

## 11. BDF Syllabus Alignment & Viva Demonstration Sequence

- **Node.js & NPM:** Async `connectDatabase().then(app.listen)`, native `fs`/`fs/promises`/`path`/`crypto` (`fileRoutes.js`, `upload.js`), `node --watch`.
- **Express Middleware & REST:** Ordered pipeline in `server.js`, parameterized routers (`routes/*.js`), `validateObjectId`, centralized `errorHandler.js`.
- **MongoDB & Mongoose:** 7 domain schema files defining 19 collections, `ObjectId` references, `.populate()`, compound unique indexes (`Enrollment`, `Certificate`, `Review`, `DailyActivity`), query indexes, sorting/filtering/pagination.
- **Security & Streams:** Bcrypt + JWT cookies (`authRoutes.js`, `auth.js`), Multer + `fs.createReadStream` video Range & download streams (`fileRoutes.js`), PDFKit streams (`certificatePdf.js`).

### Suggested Viva Demo Flow
1. Start MongoDB + `node database/setup.js` + open `upward_lms` in MongoDB Compass.
2. Run `backend` (`npm run dev`) & `frontend` (`npm run dev`), check `GET /api/v1/health`.
3. Register a new student → confirm `role: 'student'` & `passwordHash` in Compass; attempt `GET /api/v1/admin/users` → show `403`.
4. Log in as Instructor (`kavita.instructor@upward.demo`) → show course builder publish validation (`400`), review a practice submission.
5. Log in as Student (`student@upward.demo`) → trigger sequential lock (`403 LESSON_LOCKED`), complete a lesson, view updated progress/streak/badge unlock.
6. Attempt a timed quiz → show network tab hides `correctOptionIndex`, submit → show backend grading.
7. Stream/download a PDF certificate and test `/verify/:certificateId`.

---

## 12. Known Limitations
- Automated testing uses isolated test scripts against `upward_lms_test` rather than a continuous CI browser runner; video embeds rely on valid external URLs or uploaded MP4/WebM files (`<= 50 MB`).

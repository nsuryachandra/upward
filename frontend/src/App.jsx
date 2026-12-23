import { Routes, Route } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout';
import AppLayout from './layouts/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';
import AuthStudioShell from './components/AuthStudioShell';

// Public & Auth
import HomeWithIntro from './pages/public/HomeWithIntro';
import CourseCatalogPage from './pages/public/CourseCatalogPage';
import CourseDetailPage from './pages/public/CourseDetailPage';
import VerifyCertificatePage from './pages/public/VerifyCertificatePage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import NotFoundPage from './pages/system/NotFoundPage';

// Shared
import SettingsPage from './pages/shared/SettingsPage';
import NotificationsPage from './pages/shared/NotificationsPage';
import DiscussionsPage from './pages/shared/DiscussionsPage';
import AnnouncementsPage from './pages/shared/AnnouncementsPage';

// Student
import StudentDashboard from './pages/student/StudentDashboard';
import MyLearningPage from './pages/student/MyLearningPage';
import LearningWorkspacePage from './pages/student/LearningWorkspacePage';
import PracticeLabPage from './pages/student/PracticeLabPage';
import PracticeDetailPage from './pages/student/PracticeDetailPage';
import AssessmentsPage from './pages/student/AssessmentsPage';
import QuizAttemptPage from './pages/student/QuizAttemptPage';
import ProgressAnalyticsPage from './pages/student/ProgressAnalyticsPage';
import AchievementsPage from './pages/student/AchievementsPage';
import CertificatesPage from './pages/student/CertificatesPage';
import NotesPage from './pages/student/NotesPage';
import SavedItemsPage from './pages/student/SavedItemsPage';
import PlannerPage from './pages/student/PlannerPage';

// Instructor
import InstructorDashboard from './pages/instructor/InstructorDashboard';
import InstructorCoursesPage from './pages/instructor/InstructorCoursesPage';
import CourseBuilderPage from './pages/instructor/CourseBuilderPage';
import CoursePreviewPage from './pages/instructor/CoursePreviewPage';
import InstructorLearnersPage from './pages/instructor/InstructorLearnersPage';
import InstructorPracticePage from './pages/instructor/InstructorPracticePage';
import InstructorAssessmentsPage from './pages/instructor/InstructorAssessmentsPage';
import InstructorSubmissionsPage from './pages/instructor/InstructorSubmissionsPage';
import InstructorAnalyticsPage from './pages/instructor/InstructorAnalyticsPage';

// Admin
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminCoursesPage from './pages/admin/AdminCoursesPage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminModerationPage from './pages/admin/AdminModerationPage';
import AdminAnalyticsPage from './pages/admin/AdminAnalyticsPage';
import AdminActivityPage from './pages/admin/AdminActivityPage';

export default function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomeWithIntro />} />
        <Route path="/courses" element={<CourseCatalogPage />} />
        <Route path="/courses/:courseId" element={<CourseDetailPage />} />
        <Route path="/verify" element={<VerifyCertificatePage />} />
        <Route path="/verify/:certificateId" element={<VerifyCertificatePage />} />
      </Route>

      <Route element={<AuthStudioShell />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      {/* Student Routes */}
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<StudentDashboard />} />
        <Route path="explore" element={<CourseCatalogPage insideWorkspace />} />
        <Route path="explore/:courseId" element={<CourseDetailPage insideWorkspace />} />
        <Route path="my-learning" element={<MyLearningPage />} />
        <Route path="learn/:courseId/:lessonId" element={<LearningWorkspacePage />} />
        <Route path="practice" element={<PracticeLabPage />} />
        <Route path="practice/:activityId" element={<PracticeDetailPage />} />
        <Route path="assessments" element={<AssessmentsPage />} />
        <Route path="assessments/:quizId" element={<QuizAttemptPage />} />
        <Route path="progress" element={<ProgressAnalyticsPage />} />
        <Route path="achievements" element={<AchievementsPage />} />
        <Route path="certificates" element={<CertificatesPage />} />
        <Route path="discussions" element={<DiscussionsPage />} />
        <Route path="notes" element={<NotesPage />} />
        <Route path="saved" element={<SavedItemsPage />} />
        <Route path="planner" element={<PlannerPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      {/* Instructor Routes */}
      <Route
        path="/instructor"
        element={
          <ProtectedRoute allowedRoles={['instructor']}>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<InstructorDashboard />} />
        <Route path="courses" element={<InstructorCoursesPage />} />
        <Route path="courses/create" element={<CourseBuilderPage />} />
        <Route path="courses/:courseId/edit" element={<CourseBuilderPage />} />
        <Route path="courses/:courseId/preview" element={<CoursePreviewPage />} />
        <Route path="learners" element={<InstructorLearnersPage />} />
        <Route path="practice" element={<InstructorPracticePage />} />
        <Route path="assessments" element={<InstructorAssessmentsPage />} />
        <Route path="submissions" element={<InstructorSubmissionsPage />} />
        <Route path="analytics" element={<InstructorAnalyticsPage />} />
        <Route path="discussions" element={<DiscussionsPage />} />
        <Route path="announcements" element={<AnnouncementsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      {/* Admin Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="courses" element={<AdminCoursesPage />} />
        <Route path="categories" element={<AdminCategoriesPage />} />
        <Route path="moderation" element={<AdminModerationPage />} />
        <Route path="analytics" element={<AdminAnalyticsPage />} />
        <Route path="announcements" element={<AnnouncementsPage />} />
        <Route path="activity" element={<AdminActivityPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      {/* 404 Fallback */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

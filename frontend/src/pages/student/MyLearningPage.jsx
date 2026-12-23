import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowRight, BookOpen, CheckCircle2 } from 'lucide-react';
import { api } from '../../lib/api';
import CourseArtwork from '../../components/CourseArtwork';
import {
  PageHeader,
  SegmentedControl,
  ProgressBar,
  StatusPill,
  EmptyState,
  ErrorBanner,
  SkeletonBlock,
} from '../../components/Primitives';
import { StaggerGroup, StaggerItem, TactileWrapper } from '../../components/MotionPrimitives';

export default function MyLearningPage() {
  const [enrollments, setEnrollments] = useState([]);
  const [filterStatus, setFilterStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (filterStatus !== 'all') params.set('status', filterStatus);
      if (search.trim()) params.set('search', search.trim());
      const res = await api.get(`/enrollments/my?${params.toString()}`);
      setEnrollments(res.enrollments || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filterStatus, search]);

  useEffect(() => {
    const t = setTimeout(() => load(), 180);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div>
      <PageHeader
        kicker="Personal Library"
        title="My Learning"
        subtitle="Resume active courses, review completed curricula, and monitor requirement completion."
        rightSlot={
          <Link to="/student/explore" className="ui-btn-primary px-4 py-2 text-xs font-semibold">
            Find New Courses
          </Link>
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <SegmentedControl
          layoutId="my-learning-tabs"
          value={filterStatus}
          onChange={setFilterStatus}
          options={[
            { value: 'all', label: 'All Enrolled' },
            { value: 'active', label: 'In Progress' },
            { value: 'completed', label: 'Completed' },
          ]}
        />

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[var(--ui-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter enrolled courses..."
            className="ui-input pl-9"
          />
        </div>
      </div>

      {error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <SkeletonBlock className="h-72" />
          <SkeletonBlock className="h-72" />
          <SkeletonBlock className="h-72" />
        </div>
      ) : enrollments.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={
            filterStatus === 'completed'
              ? 'No completed courses yet'
              : 'No enrolled courses found'
          }
          description={
            filterStatus === 'completed'
              ? 'Finish all required lessons, practice activities, and quizzes in a course to complete it.'
              : 'Enroll in a course from the library to start tracking your progress here.'
          }
          action={
            <Link to="/student/explore" className="ui-btn-primary px-4 py-2 text-xs font-semibold">
              Explore Course Library
            </Link>
          }
        />
      ) : (
        <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {enrollments.map((enr) => {
            const resumeLessonId = enr.lastAccessedLesson?._id || enr.firstLessonId;
            return (
              <StaggerItem key={enr._id}>
                <TactileWrapper className="h-full">
                  <div className="ui-card ui-card-interactive overflow-hidden flex flex-col h-full group">
                <CourseArtwork
                  theme={enr.course.artworkTheme}
                  thumbnailUrl={enr.course.thumbnailUrl}
                  title={enr.course.title}
                  category={enr.course.category}
                  className="h-36"
                />
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <StatusPill status={enr.status} />
                      <span className="font-mono-num text-[11px] text-[var(--ui-muted)]">
                        {enr.completedLessonCount}/{enr.totalLessonCount} lessons
                      </span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[var(--ui-ink)] mt-2">
                      {enr.course.title}
                    </h3>
                    {enr.lastAccessedLesson && enr.status !== 'completed' && (
                      <p className="text-[11px] text-[var(--ui-muted)] mt-1 truncate">
                        Last lesson: {enr.lastAccessedLesson.title}
                      </p>
                    )}
                    {enr.completedAt && (
                      <p className="text-[11px] text-[var(--ui-ok)] mt-1 inline-flex items-center gap-1 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Completed {new Date(enr.completedAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>

                  <div className="space-y-3">
                    <ProgressBar value={enr.progressPercent} showLabel />
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <Link
                        to={
                          resumeLessonId
                            ? `/student/learn/${enr.course._id}/${resumeLessonId}`
                            : `/student/explore/${enr.course._id}`
                        }
                        className="ui-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5 flex-1 justify-center"
                      >
                        {enr.status === 'completed' ? 'Review Course' : 'Resume Learning'}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                      {enr.isEligibleForCertificate && (
                        <Link
                          to="/student/certificates"
                          className="ui-btn-ghost px-3 py-2 text-xs font-semibold"
                        >
                          Certificate
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
                  </div>
                </TactileWrapper>
              </StaggerItem>
            );
          })}
        </StaggerGroup>
      )}
    </div>
  );
}

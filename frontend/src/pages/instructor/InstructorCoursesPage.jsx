import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Layers, Eye, Edit3, Users } from 'lucide-react';
import { api } from '../../lib/api';
import CourseArtwork from '../../components/CourseArtwork';
import {
  PageHeader,
  StatusPill,
  EmptyState,
  ErrorBanner,
  SkeletonBlock,
} from '../../components/Primitives';
import { StaggerGroup, StaggerItem, TactileWrapper } from '../../components/MotionPrimitives';

export default function InstructorCoursesPage() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/courses/instructor/mine');
      setCourses(res.courses || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Course Studio"
        title="My Courses"
        subtitle="Build modules, upload resources, configure assessments, and manage publishing status."
        rightSlot={
          <Link
            to="/instructor/courses/create"
            className="ui-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Create Course
          </Link>
        }
      />

      {error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <SkeletonBlock className="h-72" />
          <SkeletonBlock className="h-72" />
        </div>
      ) : courses.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="Your Course Studio is empty"
          description="Create your first course draft to structure modules, lessons, practice exercises, and quizzes."
          action={
            <Link to="/instructor/courses/create" className="ui-btn-primary px-4 py-2 text-xs font-semibold">
              Create First Course
            </Link>
          }
        />
      ) : (
        <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((c) => (
            <StaggerItem key={c._id}>
              <TactileWrapper className="h-full">
                <div className="ui-card ui-card-interactive overflow-hidden flex flex-col justify-between h-full group">
              <CourseArtwork
                theme={c.artworkTheme}
                thumbnailUrl={c.thumbnailUrl}
                title={c.title}
                category={c.category}
                className="h-36"
              />
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <StatusPill status={c.status} />
                    <span className="font-mono-num text-[11px] text-[var(--ui-muted)] inline-flex items-center gap-1">
                      <Users className="w-3 h-3" /> {c.enrollmentCount || 0}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[var(--ui-ink)] mt-2">
                    {c.title}
                  </h3>
                  <p className="text-[11px] font-mono-num text-[var(--ui-muted)] mt-1.5">
                    {c.moduleCount} modules · {c.lessonCount} lessons · {c.activityCount} practice · {c.quizCount} quizzes
                  </p>
                </div>

                <div className="pt-3 border-t border-[var(--ui-line)] flex items-center gap-2">
                  <Link
                    to={`/instructor/courses/${c._id}/edit`}
                    className="ui-btn-primary flex-1 py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit Studio
                  </Link>
                  <Link
                    to={`/instructor/courses/${c._id}/preview`}
                    className="ui-btn-ghost px-3 py-2 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Preview
                  </Link>
                </div>
              </div>
                </div>
              </TactileWrapper>
            </StaggerItem>
          ))}
        </StaggerGroup>
      )}
    </div>
  );
}

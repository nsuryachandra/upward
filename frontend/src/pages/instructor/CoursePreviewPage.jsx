import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, FlaskConical, ClipboardCheck, CheckCircle2, Edit3 } from 'lucide-react';
import { api } from '../../lib/api';
import CourseArtwork from '../../components/CourseArtwork';
import { StatusPill, SkeletonBlock, ErrorBanner } from '../../components/Primitives';

export default function CoursePreviewPage() {
  const { courseId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/courses/${courseId}`)
      .then((res) => setData(res))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [courseId]);

  if (loading) return <SkeletonBlock className="h-96" />;
  if (error || !data?.course) return <ErrorBanner message={error || 'Course not found.'} />;

  const { course, lessons = [], activities = [], quizzes = [] } = data;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          to={`/instructor/courses/${courseId}/edit`}
          className="ui-btn-ghost px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Course Editor
        </Link>
        <div className="flex items-center gap-2">
          <StatusPill status={course.status} />
          <Link
            to={`/instructor/courses/${courseId}/edit`}
            className="ui-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Edit Course
          </Link>
        </div>
      </div>

      <div className="ui-card overflow-hidden">
        <CourseArtwork
          theme={course.artworkTheme}
          thumbnailUrl={course.thumbnailUrl}
          title={course.title}
          category={course.category}
          className="h-48"
        />
        <div className="p-6 space-y-4">
          <p className="ui-kicker text-[var(--ui-accent)]">Instructor Course Preview</p>
          <h1 className="font-display text-2xl font-bold text-[var(--ui-ink)]">{course.title}</h1>
          <p className="text-sm text-[var(--ui-ink-soft)] leading-relaxed">{course.description}</p>

          {course.learningObjectives?.length > 0 && (
            <div className="pt-3 border-t border-[var(--ui-line)] grid grid-cols-1 sm:grid-cols-2 gap-2">
              {course.learningObjectives.map((o, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-[var(--ui-ink-soft)]">
                  <CheckCircle2 className="w-4 h-4 text-[var(--ui-ok)] shrink-0" />
                  <span>{o}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="ui-card p-6 space-y-4">
        <h2 className="font-display text-lg font-bold">Curriculum Structure</h2>
        {(course.modules || [])
          .slice()
          .sort((a, b) => a.order - b.order)
          .map((mod, idx) => (
            <div key={mod._id} className="ui-inset rounded-[14px] p-4 space-y-2">
              <h3 className="font-display text-sm font-bold">
                Module {idx + 1}: {mod.title}
              </h3>
              <div className="space-y-1.5 text-xs">
                {lessons
                  .filter((l) => String(l.moduleId) === String(mod._id))
                  .map((l) => (
                    <div key={l._id} className="bg-white rounded-[9px] px-3 py-2 flex items-center gap-2">
                      <BookOpen className="w-3.5 h-3.5 text-[var(--ui-accent)]" />
                      <span className="font-medium">{l.title}</span>
                    </div>
                  ))}
                {activities
                  .filter((a) => String(a.moduleId) === String(mod._id))
                  .map((a) => (
                    <div key={a._id} className="bg-white rounded-[9px] px-3 py-2 flex items-center gap-2">
                      <FlaskConical className="w-3.5 h-3.5 text-[var(--ui-warn)]" />
                      <span className="font-medium">Practice: {a.title}</span>
                    </div>
                  ))}
                {quizzes
                  .filter((q) => String(q.moduleId) === String(mod._id))
                  .map((q) => (
                    <div key={q._id} className="bg-white rounded-[9px] px-3 py-2 flex items-center gap-2">
                      <ClipboardCheck className="w-3.5 h-3.5 text-[var(--ui-ok)]" />
                      <span className="font-medium">Quiz: {q.title}</span>
                    </div>
                  ))}
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}

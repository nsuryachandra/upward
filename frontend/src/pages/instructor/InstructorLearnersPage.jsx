import { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import { api } from '../../lib/api';
import {
  PageHeader,
  ProgressBar,
  StatusPill,
  EmptyState,
  ErrorBanner,
  SkeletonBlock,
} from '../../components/Primitives';

export default function InstructorLearnersPage() {
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [learners, setLearners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/courses/instructor/mine')
      .then((res) => {
        const list = res.courses || [];
        setCourses(list);
        if (list.length > 0) setSelectedCourseId(list[0]._id);
        else setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!selectedCourseId) return;
    setLoading(true);
    setError('');
    api
      .get(`/enrollments/course/${selectedCourseId}/learners`)
      .then((res) => setLearners(res.learners || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [selectedCourseId]);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Cohort Oversight"
        title="Enrolled Learners"
        subtitle="Inspect learner progress, completed lessons, assessment averages, and practice feedback history."
        rightSlot={
          courses.length > 0 && (
            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="ui-input w-auto min-w-[240px]"
            >
              {courses.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.title}
                </option>
              ))}
            </select>
          )
        }
      />

      {error ? (
        <ErrorBanner message={error} />
      ) : loading ? (
        <SkeletonBlock className="h-64" />
      ) : courses.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No courses created yet"
          description="Create and publish a course first to view enrolled learners."
        />
      ) : learners.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No learners enrolled in this course yet"
          description="Once students enroll in this course, their progress and assessment metrics will appear here."
        />
      ) : (
        <div className="ui-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[var(--ui-surface-subtle)] border-b border-[var(--ui-line)] text-[var(--ui-muted)]">
                  <th className="p-4 font-semibold">Learner</th>
                  <th className="p-4 font-semibold">Status</th>
                  <th className="p-4 font-semibold">Course Progress</th>
                  <th className="p-4 font-semibold font-mono-num">Lessons</th>
                  <th className="p-4 font-semibold font-mono-num">Practice</th>
                  <th className="p-4 font-semibold font-mono-num">Avg Quiz</th>
                  <th className="p-4 font-semibold">Last Active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ui-line)]">
                {learners.map((l) => (
                  <tr key={l._id}>
                    <td className="p-4">
                      <p className="font-bold text-[var(--ui-ink)]">{l.student?.name}</p>
                      <p className="text-[11px] text-[var(--ui-muted)]">{l.student?.email}</p>
                    </td>
                    <td className="p-4">
                      <StatusPill status={l.status} />
                    </td>
                    <td className="p-4 w-44">
                      <div className="flex items-center gap-2">
                        <ProgressBar value={l.progressPercent} height="h-1.5" />
                        <span className="font-mono-num font-bold w-9 text-right">
                          {l.progressPercent}%
                        </span>
                      </div>
                    </td>
                    <td className="p-4 font-mono-num">{l.completedLessonsCount}</td>
                    <td className="p-4 font-mono-num">{l.practiceSubmissionsCount}</td>
                    <td className="p-4 font-mono-num">
                      {l.averageQuizScore !== null ? `${l.averageQuizScore}%` : '—'}
                    </td>
                    <td className="p-4 font-mono-num text-[var(--ui-muted)]">
                      {l.lastAccessedAt ? new Date(l.lastAccessedAt).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

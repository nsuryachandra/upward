import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Layers,
  Users,
  Inbox,
  CheckCircle2,
  Plus,
  ArrowRight,
  MessageSquare,
} from 'lucide-react';
import { api } from '../../lib/api';
import {
  PageHeader,
  ClayIconWell,
  StatusPill,
  EmptyState,
  ErrorBanner,
  SkeletonBlock,
} from '../../components/Primitives';
import { AnimatedNumber, ScrollReveal } from '../../components/MotionPrimitives';

export default function InstructorDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/progress/instructor-dashboard');
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonBlock className="h-24" />
        <SkeletonBlock className="h-64" />
      </div>
    );
  }

  if (error) return <ErrorBanner message={error} onRetry={load} />;

  const { stats, courseAnalytics, recentSubmissions, recentDiscussions } = data;

  return (
    <div className="space-y-7">
      <PageHeader
        kicker="Instructor Studio"
        title="Teaching Overview"
        subtitle="Manage your courses, review practice submissions, and track learner completion."
        rightSlot={
          <div className="flex items-center gap-2.5">
            <Link to="/instructor/submissions" className="ui-btn-ghost px-4 py-2 text-xs font-semibold">
              Review Queue ({stats.pendingPracticeReviews})
            </Link>
            <Link
              to="/instructor/courses/create"
              className="ui-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Create Course
            </Link>
          </div>
        }
      />

      {/* Hairline-Divided Metric Ledger */}
      <div className="ui-card grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--ui-line)]">
        <div className="p-5 flex items-center gap-3.5">
          <ClayIconWell icon={Layers} tone="accent" />
          <div>
            <p className="ui-kicker">Courses</p>
            <p className="font-mono-num text-2xl font-bold text-[var(--ui-ink)]">
              <AnimatedNumber value={stats.publishedCourses} />
              <span className="text-xs font-normal text-[var(--ui-muted)]">
                {' '}published / {stats.draftCourses} draft
              </span>
            </p>
          </div>
        </div>
        <div className="p-5 flex items-center gap-3.5">
          <ClayIconWell icon={Users} tone="ok" />
          <div>
            <p className="ui-kicker">Enrollments</p>
            <p className="font-mono-num text-2xl font-bold text-[var(--ui-ink)]">
              <AnimatedNumber value={stats.totalEnrollments} />
            </p>
          </div>
        </div>
        <div className="p-5 flex items-center gap-3.5">
          <ClayIconWell icon={CheckCircle2} tone="ok" />
          <div>
            <p className="ui-kicker">Completions</p>
            <p className="font-mono-num text-2xl font-bold text-[var(--ui-ink)]">
              <AnimatedNumber value={stats.completedEnrollments} />
            </p>
          </div>
        </div>
        <div className="p-5 flex items-center gap-3.5">
          <ClayIconWell icon={Inbox} tone="warn" />
          <div>
            <p className="ui-kicker">Pending Reviews</p>
            <p className="font-mono-num text-2xl font-bold text-[var(--ui-ink)]">
              <AnimatedNumber value={stats.pendingPracticeReviews} />
            </p>
          </div>
        </div>
      </div>

      {/* Course Performance Table */}
      <ScrollReveal>
        <section className="ui-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="ui-kicker">Curriculum Portfolio</p>
            <h2 className="font-display text-lg font-bold text-[var(--ui-ink)] mt-0.5">
              Your Courses
            </h2>
          </div>
          <Link to="/instructor/courses" className="text-xs font-semibold text-[var(--ui-accent)] hover:underline">
            Open Course Studio →
          </Link>
        </div>

        {courseAnalytics.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No courses created yet"
            description="Create your first course in the Course Studio to add modules, lessons, practice exercises, and quizzes."
            action={
              <Link to="/instructor/courses/create" className="ui-btn-primary px-4 py-2 text-xs font-semibold">
                Create First Course
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--ui-line)] text-[var(--ui-muted)]">
                  <th className="py-2.5 font-semibold">Course</th>
                  <th className="py-2.5 font-semibold">Status</th>
                  <th className="py-2.5 font-semibold font-mono-num">Enrollments</th>
                  <th className="py-2.5 font-semibold font-mono-num">Avg Progress</th>
                  <th className="py-2.5 font-semibold font-mono-num">Completions</th>
                  <th className="py-2.5 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ui-line)]">
                {courseAnalytics.map((c) => (
                  <tr key={c._id} className="hover:bg-black/[0.015]">
                    <td className="py-3 font-bold text-[var(--ui-ink)]">{c.title}</td>
                    <td className="py-3"><StatusPill status={c.status} /></td>
                    <td className="py-3 font-mono-num">{c.enrollments}</td>
                    <td className="py-3 font-mono-num">{c.averageProgress}%</td>
                    <td className="py-3 font-mono-num">{c.completions}</td>
                    <td className="py-3 text-right">
                      <Link
                        to={`/instructor/courses/${c._id}/edit`}
                        className="font-semibold text-[var(--ui-accent)] hover:underline"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        </section>
      </ScrollReveal>

      {/* Recent Submissions & Discussions */}
      <ScrollReveal delay={0.05}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="ui-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold">Recent Practice Submissions</h3>
            <Link to="/instructor/submissions" className="text-xs font-semibold text-[var(--ui-accent)] hover:underline">
              Review All <ArrowRight className="w-3 h-3 inline" />
            </Link>
          </div>
          {recentSubmissions.length === 0 ? (
            <p className="text-xs text-[var(--ui-muted)] py-4">No learner submissions yet.</p>
          ) : (
            <div className="divide-y divide-[var(--ui-line)]">
              {recentSubmissions.map((s) => (
                <div key={s._id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-[var(--ui-ink)] truncate">
                      {s.student?.name} · {s.activity?.title}
                    </p>
                    <p className="text-[11px] text-[var(--ui-muted)] truncate">{s.course?.title}</p>
                  </div>
                  <StatusPill status={s.status} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="ui-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[var(--ui-accent)]" />
              <h3 className="font-display text-base font-bold">Recent Course Discussions</h3>
            </div>
            <Link to="/instructor/discussions" className="text-xs font-semibold text-[var(--ui-accent)] hover:underline">
              Moderate →
            </Link>
          </div>
          {recentDiscussions.length === 0 ? (
            <p className="text-xs text-[var(--ui-muted)] py-4">No discussion activity yet.</p>
          ) : (
            <div className="divide-y divide-[var(--ui-line)]">
              {recentDiscussions.map((d) => (
                <div key={d._id} className="py-3 text-xs">
                  <p className="font-bold text-[var(--ui-ink)] truncate">{d.title}</p>
                  <p className="text-[11px] text-[var(--ui-muted)] mt-0.5">
                    {d.author?.name} · {d.course?.title} · {d.replies?.length || 0} replies
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
        </div>
      </ScrollReveal>
    </div>
  );
}

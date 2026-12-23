import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  BookOpen,
  FileBadge2,
  ShieldAlert,
  CheckCircle2,
  UserPlus,
  Megaphone,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { api } from '../../lib/api';
import { PageHeader, ClayIconWell, ErrorBanner, SkeletonBlock } from '../../components/Primitives';
import { AnimatedNumber, ScrollReveal, TactileWrapper } from '../../components/MotionPrimitives';

function AdminTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="ui-tooltip text-xs">
      <p className="ui-kicker mb-1">{label}</p>
      <p className="font-mono-num font-bold">{payload[0].value} courses</p>
    </div>
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/dashboard');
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

  if (loading) return <SkeletonBlock className="h-96" />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  const { stats, coursesByCategory, recentLogs } = data;

  return (
    <div className="space-y-7">
      <PageHeader
        kicker="Platform Governance"
        title="Administration Overview"
        subtitle="Monitor platform users, course catalog quality, content moderation, and issued credentials."
        rightSlot={
          <div className="flex items-center gap-2.5">
            <Link to="/admin/announcements" className="ui-btn-ghost px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5">
              <Megaphone className="w-3.5 h-3.5" />
              Announcements
            </Link>
            <Link to="/admin/users" className="ui-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5">
              <UserPlus className="w-3.5 h-3.5" />
              Manage Users
            </Link>
          </div>
        }
      />

      {/* Hairline-Divided Platform Ledger */}
      <div className="ui-card grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--ui-line)]">
        <div className="ui-card p-5 flex items-center gap-3.5">
          <ClayIconWell icon={Users} tone="accent" />
          <div>
            <p className="ui-kicker">Platform Users</p>
            <p className="font-mono-num text-2xl font-bold text-[var(--ui-ink)]">
              <AnimatedNumber value={stats.totalUsers} />
            </p>
            <p className="text-[10.5px] text-[var(--ui-muted)] font-mono-num">
              {stats.studentCount} students · {stats.instructorCount} instructors
            </p>
          </div>
        </div>
        <div className="ui-card p-5 flex items-center gap-3.5">
          <ClayIconWell icon={BookOpen} tone="ok" />
          <div>
            <p className="ui-kicker">Courses</p>
            <p className="font-mono-num text-2xl font-bold text-[var(--ui-ink)]">
              <AnimatedNumber value={stats.publishedCourses} />
            </p>
            <p className="text-[10.5px] text-[var(--ui-muted)] font-mono-num">
              published · {stats.draftCourses} draft
            </p>
          </div>
        </div>
        <div className="ui-card p-5 flex items-center gap-3.5">
          <ClayIconWell icon={FileBadge2} tone="accent" />
          <div>
            <p className="ui-kicker">Certificates</p>
            <p className="font-mono-num text-2xl font-bold text-[var(--ui-ink)]">
              <AnimatedNumber value={stats.issuedCertificates} />
            </p>
            <p className="text-[10.5px] text-[var(--ui-muted)] font-mono-num">
              {stats.completedCourses} course completions
            </p>
          </div>
        </div>
        <div className="ui-card p-5 flex items-center gap-3.5">
          <ClayIconWell icon={ShieldAlert} tone={stats.reportedContent > 0 ? 'danger' : 'ok'} />
          <div>
            <p className="ui-kicker">Moderation Queue</p>
            <p className="font-mono-num text-2xl font-bold text-[var(--ui-ink)]">
              <AnimatedNumber value={stats.reportedContent} />
            </p>
            <p className="text-[10.5px] text-[var(--ui-muted)]">
              {stats.activeUsers} active accounts
            </p>
          </div>
        </div>
      </div>

      {/* Category Distribution & Activity Logs */}
      <ScrollReveal>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 ui-card p-6">
          <p className="ui-kicker">Catalog Distribution</p>
          <h2 className="font-display text-base font-bold text-[var(--ui-ink)] mt-0.5 mb-4">
            Courses by Category
          </h2>
          {coursesByCategory.length === 0 ? (
            <div className="ui-inset rounded-[14px] h-56 flex items-center justify-center text-xs text-[var(--ui-muted)]">
              No courses in the catalog yet.
            </div>
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={coursesByCategory} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="rgba(20,23,28,0.07)" strokeDasharray="2 6" />
                  <XAxis
                    dataKey="category"
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => (v.length > 13 ? `${v.slice(0, 13)}…` : v)}
                    tick={{ fontSize: 10, fill: '#616B78' }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10.5, fill: '#8C95A2', fontFamily: 'IBM Plex Mono' }}
                  />
                  <Tooltip content={<AdminTooltip />} />
                  <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 ui-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="ui-kicker">Audit Trail</p>
              <h2 className="font-display text-base font-bold text-[var(--ui-ink)] mt-0.5">
                Recent Administrative Actions
              </h2>
            </div>
            <Link to="/admin/activity" className="text-xs font-semibold text-[var(--ui-accent)] hover:underline">
              View All →
            </Link>
          </div>
          {recentLogs.length === 0 ? (
            <p className="text-xs text-[var(--ui-muted)] py-6">No administrative actions logged yet.</p>
          ) : (
            <div className="divide-y divide-[var(--ui-line)]">
              {recentLogs.map((log) => (
                <div key={log._id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-[var(--ui-ink)]">{log.action}</p>
                    <p className="text-[11px] text-[var(--ui-muted)]">
                      {log.actor?.name} · {log.details || log.targetType}
                    </p>
                  </div>
                  <span className="font-mono-num text-[10.5px] text-[var(--ui-faint)] shrink-0">
                    {new Date(log.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
        </div>
      </ScrollReveal>

      {/* Quick Governance Cards */}
      <ScrollReveal delay={0.05}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <TactileWrapper>
            <Link to="/admin/moderation" className="block ui-card ui-card-interactive p-5 h-full">
              <p className="ui-kicker text-[var(--ui-accent)]">Safety</p>
              <p className="font-display text-base font-bold mt-1">Moderation Queue ({stats.reportedContent})</p>
              <p className="text-xs text-[var(--ui-muted)] mt-1">Review reported discussions and course reviews.</p>
            </Link>
          </TactileWrapper>
          <TactileWrapper>
            <Link to="/admin/categories" className="block ui-card ui-card-interactive p-5 h-full">
              <p className="ui-kicker text-[var(--ui-accent)]">Taxonomy</p>
              <p className="font-display text-base font-bold mt-1">Course Categories</p>
              <p className="text-xs text-[var(--ui-muted)] mt-1">Add, rename, or deactivate catalog categories.</p>
            </Link>
          </TactileWrapper>
          <TactileWrapper>
            <Link to="/admin/courses" className="block ui-card ui-card-interactive p-5 h-full">
              <p className="ui-kicker text-[var(--ui-accent)]">Catalog Review</p>
              <p className="font-display text-base font-bold mt-1">All Platform Courses</p>
              <p className="text-xs text-[var(--ui-muted)] mt-1">
                {stats.totalEnrollments} total enrollments across {stats.publishedCourses} live courses.
              </p>
            </Link>
          </TactileWrapper>
        </div>
      </ScrollReveal>
    </div>
  );
}

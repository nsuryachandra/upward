import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { TrendingUp, BookOpen, FlaskConical, ClipboardCheck, Flame } from 'lucide-react';
import { api } from '../../lib/api';
import {
  PageHeader,
  ProgressBar,
  ClayIconWell,
  ErrorBanner,
  SkeletonBlock,
  StatusPill,
} from '../../components/Primitives';

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="ui-tooltip text-xs">
      <p className="ui-kicker mb-1">{label}</p>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-4 font-mono-num">
          <span className="text-[var(--ui-muted)]">{entry.name}</span>
          <span className="font-bold text-[var(--ui-ink)]">{entry.value}%</span>
        </div>
      ))}
    </div>
  );
}

export default function ProgressAnalyticsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [streaks, setStreaks] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [aRes, sRes] = await Promise.all([
        api.get('/progress/analytics'),
        api.get('/activity/streaks'),
      ]);
      setAnalytics(aRes);
      setStreaks(sRes);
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
        <SkeletonBlock className="h-28" />
        <SkeletonBlock className="h-72" />
      </div>
    );
  }

  if (error) return <ErrorBanner message={error} onRetry={load} />;

  const { summary, courseProgress, quizPerformance, completionHistory } = analytics;
  const calendar = streaks?.calendar || [];

  return (
    <div className="space-y-7">
      <PageHeader
        kicker="Personal Analytics"
        title="My Learning Progress"
        subtitle="Real completion ratios, quiz scores, module breakdowns, and daily learning consistency."
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="ui-card p-5 flex items-center gap-3.5">
          <ClayIconWell icon={TrendingUp} tone="accent" />
          <div>
            <p className="ui-kicker">Overall Progress</p>
            <p className="font-mono-num text-2xl font-bold text-[var(--ui-ink)]">
              {summary.overallProgress}%
            </p>
          </div>
        </div>
        <div className="ui-card p-5 flex items-center gap-3.5">
          <ClayIconWell icon={BookOpen} tone="ok" />
          <div>
            <p className="ui-kicker">Lessons Done</p>
            <p className="font-mono-num text-2xl font-bold text-[var(--ui-ink)]">
              {summary.completedLessons}
              <span className="text-xs font-normal text-[var(--ui-muted)]">
                {' '}/ {summary.completedLessons + summary.remainingLessons}
              </span>
            </p>
          </div>
        </div>
        <div className="ui-card p-5 flex items-center gap-3.5">
          <ClayIconWell icon={FlaskConical} tone="warn" />
          <div>
            <p className="ui-kicker">Practice Approved</p>
            <p className="font-mono-num text-2xl font-bold text-[var(--ui-ink)]">
              {summary.completedPractice}
              <span className="text-xs font-normal text-[var(--ui-muted)]">
                {' '}/ {summary.completedPractice + summary.pendingPractice}
              </span>
            </p>
          </div>
        </div>
        <div className="ui-card p-5 flex items-center gap-3.5">
          <ClayIconWell icon={ClipboardCheck} tone="accent" />
          <div>
            <p className="ui-kicker">Avg Quiz Score</p>
            <p className="font-mono-num text-2xl font-bold text-[var(--ui-ink)]">
              {summary.averageQuizScore !== null ? `${summary.averageQuizScore}%` : '—'}
            </p>
          </div>
        </div>
      </div>

      {/* 12-Week Learning Activity Calendar & Streak */}
      <section className="ui-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ClayIconWell icon={Flame} tone="warn" />
            <div>
              <p className="ui-kicker">84-Day Consistency Map</p>
              <h2 className="font-display text-lg font-bold text-[var(--ui-ink)]">
                Learning Activity Calendar
              </h2>
            </div>
          </div>
          <div className="flex items-center gap-5 font-mono-num text-xs">
            <span>
              Current Streak: <strong className="text-[var(--ui-ink)]">{streaks?.currentStreak || 0} days</strong>
            </span>
            <span>
              Longest Streak: <strong className="text-[var(--ui-ink)]">{streaks?.longestStreak || 0} days</strong>
            </span>
            <span>
              Today: <strong className="text-[var(--ui-accent-deep)]">{streaks?.completedToday || 0}/{streaks?.dailyGoal || 2}</strong>
            </span>
          </div>
        </div>

        <div className="ui-inset rounded-[14px] p-4 overflow-x-auto">
          <div className="grid grid-flow-col grid-rows-7 gap-1.5 min-w-[600px]">
            {calendar.map((day) => {
              const lvl =
                day.totalActions === 0
                  ? 'bg-white border border-black/5'
                  : day.totalActions === 1
                    ? 'bg-[#DBEAFE]'
                    : day.totalActions === 2
                      ? 'bg-[#60A5FA]'
                      : 'bg-[#1D4ED8]';
              return (
                <div
                  key={day.dateStr}
                  title={`${day.dateStr}: ${day.totalActions} learning action(s)`}
                  className={`w-4 h-4 rounded-[4px] ${lvl}`}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* Recharts Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="ui-card p-6">
          <p className="ui-kicker">By Enrollment</p>
          <h2 className="font-display text-base font-bold text-[var(--ui-ink)] mb-4">
            Course Completion Progress (%)
          </h2>
          {courseProgress.length === 0 ? (
            <div className="ui-inset rounded-[14px] h-56 flex items-center justify-center text-xs text-[var(--ui-muted)]">
              Enroll in a course to track progress here.
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={courseProgress} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="rgba(20,23,28,0.07)" strokeDasharray="2 6" />
                  <XAxis
                    dataKey="title"
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => (v.length > 14 ? `${v.slice(0, 14)}…` : v)}
                    tick={{ fontSize: 10.5, fill: '#616B78' }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10.5, fill: '#8C95A2', fontFamily: 'IBM Plex Mono' }}
                    unit="%"
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="progressPercent" name="Progress" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="ui-card p-6">
          <p className="ui-kicker">Assessment Trend</p>
          <h2 className="font-display text-base font-bold text-[var(--ui-ink)] mb-4">
            Quiz Performance (%)
          </h2>
          {quizPerformance.length === 0 ? (
            <div className="ui-inset rounded-[14px] h-56 flex items-center justify-center text-xs text-[var(--ui-muted)]">
              Complete an assessment to view your score trend.
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={[...quizPerformance].reverse()} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="rgba(20,23,28,0.07)" strokeDasharray="2 6" />
                  <XAxis
                    dataKey="quizTitle"
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => (v.length > 12 ? `${v.slice(0, 12)}…` : v)}
                    tick={{ fontSize: 10.5, fill: '#616B78' }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10.5, fill: '#8C95A2', fontFamily: 'IBM Plex Mono' }}
                    unit="%"
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Line
                    type="monotone"
                    dataKey="percentage"
                    name="Score"
                    stroke="#2563EB"
                    strokeWidth={2.2}
                    dot={{ r: 3.5, fill: '#2563EB' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Module-wise Course Breakdown */}
      {courseProgress.length > 0 && (
        <section className="ui-card p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-[var(--ui-ink)]">
            Module-Wise Breakdown
          </h2>
          <div className="space-y-4">
            {courseProgress.map((cp) => (
              <div key={cp.courseId} className="ui-inset rounded-[14px] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[var(--ui-ink)]">{cp.title}</h3>
                    <p className="text-[11px] font-mono-num text-[var(--ui-muted)]">
                      {cp.completedRequired}/{cp.totalRequired} required curriculum items
                    </p>
                  </div>
                  <StatusPill status={cp.status} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {cp.modules.map((m) => (
                    <div key={m.moduleId} className="bg-white rounded-[10px] p-3 border border-[var(--ui-line)] space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold truncate pr-2">{m.title}</span>
                        <span className="font-mono-num font-bold">{m.percent}%</span>
                      </div>
                      <ProgressBar value={m.percent} height="h-1.5" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Completion History */}
      {completionHistory.length > 0 && (
        <section className="ui-card p-6">
          <h2 className="font-display text-base font-bold mb-3">Course Completion History</h2>
          <div className="divide-y divide-[var(--ui-line)]">
            {completionHistory.map((c) => (
              <div key={c.courseId} className="py-2.5 flex justify-between items-center text-xs">
                <span className="font-semibold text-[var(--ui-ink)]">{c.title}</span>
                <span className="font-mono-num text-[var(--ui-muted)]">
                  Completed {new Date(c.completedAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

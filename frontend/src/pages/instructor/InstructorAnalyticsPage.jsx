import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { BarChart3 } from 'lucide-react';
import { api } from '../../lib/api';
import { PageHeader, EmptyState, ErrorBanner, SkeletonBlock, StatusPill } from '../../components/Primitives';

function AnalyticsTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="ui-tooltip text-xs">
      <p className="ui-kicker mb-1">{label}</p>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex justify-between gap-4 font-mono-num">
          <span className="text-[var(--ui-muted)]">{p.name}</span>
          <span className="font-bold text-[var(--ui-ink)]">{p.value}</span>
        </div>
      ))}
    </div>
  );
}

export default function InstructorAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/progress/instructor-dashboard')
      .then((res) => setData(res))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <SkeletonBlock className="h-80" />;
  if (error) return <ErrorBanner message={error} />;

  const rows = data?.courseAnalytics || [];

  return (
    <div className="space-y-7">
      <PageHeader
        kicker="Instructor Insights"
        title="Course Analytics"
        subtitle="Real enrollment, completion, average progress, and assessment statistics across your courses."
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No course analytics available"
          description="Create and publish courses to start observing enrollment and completion metrics."
        />
      ) : (
        <>
          <div className="ui-card p-6">
            <h2 className="font-display text-base font-bold mb-4">
              Enrollments vs. Completions by Course
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rows} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="rgba(20,23,28,0.07)" strokeDasharray="2 6" />
                  <XAxis
                    dataKey="title"
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => (v.length > 15 ? `${v.slice(0, 15)}…` : v)}
                    tick={{ fontSize: 10.5, fill: '#616B78' }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10.5, fill: '#8C95A2', fontFamily: 'IBM Plex Mono' }}
                  />
                  <Tooltip content={<AnalyticsTooltip />} />
                  <Bar dataKey="enrollments" name="Enrollments" fill="#C24924" radius={[6, 6, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="completions" name="Completions" fill="#15803D" radius={[6, 6, 0, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="ui-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[var(--ui-surface-subtle)] border-b border-[var(--ui-line)] text-[var(--ui-muted)]">
                    <th className="p-4 font-semibold">Course</th>
                    <th className="p-4 font-semibold">Status</th>
                    <th className="p-4 font-semibold font-mono-num">Enrollments</th>
                    <th className="p-4 font-semibold font-mono-num">Completions</th>
                    <th className="p-4 font-semibold font-mono-num">Avg Progress</th>
                    <th className="p-4 font-semibold font-mono-num">Avg Quiz</th>
                    <th className="p-4 font-semibold font-mono-num">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ui-line)]">
                  {rows.map((r) => (
                    <tr key={r._id}>
                      <td className="p-4 font-bold text-[var(--ui-ink)]">{r.title}</td>
                      <td className="p-4"><StatusPill status={r.status} /></td>
                      <td className="p-4 font-mono-num">{r.enrollments}</td>
                      <td className="p-4 font-mono-num">{r.completions}</td>
                      <td className="p-4 font-mono-num">{r.averageProgress}%</td>
                      <td className="p-4 font-mono-num">
                        {r.averageQuizScore !== null ? `${r.averageQuizScore}%` : '—'}
                      </td>
                      <td className="p-4 font-mono-num">
                        {r.reviewCount > 0 ? `${r.averageRating} (${r.reviewCount})` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

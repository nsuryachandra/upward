import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { api } from '../../lib/api';
import { PageHeader, ErrorBanner, SkeletonBlock } from '../../components/Primitives';

export default function AdminAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <SkeletonBlock className="h-80" />;
  if (error) return <ErrorBanner message={error} />;

  const { stats, coursesByCategory } = data;
  const roleData = [
    { label: 'Students', count: stats.studentCount },
    { label: 'Instructors', count: stats.instructorCount },
    { label: 'Admins', count: stats.adminCount },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Platform Metrics"
        title="Platform Analytics"
        subtitle="Real MongoDB aggregates across user roles, published courses, enrollments, and issued certificates."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="ui-card p-6">
          <h2 className="font-display text-base font-bold mb-4">User Distribution by Role</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={roleData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="rgba(20,23,28,0.07)" strokeDasharray="2 6" />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#616B78' }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#8C95A2' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="ui-card p-6">
          <h2 className="font-display text-base font-bold mb-4">Courses by Category</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={coursesByCategory} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="rgba(20,23,28,0.07)" strokeDasharray="2 6" />
                <XAxis
                  dataKey="category"
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => (v.length > 13 ? `${v.slice(0, 13)}…` : v)}
                  tick={{ fontSize: 10.5, fill: '#616B78' }}
                />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#8C95A2' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#059669" radius={[6, 6, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="ui-card p-6 grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono-num">
        <div>
          <span className="ui-kicker block">Active Accounts</span>
          <span className="text-xl font-bold">{stats.activeUsers}</span>
        </div>
        <div>
          <span className="ui-kicker block">Total Enrollments</span>
          <span className="text-xl font-bold">{stats.totalEnrollments}</span>
        </div>
        <div>
          <span className="ui-kicker block">Completed Courses</span>
          <span className="text-xl font-bold">{stats.completedCourses}</span>
        </div>
        <div>
          <span className="ui-kicker block">Issued Certificates</span>
          <span className="text-xl font-bold">{stats.issuedCertificates}</span>
        </div>
      </div>
    </div>
  );
}

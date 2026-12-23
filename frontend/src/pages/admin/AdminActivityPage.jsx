import { useEffect, useState } from 'react';
import { Activity } from 'lucide-react';
import { api } from '../../lib/api';
import { PageHeader, EmptyState, ErrorBanner, SkeletonBlock } from '../../components/Primitives';

export default function AdminActivityPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/activity-logs')
      .then((res) => setLogs(res.logs || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Audit Log"
        title="Administrative Activity"
        subtitle="Chronological record of user management, category updates, course archiving, and moderation decisions."
      />

      {error ? (
        <ErrorBanner message={error} />
      ) : loading ? (
        <SkeletonBlock className="h-64" />
      ) : logs.length === 0 ? (
        <EmptyState icon={Activity} title="No administrative actions yet" description="Actions taken by platform admins will be logged here." />
      ) : (
        <div className="ui-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[var(--ui-surface-subtle)] border-b border-[var(--ui-line)] text-[var(--ui-muted)]">
                  <th className="p-4 font-semibold">Timestamp</th>
                  <th className="p-4 font-semibold">Administrator</th>
                  <th className="p-4 font-semibold">Action</th>
                  <th className="p-4 font-semibold">Target</th>
                  <th className="p-4 font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ui-line)]">
                {logs.map((l) => (
                  <tr key={l._id}>
                    <td className="p-4 font-mono-num text-[var(--ui-muted)] whitespace-nowrap">
                      {new Date(l.createdAt).toLocaleString()}
                    </td>
                    <td className="p-4 font-semibold text-[var(--ui-ink)]">{l.actor?.name}</td>
                    <td className="p-4 font-bold text-[var(--ui-accent-deep)]">{l.action}</td>
                    <td className="p-4 font-mono-num">{l.targetType}</td>
                    <td className="p-4 text-[var(--ui-ink-soft)]">{l.details || '—'}</td>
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

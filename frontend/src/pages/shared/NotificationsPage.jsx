import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { PageHeader, EmptyState, ErrorBanner, SkeletonBlock } from '../../components/Primitives';

export default function NotificationsPage() {
  const { toast } = useToast();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/notifications');
      setNotifications(res.notifications || []);
      setUnreadCount(res.unreadCount || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleMarkRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleMarkAll = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success('All notifications marked as read.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      <PageHeader
        kicker="Activity Feed"
        title="Notifications"
        subtitle="Stay updated on course announcements, feedback, assessments, and unlocked achievements."
        rightSlot={
          unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAll}
              className="ui-btn-ghost px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <CheckCheck className="w-4 h-4" />
              Mark All Read ({unreadCount})
            </button>
          )
        }
      />

      {error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : loading ? (
        <SkeletonBlock className="h-64" />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="Updates about your courses, evaluations, and achievements will appear here."
        />
      ) : (
        <div className="ui-card divide-y divide-[var(--ui-line)] overflow-hidden">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                !n.isRead ? 'bg-[var(--ui-accent-soft)]/35' : ''
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!n.isRead && <span className="w-2 h-2 rounded-full bg-[var(--ui-accent)]" />}
                  <span className="ui-kicker text-[var(--ui-accent-deep)]">{n.type}</span>
                  <span className="text-[11px] font-mono-num text-[var(--ui-faint)]">
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-[var(--ui-ink)]">{n.title}</h3>
                <p className="text-xs text-[var(--ui-ink-soft)]">{n.message}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {n.link && (
                  <Link
                    to={n.link}
                    onClick={() => !n.isRead && handleMarkRead(n._id)}
                    className="ui-btn-ghost px-3 py-1.5 text-xs font-semibold"
                  >
                    Open
                  </Link>
                )}
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => handleMarkRead(n._id)}
                    className="text-xs font-semibold text-[var(--ui-accent)] hover:underline px-2"
                  >
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

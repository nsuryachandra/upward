import { useEffect, useState } from 'react';
import { ShieldCheck, CheckCircle2, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { PageHeader, EmptyState, ErrorBanner, SkeletonBlock } from '../../components/Primitives';

export default function AdminModerationPage() {
  const { toast } = useToast();
  const [data, setData] = useState({ reportedDiscussions: [], reportedReviews: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/moderation');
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

  const resolve = async (payload) => {
    try {
      const res = await api.post('/admin/moderation/resolve', payload);
      toast.success(res.message);
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const totalReports =
    (data.reportedDiscussions?.length || 0) + (data.reportedReviews?.length || 0);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Trust & Safety"
        title="Content Moderation"
        subtitle="Inspect reported course discussions, replies, and learner reviews."
      />

      {error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : loading ? (
        <SkeletonBlock className="h-64" />
      ) : totalReports === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="Moderation queue is clear"
          description="No discussions, replies, or reviews are currently flagged for review."
        />
      ) : (
        <div className="space-y-6">
          {data.reportedDiscussions.map((disc) => (
            <div key={disc._id} className="ui-card p-5 space-y-4">
              {disc.isReported && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="ui-kicker text-[var(--ui-danger)]">
                      Reported Discussion · {disc.course?.title}
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          resolve({ targetType: 'discussion', targetId: disc._id, decision: 'dismiss' })
                        }
                        className="ui-btn-ghost px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Dismiss
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          resolve({ targetType: 'discussion', targetId: disc._id, decision: 'remove' })
                        }
                        className="px-3 py-1.5 rounded-[10px] bg-[var(--ui-danger)] text-white text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove Thread
                      </button>
                    </div>
                  </div>
                  <h3 className="font-display text-sm font-bold">{disc.title}</h3>
                  <p className="text-xs text-[var(--ui-ink-soft)]">{disc.content}</p>
                  <p className="text-xs text-[var(--ui-danger)] font-medium">
                    Reason: {disc.reportReason}
                  </p>
                </div>
              )}

              {(disc.replies || [])
                .filter((r) => r.isReported)
                .map((rep) => (
                  <div key={rep._id} className="ui-inset rounded-[12px] p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="ui-kicker text-[var(--ui-danger)]">
                        Reported Reply by {rep.author?.name}
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            resolve({
                              targetType: 'discussion',
                              targetId: disc._id,
                              replyId: rep._id,
                              decision: 'dismiss',
                            })
                          }
                          className="ui-btn-ghost px-3 py-1 text-xs font-semibold"
                        >
                          Dismiss
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            resolve({
                              targetType: 'discussion',
                              targetId: disc._id,
                              replyId: rep._id,
                              decision: 'remove',
                            })
                          }
                          className="px-3 py-1 rounded-[9px] bg-[var(--ui-danger)] text-white text-xs font-semibold"
                        >
                          Remove Reply
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-[var(--ui-ink)]">{rep.content}</p>
                    <p className="text-xs text-[var(--ui-danger)]">Reason: {rep.reportReason}</p>
                  </div>
                ))}
            </div>
          ))}

          {data.reportedReviews.map((rev) => (
            <div key={rev._id} className="ui-card p-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="ui-kicker text-[var(--ui-danger)]">
                  Reported Review · {rev.course?.title}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      resolve({ targetType: 'review', targetId: rev._id, decision: 'dismiss' })
                    }
                    className="ui-btn-ghost px-3 py-1.5 text-xs font-semibold"
                  >
                    Dismiss
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      resolve({ targetType: 'review', targetId: rev._id, decision: 'remove' })
                    }
                    className="px-3 py-1.5 rounded-[10px] bg-[var(--ui-danger)] text-white text-xs font-semibold"
                  >
                    Remove Review
                  </button>
                </div>
              </div>
              <p className="text-xs font-bold">
                {rev.student?.name} · Rating {rev.rating}/5
              </p>
              <p className="text-xs text-[var(--ui-ink-soft)]">{rev.comment}</p>
              <p className="text-xs text-[var(--ui-danger)]">Reason: {rev.reportReason}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

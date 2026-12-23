import { useEffect, useState, useCallback } from 'react';
import { Inbox, Download, CheckCircle2, RotateCcw, FileText } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import {
  PageHeader,
  SegmentedControl,
  StatusPill,
  EmptyState,
  ErrorBanner,
  SkeletonBlock,
} from '../../components/Primitives';

export default function InstructorSubmissionsPage() {
  const { toast } = useToast();
  const [submissions, setSubmissions] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [score, setScore] = useState('');
  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = statusFilter !== 'all' ? `?status=${statusFilter}` : '';
      const res = await api.get(`/submissions/instructor${params}`);
      const list = res.submissions || [];
      setSubmissions(list);
      if (list.length > 0 && !selected) {
        setSelected(list[0]);
        setFeedback(list[0].feedback || '');
        setScore(list[0].score !== null && list[0].score !== undefined ? String(list[0].score) : '');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const selectSubmission = (sub) => {
    setSelected(sub);
    setFeedback(sub.feedback || '');
    setScore(sub.score !== null && sub.score !== undefined ? String(sub.score) : '');
  };

  const handleEvaluate = async (decisionStatus) => {
    if (!selected) return;
    setEvaluating(true);
    try {
      const res = await api.patch(`/submissions/${selected._id}/evaluate`, {
        status: decisionStatus,
        feedback,
        score: score === '' ? null : Number(score),
      });
      toast.success(res.message);
      setSelected(res.submission);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Practice Evaluation"
        title="Learner Submissions"
        subtitle="Review text, code, and uploaded files from your courses, provide feedback, and approve completed work."
      />

      <SegmentedControl
        layoutId="sub-status-tabs"
        value={statusFilter}
        onChange={(val) => {
          setSelected(null);
          setStatusFilter(val);
        }}
        options={[
          { value: 'all', label: 'All' },
          { value: 'submitted', label: 'Pending Review' },
          { value: 'needs_improvement', label: 'Needs Improvement' },
          { value: 'completed', label: 'Approved' },
        ]}
      />

      {error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : loading ? (
        <SkeletonBlock className="h-72" />
      ) : submissions.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No pending reviews"
          description="No practice submissions match this filter right now."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Queue List */}
          <div className="lg:col-span-5 ui-card divide-y divide-[var(--ui-line)] max-h-[620px] overflow-y-auto">
            {submissions.map((sub) => {
              const active = selected?._id === sub._id;
              return (
                <button
                  key={sub._id}
                  type="button"
                  onClick={() => selectSubmission(sub)}
                  className={`w-full text-left p-4 transition-colors ${
                    active ? 'bg-[var(--ui-accent-soft)]/50' : 'hover:bg-black/[0.02]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--ui-ink)] truncate">
                      {sub.student?.name}
                    </span>
                    <StatusPill status={sub.status} />
                  </div>
                  <p className="text-xs font-semibold text-[var(--ui-accent-deep)] mt-1 truncate">
                    {sub.activity?.title}
                  </p>
                  <p className="text-[11px] text-[var(--ui-muted)] mt-0.5">
                    {sub.course?.title} · Attempt #{sub.attemptNumber}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Focused Review Panel */}
          {selected && (
            <div className="lg:col-span-7 ui-card p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--ui-line)]">
                <div>
                  <p className="ui-kicker">{selected.course?.title}</p>
                  <h2 className="font-display text-lg font-bold text-[var(--ui-ink)] mt-0.5">
                    {selected.activity?.title}
                  </h2>
                  <p className="text-xs text-[var(--ui-muted)] mt-0.5">
                    Submitted by <strong className="text-[var(--ui-ink)]">{selected.student?.name}</strong> (
                    {selected.student?.email}) · Attempt #{selected.attemptNumber}
                  </p>
                </div>
                <StatusPill status={selected.status} />
              </div>

              {selected.textAnswer && (
                <div className="space-y-1.5">
                  <p className="ui-kicker">Written Response</p>
                  <div className="ui-inset rounded-[12px] p-4 text-xs text-[var(--ui-ink)] whitespace-pre-line leading-relaxed">
                    {selected.textAnswer}
                  </div>
                </div>
              )}

              {selected.codeAnswer && (
                <div className="space-y-1.5">
                  <p className="ui-kicker">Submitted Code</p>
                  <pre className="rounded-[12px] bg-[#14171C] text-slate-100 p-4 text-xs font-mono-num overflow-x-auto">
                    <code>{selected.codeAnswer}</code>
                  </pre>
                </div>
              )}

              {selected.fileId && (
                <div className="ui-inset rounded-[12px] p-3.5 flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold">
                    <FileText className="w-4 h-4 text-[var(--ui-accent)]" />
                    {selected.fileName || 'Attached File'}
                  </span>
                  <a
                    href={`/api/v1/files/${selected.fileId}/download`}
                    className="ui-btn-ghost px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download
                  </a>
                </div>
              )}

              {selected.remarks && (
                <p className="text-xs text-[var(--ui-muted)]">
                  <strong>Learner Remarks:</strong> {selected.remarks}
                </p>
              )}

              {/* Evaluation Controls */}
              <div className="pt-4 border-t border-[var(--ui-line)] space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-semibold mb-1.5">Instructor Feedback</label>
                    <textarea
                      rows={3}
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      placeholder="Write constructive feedback for the learner..."
                      className="ui-input"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      Score (Max {selected.activity?.maxScore ?? 100})
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={selected.activity?.maxScore ?? 100}
                      value={score}
                      onChange={(e) => setScore(e.target.value)}
                      placeholder="e.g. 90"
                      className="ui-input font-mono-num"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={evaluating}
                    onClick={() => handleEvaluate('completed')}
                    className="ui-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Approve Completed Work
                  </button>
                  <button
                    type="button"
                    disabled={evaluating}
                    onClick={() => handleEvaluate('needs_improvement')}
                    className="ui-btn-ghost px-4 py-2 text-xs font-semibold text-[var(--ui-danger)] inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Request Improvements
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

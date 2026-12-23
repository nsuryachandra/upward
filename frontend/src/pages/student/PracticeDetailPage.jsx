import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  FlaskConical,
  UploadCloud,
  CheckCircle2,
  Lock,
  Download,
  FileText,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import {
  StatusPill,
  ClayIconWell,
  ErrorBanner,
  SkeletonBlock,
} from '../../components/Primitives';

export default function PracticeDetailPage() {
  const { activityId } = useParams();
  const { toast } = useToast();

  const [activity, setActivity] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lockedInfo, setLockedInfo] = useState(null);
  const [error, setError] = useState('');

  const [textAnswer, setTextAnswer] = useState('');
  const [codeAnswer, setCodeAnswer] = useState('');
  const [remarks, setRemarks] = useState('');
  const [uploadedFile, setUploadedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    setLockedInfo(null);
    try {
      const res = await api.get(`/practice/${activityId}`);
      setActivity(res.activity);
      setSubmissions(res.submissions || []);
    } catch (err) {
      if (err.code === 'LESSON_LOCKED') {
        setLockedInfo(err.data?.blockedBy || { title: 'Preceding lesson' });
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [activityId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !activity) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.upload(`/files/practice-submission/${activity.course._id}`, fd);
      setUploadedFile(res.file);
      toast.success(`Attached "${res.file.originalName}".`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const hasSubmissionContent = Boolean(
    textAnswer.trim() || codeAnswer.trim() || uploadedFile?._id
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!hasSubmissionContent) {
      toast.error('Provide a written answer, code solution, or attach a file before submitting.');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/submissions', {
        activityId,
        textAnswer,
        codeAnswer,
        fileId: uploadedFile?._id || null,
        remarks,
      });
      toast.success('Submission sent for instructor evaluation.');
      setTextAnswer('');
      setCodeAnswer('');
      setRemarks('');
      setUploadedFile(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <SkeletonBlock className="h-96" />;

  if (lockedInfo) {
    return (
      <div className="max-w-lg mx-auto py-12">
        <div className="ui-card p-8 text-center">
          <ClayIconWell icon={Lock} tone="warn" className="mx-auto mb-4 w-12 h-12" />
          <h1 className="font-display text-xl font-bold">Practice Activity Locked</h1>
          <p className="text-sm text-[var(--ui-muted)] mt-2">
            Complete prerequisite <strong>{lockedInfo.title}</strong> before attempting this activity.
          </p>
          <Link to="/student/practice" className="ui-btn-ghost px-4 py-2 text-xs font-semibold inline-block mt-5">
            Back to Practice Lab
          </Link>
        </div>
      </div>
    );
  }

  if (error || !activity) return <ErrorBanner message={error || 'Activity not found.'} onRetry={load} />;

  const latest = submissions[0];
  const isCompleted = latest?.status === 'completed';

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/student/practice"
          className="ui-btn-ghost px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Practice Lab
        </Link>
        <StatusPill status={latest ? latest.status : 'not_started'} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Instructions & Submit Form */}
        <div className="lg:col-span-7 space-y-6">
          <div className="ui-card p-6 space-y-4">
            <div className="flex items-center gap-3">
              <ClayIconWell icon={FlaskConical} tone="warn" />
              <div>
                <p className="ui-kicker">
                  {activity.course?.title} · {activity.activityType}
                </p>
                <h1 className="font-display text-xl font-bold text-[var(--ui-ink)]">
                  {activity.title}
                </h1>
              </div>
            </div>

            <div className="text-sm text-[var(--ui-ink-soft)] leading-relaxed whitespace-pre-line pt-2 border-t border-[var(--ui-line)]">
              {activity.instructions}
            </div>

            {activity.referenceExample && (
              <div className="ui-inset rounded-[12px] p-3.5">
                <p className="ui-kicker mb-1.5">Reference Example</p>
                <pre className="text-xs font-mono-num text-[var(--ui-ink)] overflow-x-auto">
                  {activity.referenceExample}
                </pre>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="ui-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold">
                {submissions.length > 0 ? 'Submit Improved Attempt' : 'Your Solution'}
              </h2>
              {isCompleted && (
                <span className="text-xs font-semibold text-[var(--ui-ok)] inline-flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> Approved
                </span>
              )}
            </div>

            {(activity.submissionFormat === 'text' || activity.submissionFormat === 'any') && (
              <div>
                <label className="block text-xs font-semibold mb-1.5">Written Answer / Notes</label>
                <textarea
                  rows={4}
                  value={textAnswer}
                  onChange={(e) => setTextAnswer(e.target.value)}
                  placeholder="Write your explanation or local execution output..."
                  className="ui-input"
                />
              </div>
            )}

            {(activity.submissionFormat === 'code' || activity.submissionFormat === 'any') && (
              <div>
                <label className="block text-xs font-semibold mb-1.5">Code Solution</label>
                <textarea
                  rows={6}
                  value={codeAnswer}
                  onChange={(e) => setCodeAnswer(e.target.value)}
                  placeholder="// Paste your code here..."
                  className="ui-input font-mono-num text-xs"
                />
              </div>
            )}

            {(activity.submissionFormat === 'file' || activity.submissionFormat === 'any') && (
              <div>
                <label className="block text-xs font-semibold mb-1.5">Attach File (Optional)</label>
                <label className="ui-inset rounded-[12px] p-4 flex items-center justify-between cursor-pointer hover:border-[var(--ui-accent)] transition-colors">
                  <div className="flex items-center gap-2.5 text-xs text-[var(--ui-ink-soft)]">
                    <UploadCloud className="w-4 h-4 text-[var(--ui-accent)]" />
                    <span>
                      {uploading
                        ? 'Uploading file...'
                        : uploadedFile
                          ? `Attached: ${uploadedFile.originalName}`
                          : 'Choose code, PDF, ZIP, or document (max 15 MB)'}
                    </span>
                  </div>
                  <input type="file" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1.5">Submission Remarks (Optional)</label>
              <input
                type="text"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Any notes for your instructor..."
                className="ui-input"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || uploading || !hasSubmissionContent}
              className="ui-btn-primary px-5 py-2.5 text-xs font-semibold"
            >
              {submitting ? 'Submitting...' : 'Submit Practice Work'}
            </button>
          </form>
        </div>

        {/* Submission History & Instructor Feedback */}
        <div className="lg:col-span-5 ui-card p-6 space-y-4">
          <p className="ui-kicker">Evaluation History</p>
          <h2 className="font-display text-base font-bold text-[var(--ui-ink)]">
            Your Submissions ({submissions.length})
          </h2>

          {submissions.length === 0 ? (
            <p className="text-xs text-[var(--ui-muted)] py-6 text-center">
              You haven&apos;t submitted work for this activity yet.
            </p>
          ) : (
            <div className="space-y-4">
              {submissions.map((sub) => (
                <div key={sub._id} className="ui-inset rounded-[14px] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-xs font-bold text-[var(--ui-ink)]">
                      Attempt #{sub.attemptNumber}
                    </span>
                    <StatusPill status={sub.status} />
                  </div>
                  <p className="text-[11px] font-mono-num text-[var(--ui-muted)]">
                    {new Date(sub.createdAt).toLocaleString()}
                  </p>

                  {sub.score !== null && sub.score !== undefined && (
                    <p className="text-xs font-mono-num font-bold text-[var(--ui-accent-deep)]">
                      Score: {sub.score} / {activity.maxScore}
                    </p>
                  )}

                  {sub.feedback && (
                    <div className="bg-white rounded-[10px] p-3 border border-[var(--ui-line)]">
                      <p className="ui-kicker text-[var(--ui-accent)] mb-1">Instructor Feedback</p>
                      <p className="text-xs text-[var(--ui-ink)] leading-relaxed">{sub.feedback}</p>
                    </div>
                  )}

                  {sub.fileId && (
                    <a
                      href={`/api/v1/files/${sub.fileId}/download`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ui-accent)] hover:underline"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      {sub.fileName || 'Download attached file'}
                      <Download className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

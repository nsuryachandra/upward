import { useEffect, useState, useCallback } from 'react';
import {
  MessageSquare,
  Search,
  Pin,
  CheckCircle2,
  Send,
  Flag,
  Trash2,
  Edit3,
  Plus,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  PageHeader,
  EmptyState,
  ErrorBanner,
  SkeletonBlock,
  ConfirmDialog,
} from '../../components/Primitives';
import { SmoothCollapse, StaggerGroup, StaggerItem } from '../../components/MotionPrimitives';

export default function DiscussionsPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [discussions, setDiscussions] = useState([]);
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [search, setSearch] = useState('');
  const [resolvedFilter, setResolvedFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create/Edit Thread
  const [showCreate, setShowCreate] = useState(false);
  const [editingThread, setEditingThread] = useState(null);
  const [formCourse, setFormCourse] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formContent, setFormContent] = useState('');

  // Reply box per discussion
  const [replyTexts, setReplyTexts] = useState({});
  const [reportModal, setReportModal] = useState(null);
  const [reportReason, setReportReason] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (selectedCourse) params.set('courseId', selectedCourse);
      if (search.trim()) params.set('search', search.trim());
      if (resolvedFilter !== 'all') params.set('resolved', resolvedFilter);

      const [discRes, courseRes] = await Promise.all([
        api.get(`/discussions?${params.toString()}`),
        user?.role === 'instructor'
          ? api.get('/courses/instructor/mine')
          : api.get('/enrollments/my'),
      ]);

      setDiscussions(discRes.discussions || []);
      const accessibleCourses =
        user?.role === 'instructor'
          ? courseRes.courses || []
          : (courseRes.enrollments || []).map((e) => e.course).filter(Boolean);
      setCourses(accessibleCourses);
      if (accessibleCourses.length > 0) {
        setFormCourse((prev) => prev || accessibleCourses[0]._id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [selectedCourse, search, resolvedFilter, user]);

  useEffect(() => {
    const t = setTimeout(() => load(), 180);
    return () => clearTimeout(t);
  }, [load]);

  const handleSaveThread = async (e) => {
    e.preventDefault();
    try {
      if (editingThread) {
        await api.put(`/discussions/${editingThread._id}`, {
          title: formTitle,
          content: formContent,
        });
        toast.success('Discussion updated.');
        setEditingThread(null);
      } else {
        await api.post('/discussions', {
          courseId: formCourse,
          title: formTitle,
          content: formContent,
        });
        toast.success('Discussion thread created.');
        setShowCreate(false);
      }
      setFormTitle('');
      setFormContent('');
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleReply = async (e, discussionId) => {
    e.preventDefault();
    const text = (replyTexts[discussionId] || '').trim();
    if (!text) return;
    try {
      await api.post(`/discussions/${discussionId}/replies`, { content: text });
      setReplyTexts((prev) => ({ ...prev, [discussionId]: '' }));
      toast.success('Reply posted.');
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleAcceptReply = async (discussionId, replyId) => {
    try {
      await api.patch(`/discussions/${discussionId}/accept/${replyId}`);
      toast.success('Answer marked as accepted.');
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleTogglePin = async (disc) => {
    try {
      await api.patch(`/discussions/${disc._id}/moderate`, { isPinned: !disc.isPinned });
      toast.success(disc.isPinned ? 'Discussion unpinned.' : 'Discussion pinned.');
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleReport = async (e) => {
    e.preventDefault();
    if (!reportModal || !reportReason.trim()) return;
    try {
      await api.post(`/discussions/${reportModal.discussionId}/report`, {
        replyId: reportModal.replyId || undefined,
        reason: reportReason.trim(),
      });
      toast.success('Content reported to moderators.');
      setReportModal(null);
      setReportReason('');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/discussions/${deleteTarget}`);
      toast.success('Discussion removed.');
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Course Community"
        title="Academic Discussions"
        subtitle="Ask questions on specific lessons, share solutions, and help peers across your courses."
        rightSlot={
          courses.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setEditingThread(null);
                setFormTitle('');
                setFormContent('');
                setShowCreate(!showCreate);
              }}
              className="ui-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              New Discussion
            </button>
          )
        }
      />

      {/* Create / Edit Discussion Form */}
      <SmoothCollapse open={showCreate || Boolean(editingThread)}>
        <form onSubmit={handleSaveThread} className="ui-card p-6 space-y-4">
          <h2 className="font-display text-base font-bold">
            {editingThread ? 'Edit Discussion' : 'Start a Course Discussion'}
          </h2>
          {!editingThread && (
            <div>
              <label className="block text-xs font-semibold mb-1.5">Course</label>
              <select
                value={formCourse}
                onChange={(e) => setFormCourse(e.target.value)}
                className="ui-input"
                required
              >
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold mb-1.5">Title</label>
            <input
              type="text"
              required
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="Summarize your question or topic..."
              className="ui-input"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Details</label>
            <textarea
              rows={4}
              required
              value={formContent}
              onChange={(e) => setFormContent(e.target.value)}
              placeholder="Provide context, code snippets, or what you've tried..."
              className="ui-input"
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="ui-btn-primary px-5 py-2 text-xs font-semibold">
              {editingThread ? 'Save Changes' : 'Post Discussion'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowCreate(false);
                setEditingThread(null);
              }}
              className="ui-btn-ghost px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
          </div>
        </form>
      </SmoothCollapse>

      {/* Search & Filters */}
      <div className="ui-card p-3.5 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--ui-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search discussions..."
            className="ui-input pl-9"
          />
        </div>
        <select
          value={selectedCourse}
          onChange={(e) => setSelectedCourse(e.target.value)}
          className="ui-input sm:w-56 shrink-0"
        >
          <option value="">All Accessible Courses</option>
          {courses.map((c) => (
            <option key={c._id} value={c._id}>
              {c.title}
            </option>
          ))}
        </select>
        <select
          value={resolvedFilter}
          onChange={(e) => setResolvedFilter(e.target.value)}
          className="ui-input sm:w-44 shrink-0"
        >
          <option value="all">All Statuses</option>
          <option value="false">Open</option>
          <option value="true">Resolved</option>
        </select>
      </div>

      {error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : loading ? (
        <SkeletonBlock className="h-64" />
      ) : discussions.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No discussions found"
          description={
            courses.length === 0
              ? 'Enroll in a course to participate in its discussions.'
              : 'Start the first discussion thread in your course!'
          }
        />
      ) : (
        <StaggerGroup className="space-y-5">
          {discussions.map((disc) => {
            const isAuthor = user && String(disc.author?._id) === String(user._id);
            const isInstructor = user?.role === 'instructor';
            const canAccept = isAuthor || isInstructor;

            return (
              <StaggerItem key={disc._id}>
                <article className="ui-card p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                      <span className="text-[var(--ui-accent)]">{disc.course?.title}</span>
                      {disc.lesson && <span className="text-[var(--ui-muted)]">· {disc.lesson.title}</span>}
                      {disc.isPinned && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-[var(--ui-warn-soft)] text-[var(--ui-warn)]">
                          <Pin className="w-3 h-3" /> Pinned
                        </span>
                      )}
                      {disc.isResolved && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-[var(--ui-ok-soft)] text-[var(--ui-ok)]">
                          <CheckCircle2 className="w-3 h-3" /> Resolved
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-lg font-bold text-[var(--ui-ink)] mt-1">
                      {disc.title}
                    </h3>
                    <p className="text-[11px] text-[var(--ui-muted)] mt-0.5">
                      Posted by <strong className="text-[var(--ui-ink)]">{disc.author?.name}</strong> ·{' '}
                      {new Date(disc.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {isInstructor && (
                      <button
                        type="button"
                        onClick={() => handleTogglePin(disc)}
                        title={disc.isPinned ? 'Unpin' : 'Pin thread'}
                        className="ui-clay w-8 h-8 flex items-center justify-center text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {isAuthor && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingThread(disc);
                          setFormTitle(disc.title);
                          setFormContent(disc.content);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        title="Edit post"
                        className="ui-clay w-8 h-8 flex items-center justify-center text-[var(--ui-muted)] hover:text-[var(--ui-accent)]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {(isAuthor || isInstructor) && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(disc._id)}
                        title="Delete post"
                        className="ui-clay w-8 h-8 flex items-center justify-center text-[var(--ui-muted)] hover:text-[var(--ui-danger)]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {!isAuthor && (
                      <button
                        type="button"
                        onClick={() => setReportModal({ discussionId: disc._id })}
                        title="Report inappropriate content"
                        className="ui-clay w-8 h-8 flex items-center justify-center text-[var(--ui-muted)] hover:text-[var(--ui-danger)]"
                      >
                        <Flag className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-sm text-[var(--ui-ink-soft)] leading-relaxed whitespace-pre-line">
                  {disc.content}
                </p>

                {/* Replies */}
                <div className="pt-3 border-t border-[var(--ui-line)] space-y-3">
                  <p className="ui-kicker">Replies ({disc.replies?.length || 0})</p>
                  {disc.replies?.map((rep) => {
                    const isOwnReply = user && String(rep.author?._id) === String(user._id);
                    return (
                      <div
                        key={rep._id}
                        className={`rounded-[12px] p-3.5 border ${
                          rep.isAccepted
                            ? 'bg-[var(--ui-ok-soft)]/50 border-[var(--ui-ok)]/30'
                            : 'bg-[var(--ui-surface-subtle)] border-[var(--ui-line)]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-bold text-[var(--ui-ink)]">{rep.author?.name}</span>
                            {rep.isInstructorReply && (
                              <span className="px-2 py-0.5 rounded-[6px] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-deep)] text-[10px] font-bold">
                                Instructor
                              </span>
                            )}
                            {rep.isAccepted && (
                              <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[var(--ui-ok)]">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Accepted Answer
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            {canAccept && !isOwnReply && !rep.isAccepted && (
                              <button
                                type="button"
                                onClick={() => handleAcceptReply(disc._id, rep._id)}
                                className="text-[11px] font-semibold text-[var(--ui-accent)] hover:underline"
                              >
                                Accept Answer
                              </button>
                            )}
                            {!isOwnReply && (
                              <button
                                type="button"
                                onClick={() => setReportModal({ discussionId: disc._id, replyId: rep._id })}
                                title="Report reply"
                                className="text-[var(--ui-muted)] hover:text-[var(--ui-danger)]"
                              >
                                <Flag className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-xs text-[var(--ui-ink-soft)] leading-relaxed whitespace-pre-line">
                          {rep.content}
                        </p>
                      </div>
                    );
                  })}

                  <form onSubmit={(e) => handleReply(e, disc._id)} className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={replyTexts[disc._id] || ''}
                      onChange={(e) =>
                        setReplyTexts((prev) => ({ ...prev, [disc._id]: e.target.value }))
                      }
                      placeholder="Write a helpful reply..."
                      className="ui-input text-xs py-2"
                    />
                    <button
                      type="submit"
                      className="ui-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Reply
                    </button>
                  </form>
                </div>
                </article>
              </StaggerItem>
            );
          })}
        </StaggerGroup>
      )}

      {/* Report Modal */}
      {reportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4">
          <form onSubmit={handleReport} className="ui-card max-w-md w-full p-6 space-y-4">
            <h3 className="font-display text-lg font-bold">Report Discussion Content</h3>
            <textarea
              rows={3}
              required
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Explain the issue for moderators..."
              className="ui-input"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportModal(null)}
                className="ui-btn-ghost px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button type="submit" className="ui-btn-primary px-4 py-2 text-xs font-semibold">
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Discussion"
        message="This will permanently delete the discussion thread and all replies."
        confirmLabel="Delete"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

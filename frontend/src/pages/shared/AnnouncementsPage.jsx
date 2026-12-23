import { useEffect, useState } from 'react';
import { Megaphone, Plus, Edit3, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageHeader, EmptyState, ErrorBanner, SkeletonBlock, ConfirmDialog } from '../../components/Primitives';

export default function AnnouncementsPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [announcements, setAnnouncements] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ title: '', content: '', courseId: '', priority: 'normal' });
  const [deleteId, setDeleteId] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [annRes, courseRes] = await Promise.all([
        api.get('/announcements'),
        user?.role === 'instructor' ? api.get('/courses/instructor/mine') : Promise.resolve({ courses: [] }),
      ]);
      setAnnouncements(annRes.announcements || []);
      const ownCourses = courseRes.courses || [];
      setCourses(ownCourses);
      if (ownCourses.length > 0 && !form.courseId) {
        setForm((prev) => ({ ...prev, courseId: ownCourses[0]._id }));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handlePublish = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/announcements/${editingId}`, {
          title: form.title,
          content: form.content,
          priority: form.priority,
        });
        toast.success('Announcement updated.');
      } else {
        await api.post('/announcements', {
          title: form.title,
          content: form.content,
          scope: user?.role === 'admin' ? 'platform' : 'course',
          courseId: user?.role === 'instructor' ? form.courseId : null,
          priority: form.priority,
        });
        toast.success('Announcement published and notifications dispatched.');
      }
      setForm({ title: '', content: '', courseId: courses[0]?._id || '', priority: 'normal' });
      setEditingId(null);
      setShowForm(false);
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const startEdit = (ann) => {
    setEditingId(ann._id);
    setForm({
      title: ann.title,
      content: ann.content,
      courseId: ann.course?._id || courses[0]?._id || '',
      priority: ann.priority || 'normal',
    });
    setShowForm(true);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/announcements/${deleteId}`);
      toast.success('Announcement deleted.');
      setDeleteId(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={user?.role === 'admin' ? 'Platform Communication' : 'Course Communication'}
        title="Announcements"
        subtitle={
          user?.role === 'admin'
            ? 'Broadcast platform-wide updates to all active Upward users.'
            : 'Keep learners in your courses informed about new content and milestones.'
        }
        rightSlot={
          (user?.role === 'admin' || courses.length > 0) && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm({ title: '', content: '', courseId: courses[0]?._id || '', priority: 'normal' });
                setShowForm(!showForm);
              }}
              className="ui-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              New Announcement
            </button>
          )
        }
      />

      {showForm && (
        <form onSubmit={handlePublish} className="ui-card p-6 space-y-4">
          <h2 className="font-display text-base font-bold">
            {editingId
              ? 'Edit Announcement'
              : user?.role === 'admin'
                ? 'Publish Platform Announcement'
                : 'Publish Course Announcement'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {user?.role === 'instructor' && !editingId && (
              <div>
                <label className="block text-xs font-semibold mb-1.5">Course</label>
                <select
                  value={form.courseId}
                  onChange={(e) => setForm({ ...form, courseId: e.target.value })}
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
              <label className="block text-xs font-semibold mb-1.5">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="ui-input"
              >
                <option value="normal">Normal</option>
                <option value="important">Important</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Title</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Announcement headline..."
              className="ui-input"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Message</label>
            <textarea
              rows={4}
              required
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              placeholder="Write your announcement..."
              className="ui-input"
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="ui-btn-primary px-5 py-2 text-xs font-semibold">
              {editingId ? 'Save Changes' : 'Publish Announcement'}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setShowForm(false);
              }}
              className="ui-btn-ghost px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : loading ? (
        <SkeletonBlock className="h-56" />
      ) : announcements.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No announcements yet"
          description="Published announcements will appear here."
        />
      ) : (
        <div className="space-y-4">
          {announcements.map((ann) => {
            const canDelete =
              user?.role === 'admin' || String(ann.author?._id) === String(user?._id);
            return (
              <div key={ann._id} className="ui-card p-5 flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                    <span className="px-2 py-0.5 rounded-[6px] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-deep)] uppercase">
                      {ann.scope === 'platform' ? 'Platform' : ann.course?.title || 'Course'}
                    </span>
                    {ann.priority === 'important' && (
                      <span className="px-2 py-0.5 rounded-[6px] bg-[var(--ui-warn-soft)] text-[var(--ui-warn)] uppercase">
                        Important
                      </span>
                    )}
                    <span className="font-mono-num text-[var(--ui-faint)]">
                      {new Date(ann.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[var(--ui-ink)]">
                    {ann.title}
                  </h3>
                  <p className="text-xs text-[var(--ui-ink-soft)] leading-relaxed whitespace-pre-line">
                    {ann.content}
                  </p>
                  <p className="text-[11px] text-[var(--ui-muted)]">
                    By {ann.author?.name}
                  </p>
                </div>

                {canDelete && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(ann)}
                      className="text-[var(--ui-muted)] hover:text-[var(--ui-accent-deep)] p-1.5"
                      title="Edit announcement"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteId(ann._id)}
                      className="text-[var(--ui-muted)] hover:text-[var(--ui-danger)] p-1.5"
                      title="Delete announcement"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete Announcement"
        message="Remove this announcement permanently?"
        confirmLabel="Delete"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}

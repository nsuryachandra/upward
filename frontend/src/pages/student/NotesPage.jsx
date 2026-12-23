import { useEffect, useState, useCallback } from 'react';
import { StickyNote, Search, Plus, Edit3, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import {
  PageHeader,
  EmptyState,
  ErrorBanner,
  SkeletonBlock,
  ConfirmDialog,
} from '../../components/Primitives';
import { SmoothCollapse, StaggerGroup, StaggerItem, TactileWrapper } from '../../components/MotionPrimitives';

export default function NotesPage() {
  const { toast } = useToast();
  const [notes, setNotes] = useState([]);
  const [courses, setCourses] = useState([]);
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [form, setForm] = useState({ title: '', content: '', courseId: '', tags: '' });
  const [deleteId, setDeleteId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (courseFilter) params.set('courseId', courseFilter);

      const [notesRes, enrRes] = await Promise.all([
        api.get(`/notes?${params.toString()}`),
        api.get('/enrollments/my'),
      ]);
      setNotes(notesRes.notes || []);
      setCourses((enrRes.enrollments || []).map((e) => e.course).filter(Boolean));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, courseFilter]);

  useEffect(() => {
    const t = setTimeout(() => load(), 180);
    return () => clearTimeout(t);
  }, [load]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: form.title,
        content: form.content,
        courseId: form.courseId || null,
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      };
      if (editingNote) {
        await api.put(`/notes/${editingNote._id}`, payload);
        toast.success('Note updated.');
      } else {
        await api.post('/notes', payload);
        toast.success('Personal note created.');
      }
      setShowForm(false);
      setEditingNote(null);
      setForm({ title: '', content: '', courseId: '', tags: '' });
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/notes/${deleteId}`);
      toast.success('Note deleted.');
      setDeleteId(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Personal Toolkit"
        title="My Notes"
        subtitle="Private study notes linked to your courses and lessons."
        rightSlot={
          <button
            type="button"
            onClick={() => {
              setEditingNote(null);
              setForm({ title: '', content: '', courseId: '', tags: '' });
              setShowForm(!showForm);
            }}
            className="ui-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            New Note
          </button>
        }
      />

      <SmoothCollapse open={showForm}>
        <form onSubmit={handleSubmit} className="ui-card p-6 space-y-4">
          <h2 className="font-display text-base font-bold">
            {editingNote ? 'Edit Personal Note' : 'Create Personal Note'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Summary or key concept..."
                className="ui-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Link to Course (Optional)</label>
              <select
                value={form.courseId}
                onChange={(e) => setForm({ ...form, courseId: e.target.value })}
                className="ui-input"
              >
                <option value="">General Personal Note</option>
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Content</label>
            <textarea
              rows={4}
              required
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              placeholder="Write your private notes here..."
              className="ui-input"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Tags (comma-separated)</label>
            <input
              type="text"
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              placeholder="express, middleware, exam"
              className="ui-input"
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="ui-btn-primary px-5 py-2 text-xs font-semibold">
              {editingNote ? 'Save Changes' : 'Save Note'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="ui-btn-ghost px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
          </div>
        </form>
      </SmoothCollapse>

      <div className="ui-card p-3.5 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--ui-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes by title, text, or tag..."
            className="ui-input pl-9"
          />
        </div>
        <select
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
          className="ui-input sm:w-56 shrink-0"
        >
          <option value="">All Notes</option>
          {courses.map((c) => (
            <option key={c._id} value={c._id}>
              {c.title}
            </option>
          ))}
        </select>
      </div>

      {error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : loading ? (
        <SkeletonBlock className="h-56" />
      ) : notes.length === 0 ? (
        <EmptyState
          icon={StickyNote}
          title="No personal notes yet"
          description="Create private study notes here or directly inside any lesson workspace."
        />
      ) : (
        <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {notes.map((n) => (
            <StaggerItem key={n._id}>
              <TactileWrapper className="h-full">
                <div className="ui-card ui-card-interactive p-5 flex flex-col justify-between gap-4 h-full">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="ui-kicker text-[var(--ui-accent)] truncate">
                    {n.course?.title || 'General Note'}
                  </p>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingNote(n);
                        setForm({
                          title: n.title,
                          content: n.content,
                          courseId: n.course?._id || '',
                          tags: (n.tags || []).join(', '),
                        });
                        setShowForm(true);
                      }}
                      className="text-[var(--ui-muted)] hover:text-[var(--ui-accent)] p-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteId(n._id)}
                      className="text-[var(--ui-muted)] hover:text-[var(--ui-danger)] p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <h3 className="font-display text-base font-bold text-[var(--ui-ink)] mt-1">
                  {n.title}
                </h3>
                {n.lesson && (
                  <p className="text-[11px] text-[var(--ui-muted)] mt-0.5">Lesson: {n.lesson.title}</p>
                )}
                <p className="text-xs text-[var(--ui-ink-soft)] mt-2.5 whitespace-pre-line leading-relaxed">
                  {n.content}
                </p>
              </div>

              <div className="pt-3 border-t border-[var(--ui-line)] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(n.tags || []).map((t) => (
                    <span key={t} className="px-2 py-0.5 rounded-[6px] bg-black/5 text-[10px] font-mono-num">
                      #{t}
                    </span>
                  ))}
                </div>
                <span className="text-[10.5px] font-mono-num text-[var(--ui-faint)]">
                  {new Date(n.updatedAt).toLocaleDateString()}
                </span>
              </div>
                </div>
              </TactileWrapper>
            </StaggerItem>
          ))}
        </StaggerGroup>
      )}

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete Note"
        message="This note will be permanently deleted."
        confirmLabel="Delete"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}

import { useEffect, useState } from 'react';
import { FlaskConical, Plus, Edit3, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import {
  PageHeader,
  EmptyState,
  ErrorBanner,
  SkeletonBlock,
  ConfirmDialog,
} from '../../components/Primitives';

export default function InstructorPracticePage() {
  const { toast } = useToast();
  const [courses, setCourses] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [form, setForm] = useState({
    courseId: '',
    moduleId: '',
    title: '',
    activityType: 'coding',
    instructions: '',
    referenceExample: '',
    submissionFormat: 'any',
    maxScore: 100,
    isRequired: true,
    dueDate: '',
  });

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [cRes, pRes] = await Promise.all([
        api.get('/courses/instructor/mine'),
        api.get('/practice'),
      ]);
      const cList = cRes.courses || [];
      setCourses(cList);
      setActivities(pRes.activities || []);
      if (cList.length > 0 && !form.courseId) {
        setForm((prev) => ({
          ...prev,
          courseId: cList[0]._id,
          moduleId: cList[0].modules?.[0]?._id || '',
        }));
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

  const selectedCourseObj = courses.find((c) => c._id === form.courseId);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        moduleId: form.moduleId || null,
        maxScore: Number(form.maxScore),
        dueDate: form.dueDate || null,
      };
      if (editing) {
        await api.put(`/practice/${editing._id}`, payload);
        toast.success('Practice activity updated.');
      } else {
        await api.post('/practice', payload);
        toast.success('Practice activity created.');
      }
      setShowForm(false);
      setEditing(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/practice/${deleteId}`);
      toast.success('Practice activity deleted.');
      setDeleteId(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Practice Lab Studio"
        title="Practice Activities"
        subtitle="Create hands-on coding exercises, concept tasks, and practical activities for your courses."
        rightSlot={
          courses.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setForm({
                  courseId: courses[0]._id,
                  moduleId: courses[0].modules?.[0]?._id || '',
                  title: '',
                  activityType: 'coding',
                  instructions: '',
                  referenceExample: '',
                  submissionFormat: 'any',
                  maxScore: 100,
                  isRequired: true,
                  dueDate: '',
                });
                setShowForm(!showForm);
              }}
              className="ui-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              New Practice Activity
            </button>
          )
        }
      />

      {showForm && (
        <form onSubmit={handleSave} className="ui-card p-6 space-y-4">
          <h2 className="font-display text-base font-bold">
            {editing ? 'Edit Practice Activity' : 'Create Practice Activity'}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Course</label>
              <select
                value={form.courseId}
                disabled={Boolean(editing)}
                onChange={(e) => {
                  const cid = e.target.value;
                  const cObj = courses.find((c) => c._id === cid);
                  setForm({
                    ...form,
                    courseId: cid,
                    moduleId: cObj?.modules?.[0]?._id || '',
                  });
                }}
                className="ui-input"
              >
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Attach to Module</label>
              <select
                value={form.moduleId}
                onChange={(e) => setForm({ ...form, moduleId: e.target.value })}
                className="ui-input"
              >
                <option value="">Course Capstone (End of Course)</option>
                {(selectedCourseObj?.modules || []).map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Activity Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="ui-input"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Type</label>
                <select
                  value={form.activityType}
                  onChange={(e) => setForm({ ...form, activityType: e.target.value })}
                  className="ui-input"
                >
                  <option value="coding">Coding</option>
                  <option value="concept">Concept</option>
                  <option value="practical">Practical</option>
                  <option value="mini-project">Mini-Project</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Format</label>
                <select
                  value={form.submissionFormat}
                  onChange={(e) => setForm({ ...form, submissionFormat: e.target.value })}
                  className="ui-input"
                >
                  <option value="any">Text / Code / File</option>
                  <option value="code">Code Answer</option>
                  <option value="text">Text Answer</option>
                  <option value="file">File Upload</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Instructions</label>
            <textarea
              rows={4}
              required
              value={form.instructions}
              onChange={(e) => setForm({ ...form, instructions: e.target.value })}
              className="ui-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Reference Example (Optional)</label>
              <input
                type="text"
                value={form.referenceExample}
                onChange={(e) => setForm({ ...form, referenceExample: e.target.value })}
                className="ui-input font-mono-num text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Due Date (Optional)</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="ui-input font-mono-num"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold pb-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isRequired}
                onChange={(e) => setForm({ ...form, isRequired: e.target.checked })}
              />
              Required for completion
            </label>
          </div>

          <div className="flex gap-2">
            <button type="submit" className="ui-btn-primary px-5 py-2 text-xs font-semibold">
              {editing ? 'Update Activity' : 'Create Activity'}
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
      )}

      {error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : loading ? (
        <SkeletonBlock className="h-56" />
      ) : activities.length === 0 ? (
        <EmptyState
          icon={FlaskConical}
          title="No practice activities created"
          description="Create practice activities to reinforce concepts inside your courses."
        />
      ) : (
        <div className="ui-card divide-y divide-[var(--ui-line)]">
          {activities.map((a) => (
            <div key={a._id} className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="ui-kicker text-[var(--ui-accent)]">
                  {a.course?.title} · {a.activityType}
                </p>
                <h3 className="font-display text-base font-bold text-[var(--ui-ink)] mt-0.5">
                  {a.title}
                </h3>
                <p className="text-xs text-[var(--ui-muted)] mt-1 line-clamp-1">{a.instructions}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(a);
                    setForm({
                      courseId: a.course?._id || '',
                      moduleId: a.moduleId || '',
                      title: a.title,
                      activityType: a.activityType,
                      instructions: a.instructions,
                      referenceExample: a.referenceExample || '',
                      submissionFormat: a.submissionFormat,
                      maxScore: a.maxScore,
                      isRequired: a.isRequired,
                      dueDate: a.dueDate ? a.dueDate.slice(0, 10) : '',
                    });
                    setShowForm(true);
                  }}
                  className="ui-clay w-8 h-8 flex items-center justify-center text-[var(--ui-muted)] hover:text-[var(--ui-accent)]"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteId(a._id)}
                  className="ui-clay w-8 h-8 flex items-center justify-center text-[var(--ui-muted)] hover:text-[var(--ui-danger)]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete Practice Activity"
        message="This will remove the activity and all associated learner submissions."
        confirmLabel="Delete"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}

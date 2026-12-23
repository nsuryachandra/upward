import { useEffect, useState } from 'react';
import { CalendarDays, Plus, CheckCircle2, Circle, Trash2, FlaskConical } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import {
  PageHeader,
  SegmentedControl,
  EmptyState,
  ErrorBanner,
  SkeletonBlock,
} from '../../components/Primitives';
import { SmoothCollapse } from '../../components/MotionPrimitives';

export default function PlannerPage() {
  const { toast } = useToast();
  const [tasks, setTasks] = useState([]);
  const [courseEvents, setCourseEvents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [tab, setTab] = useState('upcoming');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', dueDate: '', courseId: '' });

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [planRes, enrRes] = await Promise.all([
        api.get('/planner'),
        api.get('/enrollments/my'),
      ]);
      setTasks(planRes.tasks || []);
      setCourseEvents(planRes.courseEvents || []);
      setCourses((enrRes.enrollments || []).map((e) => e.course).filter(Boolean));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAddTask = async (e) => {
    e.preventDefault();
    try {
      await api.post('/planner', {
        title: form.title,
        description: form.description,
        dueDate: form.dueDate,
        courseId: form.courseId || null,
      });
      toast.success('Study task added.');
      setForm({ title: '', description: '', dueDate: '', courseId: '' });
      setShowForm(false);
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleToggle = async (task) => {
    try {
      await api.put(`/planner/${task._id}`, { isCompleted: !task.isCompleted });
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (taskId) => {
    try {
      await api.delete(`/planner/${taskId}`);
      toast.success('Task deleted.');
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const upcomingTasks = tasks.filter((t) => !t.isCompleted);
  const completedTasks = tasks.filter((t) => t.isCompleted);

  // Build simple current-month calendar days
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstWeekday = new Date(year, month, 1).getDay();
  const monthLabel = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const eventsByDay = new Map();
  const addDayEvent = (dt, label, kind) => {
    const d = new Date(dt);
    if (d.getFullYear() === year && d.getMonth() === month) {
      const dayNum = d.getDate();
      if (!eventsByDay.has(dayNum)) eventsByDay.set(dayNum, []);
      eventsByDay.get(dayNum).push({ label, kind });
    }
  };
  tasks.forEach((t) => addDayEvent(t.dueDate, t.title, t.isCompleted ? 'done' : 'task'));
  courseEvents.forEach((ev) => addDayEvent(ev.dueDate, ev.title, 'course'));

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Personal Study Planner"
        title="Study Tasks & Calendar"
        subtitle="Plan personal study milestones alongside upcoming Practice Lab due dates from your courses."
        rightSlot={
          <button
            type="button"
            onClick={() => setShowForm(!showForm)}
            className="ui-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Add Study Task
          </button>
        }
      />

      <SmoothCollapse open={showForm}>
        <form onSubmit={handleAddTask} className="ui-card p-6 space-y-4">
          <h2 className="font-display text-base font-bold">New Study Task</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Task Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Review Module 2 notes"
                className="ui-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Due Date</label>
              <input
                type="date"
                required
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="ui-input font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Course (Optional)</label>
              <select
                value={form.courseId}
                onChange={(e) => setForm({ ...form, courseId: e.target.value })}
                className="ui-input"
              >
                <option value="">General Study</option>
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Notes (Optional)</label>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Specific chapters or practice items to finish..."
              className="ui-input"
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="ui-btn-primary px-5 py-2 text-xs font-semibold">
              Save Task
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

      <SegmentedControl
        layoutId="planner-tabs"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'upcoming', label: 'Upcoming Tasks', count: upcomingTasks.length },
          { value: 'completed', label: 'Completed', count: completedTasks.length },
          { value: 'calendar', label: 'Calendar View' },
        ]}
      />

      {error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : loading ? (
        <SkeletonBlock className="h-64" />
      ) : tab === 'calendar' ? (
        <div className="ui-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">{monthLabel}</h2>
            <div className="flex items-center gap-4 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--ui-accent)]" /> Personal Task
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--ui-warn)]" /> Course Practice Due
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[580px] space-y-2">
              <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-bold text-[var(--ui-muted)]">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className="py-1">
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: firstWeekday }).map((_, idx) => (
                  <div key={`empty-${idx}`} className="h-20 rounded-[10px] bg-black/[0.02]" />
                ))}
                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const dayNum = idx + 1;
                  const isToday = dayNum === now.getDate();
                  const dayEvs = eventsByDay.get(dayNum) || [];
                  return (
                    <div
                      key={dayNum}
                      className={`min-h-[84px] p-2 rounded-[11px] border text-left ${
                        isToday
                          ? 'bg-[var(--ui-accent-soft)]/40 border-[var(--ui-accent)]'
                          : 'bg-white border-[var(--ui-line)]'
                      }`}
                    >
                      <span className="font-mono-num text-[11px] font-bold text-[var(--ui-ink)]">
                        {dayNum}
                      </span>
                      <div className="mt-1 space-y-1">
                        {dayEvs.slice(0, 2).map((ev, eIdx) => (
                          <div
                            key={eIdx}
                            className={`px-1.5 py-0.5 rounded-[5px] text-[10px] truncate font-medium ${
                              ev.kind === 'course'
                                ? 'bg-[var(--ui-warn-soft)] text-[var(--ui-warn)]'
                                : ev.kind === 'done'
                                  ? 'bg-black/5 text-[var(--ui-muted)] line-through'
                                  : 'bg-[var(--ui-accent-soft)] text-[var(--ui-accent-deep)]'
                            }`}
                          >
                            {ev.label}
                          </div>
                        ))}
                        {dayEvs.length > 2 && (
                          <span className="text-[9.5px] font-mono-num text-[var(--ui-muted)]">
                            +{dayEvs.length - 2} more
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8">
            {(tab === 'upcoming' ? upcomingTasks : completedTasks).length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title={tab === 'upcoming' ? 'No upcoming study tasks' : 'No completed tasks yet'}
                description="Add a personal study goal to organize your weekly preparation."
              />
            ) : (
              <div className="ui-card divide-y divide-[var(--ui-line)]">
                {(tab === 'upcoming' ? upcomingTasks : completedTasks).map((t) => (
                  <div key={t._id} className="p-4 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => handleToggle(t)}
                        className="mt-0.5 text-[var(--ui-accent)]"
                        aria-label={t.isCompleted ? 'Mark incomplete' : 'Mark complete'}
                      >
                        {t.isCompleted ? (
                          <CheckCircle2 className="w-5 h-5 text-[var(--ui-ok)]" />
                        ) : (
                          <Circle className="w-5 h-5" />
                        )}
                      </button>
                      <div>
                        <p
                          className={`text-sm font-bold ${
                            t.isCompleted ? 'line-through text-[var(--ui-muted)]' : 'text-[var(--ui-ink)]'
                          }`}
                        >
                          {t.title}
                        </p>
                        {t.description && (
                          <p className="text-xs text-[var(--ui-muted)] mt-0.5">{t.description}</p>
                        )}
                        <div className="flex items-center gap-3 mt-1.5 text-[11px] font-mono-num text-[var(--ui-muted)]">
                          <span>Due {new Date(t.dueDate).toLocaleDateString()}</span>
                          {t.course && <span className="text-[var(--ui-accent)]">{t.course.title}</span>}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(t._id)}
                      className="text-[var(--ui-muted)] hover:text-[var(--ui-danger)] p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-4 ui-card p-5 space-y-3">
            <div className="flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-[var(--ui-warn)]" />
              <h3 className="font-display text-sm font-bold">Course Activity Deadlines</h3>
            </div>
            {courseEvents.length === 0 ? (
              <p className="text-xs text-[var(--ui-muted)]">No scheduled course activity dates.</p>
            ) : (
              <div className="divide-y divide-[var(--ui-line)]">
                {courseEvents.map((ev) => (
                  <div key={ev._id} className="py-2.5 text-xs">
                    <p className="font-semibold text-[var(--ui-ink)]">{ev.title}</p>
                    <p className="text-[11px] text-[var(--ui-muted)] mt-0.5">
                      {ev.course?.title} · <span className="font-mono-num">{new Date(ev.dueDate).toLocaleDateString()}</span>
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

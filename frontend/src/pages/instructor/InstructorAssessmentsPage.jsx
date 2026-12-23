import { useEffect, useState } from 'react';
import { ClipboardCheck, Plus, Edit3, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import {
  PageHeader,
  EmptyState,
  ErrorBanner,
  SkeletonBlock,
  ConfirmDialog,
} from '../../components/Primitives';

const EMPTY_QUESTION = () => ({
  questionText: '',
  questionType: 'mcq',
  options: ['', '', '', ''],
  correctOptionIndex: 0,
  marks: 1,
  explanation: '',
});

export default function InstructorAssessmentsPage() {
  const { toast } = useToast();
  const [courses, setCourses] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const [form, setForm] = useState({
    courseId: '',
    moduleId: '',
    title: '',
    instructions: 'Read each question carefully before submitting.',
    quizType: 'module_quiz',
    durationMinutes: 15,
    passingPercentage: 70,
    maxAttempts: 3,
    isRequired: true,
    isAvailable: true,
    questions: [EMPTY_QUESTION()],
  });

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [cRes, qRes] = await Promise.all([
        api.get('/courses/instructor/mine'),
        api.get('/quizzes'),
      ]);
      const cList = cRes.courses || [];
      setCourses(cList);
      setQuizzes(qRes.quizzes || []);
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

  const updateQuestion = (idx, patch) => {
    setForm((prev) => {
      const nextQ = [...prev.questions];
      nextQ[idx] = { ...nextQ[idx], ...patch };
      return { ...prev, questions: nextQ };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const cleanedQuestions = form.questions.map((q) => ({
        ...q,
        options:
          q.questionType === 'true_false'
            ? ['True', 'False']
            : q.options.map((o) => o.trim()).filter(Boolean),
        marks: Number(q.marks) || 1,
        correctOptionIndex: Number(q.correctOptionIndex) || 0,
      }));

      const payload = {
        ...form,
        moduleId: form.moduleId || null,
        durationMinutes: Number(form.durationMinutes),
        passingPercentage: Number(form.passingPercentage),
        maxAttempts: Number(form.maxAttempts),
        questions: cleanedQuestions,
      };

      if (editing) {
        await api.put(`/quizzes/${editing._id}`, payload);
        toast.success('Assessment updated.');
      } else {
        await api.post('/quizzes', payload);
        toast.success('Assessment created.');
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
      await api.delete(`/quizzes/${deleteId}`);
      toast.success('Assessment deleted.');
      setDeleteId(null);
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Assessment Builder"
        title="Quizzes & Knowledge Checks"
        subtitle="Author timed MCQ and True/False assessments with automatic grading and answer explanations."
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
                  instructions: 'Read each question carefully before submitting.',
                  quizType: 'module_quiz',
                  durationMinutes: 15,
                  passingPercentage: 70,
                  maxAttempts: 3,
                  isRequired: true,
                  isAvailable: true,
                  questions: [EMPTY_QUESTION()],
                });
                setShowForm(!showForm);
              }}
              className="ui-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              New Assessment
            </button>
          )
        }
      />

      {showForm && (
        <form onSubmit={handleSave} className="ui-card p-6 space-y-5">
          <h2 className="font-display text-base font-bold">
            {editing ? 'Edit Assessment' : 'Create Assessment'}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
              <label className="block text-xs font-semibold mb-1.5">Module / Placement</label>
              <select
                value={form.moduleId}
                onChange={(e) => setForm({ ...form, moduleId: e.target.value })}
                className="ui-input"
              >
                <option value="">Final Course Level</option>
                {(selectedCourseObj?.modules || []).map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Assessment Type</label>
              <select
                value={form.quizType}
                onChange={(e) => setForm({ ...form, quizType: e.target.value })}
                className="ui-input"
              >
                <option value="lesson_check">Lesson Knowledge Check</option>
                <option value="module_quiz">Module Quiz</option>
                <option value="final_assessment">Final Course Assessment</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1.5">Quiz Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="ui-input"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Mins</label>
                <input
                  type="number"
                  min={1}
                  value={form.durationMinutes}
                  onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
                  className="ui-input font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Pass %</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={form.passingPercentage}
                  onChange={(e) => setForm({ ...form, passingPercentage: e.target.value })}
                  className="ui-input font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Attempts</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={form.maxAttempts}
                  onChange={(e) => setForm({ ...form, maxAttempts: e.target.value })}
                  className="ui-input font-mono-num"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-5 text-xs font-semibold">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isRequired}
                onChange={(e) => setForm({ ...form, isRequired: e.target.checked })}
              />
              Required to pass course
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isAvailable}
                onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
              />
              Available to enrolled learners
            </label>
          </div>

          {/* Questions Builder */}
          <div className="space-y-4 pt-3 border-t border-[var(--ui-line)]">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold">
                Questions ({form.questions.length})
              </h3>
              <button
                type="button"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    questions: [...prev.questions, EMPTY_QUESTION()],
                  }))
                }
                className="ui-btn-ghost px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Question
              </button>
            </div>

            {form.questions.map((q, qIdx) => (
              <div key={qIdx} className="ui-inset rounded-[14px] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="ui-kicker">Question {qIdx + 1}</span>
                  <div className="flex items-center gap-2">
                    <select
                      value={q.questionType}
                      onChange={(e) =>
                        updateQuestion(qIdx, {
                          questionType: e.target.value,
                          options: e.target.value === 'true_false' ? ['True', 'False'] : ['', '', '', ''],
                          correctOptionIndex: 0,
                        })
                      }
                      className="ui-input py-1 text-xs w-auto"
                    >
                      <option value="mcq">Multiple Choice</option>
                      <option value="true_false">True / False</option>
                    </select>
                    <input
                      type="number"
                      min={1}
                      value={q.marks}
                      onChange={(e) => updateQuestion(qIdx, { marks: e.target.value })}
                      className="ui-input py-1 text-xs w-20 font-mono-num"
                      title="Marks"
                    />
                    {form.questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            questions: prev.questions.filter((_, i) => i !== qIdx),
                          }))
                        }
                        className="text-[var(--ui-danger)] p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <input
                  type="text"
                  required
                  value={q.questionText}
                  onChange={(e) => updateQuestion(qIdx, { questionText: e.target.value })}
                  placeholder="Enter question text..."
                  className="ui-input text-xs"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(q.questionType === 'true_false' ? ['True', 'False'] : q.options).map(
                    (opt, oIdx) => (
                      <div key={oIdx} className="flex items-center gap-2 bg-white rounded-[10px] px-2.5 py-1.5 border border-[var(--ui-line)]">
                        <input
                          type="radio"
                          name={`correct-${qIdx}`}
                          checked={Number(q.correctOptionIndex) === oIdx}
                          onChange={() => updateQuestion(qIdx, { correctOptionIndex: oIdx })}
                          title="Mark as correct answer"
                        />
                        {q.questionType === 'true_false' ? (
                          <span className="text-xs font-medium">{opt}</span>
                        ) : (
                          <input
                            type="text"
                            required={oIdx < 2}
                            value={opt}
                            onChange={(e) => {
                              const nextOpts = [...q.options];
                              nextOpts[oIdx] = e.target.value;
                              updateQuestion(qIdx, { options: nextOpts });
                            }}
                            placeholder={`Option ${oIdx + 1}`}
                            className="text-xs w-full focus:outline-none"
                          />
                        )}
                      </div>
                    )
                  )}
                </div>

                <input
                  type="text"
                  value={q.explanation}
                  onChange={(e) => updateQuestion(qIdx, { explanation: e.target.value })}
                  placeholder="Answer explanation shown after submission (optional)..."
                  className="ui-input text-xs py-1.5"
                />
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <button type="submit" className="ui-btn-primary px-5 py-2 text-xs font-semibold">
              {editing ? 'Update Assessment' : 'Save Assessment'}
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
      ) : quizzes.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No assessments created yet"
          description="Add knowledge checks or final assessments to evaluate learner comprehension."
        />
      ) : (
        <div className="ui-card divide-y divide-[var(--ui-line)]">
          {quizzes.map((q) => (
            <div key={q._id} className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="ui-kicker text-[var(--ui-accent)]">
                  {q.course?.title} · {q.quizType.replace('_', ' ')}
                </p>
                <h3 className="font-display text-base font-bold text-[var(--ui-ink)] mt-0.5">
                  {q.title}
                </h3>
                <p className="text-[11px] font-mono-num text-[var(--ui-muted)] mt-1">
                  {q.questions?.length || 0} questions · {q.durationMinutes} min · Pass {q.passingPercentage}% ·{' '}
                  {q.isAvailable ? 'Available' : 'Hidden'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(q);
                    setForm({
                      courseId: q.course?._id || '',
                      moduleId: q.moduleId || '',
                      title: q.title,
                      instructions: q.instructions || '',
                      quizType: q.quizType,
                      durationMinutes: q.durationMinutes,
                      passingPercentage: q.passingPercentage,
                      maxAttempts: q.maxAttempts,
                      isRequired: q.isRequired,
                      isAvailable: q.isAvailable,
                      questions:
                        q.questions?.length > 0
                          ? q.questions.map((item) => ({
                              questionText: item.questionText,
                              questionType: item.questionType,
                              options:
                                item.questionType === 'true_false'
                                  ? ['True', 'False']
                                  : [...item.options, '', '', ''].slice(0, 4),
                              correctOptionIndex: item.correctOptionIndex,
                              marks: item.marks,
                              explanation: item.explanation || '',
                            }))
                          : [EMPTY_QUESTION()],
                    });
                    setShowForm(true);
                  }}
                  className="ui-clay w-8 h-8 flex items-center justify-center text-[var(--ui-muted)] hover:text-[var(--ui-accent)]"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteId(q._id)}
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
        title="Delete Assessment"
        message="This will permanently delete this assessment and all recorded student attempts."
        confirmLabel="Delete"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}

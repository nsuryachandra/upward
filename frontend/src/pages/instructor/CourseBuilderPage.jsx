import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  ArrowUp,
  ArrowDown,
  Trash2,
  Edit3,
  UploadCloud,
  Eye,
  CheckCircle2,
  AlertCircle,
  FileText,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import {
  PageHeader,
  SegmentedControl,
  StatusPill,
  SkeletonBlock,
  ErrorBanner,
} from '../../components/Primitives';

const ARTWORK_OPTIONS = ['teal', 'emerald', 'cobalt', 'amber', 'terracotta', 'slate'];

export default function CourseBuilderPage() {
  const { courseId } = useParams();
  const isEditing = Boolean(courseId);
  const navigate = useNavigate();
  const { toast } = useToast();

  const [tab, setTab] = useState('info');
  const [categories, setCategories] = useState([]);
  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [publishErrors, setPublishErrors] = useState([]);
  const [saving, setSaving] = useState(false);

  // Course Info Form
  const [info, setInfo] = useState({
    title: '',
    subtitle: '',
    description: '',
    category: 'Backend Engineering',
    difficulty: 'Beginner',
    estimatedDuration: '4 hours',
    artworkTheme: 'teal',
    learningObjectives: '',
    prerequisites: '',
    requireSequential: true,
    requireFinalQuiz: false,
  });

  // Module form
  const [newModTitle, setNewModTitle] = useState('');
  const [newModDesc, setNewModDesc] = useState('');
  const [editingModId, setEditingModId] = useState(null);
  const [editingModTitle, setEditingModTitle] = useState('');

  // Lesson modal/drawer form
  const [lessonFormOpen, setLessonFormOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState(null);
  const [lessonForm, setLessonForm] = useState({
    moduleId: '',
    title: '',
    contentType: 'text',
    durationMinutes: 10,
    textContent: '',
    codeLanguage: 'javascript',
    codeBody: '',
    codeExplanation: '',
    videoType: 'none',
    videoUrl: '',
    videoFileId: null,
    resources: [],
    isRequired: true,
  });
  const [uploadingAsset, setUploadingAsset] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const catRes = await api.get('/courses/categories');
      const cats = catRes.categories || [];
      setCategories(cats);

      if (isEditing) {
        const [courseRes, lessonRes] = await Promise.all([
          api.get(`/courses/${courseId}`),
          api.get(`/lessons/course/${courseId}`),
        ]);
        const c = courseRes.course;
        setCourse(c);
        setLessons(lessonRes.lessons || []);
        setInfo({
          title: c.title || '',
          subtitle: c.subtitle || '',
          description: c.description || '',
          category: c.category || cats[0]?.name || 'Backend Engineering',
          difficulty: c.difficulty || 'Beginner',
          estimatedDuration: c.estimatedDuration || '4 hours',
          artworkTheme: c.artworkTheme || 'teal',
          learningObjectives: (c.learningObjectives || []).join('\n'),
          prerequisites: (c.prerequisites || []).join('\n'),
          requireSequential: c.requireSequential !== false,
          requireFinalQuiz: Boolean(c.requireFinalQuiz),
        });
      } else if (cats.length > 0) {
        setInfo((prev) => ({ ...prev, category: cats[0].name }));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [courseId, isEditing]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveCourseInfo = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...info,
        learningObjectives: info.learningObjectives
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        prerequisites: info.prerequisites
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      };

      if (isEditing) {
        await api.put(`/courses/${courseId}`, payload);
        toast.success('Course details saved.');
        await loadData();
      } else {
        const res = await api.post('/courses', payload);
        toast.success('Course draft created! Now build your modules and lessons.');
        navigate(`/instructor/courses/${res.course._id}/edit`, { replace: true });
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleThumbnailUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !courseId) return;
    setUploadingAsset(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      await api.upload(`/files/thumbnail/${courseId}`, fd);
      toast.success('Course thumbnail updated.');
      await loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploadingAsset(false);
      e.target.value = '';
    }
  };

  const handleAddModule = async (e) => {
    e.preventDefault();
    if (!newModTitle.trim()) return;
    try {
      await api.post(`/courses/${courseId}/modules`, {
        title: newModTitle.trim(),
        description: newModDesc.trim(),
      });
      setNewModTitle('');
      setNewModDesc('');
      toast.success('Module added.');
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleRenameModule = async (modId) => {
    if (!editingModTitle.trim()) return;
    try {
      await api.put(`/courses/${courseId}/modules/${modId}`, { title: editingModTitle.trim() });
      setEditingModId(null);
      toast.success('Module renamed.');
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleMoveModule = async (index, direction) => {
    const sorted = [...(course.modules || [])].sort((a, b) => a.order - b.order);
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sorted.length) return;
    const swapped = [...sorted];
    [swapped[index], swapped[targetIdx]] = [swapped[targetIdx], swapped[index]];
    try {
      await api.patch(`/courses/${courseId}/modules/reorder`, {
        orderedModuleIds: swapped.map((m) => m._id),
      });
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteModule = async (modId) => {
    try {
      await api.delete(`/courses/${courseId}/modules/${modId}`);
      toast.success('Module deleted.');
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openNewLessonForm = (moduleId) => {
    setEditingLesson(null);
    setLessonForm({
      moduleId,
      title: '',
      contentType: 'text',
      durationMinutes: 10,
      textContent: '',
      codeLanguage: 'javascript',
      codeBody: '',
      codeExplanation: '',
      videoType: 'none',
      videoUrl: '',
      videoFileId: null,
      resources: [],
      isRequired: true,
    });
    setLessonFormOpen(true);
  };

  const openEditLessonForm = (lesson) => {
    setEditingLesson(lesson);
    setLessonForm({
      moduleId: lesson.moduleId,
      title: lesson.title,
      contentType: lesson.contentType || 'text',
      durationMinutes: lesson.durationMinutes || 10,
      textContent: lesson.textContent || '',
      codeLanguage: lesson.codeExample?.language || 'javascript',
      codeBody: lesson.codeExample?.code || '',
      codeExplanation: lesson.codeExample?.explanation || '',
      videoType: lesson.videoType || 'none',
      videoUrl: lesson.videoUrl || '',
      videoFileId: lesson.videoFileId || null,
      resources: lesson.resources || [],
      isRequired: lesson.isRequired !== false,
    });
    setLessonFormOpen(true);
  };

  const handleUploadLessonVideo = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAsset(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.upload(`/files/lesson-video/${courseId}`, fd);
      setLessonForm((prev) => ({
        ...prev,
        videoType: 'upload',
        videoFileId: res.file._id,
        contentType: 'video',
      }));
      toast.success(`Video "${res.file.originalName}" uploaded.`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploadingAsset(false);
      e.target.value = '';
    }
  };

  const handleUploadLessonResource = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAsset(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.upload(`/files/lesson-resource/${courseId}`, fd);
      const ext = res.file.originalName.split('.').pop().toLowerCase();
      const resourceType = ext === 'pdf' ? 'pdf' : ext.includes('ppt') ? 'ppt' : ext.includes('doc') ? 'doc' : 'file';
      setLessonForm((prev) => ({
        ...prev,
        resources: [
          ...prev.resources,
          {
            title: res.file.originalName,
            resourceType,
            fileId: res.file._id,
            originalName: res.file.originalName,
            size: res.file.size,
          },
        ],
      }));
      toast.success(`Resource "${res.file.originalName}" attached.`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploadingAsset(false);
      e.target.value = '';
    }
  };

  const handleSaveLesson = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        courseId,
        moduleId: lessonForm.moduleId,
        title: lessonForm.title,
        contentType: lessonForm.contentType,
        durationMinutes: Number(lessonForm.durationMinutes),
        textContent: lessonForm.textContent,
        codeExample: {
          language: lessonForm.codeLanguage,
          code: lessonForm.codeBody,
          explanation: lessonForm.codeExplanation,
        },
        videoType: lessonForm.videoType,
        videoUrl: lessonForm.videoUrl,
        videoFileId: lessonForm.videoFileId,
        resources: lessonForm.resources,
        isRequired: lessonForm.isRequired,
      };
      if (editingLesson) {
        await api.put(`/lessons/${editingLesson._id}`, payload);
        toast.success('Lesson updated.');
      } else {
        await api.post('/lessons', payload);
        toast.success('Lesson added to module.');
      }
      setLessonFormOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleMoveLesson = async (modLessons, index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= modLessons.length) return;
    const swapped = [...modLessons];
    [swapped[index], swapped[targetIdx]] = [swapped[targetIdx], swapped[index]];
    try {
      await api.patch('/lessons/reorder', {
        courseId,
        orderedLessonIds: swapped.map((l) => l._id),
      });
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteLesson = async (lessonId) => {
    try {
      await api.delete(`/lessons/${lessonId}`);
      toast.success('Lesson deleted.');
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleStatusChange = async (newStatus) => {
    setPublishErrors([]);
    try {
      const res = await api.patch(`/courses/${courseId}/status`, { status: newStatus });
      toast.success(res.message);
      await loadData();
    } catch (err) {
      if (err.data?.errors) {
        setPublishErrors(err.data.errors);
      }
      toast.error(err.message);
    }
  };

  if (loading) return <SkeletonBlock className="h-96" />;
  if (error) return <ErrorBanner message={error} onRetry={loadData} />;

  const sortedModules = [...(course?.modules || [])].sort((a, b) => a.order - b.order);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/instructor/courses"
          className="ui-btn-ghost px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Course Studio
        </Link>
        {isEditing && course && (
          <div className="flex items-center gap-2.5">
            <StatusPill status={course.status} />
            <Link
              to={`/instructor/courses/${courseId}/preview`}
              className="ui-btn-ghost px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5" />
              Preview Course
            </Link>
          </div>
        )}
      </div>

      <PageHeader
        kicker="Course Builder"
        title={isEditing ? course?.title || 'Edit Course' : 'Create New Course'}
        subtitle="Configure course details, structure modules and lessons, attach resources, and validate before publishing."
      />

      {isEditing && (
        <SegmentedControl
          layoutId="builder-tabs"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'info', label: '1. Course Info & Artwork' },
            { value: 'curriculum', label: '2. Curriculum & Lessons', count: lessons.length },
            { value: 'publish', label: '3. Completion & Publishing' },
          ]}
        />
      )}

      {/* TAB 1: COURSE INFO & ARTWORK */}
      {(!isEditing || tab === 'info') && (
        <form onSubmit={handleSaveCourseInfo} className="ui-card p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1.5">Course Title</label>
              <input
                type="text"
                required
                value={info.title}
                onChange={(e) => setInfo({ ...info, title: e.target.value })}
                placeholder="e.g. Express.js Middleware & REST Design"
                className="ui-input"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1.5">Short Subtitle</label>
              <input
                type="text"
                value={info.subtitle}
                onChange={(e) => setInfo({ ...info, subtitle: e.target.value })}
                placeholder="One-sentence summary shown on course cards"
                className="ui-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Category</label>
              <select
                value={info.category}
                onChange={(e) => setInfo({ ...info, category: e.target.value })}
                className="ui-input"
              >
                {categories.map((cat) => (
                  <option key={cat._id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Difficulty</label>
              <select
                value={info.difficulty}
                onChange={(e) => setInfo({ ...info, difficulty: e.target.value })}
                className="ui-input"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Estimated Duration</label>
              <input
                type="text"
                value={info.estimatedDuration}
                onChange={(e) => setInfo({ ...info, estimatedDuration: e.target.value })}
                placeholder="e.g. 5 hours"
                className="ui-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Default Artwork Palette</label>
              <select
                value={info.artworkTheme}
                onChange={(e) => setInfo({ ...info, artworkTheme: e.target.value })}
                className="ui-input capitalize"
              >
                {ARTWORK_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Detailed Description</label>
            <textarea
              rows={4}
              required
              value={info.description}
              onChange={(e) => setInfo({ ...info, description: e.target.value })}
              placeholder="Explain what learners will build and master..."
              className="ui-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Learning Objectives (one per line)
              </label>
              <textarea
                rows={3}
                value={info.learningObjectives}
                onChange={(e) => setInfo({ ...info, learningObjectives: e.target.value })}
                placeholder="Understand HTTP routing&#10;Build safe Multer uploads"
                className="ui-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Prerequisites (one per line)
              </label>
              <textarea
                rows={3}
                value={info.prerequisites}
                onChange={(e) => setInfo({ ...info, prerequisites: e.target.value })}
                placeholder="Basic JavaScript syntax"
                className="ui-input"
              />
            </div>
          </div>

          {isEditing && (
            <div className="ui-inset rounded-[14px] p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-[var(--ui-ink)]">Custom Course Thumbnail (Optional)</p>
                <p className="text-[11px] text-[var(--ui-muted)]">
                  Upload a JPG, PNG, or WEBP cover image (max 5 MB), or use the built-in vector artwork.
                </p>
              </div>
              <label className="ui-btn-ghost px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <UploadCloud className="w-4 h-4" />
                {uploadingAsset ? 'Uploading...' : 'Upload Thumbnail'}
                <input type="file" accept="image/*" onChange={handleThumbnailUpload} className="hidden" />
              </label>
            </div>
          )}

          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="ui-btn-primary px-6 py-2.5 text-xs font-semibold">
              {saving ? 'Saving...' : isEditing ? 'Save Course Info' : 'Create Draft & Continue'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: CURRICULUM & LESSONS */}
      {isEditing && tab === 'curriculum' && (
        <div className="space-y-6">
          {/* Add Module */}
          <form onSubmit={handleAddModule} className="ui-card p-5 flex flex-col sm:flex-row gap-3 items-end">
            <div className="flex-1 w-full">
              <label className="block text-xs font-semibold mb-1.5">New Module Title</label>
              <input
                type="text"
                value={newModTitle}
                onChange={(e) => setNewModTitle(e.target.value)}
                placeholder="e.g. Module 1: Core Concepts"
                className="ui-input"
                required
              />
            </div>
            <div className="flex-1 w-full">
              <label className="block text-xs font-semibold mb-1.5">Module Description (Optional)</label>
              <input
                type="text"
                value={newModDesc}
                onChange={(e) => setNewModDesc(e.target.value)}
                placeholder="Brief summary..."
                className="ui-input"
              />
            </div>
            <button type="submit" className="ui-btn-primary px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0">
              <Plus className="w-4 h-4" />
              Add Module
            </button>
          </form>

          {/* Modules List */}
          {sortedModules.length === 0 ? (
            <div className="ui-inset rounded-[16px] p-8 text-center text-xs text-[var(--ui-muted)]">
              Add your first module above to begin creating lessons.
            </div>
          ) : (
            <div className="space-y-5">
              {sortedModules.map((mod, mIdx) => {
                const modLessons = lessons
                  .filter((l) => String(l.moduleId) === String(mod._id))
                  .sort((a, b) => a.order - b.order);

                return (
                  <div key={mod._id} className="ui-card p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--ui-line)]">
                      {editingModId === mod._id ? (
                        <div className="flex items-center gap-2 flex-1">
                          <input
                            type="text"
                            value={editingModTitle}
                            onChange={(e) => setEditingModTitle(e.target.value)}
                            className="ui-input py-1.5 text-xs max-w-sm"
                          />
                          <button
                            type="button"
                            onClick={() => handleRenameModule(mod._id)}
                            className="ui-btn-primary px-3 py-1.5 text-xs font-semibold"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingModId(null)}
                            className="ui-btn-ghost px-3 py-1.5 text-xs font-semibold"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div>
                          <p className="ui-kicker">Module {mIdx + 1}</p>
                          <h3 className="font-display text-base font-bold text-[var(--ui-ink)]">
                            {mod.title}
                          </h3>
                        </div>
                      )}

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={mIdx === 0}
                          onClick={() => handleMoveModule(mIdx, -1)}
                          className="ui-clay w-8 h-8 flex items-center justify-center disabled:opacity-40"
                          title="Move module up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={mIdx === sortedModules.length - 1}
                          onClick={() => handleMoveModule(mIdx, 1)}
                          className="ui-clay w-8 h-8 flex items-center justify-center disabled:opacity-40"
                          title="Move module down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingModId(mod._id);
                            setEditingModTitle(mod.title);
                          }}
                          className="ui-clay w-8 h-8 flex items-center justify-center text-[var(--ui-muted)] hover:text-[var(--ui-accent)]"
                          title="Rename module"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteModule(mod._id)}
                          className="ui-clay w-8 h-8 flex items-center justify-center text-[var(--ui-muted)] hover:text-[var(--ui-danger)]"
                          title="Delete module"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openNewLessonForm(mod._id)}
                          className="ui-btn-primary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1 ml-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Lesson
                        </button>
                      </div>
                    </div>

                    {modLessons.length === 0 ? (
                      <p className="text-xs text-[var(--ui-muted)] py-2">No lessons in this module yet.</p>
                    ) : (
                      <div className="divide-y divide-[var(--ui-line)]">
                        {modLessons.map((l, lIdx) => (
                          <div key={l._id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                            <div>
                              <span className="font-bold text-[var(--ui-ink)]">
                                {lIdx + 1}. {l.title}
                              </span>
                              <span className="ml-2 text-[11px] font-mono-num text-[var(--ui-muted)] uppercase">
                                {l.contentType} · {l.durationMinutes}m · {l.isRequired ? 'Required' : 'Optional'}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={lIdx === 0}
                                onClick={() => handleMoveLesson(modLessons, lIdx, -1)}
                                className="p-1 text-[var(--ui-muted)] hover:text-[var(--ui-ink)] disabled:opacity-30"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={lIdx === modLessons.length - 1}
                                onClick={() => handleMoveLesson(modLessons, lIdx, 1)}
                                className="p-1 text-[var(--ui-muted)] hover:text-[var(--ui-ink)] disabled:opacity-30"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditLessonForm(l)}
                                className="p-1 text-[var(--ui-muted)] hover:text-[var(--ui-accent)]"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteLesson(l._id)}
                                className="p-1 text-[var(--ui-muted)] hover:text-[var(--ui-danger)]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Lesson Editor Modal */}
          {lessonFormOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4 overflow-y-auto">
              <form
                onSubmit={handleSaveLesson}
                className="ui-card max-w-2xl w-full p-6 space-y-4 my-8 max-h-[90vh] overflow-y-auto"
              >
                <h3 className="font-display text-lg font-bold">
                  {editingLesson ? 'Edit Lesson' : 'Create Lesson'}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold mb-1">Lesson Title</label>
                    <input
                      type="text"
                      required
                      value={lessonForm.title}
                      onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                      className="ui-input"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Duration (min)</label>
                    <input
                      type="number"
                      min={1}
                      value={lessonForm.durationMinutes}
                      onChange={(e) =>
                        setLessonForm({ ...lessonForm, durationMinutes: e.target.value })
                      }
                      className="ui-input font-mono-num"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Primary Content Type</label>
                    <select
                      value={lessonForm.contentType}
                      onChange={(e) => setLessonForm({ ...lessonForm, contentType: e.target.value })}
                      className="ui-input"
                    >
                      <option value="text">Text Lesson</option>
                      <option value="code">Code Walkthrough</option>
                      <option value="video">Video Lesson</option>
                      <option value="document">Document / Resource</option>
                    </select>
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={lessonForm.isRequired}
                        onChange={(e) =>
                          setLessonForm({ ...lessonForm, isRequired: e.target.checked })
                        }
                      />
                      Required for course completion
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Lesson Text Content</label>
                  <textarea
                    rows={4}
                    value={lessonForm.textContent}
                    onChange={(e) => setLessonForm({ ...lessonForm, textContent: e.target.value })}
                    placeholder="Write clear educational notes..."
                    className="ui-input"
                  />
                </div>

                {/* Code Example Section */}
                <div className="ui-inset rounded-[12px] p-3.5 space-y-2.5">
                  <p className="ui-kicker">Code Example (Optional)</p>
                  <input
                    type="text"
                    value={lessonForm.codeLanguage}
                    onChange={(e) => setLessonForm({ ...lessonForm, codeLanguage: e.target.value })}
                    placeholder="Language (javascript, python, sql)"
                    className="ui-input py-1.5 text-xs"
                  />
                  <textarea
                    rows={3}
                    value={lessonForm.codeBody}
                    onChange={(e) => setLessonForm({ ...lessonForm, codeBody: e.target.value })}
                    placeholder="// Paste example code..."
                    className="ui-input font-mono-num text-xs"
                  />
                  <input
                    type="text"
                    value={lessonForm.codeExplanation}
                    onChange={(e) =>
                      setLessonForm({ ...lessonForm, codeExplanation: e.target.value })
                    }
                    placeholder="Brief explanation of the code..."
                    className="ui-input py-1.5 text-xs"
                  />
                </div>

                {/* Video Section */}
                <div className="ui-inset rounded-[12px] p-3.5 space-y-2.5">
                  <p className="ui-kicker">Video (Optional)</p>
                  <div className="flex flex-wrap gap-2 items-center">
                    <select
                      value={lessonForm.videoType}
                      onChange={(e) => setLessonForm({ ...lessonForm, videoType: e.target.value })}
                      className="ui-input w-auto text-xs py-1.5"
                    >
                      <option value="none">No Video</option>
                      <option value="url">External Video URL</option>
                      <option value="upload">Uploaded Video File</option>
                    </select>
                    {lessonForm.videoType === 'url' && (
                      <input
                        type="url"
                        value={lessonForm.videoUrl}
                        onChange={(e) => setLessonForm({ ...lessonForm, videoUrl: e.target.value })}
                        placeholder="https://youtube.com/watch?v=..."
                        className="ui-input flex-1 text-xs py-1.5"
                      />
                    )}
                    {lessonForm.videoType === 'upload' && (
                      <label className="ui-btn-ghost px-3 py-1.5 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5">
                        <UploadCloud className="w-3.5 h-3.5" />
                        {uploadingAsset ? 'Uploading...' : lessonForm.videoFileId ? 'Replace Video' : 'Upload MP4/WebM'}
                        <input
                          type="file"
                          accept="video/mp4,video/webm,video/ogg"
                          onChange={handleUploadLessonVideo}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                </div>

                {/* Resource Attachments */}
                <div className="ui-inset rounded-[12px] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="ui-kicker">Downloadable Resources (PDF, PPT, DOC)</p>
                    <label className="ui-btn-ghost px-3 py-1 text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1">
                      <UploadCloud className="w-3.5 h-3.5" />
                      Attach File
                      <input
                        type="file"
                        accept=".pdf,.ppt,.pptx,.doc,.docx,.txt,.zip,.png,.jpg"
                        onChange={handleUploadLessonResource}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {lessonForm.resources.map((r, rIdx) => (
                    <div key={rIdx} className="flex items-center justify-between bg-white px-3 py-1.5 rounded-[8px] text-xs border border-[var(--ui-line)]">
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <FileText className="w-3.5 h-3.5 text-[var(--ui-accent)]" />
                        {r.title}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setLessonForm((prev) => ({
                            ...prev,
                            resources: prev.resources.filter((_, i) => i !== rIdx),
                          }))
                        }
                        className="text-[var(--ui-danger)]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setLessonFormOpen(false)}
                    className="ui-btn-ghost px-4 py-2 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={uploadingAsset}
                    className="ui-btn-primary px-5 py-2 text-xs font-semibold"
                  >
                    {editingLesson ? 'Save Lesson' : 'Create Lesson'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: COMPLETION & PUBLISHING */}
      {isEditing && tab === 'publish' && (
        <div className="ui-card p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--ui-line)]">
            <div>
              <p className="ui-kicker">Publication Lifecycle</p>
              <h2 className="font-display text-lg font-bold text-[var(--ui-ink)] mt-0.5">
                Current Status: <span className="capitalize">{course?.status}</span>
              </h2>
            </div>
            <StatusPill status={course?.status} />
          </div>

          <div className="ui-inset rounded-[14px] p-4 space-y-3">
            <p className="text-xs font-bold text-[var(--ui-ink)]">Progression & Completion Rules</p>
            <label className="flex items-center gap-2.5 text-xs text-[var(--ui-ink-soft)]">
              <input
                type="checkbox"
                checked={info.requireSequential}
                onChange={async (e) => {
                  const val = e.target.checked;
                  setInfo((prev) => ({ ...prev, requireSequential: val }));
                  await api.put(`/courses/${courseId}`, { requireSequential: val });
                  toast.success('Progression setting updated.');
                }}
              />
              Enforce sequential module & lesson progression (no skipping prerequisites)
            </label>
            <label className="flex items-center gap-2.5 text-xs text-[var(--ui-ink-soft)]">
              <input
                type="checkbox"
                checked={info.requireFinalQuiz}
                onChange={async (e) => {
                  const val = e.target.checked;
                  setInfo((prev) => ({ ...prev, requireFinalQuiz: val }));
                  await api.put(`/courses/${courseId}`, { requireFinalQuiz: val });
                  toast.success('Final assessment requirement updated.');
                }}
              />
              Require passing a Final Assessment for certificate eligibility
            </label>
          </div>

          {publishErrors.length > 0 && (
            <div className="p-4 rounded-[12px] bg-[var(--ui-danger-soft)] text-[var(--ui-danger)] space-y-1.5">
              <p className="text-xs font-bold flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4" /> Resolve these items before publishing:
              </p>
              <ul className="list-disc pl-5 text-xs space-y-1">
                {publishErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            {course?.status !== 'published' && (
              <button
                type="button"
                onClick={() => handleStatusChange('published')}
                className="ui-btn-primary px-5 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                Publish Course
              </button>
            )}
            {course?.status === 'published' && (
              <button
                type="button"
                onClick={() => handleStatusChange('draft')}
                className="ui-btn-ghost px-4 py-2.5 text-xs font-semibold"
              >
                Move to Draft (Unpublish)
              </button>
            )}
            {course?.status !== 'archived' && (
              <button
                type="button"
                onClick={() => handleStatusChange('archived')}
                className="ui-btn-ghost px-4 py-2.5 text-xs font-semibold text-[var(--ui-danger)]"
              >
                Archive Course
              </button>
            )}
            <Link
              to="/instructor/practice"
              className="ui-btn-ghost px-4 py-2.5 text-xs font-semibold ml-auto"
            >
              Add Practice Activities →
            </Link>
            <Link
              to="/instructor/assessments"
              className="ui-btn-ghost px-4 py-2.5 text-xs font-semibold"
            >
              Add Quizzes →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

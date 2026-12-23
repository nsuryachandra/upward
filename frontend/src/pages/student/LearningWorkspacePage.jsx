import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  CheckCircle2,
  Lock,
  BookOpen,
  FlaskConical,
  ClipboardCheck,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  StickyNote,
  MessageSquare,
  Maximize2,
  Minimize2,
  Download,
  ExternalLink,
  Copy,
  Check,
  FileText,
  ArrowLeft,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import {
  ProgressBar,
  SkeletonBlock,
  ErrorBanner,
  ClayIconWell,
} from '../../components/Primitives';

function getEmbedUrl(url = '') {
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtube.com') && u.searchParams.get('v')) {
      return `https://www.youtube.com/embed/${u.searchParams.get('v')}`;
    }
    if (u.hostname === 'youtu.be') {
      return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    }
    if (u.hostname.includes('vimeo.com')) {
      const id = u.pathname.split('/').filter(Boolean).pop();
      return `https://player.vimeo.com/video/${id}`;
    }
    return null;
  } catch {
    return null;
  }
}

export default function LearningWorkspacePage() {
  const { courseId, lessonId } = useParams();
  const navigate = useNavigate();
  const { toast, celebrateBadges } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lockedInfo, setLockedInfo] = useState(null);
  const [error, setError] = useState('');
  const [completing, setCompleting] = useState(false);
  const [distractionFree, setDistractionFree] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Integrated right-hand toolkit tab: 'notes' | 'discussions' | 'none'
  const [toolkitTab, setToolkitTab] = useState('notes');
  const [notes, setNotes] = useState([]);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const [discussions, setDiscussions] = useState([]);
  const [discTitle, setDiscTitle] = useState('');
  const [discContent, setDiscContent] = useState('');
  const [postingDisc, setPostingDisc] = useState(false);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError('');
    setLockedInfo(null);
    try {
      const res = await api.get(`/lessons/${lessonId}`);
      setData(res);
    } catch (err) {
      if (err.code === 'LESSON_LOCKED') {
        setLockedInfo(err.data?.blockedBy || { title: 'Previous required item' });
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [lessonId]);

  const loadToolkit = useCallback(async () => {
    try {
      const [notesRes, discRes] = await Promise.all([
        api.get(`/notes?courseId=${courseId}&lessonId=${lessonId}`),
        api.get(`/discussions?courseId=${courseId}&lessonId=${lessonId}`),
      ]);
      setNotes(notesRes.notes || []);
      setDiscussions(discRes.discussions || []);
    } catch {
      // non-critical
    }
  }, [courseId, lessonId]);

  useEffect(() => {
    loadWorkspace();
    loadToolkit();
  }, [loadWorkspace, loadToolkit]);

  const navigateToItem = (item) => {
    if (item.isLocked) {
      toast.error(`Locked: complete "${item.blockedBy?.title || 'the prerequisite'}" first.`);
      return;
    }
    if (item.itemType === 'lesson') {
      navigate(`/student/learn/${courseId}/${item.id}`);
    } else if (item.itemType === 'practice') {
      navigate(`/student/practice/${item.id}`);
    } else if (item.itemType === 'quiz') {
      navigate(`/student/assessments/${item.id}`);
    }
  };

  const handleCompleteAndNext = async () => {
    setCompleting(true);
    try {
      const res = await api.post(`/lessons/${lessonId}/complete`);
      if (res.newlyUnlockedBadges?.length > 0) {
        celebrateBadges(res.newlyUnlockedBadges);
      }
      toast.success(res.justCompletedCourse ? 'Course completed! You can now claim your certificate.' : res.message);

      const items = res.curriculumItems || data?.curriculumItems || [];
      const currentIdx = items.findIndex((i) => i.itemType === 'lesson' && i.id === lessonId);
      const nextItem = currentIdx >= 0 ? items[currentIdx + 1] : null;

      if (nextItem && !nextItem.isLocked) {
        navigateToItem(nextItem);
      } else {
        await loadWorkspace();
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCompleting(false);
    }
  };

  const handleBookmarkLesson = async () => {
    if (!data?.lesson) return;
    try {
      await api.post('/saved/bookmarks', {
        itemType: 'lesson',
        courseId,
        lessonId: data.lesson._id,
        title: data.lesson.title,
        subtitle: data.course?.title,
      });
      toast.success('Lesson bookmarked.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleBookmarkResource = async (resItem) => {
    try {
      await api.post('/saved/bookmarks', {
        itemType: 'resource',
        courseId,
        lessonId,
        title: resItem.title,
        subtitle: data?.lesson?.title,
        resourceUrl: resItem.fileId
          ? `/api/v1/files/${resItem.fileId}/download`
          : resItem.url,
      });
      toast.success('Resource bookmarked.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveNote = async (e) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    setSavingNote(true);
    try {
      await api.post('/notes', {
        courseId,
        lessonId,
        title: noteTitle.trim(),
        content: noteContent.trim(),
      });
      setNoteTitle('');
      setNoteContent('');
      toast.success('Personal note saved.');
      await loadToolkit();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingNote(false);
    }
  };

  const handlePostDiscussion = async (e) => {
    e.preventDefault();
    if (!discTitle.trim() || !discContent.trim()) return;
    setPostingDisc(true);
    try {
      await api.post('/discussions', {
        courseId,
        lessonId,
        title: discTitle.trim(),
        content: discContent.trim(),
      });
      setDiscTitle('');
      setDiscContent('');
      toast.success('Question posted to course discussions.');
      await loadToolkit();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPostingDisc(false);
    }
  };

  const handleCopyCode = () => {
    if (!data?.lesson?.codeExample?.code) return;
    navigator.clipboard.writeText(data.lesson.codeExample.code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <SkeletonBlock className="h-16" />
        <SkeletonBlock className="h-[500px]" />
      </div>
    );
  }

  if (lockedInfo) {
    return (
      <div className="max-w-lg mx-auto py-12">
        <div className="ui-card p-8 text-center">
          <div className="mx-auto w-14 h-14 ui-clay rounded-[16px] flex items-center justify-center text-[var(--ui-warn)] mb-4">
            <Lock className="w-7 h-7" />
          </div>
          <p className="ui-kicker text-[var(--ui-warn)]">Prerequisite Required</p>
          <h1 className="font-display text-2xl font-bold text-[var(--ui-ink)] mt-2">
            This lesson is locked
          </h1>
          <p className="text-sm text-[var(--ui-muted)] mt-2 leading-relaxed">
            Upward enforces sequential mastery so concepts build cleanly. Complete the prerequisite below to unlock this lesson:
          </p>
          <div className="ui-inset rounded-[12px] p-3.5 mt-4 text-xs font-semibold text-[var(--ui-ink)]">
            Prerequisite: {lockedInfo.title}
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {lockedInfo.id && (
              <button
                type="button"
                onClick={() => navigateToItem({ ...lockedInfo, isLocked: false })}
                className="ui-btn-primary px-5 py-2.5 text-xs font-semibold"
              >
                Go to Prerequisite
              </button>
            )}
            <Link to="/student/my-learning" className="ui-btn-ghost px-4 py-2.5 text-xs font-semibold">
              Back to My Learning
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (error || !data?.lesson) {
    return <ErrorBanner message={error || 'Unable to open lesson.'} onRetry={loadWorkspace} />;
  }

  const { lesson, course, isCompleted, curriculumItems = [], progressPercent } = data;
  const lessonOnlyItems = curriculumItems.filter((i) => i.itemType === 'lesson');
  const currentLessonIdx = lessonOnlyItems.findIndex((i) => i.id === lesson._id);
  const prevLesson = currentLessonIdx > 0 ? lessonOnlyItems[currentLessonIdx - 1] : null;
  const embedUrl = lesson.videoType === 'url' ? getEmbedUrl(lesson.videoUrl) : null;

  return (
    <div className="space-y-4">
      {/* Top Workspace Header */}
      <div className="ui-card px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/student/my-learning"
            className="ui-clay w-8 h-8 flex items-center justify-center text-[var(--ui-ink)] shrink-0"
            title="Back to My Learning"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <p className="ui-kicker truncate">{course.title}</p>
            <h1 className="font-display text-base font-bold text-[var(--ui-ink)] truncate">
              {lesson.title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:block w-36">
            <ProgressBar value={progressPercent} showLabel />
          </div>
          <button
            type="button"
            onClick={handleBookmarkLesson}
            className="ui-btn-ghost px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Bookmark className="w-3.5 h-3.5" />
            Bookmark
          </button>
          <button
            type="button"
            onClick={() => setDistractionFree(!distractionFree)}
            className="ui-btn-ghost px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            {distractionFree ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            {distractionFree ? 'Show Panels' : 'Focus Mode'}
          </button>
        </div>
      </div>

      {/* Main Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Curriculum Navigator */}
        {!distractionFree && (
          <aside className="lg:col-span-3 ui-card p-4 max-h-[calc(100vh-170px)] overflow-y-auto space-y-4">
            <p className="ui-kicker">Course Curriculum</p>
            {(course.modules || [])
              .slice()
              .sort((a, b) => a.order - b.order)
              .map((mod, mIdx) => {
                const modItems = curriculumItems.filter((i) => i.moduleId === String(mod._id));
                return (
                  <div key={mod._id} className="space-y-1.5">
                    <p className="text-xs font-bold text-[var(--ui-ink)] px-1">
                      {mIdx + 1}. {mod.title}
                    </p>
                    <div className="space-y-1">
                      {modItems.map((item) => {
                        const isActive = item.itemType === 'lesson' && item.id === lesson._id;
                        const ItemIcon =
                          item.itemType === 'practice'
                            ? FlaskConical
                            : item.itemType === 'quiz'
                              ? ClipboardCheck
                              : BookOpen;

                        return (
                          <button
                            key={`${item.itemType}-${item.id}`}
                            type="button"
                            onClick={() => navigateToItem(item)}
                            className={`w-full text-left px-2.5 py-2 rounded-[10px] text-xs flex items-center gap-2 transition-colors ${
                              isActive
                                ? 'bg-[var(--ui-accent-soft)] text-[var(--ui-accent-deep)] font-bold'
                                : item.isLocked
                                  ? 'opacity-60 text-[var(--ui-muted)] hover:bg-black/[0.03]'
                                  : 'text-[var(--ui-ink-soft)] hover:bg-black/[0.04]'
                            }`}
                          >
                            {item.isLocked ? (
                              <Lock className="w-3.5 h-3.5 shrink-0 text-[var(--ui-faint)]" />
                            ) : item.isCompleted ? (
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[var(--ui-ok)]" />
                            ) : (
                              <ItemIcon className="w-3.5 h-3.5 shrink-0" />
                            )}
                            <span className="truncate flex-1">{item.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

            {/* Course-level Capstone / Final Assessments */}
            {curriculumItems.some((i) => !i.moduleId) && (
              <div className="space-y-1.5 pt-2 border-t border-[var(--ui-line)]">
                <p className="text-xs font-bold text-[var(--ui-ink)] px-1">Final Milestones</p>
                {curriculumItems
                  .filter((i) => !i.moduleId)
                  .map((item) => (
                    <button
                      key={`${item.itemType}-${item.id}`}
                      type="button"
                      onClick={() => navigateToItem(item)}
                      className="w-full text-left px-2.5 py-2 rounded-[10px] text-xs flex items-center gap-2 text-[var(--ui-ink-soft)] hover:bg-black/[0.04]"
                    >
                      {item.isLocked ? (
                        <Lock className="w-3.5 h-3.5 shrink-0 text-[var(--ui-faint)]" />
                      ) : item.isCompleted ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[var(--ui-ok)]" />
                      ) : (
                        <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span className="truncate">{item.title}</span>
                    </button>
                  ))}
              </div>
            )}
          </aside>
        )}

        {/* Primary Lesson Viewer */}
        <section
          className={`${
            distractionFree ? 'lg:col-span-12 max-w-4xl mx-auto w-full' : 'lg:col-span-6'
          } ui-card p-6 sm:p-8 space-y-6`}
        >
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-[var(--ui-line)]">
            <div className="flex items-center gap-2.5">
              <ClayIconWell icon={BookOpen} tone="accent" />
              <div>
                <p className="ui-kicker">{lesson.contentType} lesson · {lesson.durationMinutes} min</p>
                <h2 className="font-display text-xl font-bold text-[var(--ui-ink)]">{lesson.title}</h2>
              </div>
            </div>
            {isCompleted && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--ui-ok-soft)] text-[var(--ui-ok)] text-xs font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Completed
              </span>
            )}
          </div>

          {/* Uploaded Video Player (HTTP Range Streaming) */}
          {lesson.videoType === 'upload' && lesson.videoFileId && (
            <div className="rounded-[16px] overflow-hidden bg-black border border-[var(--ui-line)]">
              <video
                controls
                className="w-full max-h-[400px]"
                src={`/api/v1/files/${lesson.videoFileId}/stream`}
              >
                Your browser does not support video playback.
              </video>
            </div>
          )}

          {/* External Video URL */}
          {lesson.videoType === 'url' && lesson.videoUrl && (
            embedUrl ? (
              <div className="aspect-video rounded-[16px] overflow-hidden border border-[var(--ui-line)] bg-black">
                <iframe
                  src={embedUrl}
                  title={lesson.title}
                  className="w-full h-full"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="ui-inset rounded-[14px] p-4 flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-[var(--ui-ink)]">External Video Resource</span>
                <a
                  href={lesson.videoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="ui-btn-ghost px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  Open Video
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )
          )}

          {/* Formatted Text Content */}
          {lesson.textContent && (
            <div className="prose prose-sm max-w-none text-[var(--ui-ink-soft)] leading-[1.75] whitespace-pre-line text-[14.5px]">
              {lesson.textContent}
            </div>
          )}

          {/* Formatted Code Example */}
          {lesson.codeExample?.code && (
            <div className="rounded-[16px] overflow-hidden border border-[var(--ui-line-strong)] bg-[#14171C] text-slate-100">
              <div className="px-4 py-2.5 bg-[#1D2128] flex items-center justify-between border-b border-white/10">
                <span className="font-mono-num text-[11px] font-semibold text-teal-300 uppercase">
                  {lesson.codeExample.language || 'code'}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="text-xs text-slate-300 hover:text-white inline-flex items-center gap-1.5"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5 text-teal-300" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedCode ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="p-4 overflow-x-auto text-[12.5px] font-mono-num leading-relaxed">
                <code>{lesson.codeExample.code}</code>
              </pre>
              {lesson.codeExample.explanation && (
                <div className="px-4 py-3 bg-[#1A1E24] border-t border-white/10 text-xs text-slate-300 leading-relaxed">
                  {lesson.codeExample.explanation}
                </div>
              )}
            </div>
          )}

          {/* Lesson Resources & PDF Inline Preview */}
          {lesson.resources?.length > 0 && (
            <div className="space-y-4 pt-2 border-t border-[var(--ui-line)]">
              <p className="ui-kicker">Attached Learning Resources</p>
              <div className="space-y-3">
                {lesson.resources.map((resItem) => {
                  const isPdf =
                    resItem.resourceType === 'pdf' ||
                    resItem.originalName?.toLowerCase().endsWith('.pdf');
                  const streamUrl = resItem.fileId ? `/api/v1/files/${resItem.fileId}/stream` : '';
                  const downloadUrl = resItem.fileId
                    ? `/api/v1/files/${resItem.fileId}/download`
                    : resItem.url;

                  return (
                    <div key={resItem._id} className="ui-inset rounded-[14px] p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText className="w-4 h-4 text-[var(--ui-accent)] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[var(--ui-ink)] truncate">
                              {resItem.title}
                            </p>
                            <p className="text-[10.5px] text-[var(--ui-muted)] uppercase font-mono-num">
                              {resItem.resourceType} {resItem.originalName ? `· ${resItem.originalName}` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleBookmarkResource(resItem)}
                            className="ui-btn-ghost px-2.5 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1"
                          >
                            <Bookmark className="w-3 h-3" />
                            Save
                          </button>
                          {downloadUrl && (
                            <a
                              href={downloadUrl}
                              target={resItem.fileId ? undefined : '_blank'}
                              rel="noreferrer"
                              className="ui-btn-primary px-3 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1.5"
                            >
                              {resItem.fileId ? <Download className="w-3 h-3" /> : <ExternalLink className="w-3 h-3" />}
                              {resItem.fileId ? 'Download' : 'Open Link'}
                            </a>
                          )}
                        </div>
                      </div>

                      {isPdf && streamUrl && (
                        <div className="rounded-[10px] overflow-hidden border border-[var(--ui-line)] bg-white h-80">
                          <iframe
                            src={streamUrl}
                            title={resItem.title}
                            className="w-full h-full"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Lesson Footer Actions */}
          <div className="pt-5 border-t border-[var(--ui-line)] flex flex-wrap items-center justify-between gap-3">
            {prevLesson ? (
              <button
                type="button"
                onClick={() => navigateToItem(prevLesson)}
                className="ui-btn-ghost px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous Lesson
              </button>
            ) : (
              <div />
            )}

            <button
              type="button"
              onClick={handleCompleteAndNext}
              disabled={completing}
              className="ui-btn-primary px-5 py-2.5 text-xs font-semibold inline-flex items-center gap-2"
            >
              {completing
                ? 'Saving Progress...'
                : isCompleted
                  ? 'Continue to Next'
                  : 'Complete & Next'}
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Integrated Notes & Discussion Toolkit */}
        {!distractionFree && (
          <aside className="lg:col-span-3 ui-card p-4 space-y-4">
            <div className="ui-inset p-1 rounded-[11px] grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => setToolkitTab('notes')}
                className={`py-1.5 rounded-[8px] text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
                  toolkitTab === 'notes' ? 'bg-white shadow-xs text-[var(--ui-ink)]' : 'text-[var(--ui-muted)]'
                }`}
              >
                <StickyNote className="w-3.5 h-3.5" />
                Notes ({notes.length})
              </button>
              <button
                type="button"
                onClick={() => setToolkitTab('discussions')}
                className={`py-1.5 rounded-[8px] text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
                  toolkitTab === 'discussions' ? 'bg-white shadow-xs text-[var(--ui-ink)]' : 'text-[var(--ui-muted)]'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Q&A ({discussions.length})
              </button>
            </div>

            {toolkitTab === 'notes' ? (
              <div className="space-y-4">
                <form onSubmit={handleSaveNote} className="space-y-2.5">
                  <input
                    type="text"
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                    placeholder="Note title..."
                    className="ui-input text-xs py-2"
                    required
                  />
                  <textarea
                    rows={3}
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    placeholder="Write a private study note for this lesson..."
                    className="ui-input text-xs py-2"
                    required
                  />
                  <button
                    type="submit"
                    disabled={savingNote}
                    className="ui-btn-primary w-full py-2 text-xs font-semibold"
                  >
                    {savingNote ? 'Saving...' : 'Save Note'}
                  </button>
                </form>

                <div className="space-y-2.5 max-h-64 overflow-y-auto">
                  {notes.map((n) => (
                    <div key={n._id} className="ui-inset rounded-[11px] p-3">
                      <p className="text-xs font-bold text-[var(--ui-ink)]">{n.title}</p>
                      <p className="text-[11.5px] text-[var(--ui-ink-soft)] mt-1 whitespace-pre-line">
                        {n.content}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <form onSubmit={handlePostDiscussion} className="space-y-2.5">
                  <input
                    type="text"
                    value={discTitle}
                    onChange={(e) => setDiscTitle(e.target.value)}
                    placeholder="Question title..."
                    className="ui-input text-xs py-2"
                    required
                  />
                  <textarea
                    rows={3}
                    value={discContent}
                    onChange={(e) => setDiscContent(e.target.value)}
                    placeholder="Ask a question about this lesson..."
                    className="ui-input text-xs py-2"
                    required
                  />
                  <button
                    type="submit"
                    disabled={postingDisc}
                    className="ui-btn-primary w-full py-2 text-xs font-semibold"
                  >
                    {postingDisc ? 'Posting...' : 'Post Question'}
                  </button>
                </form>

                <div className="space-y-2.5 max-h-64 overflow-y-auto">
                  {discussions.map((d) => (
                    <div key={d._id} className="ui-inset rounded-[11px] p-3">
                      <p className="text-xs font-bold text-[var(--ui-ink)]">{d.title}</p>
                      <p className="text-[11px] text-[var(--ui-muted)] mt-1 line-clamp-2">
                        {d.content}
                      </p>
                      <div className="flex justify-between items-center mt-2 text-[10.5px] text-[var(--ui-muted)]">
                        <span>{d.replies?.length || 0} replies</span>
                        <Link to="/student/discussions" className="text-[var(--ui-accent)] font-semibold">
                          Open thread →
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

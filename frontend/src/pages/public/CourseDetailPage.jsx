import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Clock,
  Layers,
  CheckCircle2,
  Bookmark,
  Star,
  BookOpen,
  FlaskConical,
  ClipboardCheck,
  Flag,
  Trash2,
  Edit3,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import CourseArtwork from '../../components/CourseArtwork';
import { ErrorBanner, SkeletonBlock, ClayIconWell, ConfirmDialog } from '../../components/Primitives';

export default function CourseDetailPage({ insideWorkspace = false }) {
  const { courseId } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [enrolling, setEnrolling] = useState(false);

  // Review state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reportTarget, setReportTarget] = useState(null);
  const [reportReason, setReportReason] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const loadCourse = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/courses/${courseId}`);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  const handleEnroll = async () => {
    if (!user) {
      navigate('/login', { state: { from: `/courses/${courseId}` } });
      return;
    }
    if (user.role !== 'student') {
      toast.error('Only student accounts can enroll in courses.');
      return;
    }

    setEnrolling(true);
    try {
      await api.post('/enrollments', { courseId });
      toast.success('Successfully enrolled! Opening your first lesson.');
      await loadCourse();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setEnrolling(false);
    }
  };

  const handleToggleSave = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const res = await api.post(`/saved/courses/${courseId}`);
      setData((prev) => ({ ...prev, isSaved: res.saved }));
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      if (editingReviewId) {
        await api.put(`/reviews/${editingReviewId}`, { rating, comment });
        toast.success('Review updated.');
        setEditingReviewId(null);
      } else {
        await api.post('/reviews', { courseId, rating, comment });
        toast.success('Review submitted.');
      }
      setComment('');
      setRating(5);
      await loadCourse();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async () => {
    if (!deleteConfirm) return;
    try {
      await api.delete(`/reviews/${deleteConfirm}`);
      toast.success('Review removed.');
      setDeleteConfirm(null);
      await loadCourse();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleReportReview = async (e) => {
    e.preventDefault();
    if (!reportTarget || !reportReason.trim()) return;
    try {
      await api.post(`/reviews/${reportTarget}/report`, { reason: reportReason.trim() });
      toast.success('Review reported for moderator inspection.');
      setReportTarget(null);
      setReportReason('');
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) {
    return (
      <div className={insideWorkspace ? 'space-y-6' : 'max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-6'}>
        <SkeletonBlock className="h-64" />
        <SkeletonBlock className="h-96" />
      </div>
    );
  }

  if (error || !data?.course) {
    return (
      <div className={insideWorkspace ? '' : 'max-w-[1360px] mx-auto px-4 sm:px-6 py-8'}>
        <ErrorBanner message={error || 'Course unavailable.'} onRetry={loadCourse} />
      </div>
    );
  }

  const { course, lessons, activities, quizzes, reviews, enrollment, isSaved } = data;
  const firstLessonId = enrollment?.lastAccessedLesson || lessons[0]?._id;
  const myExistingReview = user
    ? reviews.find((r) => String(r.student?._id) === String(user._id))
    : null;

  return (
    <div className={insideWorkspace ? '' : 'max-w-[1360px] mx-auto px-4 sm:px-6 py-8 sm:py-10'}>
      {/* Course Hero Split */}
      <div className="ui-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 mb-8">
        <div className="lg:col-span-5">
          <CourseArtwork
            theme={course.artworkTheme}
            thumbnailUrl={course.thumbnailUrl}
            title={course.title}
            category={course.category}
            className="h-56 lg:h-full min-h-[240px]"
          />
        </div>
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold text-[var(--ui-muted)]">
              <span className="px-2.5 py-0.5 rounded-[8px] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-deep)]">
                {course.difficulty}
              </span>
              <span>Free Enrollment</span>
              {course.reviewCount > 0 && (
                <span className="inline-flex items-center gap-1 font-mono-num text-[var(--ui-ink)]">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                  {course.averageRating} ({course.reviewCount} reviews)
                </span>
              )}
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--ui-ink)] mt-3 leading-tight">
              {course.title}
            </h1>
            <p className="text-sm text-[var(--ui-ink-soft)] mt-2.5 leading-relaxed">
              {course.description}
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-5 text-xs text-[var(--ui-muted)] pt-3 border-t border-[var(--ui-line)]">
              <div>
                <span className="block text-[10px] uppercase font-bold tracking-wider">Instructor</span>
                <span className="font-semibold text-[var(--ui-ink)]">{course.instructor?.name}</span>
              </div>
              <div>
                <span className="block text-[10px] uppercase font-bold tracking-wider">Duration</span>
                <span className="font-mono-num font-semibold text-[var(--ui-ink)] inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {course.estimatedDuration}
                </span>
              </div>
              <div>
                <span className="block text-[10px] uppercase font-bold tracking-wider">Curriculum</span>
                <span className="font-mono-num font-semibold text-[var(--ui-ink)] inline-flex items-center gap-1">
                  <Layers className="w-3 h-3" /> {course.moduleCount} modules · {course.lessonCount} lessons
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {enrollment ? (
                <Link
                  to={firstLessonId ? `/student/learn/${course._id}/${firstLessonId}` : '/student/my-learning'}
                  className="ui-btn-primary px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-2"
                >
                  {enrollment.progressPercent > 0 ? 'Continue Learning' : 'Start Learning'}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={handleEnroll}
                  disabled={enrolling}
                  className="ui-btn-primary px-6 py-2.5 text-sm font-semibold inline-flex items-center gap-2"
                >
                  {enrolling ? 'Enrolling...' : user ? 'Enroll Free' : 'Sign In to Enroll'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              {(!user || user.role === 'student') && (
                <button
                  type="button"
                  onClick={handleToggleSave}
                  className="ui-btn-ghost px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current text-[var(--ui-accent)]' : ''}`} />
                  {isSaved ? 'Saved' : 'Save Course'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Objectives, Prerequisites & Curriculum */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
        <div className="lg:col-span-8 space-y-7">
          {course.learningObjectives?.length > 0 && (
            <section className="ui-card p-6">
              <p className="ui-kicker">Outcomes</p>
              <h2 className="font-display text-lg font-bold text-[var(--ui-ink)] mt-1 mb-4">
                What you will learn
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {course.learningObjectives.map((obj, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs text-[var(--ui-ink-soft)]">
                    <CheckCircle2 className="w-4 h-4 text-[var(--ui-ok)] shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{obj}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Curriculum Preview */}
          <section className="ui-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="ui-kicker">Syllabus</p>
                <h2 className="font-display text-lg font-bold text-[var(--ui-ink)] mt-1">
                  Course Curriculum
                </h2>
              </div>
              {course.requireSequential && (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ui-muted)]">
                  <Lock className="w-3.5 h-3.5" />
                  Sequential progression
                </span>
              )}
            </div>

            <div className="space-y-4">
              {(course.modules || [])
                .slice()
                .sort((a, b) => a.order - b.order)
                .map((mod, mIdx) => {
                  const modLessons = lessons.filter((l) => String(l.moduleId) === String(mod._id));
                  const modActivities = activities.filter((a) => String(a.moduleId) === String(mod._id));
                  const modQuizzes = quizzes.filter((q) => String(q.moduleId) === String(mod._id));

                  return (
                    <div key={mod._id} className="ui-inset rounded-[16px] p-4">
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <h3 className="font-display text-sm font-bold text-[var(--ui-ink)]">
                          Module {mIdx + 1}: {mod.title}
                        </h3>
                        <span className="font-mono-num text-[11px] text-[var(--ui-muted)]">
                          {modLessons.length} lessons
                        </span>
                      </div>
                      {mod.description && (
                        <p className="text-xs text-[var(--ui-muted)] mb-3">{mod.description}</p>
                      )}

                      <div className="bg-white rounded-[12px] border border-[var(--ui-line)] divide-y divide-[var(--ui-line)]">
                        {modLessons.map((l) => (
                          <div key={l._id} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <BookOpen className="w-3.5 h-3.5 text-[var(--ui-accent)] shrink-0" />
                              <span className="font-medium text-[var(--ui-ink)] truncate">{l.title}</span>
                            </div>
                            <span className="font-mono-num text-[11px] text-[var(--ui-muted)] shrink-0">
                              {l.durationMinutes} min
                            </span>
                          </div>
                        ))}
                        {modActivities.map((a) => (
                          <div key={a._id} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <FlaskConical className="w-3.5 h-3.5 text-[var(--ui-warn)] shrink-0" />
                              <span className="font-medium text-[var(--ui-ink)] truncate">
                                Practice: {a.title}
                              </span>
                            </div>
                            <span className="text-[10.5px] font-semibold text-[var(--ui-muted)]">
                              {a.isRequired ? 'Required' : 'Optional'}
                            </span>
                          </div>
                        ))}
                        {modQuizzes.map((q) => (
                          <div key={q._id} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <ClipboardCheck className="w-3.5 h-3.5 text-[var(--ui-ok)] shrink-0" />
                              <span className="font-medium text-[var(--ui-ink)] truncate">
                                Assessment: {q.title}
                              </span>
                            </div>
                            <span className="font-mono-num text-[11px] text-[var(--ui-muted)]">
                              {q.questionCount} Qs · {q.passingPercentage}% pass
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
            </div>
          </section>

          {/* Learner Reviews */}
          <section className="ui-card p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <p className="ui-kicker">Feedback</p>
                <h2 className="font-display text-lg font-bold text-[var(--ui-ink)] mt-1">
                  Learner Reviews ({reviews.length})
                </h2>
              </div>
              {course.reviewCount > 0 && (
                <div className="ui-clay px-3 py-1.5 flex items-center gap-1.5 font-mono-num text-sm font-bold">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                  {course.averageRating}
                </div>
              )}
            </div>

            {enrollment && (!myExistingReview || editingReviewId) && (
              <form onSubmit={handleSubmitReview} className="ui-inset rounded-[14px] p-4 mb-5 space-y-3">
                <p className="text-xs font-bold text-[var(--ui-ink)]">
                  {editingReviewId ? 'Edit your review' : 'Share your review of this course'}
                </p>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((starVal) => (
                    <button
                      key={starVal}
                      type="button"
                      onClick={() => setRating(starVal)}
                      aria-label={`Rate ${starVal} stars`}
                      className="p-0.5"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          starVal <= rating
                            ? 'fill-amber-400 text-amber-500'
                            : 'text-[var(--ui-faint)]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="What helped you most in this course?"
                  className="ui-input"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="ui-btn-primary px-4 py-2 text-xs font-semibold"
                  >
                    {submittingReview ? 'Saving...' : editingReviewId ? 'Update Review' : 'Post Review'}
                  </button>
                  {editingReviewId && (
                    <button
                      type="button"
                      onClick={() => { setEditingReviewId(null); setComment(''); setRating(5); }}
                      className="ui-btn-ghost px-4 py-2 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            )}

            {reviews.length === 0 ? (
              <p className="text-xs text-[var(--ui-muted)] py-4">
                No learner reviews yet.
              </p>
            ) : (
              <div className="divide-y divide-[var(--ui-line)]">
                {reviews.map((rev) => {
                  const isMine = user && String(rev.student?._id) === String(user._id);
                  return (
                    <div key={rev._id} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="text-xs font-bold text-[var(--ui-ink)]">
                            {rev.student?.name || 'Learner'}
                          </span>
                          <span className="inline-flex items-center gap-0.5 font-mono-num text-xs font-semibold text-amber-600">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                            {rev.rating}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {isMine && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingReviewId(rev._id);
                                  setRating(rev.rating);
                                  setComment(rev.comment);
                                }}
                                aria-label="Edit review"
                                className="text-[var(--ui-muted)] hover:text-[var(--ui-accent)]"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteConfirm(rev._id)}
                                aria-label="Delete review"
                                className="text-[var(--ui-muted)] hover:text-[var(--ui-danger)]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          {user && !isMine && (
                            <button
                              type="button"
                              onClick={() => setReportTarget(rev._id)}
                              aria-label="Report review"
                              className="text-[var(--ui-muted)] hover:text-[var(--ui-danger)]"
                            >
                              <Flag className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      {rev.comment && (
                        <p className="text-xs text-[var(--ui-ink-soft)] mt-1.5 leading-relaxed">
                          {rev.comment}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Prerequisites & Instructor Bio */}
        <div className="lg:col-span-4 space-y-6">
          <div className="ui-card p-6">
            <p className="ui-kicker">Prerequisites</p>
            <h3 className="font-display text-base font-bold text-[var(--ui-ink)] mt-1 mb-3">
              Before you begin
            </h3>
            {course.prerequisites?.length > 0 ? (
              <ul className="space-y-2 text-xs text-[var(--ui-ink-soft)]">
                {course.prerequisites.map((p, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--ui-accent)] mt-1.5 shrink-0" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[var(--ui-muted)]">No prior prerequisites required.</p>
            )}
          </div>

          <div className="ui-card p-6">
            <p className="ui-kicker">Instructor</p>
            <div className="flex items-center gap-3 mt-3">
              <ClayIconWell icon={BookOpen} tone="accent" />
              <div>
                <h3 className="font-display text-sm font-bold text-[var(--ui-ink)]">
                  {course.instructor?.name}
                </h3>
                {course.instructor?.headline && (
                  <p className="text-[11px] text-[var(--ui-muted)]">{course.instructor.headline}</p>
                )}
              </div>
            </div>
            {course.instructor?.bio && (
              <p className="text-xs text-[var(--ui-ink-soft)] mt-3 leading-relaxed">
                {course.instructor.bio}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Report Modal */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4">
          <form onSubmit={handleReportReview} className="ui-card max-w-md w-full p-6 space-y-4">
            <h3 className="font-display text-lg font-bold">Report Review</h3>
            <p className="text-xs text-[var(--ui-muted)]">
              Explain why this review violates community or academic standards.
            </p>
            <textarea
              rows={3}
              required
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Reason for reporting..."
              className="ui-input"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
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
        open={Boolean(deleteConfirm)}
        title="Delete Review"
        message="Are you sure you want to remove your review for this course?"
        confirmLabel="Delete Review"
        danger
        onConfirm={handleDeleteReview}
        onCancel={() => setDeleteConfirm(null)}
      />
    </div>
  );
}

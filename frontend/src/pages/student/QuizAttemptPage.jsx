import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Clock,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Lock,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import {
  ClayIconWell,
  StatusPill,
  SkeletonBlock,
  ErrorBanner,
  ConfirmDialog,
} from '../../components/Primitives';

function formatCountdown(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function QuizAttemptPage() {
  const { quizId } = useParams();
  const { toast, celebrateBadges } = useToast();

  // mode: 'overview' | 'running' | 'result'
  const [mode, setMode] = useState('overview');
  const [quizMeta, setQuizMeta] = useState(null);
  const [attempts, setAttempts] = useState([]);
  const [attemptsRemaining, setAttemptsRemaining] = useState(0);

  // Active attempt state
  const [activeAttempt, setActiveAttempt] = useState(null);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Result state
  const [resultAttempt, setResultAttempt] = useState(null);
  const [reviewQuestions, setReviewQuestions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [lockedInfo, setLockedInfo] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const autoSubmittedRef = useRef(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    setLockedInfo(null);
    try {
      const res = await api.get(`/quizzes/${quizId}`);
      setQuizMeta(res.quiz);
      setAttempts(res.attempts || []);
      setAttemptsRemaining(res.attemptsRemaining || 0);
    } catch (err) {
      if (err.code === 'LESSON_LOCKED') {
        setLockedInfo(err.data?.blockedBy || { title: 'Prerequisite lesson' });
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [quizId]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const submitAttempt = useCallback(
    async (isAuto = false) => {
      if (!activeAttempt || submitting) return;
      setSubmitting(true);
      setConfirmOpen(false);
      try {
        const formattedAnswers = Object.entries(answers).map(([questionId, selectedOptionIndex]) => ({
          questionId,
          selectedOptionIndex,
        }));
        const res = await api.post(`/attempts/${activeAttempt._id}/submit`, {
          answers: formattedAnswers,
        });
        setResultAttempt(res.attempt);
        setReviewQuestions(res.reviewQuestions || []);
        setMode('result');
        if (res.newlyUnlockedBadges?.length > 0) {
          celebrateBadges(res.newlyUnlockedBadges);
        }
        toast.success(isAuto ? 'Time expired. Assessment auto-submitted.' : 'Assessment graded!');
        await loadOverview();
      } catch (err) {
        toast.error(err.message);
      } finally {
        setSubmitting(false);
      }
    },
    [activeAttempt, answers, submitting, celebrateBadges, toast, loadOverview]
  );

  // Countdown timer synced to server expiresAt
  useEffect(() => {
    if (mode !== 'running' || !activeAttempt?.expiresAt) return undefined;

    const timer = setInterval(() => {
      const remaining = Math.floor((new Date(activeAttempt.expiresAt).getTime() - Date.now()) / 1000);
      setSecondsLeft(Math.max(0, remaining));
      if (remaining <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        submitAttempt(true);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [mode, activeAttempt, submitAttempt]);

  const handleStart = async () => {
    setSubmitting(true);
    try {
      const res = await api.post('/attempts/start', { quizId });
      autoSubmittedRef.current = false;
      setActiveAttempt(res.attempt);
      setActiveQuiz(res.quiz);
      const initialAns = {};
      for (const a of res.attempt.answers || []) {
        if (a.selectedOptionIndex !== null && a.selectedOptionIndex !== undefined) {
          initialAns[a.questionId] = a.selectedOptionIndex;
        }
      }
      setAnswers(initialAns);
      setCurrentIdx(0);
      const drift = Date.now() - new Date(res.attempt.serverNow).getTime();
      const secs = Math.floor(
        (new Date(res.attempt.expiresAt).getTime() - (Date.now() - drift)) / 1000
      );
      setSecondsLeft(Math.max(0, secs));
      setMode('running');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewPastResult = async (attemptId) => {
    try {
      const res = await api.get(`/attempts/${attemptId}/result`);
      setResultAttempt(res.attempt);
      setReviewQuestions(res.reviewQuestions || []);
      setMode('result');
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <SkeletonBlock className="h-96" />;

  if (lockedInfo) {
    return (
      <div className="max-w-lg mx-auto py-12">
        <div className="ui-card p-8 text-center">
          <ClayIconWell icon={Lock} tone="warn" className="mx-auto mb-4 w-12 h-12" />
          <h1 className="font-display text-xl font-bold">Assessment Locked</h1>
          <p className="text-sm text-[var(--ui-muted)] mt-2">
            Complete prerequisite <strong>{lockedInfo.title}</strong> before unlocking this assessment.
          </p>
          <Link to="/student/assessments" className="ui-btn-ghost px-4 py-2 text-xs font-semibold inline-block mt-5">
            Back to Assessments
          </Link>
        </div>
      </div>
    );
  }

  if (error || !quizMeta) return <ErrorBanner message={error || 'Assessment unavailable.'} onRetry={loadOverview} />;

  // RUNNING DISTRACTION-FREE ASSESSMENT VIEW
  if (mode === 'running' && activeQuiz) {
    const questions = activeQuiz.questions || [];
    const currentQ = questions[currentIdx];
    const answeredCount = Object.keys(answers).length;

    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="ui-card px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="ui-kicker">{activeQuiz.course?.title}</p>
            <h1 className="font-display text-lg font-bold text-[var(--ui-ink)]">{activeQuiz.title}</h1>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`ui-inset px-3.5 py-2 rounded-[11px] font-mono-num text-sm font-bold flex items-center gap-2 ${
                secondsLeft < 60 ? 'text-[var(--ui-danger)]' : 'text-[var(--ui-ink)]'
              }`}
            >
              <Clock className="w-4 h-4" />
              {formatCountdown(secondsLeft)}
            </div>
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="ui-btn-primary px-4 py-2 text-xs font-semibold"
            >
              Submit Assessment
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Question Navigator */}
          <div className="md:col-span-4 ui-card p-5 space-y-4">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-[var(--ui-ink)]">Questions</span>
              <span className="font-mono-num text-[var(--ui-muted)]">
                {answeredCount}/{questions.length} answered
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const isCurrent = idx === currentIdx;
                const isAnswered = answers[q._id] !== undefined;
                return (
                  <button
                    key={q._id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-9 rounded-[9px] font-mono-num text-xs font-bold border transition-all ${
                      isCurrent
                        ? 'bg-[var(--ui-accent)] text-white border-transparent'
                        : isAnswered
                          ? 'bg-[var(--ui-ok-soft)] text-[var(--ui-ok)] border-[var(--ui-ok)]/20'
                          : 'bg-white text-[var(--ui-muted)] border-[var(--ui-line-strong)]'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Question Card */}
          <div className="md:col-span-8 ui-card p-6 sm:p-7 flex flex-col justify-between gap-6">
            {currentQ && (
              <div className="space-y-5">
                <div className="flex items-center justify-between text-xs">
                  <span className="ui-kicker text-[var(--ui-accent)]">
                    Question {currentIdx + 1} of {questions.length}
                  </span>
                  <span className="font-mono-num text-[var(--ui-muted)]">
                    {currentQ.marks} {currentQ.marks === 1 ? 'mark' : 'marks'}
                  </span>
                </div>

                <h2 className="font-display text-lg font-bold text-[var(--ui-ink)] leading-snug">
                  {currentQ.questionText}
                </h2>

                <div className="space-y-2.5">
                  {currentQ.options.map((opt, oIdx) => {
                    const selected = answers[currentQ._id] === oIdx;
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [currentQ._id]: oIdx }))}
                        className={`w-full text-left p-3.5 rounded-[12px] border text-sm transition-all flex items-center gap-3 ${
                          selected
                            ? 'bg-[var(--ui-accent-soft)] border-[var(--ui-accent)] text-[var(--ui-accent-deep)] font-semibold'
                            : 'bg-white border-[var(--ui-line-strong)] text-[var(--ui-ink-soft)] hover:border-[var(--ui-ink-soft)]'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-full border flex items-center justify-center text-[10px] font-mono-num shrink-0 ${
                            selected
                              ? 'bg-[var(--ui-accent)] border-transparent text-white'
                              : 'border-[var(--ui-line-strong)]'
                          }`}
                        >
                          {String.fromCharCode(65 + oIdx)}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-[var(--ui-line)] flex justify-between items-center">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="ui-btn-ghost px-4 py-2 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>

              {currentIdx < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                  className="ui-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmOpen(true)}
                  className="ui-btn-primary px-5 py-2 text-xs font-semibold"
                >
                  Review & Submit
                </button>
              )}
            </div>
          </div>
        </div>

        <ConfirmDialog
          open={confirmOpen}
          title="Submit Assessment?"
          message={`You have answered ${answeredCount} out of ${questions.length} questions. Once submitted, this attempt is final and graded immediately.`}
          confirmLabel="Submit Now"
          onConfirm={() => submitAttempt(false)}
          onCancel={() => setConfirmOpen(false)}
          loading={submitting}
        />
      </div>
    );
  }

  // GRADED RESULTS & EXPLANATION REVIEW
  if (mode === 'result' && resultAttempt) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setMode('overview')}
            className="ui-btn-ghost px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Assessment Overview
          </button>
          <StatusPill status={resultAttempt.passed ? 'passed' : 'failed'} />
        </div>

        <div className="ui-card p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <p className="ui-kicker">Attempt #{resultAttempt.attemptNumber} Results</p>
            <h1 className="font-display text-2xl font-bold text-[var(--ui-ink)] mt-1">
              {quizMeta.title}
            </h1>
            <p className="text-xs text-[var(--ui-muted)] mt-1">
              {resultAttempt.passed
                ? 'Passing score achieved. Requirement satisfied.'
                : `Required passing score is ${quizMeta.passingPercentage}%.`}
            </p>
          </div>

          <div className="ui-inset rounded-[16px] px-6 py-4 flex items-center gap-6 font-mono-num">
            <div>
              <span className="block text-[10px] uppercase text-[var(--ui-muted)]">Score</span>
              <span className="text-2xl font-bold text-[var(--ui-ink)]">{resultAttempt.percentage}%</span>
            </div>
            <div className="h-8 w-[1px] bg-[var(--ui-line-strong)]" />
            <div>
              <span className="block text-[10px] uppercase text-[var(--ui-muted)]">Marks</span>
              <span className="text-sm font-bold text-[var(--ui-ink)]">
                {resultAttempt.obtainedMarks}/{resultAttempt.maxMarks}
              </span>
            </div>
            <div className="h-8 w-[1px] bg-[var(--ui-line-strong)]" />
            <div>
              <span className="block text-[10px] uppercase text-[var(--ui-muted)]">Breakdown</span>
              <span className="text-xs text-[var(--ui-ok)] font-bold">
                {resultAttempt.correctCount}✓
              </span>{' '}
              <span className="text-xs text-[var(--ui-danger)] font-bold">
                {resultAttempt.incorrectCount}✕
              </span>
            </div>
          </div>
        </div>

        {/* Question-by-question review */}
        <div className="space-y-4">
          {reviewQuestions.map((q, idx) => (
            <div key={q._id} className="ui-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-bold text-[var(--ui-ink)]">
                  {idx + 1}. {q.questionText}
                </p>
                {q.isCorrect ? (
                  <CheckCircle2 className="w-5 h-5 text-[var(--ui-ok)] shrink-0" />
                ) : (
                  <XCircle className="w-5 h-5 text-[var(--ui-danger)] shrink-0" />
                )}
              </div>

              <div className="space-y-1.5 text-xs">
                {q.options.map((opt, oIdx) => {
                  const isCorrectOpt = oIdx === q.correctOptionIndex;
                  const isSelectedOpt = oIdx === q.selectedOptionIndex;
                  return (
                    <div
                      key={oIdx}
                      className={`px-3 py-2 rounded-[9px] border flex items-center justify-between ${
                        isCorrectOpt
                          ? 'bg-[var(--ui-ok-soft)] border-[var(--ui-ok)]/30 text-[var(--ui-ok)] font-semibold'
                          : isSelectedOpt
                            ? 'bg-[var(--ui-danger-soft)] border-[var(--ui-danger)]/30 text-[var(--ui-danger)]'
                            : 'bg-white border-[var(--ui-line)] text-[var(--ui-ink-soft)]'
                      }`}
                    >
                      <span>{opt}</span>
                      <span className="text-[10.5px] font-bold">
                        {isCorrectOpt ? 'Correct Answer' : isSelectedOpt ? 'Your Answer' : ''}
                      </span>
                    </div>
                  );
                })}
              </div>

              {q.explanation && (
                <div className="ui-inset rounded-[10px] p-3 text-xs text-[var(--ui-ink-soft)]">
                  <strong className="text-[var(--ui-ink)]">Explanation: </strong>
                  {q.explanation}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // OVERVIEW & INSTRUCTIONS VIEW
  const hasInProgress = attempts.some((a) => a.status === 'in_progress');

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link
        to="/student/assessments"
        className="ui-btn-ghost px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Assessments
      </Link>

      <div className="ui-card p-6 sm:p-8 space-y-5">
        <div>
          <p className="ui-kicker text-[var(--ui-accent)]">
            {quizMeta.course?.title} · {quizMeta.quizType.replace('_', ' ')}
          </p>
          <h1 className="font-display text-2xl font-bold text-[var(--ui-ink)] mt-1">
            {quizMeta.title}
          </h1>
          <p className="text-sm text-[var(--ui-ink-soft)] mt-2 leading-relaxed">
            {quizMeta.instructions}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 ui-inset rounded-[14px] p-4 font-mono-num">
          <div>
            <span className="block text-[10px] text-[var(--ui-muted)] uppercase">Questions</span>
            <span className="text-sm font-bold">{quizMeta.questionCount}</span>
          </div>
          <div>
            <span className="block text-[10px] text-[var(--ui-muted)] uppercase">Time Limit</span>
            <span className="text-sm font-bold">{quizMeta.durationMinutes} min</span>
          </div>
          <div>
            <span className="block text-[10px] text-[var(--ui-muted)] uppercase">Pass Mark</span>
            <span className="text-sm font-bold">{quizMeta.passingPercentage}%</span>
          </div>
          <div>
            <span className="block text-[10px] text-[var(--ui-muted)] uppercase">Remaining</span>
            <span className="text-sm font-bold">
              {attemptsRemaining} / {quizMeta.maxAttempts}
            </span>
          </div>
        </div>

        {attemptsRemaining === 0 && !hasInProgress ? (
          <div className="p-3.5 rounded-[12px] bg-[var(--ui-warn-soft)] text-[var(--ui-warn)] text-xs font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Maximum attempt limit reached for this assessment.
          </div>
        ) : (
          <button
            type="button"
            onClick={handleStart}
            disabled={submitting}
            className="ui-btn-primary px-6 py-2.5 text-sm font-semibold"
          >
            {submitting
              ? 'Preparing...'
              : hasInProgress
                ? 'Resume Active Attempt'
                : attempts.length > 0
                  ? 'Retake Assessment'
                  : 'Start Assessment'}
          </button>
        )}
      </div>

      {/* Past Attempts */}
      <div className="ui-card p-6 space-y-4">
        <h2 className="font-display text-base font-bold">Attempt History</h2>
        {attempts.length === 0 ? (
          <p className="text-xs text-[var(--ui-muted)]">No attempts recorded yet.</p>
        ) : (
          <div className="divide-y divide-[var(--ui-line)]">
            {attempts.map((att) => (
              <div key={att._id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <span className="font-mono-num font-bold">Attempt #{att.attemptNumber}</span>
                  <StatusPill
                    status={att.status === 'in_progress' ? 'active' : att.passed ? 'passed' : 'failed'}
                  />
                  {att.status !== 'in_progress' && (
                    <span className="font-mono-num font-semibold text-[var(--ui-ink)]">
                      {att.percentage}% ({att.obtainedMarks}/{att.maxMarks})
                    </span>
                  )}
                </div>
                {att.status !== 'in_progress' && (
                  <button
                    type="button"
                    onClick={() => handleViewPastResult(att._id)}
                    className="text-xs font-semibold text-[var(--ui-accent)] hover:underline"
                  >
                    Review Answers →
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

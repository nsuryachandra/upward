import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardCheck, Lock, ArrowRight, Clock, Award } from 'lucide-react';
import { api } from '../../lib/api';
import {
  PageHeader,
  StatusPill,
  EmptyState,
  ErrorBanner,
  SkeletonBlock,
  ClayIconWell,
} from '../../components/Primitives';
import { StaggerGroup, StaggerItem, TactileWrapper } from '../../components/MotionPrimitives';

export default function AssessmentsPage() {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/quizzes');
      setQuizzes(res.quizzes || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div>
      <PageHeader
        kicker="Knowledge Checks & Finals"
        title="Assessments"
        subtitle="Verify understanding with server-timed assessments and review detailed explanations after submission."
      />

      {error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <SkeletonBlock className="h-44" />
          <SkeletonBlock className="h-44" />
        </div>
      ) : quizzes.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No assessments available yet"
          description="Enroll in courses to view their knowledge checks, module quizzes, and final assessments."
          action={
            <Link to="/student/explore" className="ui-btn-primary px-4 py-2 text-xs font-semibold">
              Explore Courses
            </Link>
          }
        />
      ) : (
        <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {quizzes.map((q) => (
            <StaggerItem key={q._id}>
              <TactileWrapper className="h-full">
                <div className="ui-card ui-card-interactive p-5 flex flex-col justify-between gap-4 h-full group">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <ClayIconWell icon={q.isLocked ? Lock : ClipboardCheck} tone={q.isLocked ? 'neutral' : 'accent'} />
                    <div className="min-w-0">
                      <p className="ui-kicker truncate">{q.course?.title}</p>
                      <h3 className="font-display text-base font-bold text-[var(--ui-ink)] truncate">
                        {q.title}
                      </h3>
                    </div>
                  </div>
                  <StatusPill status={q.passed ? 'passed' : q.attemptsUsed > 0 ? 'failed' : 'not_started'} />
                </div>

                <div className="grid grid-cols-3 gap-2 ui-inset rounded-[12px] p-3 mt-4 text-center font-mono-num">
                  <div>
                    <span className="block text-[10px] text-[var(--ui-muted)] uppercase">Questions</span>
                    <span className="text-xs font-bold text-[var(--ui-ink)]">{q.questionCount}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-[var(--ui-muted)] uppercase">Duration</span>
                    <span className="text-xs font-bold text-[var(--ui-ink)] inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {q.durationMinutes}m
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-[var(--ui-muted)] uppercase">Pass Score</span>
                    <span className="text-xs font-bold text-[var(--ui-ink)]">{q.passingPercentage}%</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--ui-line)] flex items-center justify-between gap-3">
                <div className="text-[11px] font-mono-num text-[var(--ui-muted)]">
                  Attempts: {q.attemptsUsed}/{q.maxAttempts}
                  {q.bestScore !== null && (
                    <span className="ml-2 font-bold text-[var(--ui-ink)] inline-flex items-center gap-1">
                      <Award className="w-3 h-3 text-[var(--ui-accent)]" />
                      Best: {q.bestScore}%
                    </span>
                  )}
                </div>

                {q.isLocked ? (
                  <span className="text-[11px] font-semibold text-[var(--ui-muted)] inline-flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Locked
                  </span>
                ) : (
                  <Link
                    to={`/student/assessments/${q._id}`}
                    className="ui-btn-primary px-4 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    Open Assessment
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
                </div>
              </TactileWrapper>
            </StaggerItem>
          ))}
        </StaggerGroup>
      )}
    </div>
  );
}

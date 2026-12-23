import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { FlaskConical, Lock, ArrowRight, Calendar } from 'lucide-react';
import { api } from '../../lib/api';
import {
  PageHeader,
  SegmentedControl,
  StatusPill,
  EmptyState,
  ErrorBanner,
  SkeletonBlock,
  ClayIconWell,
} from '../../components/Primitives';
import { StaggerGroup, StaggerItem, TactileWrapper } from '../../components/MotionPrimitives';

export default function PracticeLabPage() {
  const [activities, setActivities] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = statusFilter !== 'all' ? `?status=${statusFilter}` : '';
      const res = await api.get(`/practice${params}`);
      setActivities(res.activities || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <PageHeader
        kicker="Hands-On Application"
        title="Practice Lab"
        subtitle="Apply concepts from your lessons through coding challenges, concept exercises, and practical tasks."
      />

      <div className="mb-6">
        <SegmentedControl
          layoutId="practice-status-tabs"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: 'all', label: 'All' },
            { value: 'not_started', label: 'Not Started' },
            { value: 'submitted', label: 'Submitted' },
            { value: 'needs_improvement', label: 'Needs Improvement' },
            { value: 'completed', label: 'Completed' },
          ]}
        />
      </div>

      {error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <SkeletonBlock className="h-44" />
          <SkeletonBlock className="h-44" />
        </div>
      ) : activities.length === 0 ? (
        <EmptyState
          icon={FlaskConical}
          title="No practice activities found"
          description="Enroll in courses or switch your status filter to view available practice exercises."
          action={
            <Link to="/student/explore" className="ui-btn-primary px-4 py-2 text-xs font-semibold">
              Explore Courses
            </Link>
          }
        />
      ) : (
        <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {activities.map((act) => (
            <StaggerItem key={act._id}>
              <TactileWrapper className="h-full">
                <div className="ui-card ui-card-interactive p-5 flex flex-col justify-between gap-4 h-full group">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <ClayIconWell icon={act.isLocked ? Lock : FlaskConical} tone={act.isLocked ? 'neutral' : 'warn'} />
                    <div className="min-w-0">
                      <p className="ui-kicker truncate">{act.course?.title}</p>
                      <h3 className="font-display text-base font-bold text-[var(--ui-ink)] truncate">
                        {act.title}
                      </h3>
                    </div>
                  </div>
                  <StatusPill status={act.submissionStatus} />
                </div>

                <p className="text-xs text-[var(--ui-muted)] mt-3 line-clamp-2 leading-relaxed">
                  {act.instructions}
                </p>
              </div>

              <div className="pt-3 border-t border-[var(--ui-line)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-[11px] font-mono-num text-[var(--ui-muted)]">
                  <span className="uppercase">{act.activityType}</span>
                  <span>·</span>
                  <span>{act.isRequired ? 'Required' : 'Optional'}</span>
                  {act.dueDate && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(act.dueDate).toLocaleDateString()}
                    </span>
                  )}
                </div>

                {act.isLocked ? (
                  <span className="text-[11px] font-semibold text-[var(--ui-muted)] inline-flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    Locked
                  </span>
                ) : (
                  <Link
                    to={`/student/practice/${act._id}`}
                    className="ui-btn-primary px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    {act.submissionStatus === 'not_started' ? 'Open Exercise' : 'View & Retry'}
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

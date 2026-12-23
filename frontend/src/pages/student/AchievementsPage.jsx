import { useEffect, useState } from 'react';
import { Award, Lock, CheckCircle2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../../lib/api';
import BadgeArtwork from '../../components/BadgeArtwork';
import {
  PageHeader,
  SegmentedControl,
  ProgressBar,
  ErrorBanner,
  SkeletonBlock,
} from '../../components/Primitives';
import {
  AnimatedNumber,
  StaggerGroup,
  StaggerItem,
  TactileWrapper,
  TACTILE_SPRING,
} from '../../components/MotionPrimitives';

export default function AchievementsPage() {
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [selectedBadge, setSelectedBadge] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/achievements');
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonBlock className="h-28" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <SkeletonBlock key={i} className="h-56" />
          ))}
        </div>
      </div>
    );
  }

  if (error) return <ErrorBanner message={error} onRetry={load} />;

  const achievements = data?.achievements || [];
  const categories = ['All', ...new Set(achievements.map((a) => a.category))];

  const visible = achievements.filter((a) => {
    if (filter === 'unlocked' && !a.unlocked) return false;
    if (filter === 'locked' && a.unlocked) return false;
    if (categoryFilter !== 'All' && a.category !== categoryFilter) return false;
    return true;
  });

  return (
    <div className="space-y-7">
      <PageHeader
        kicker="16 Official Milestones"
        title="Badges & Achievements"
        subtitle="Collect custom achievement medallions verified directly from your learning milestones."
      />

      {/* Summary Banner */}
      <div className="ui-card p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--ui-accent-deep)]">
            <Award className="w-4 h-4" />
            <span>Overall Collection Progress</span>
          </div>
          <div className="flex items-baseline gap-2 font-mono-num">
            <span className="text-3xl font-bold text-[var(--ui-ink)]">
              <AnimatedNumber value={data.unlockedCount} />
            </span>
            <span className="text-sm text-[var(--ui-muted)]">/ {data.total} unlocked</span>
          </div>
          <ProgressBar value={data.overallPercent} />
        </div>

        <div className="md:col-span-7 flex flex-wrap gap-3 md:justify-end">
          <SegmentedControl
            layoutId="ach-status-filter"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All', count: data.total },
              { value: 'unlocked', label: 'Unlocked', count: data.unlockedCount },
              { value: 'locked', label: 'Locked', count: data.lockedCount },
            ]}
          />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter achievements by category"
            className="ui-input w-auto min-w-[140px]"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Achievement Gallery */}
      <StaggerGroup className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {visible.map((badge) => (
          <StaggerItem key={badge.code}>
            <TactileWrapper className="h-full">
              <button
                type="button"
                onClick={() => setSelectedBadge(badge)}
                className={`ui-card ui-card-interactive p-5 w-full h-full text-left flex flex-col justify-between gap-4 ${
                  !badge.unlocked ? 'bg-white/65' : ''
                }`}
              >
            <div className="flex items-start justify-between gap-2 w-full">
              <div className="ui-clay p-2 rounded-[14px]">
                <BadgeArtwork code={badge.code} unlocked={badge.unlocked} size={58} />
              </div>
              {badge.unlocked ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[7px] bg-[var(--ui-ok-soft)] text-[var(--ui-ok)] text-[10.5px] font-bold">
                  <CheckCircle2 className="w-3 h-3" />
                  Unlocked
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[7px] bg-black/5 text-[var(--ui-muted)] text-[10.5px] font-semibold">
                  <Lock className="w-3 h-3" />
                  Locked
                </span>
              )}
            </div>

            <div>
              <p className="ui-kicker">{badge.category} · {badge.rarity}</p>
              <h3 className="font-display text-base font-bold text-[var(--ui-ink)] mt-1">
                {badge.title}
              </h3>
              <p className="text-xs text-[var(--ui-muted)] mt-1 line-clamp-2 leading-relaxed">
                {badge.description}
              </p>
            </div>

            <div className="w-full pt-2 border-t border-[var(--ui-line)]">
              {badge.unlocked ? (
                <p className="text-[11px] font-mono-num text-[var(--ui-muted)]">
                  Earned {new Date(badge.earnedAt).toLocaleDateString()}
                </p>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10.5px] font-mono-num text-[var(--ui-muted)]">
                    <span>{badge.requirementText}</span>
                    <span>{badge.currentValue}/{badge.target}</span>
                  </div>
                  <ProgressBar value={badge.progressPercent} height="h-1.5" />
                </div>
              )}
            </div>
              </button>
            </TactileWrapper>
          </StaggerItem>
        ))}
      </StaggerGroup>

      {/* Achievement Detail Dialog */}
      <AnimatePresence>
        {selectedBadge && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 8 }}
              transition={TACTILE_SPRING}
              className="ui-card max-w-md w-full p-7 relative text-center"
            >
            <button
              type="button"
              onClick={() => setSelectedBadge(null)}
              aria-label="Close badge details"
              className="absolute top-4 right-4 text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex justify-center mb-4">
              <motion.div
                initial={{ scale: 0.72, rotate: -10, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                whileHover={{ scale: 1.06, rotate: 2 }}
                transition={{ ...TACTILE_SPRING, delay: 0.05 }}
                className="ui-clay p-4 rounded-[20px]"
              >
                <BadgeArtwork code={selectedBadge.code} unlocked={selectedBadge.unlocked} size={96} />
              </motion.div>
            </div>

            <p className="ui-kicker text-[var(--ui-accent)]">
              {selectedBadge.category} · {selectedBadge.rarity}
            </p>
            <h2 className="font-display text-2xl font-bold text-[var(--ui-ink)] mt-1">
              {selectedBadge.title}
            </h2>
            <p className="text-sm text-[var(--ui-ink-soft)] mt-2 leading-relaxed">
              {selectedBadge.description}
            </p>

            <div className="ui-inset rounded-[14px] p-4 mt-5 text-left space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--ui-muted)]">Unlock Requirement</span>
                <span className="font-semibold text-[var(--ui-ink)]">{selectedBadge.requirementText}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--ui-muted)]">Current Progress</span>
                <span className="font-mono-num font-bold text-[var(--ui-ink)]">
                  {selectedBadge.currentValue} / {selectedBadge.target}
                </span>
              </div>
              {selectedBadge.unlocked && (
                <div className="flex justify-between">
                  <span className="text-[var(--ui-muted)]">Earned On</span>
                  <span className="font-mono-num font-semibold text-[var(--ui-ok)]">
                    {new Date(selectedBadge.earnedAt).toLocaleDateString()}
                  </span>
                </div>
              )}
            </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

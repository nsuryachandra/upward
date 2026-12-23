import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Flame,
  Target,
  FlaskConical,
  ClipboardCheck,
  Megaphone,
  StickyNote,
  Bookmark,
  Compass,
  BookOpen,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import CourseArtwork from '../../components/CourseArtwork';
import BadgeArtwork from '../../components/BadgeArtwork';
import {
  PageHeader,
  ClayIconWell,
  ProgressBar,
  CircularProgress,
  EmptyState,
  ErrorBanner,
  SkeletonBlock,
  StatusPill,
} from '../../components/Primitives';
import { AnimatedNumber, StaggerGroup, StaggerItem, TactileWrapper, ScrollReveal } from '../../components/MotionPrimitives';

function WeeklyTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="ui-tooltip text-xs">
      <p className="ui-kicker mb-1.5">{label} · {row.dateStr}</p>
      <div className="space-y-1 font-mono-num">
        <div className="flex justify-between gap-4">
          <span className="text-[var(--ui-muted)]">Lessons</span>
          <span className="font-bold text-[var(--ui-ink)]">{row.lessons}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[var(--ui-muted)]">Practice</span>
          <span className="font-bold text-[var(--ui-ink)]">{row.practices}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[var(--ui-muted)]">Quizzes</span>
          <span className="font-bold text-[var(--ui-ink)]">{row.quizzes}</span>
        </div>
      </div>
    </div>
  );
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/progress/student-dashboard');
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonBlock className="h-20" />
        <SkeletonBlock className="h-64" />
      </div>
    );
  }

  if (error) return <ErrorBanner message={error} onRetry={loadDashboard} />;

  const {
    continueLearning,
    recentEnrollments,
    dailyGoal,
    streak,
    weeklyActivity,
    recentAchievements,
    recommendedCourses,
    upcomingPractice,
    upcomingAssessments,
    latestAnnouncements,
    quickCounts,
  } = data;

  const dailyGoalPct = Math.min(100, Math.round((dailyGoal.completedToday / dailyGoal.target) * 100));
  const hasWeeklyActions = weeklyActivity.some((d) => d.totalActions > 0);

  return (
    <div className="space-y-7">
      <PageHeader
        kicker="Learner Workspace"
        title={`Welcome back, ${user?.name?.split(' ')[0]}`}
        subtitle="Pick up where you left off, sustain your daily streak, and stay ahead on practice and quizzes."
        rightSlot={
          <div className="flex items-center gap-2.5">
            <Link to="/student/notes" className="ui-btn-ghost px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5">
              <StickyNote className="w-3.5 h-3.5" />
              Notes ({quickCounts.notesCount})
            </Link>
            <Link to="/student/saved" className="ui-btn-ghost px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5">
              <Bookmark className="w-3.5 h-3.5" />
              Saved ({quickCounts.savedCount})
            </Link>
            <Link to="/student/explore" className="ui-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5" />
              Explore Courses
            </Link>
          </div>
        }
      />

      {/* Hairline-Divided Command Strip (Replaces generic 4-card KPI grid) */}
      <div className="ui-card grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--ui-line)]">
        <div className="p-4 sm:p-5 flex items-center justify-between transition-colors hover:bg-[var(--ui-surface-subtle)]/60 rounded-tl-[20px] lg:rounded-l-[20px]">
          <div>
            <p className="ui-kicker">Current Streak</p>
            <p className="font-mono-num text-2xl font-bold text-[var(--ui-ink)] mt-1">
              <AnimatedNumber value={streak.current} />{' '}
              <span className="text-xs font-medium text-[var(--ui-muted)]">days</span>
            </p>
          </div>
          <motion.div
            animate={streak.current > 0 ? { scale: [1, 1.14, 1] } : undefined}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            className="inline-flex"
          >
            <ClayIconWell icon={Flame} tone="warn" />
          </motion.div>
        </div>

        <div className="p-4 sm:p-5 transition-colors hover:bg-[var(--ui-surface-subtle)]/60">
          <div className="flex items-center justify-between mb-1.5">
            <p className="ui-kicker">Daily Goal</p>
            <span className="font-mono-num text-xs font-bold text-[var(--ui-accent-deep)]">
              <AnimatedNumber value={dailyGoal.completedToday} />/{dailyGoal.target}
            </span>
          </div>
          <ProgressBar value={dailyGoalPct} height="h-2" />
          <p className="text-[11px] text-[var(--ui-muted)] mt-1.5 flex items-center gap-1">
            <Target className="w-3 h-3 text-[var(--ui-accent)]" />
            {dailyGoal.completedToday >= dailyGoal.target ? 'Goal complete today' : 'Lessons today'}
          </p>
        </div>

        <div className="p-4 sm:p-5 flex items-center justify-between transition-colors hover:bg-[var(--ui-surface-subtle)]/60">
          <div>
            <p className="ui-kicker">Enrolled Courses</p>
            <p className="font-mono-num text-2xl font-bold text-[var(--ui-ink)] mt-1">
              <AnimatedNumber value={quickCounts.enrolledCount} />
              <span className="text-xs font-medium text-[var(--ui-ok)] ml-2">
                {quickCounts.completedCoursesCount} done
              </span>
            </p>
          </div>
          <ClayIconWell icon={BookOpen} tone="accent" />
        </div>

        <div className="p-4 sm:p-5 flex items-center justify-between transition-colors hover:bg-[var(--ui-surface-subtle)]/60 rounded-br-[20px] lg:rounded-r-[20px]">
          <div>
            <p className="ui-kicker">Best Streak</p>
            <p className="font-mono-num text-2xl font-bold text-[var(--ui-ink)] mt-1">
              <AnimatedNumber value={streak.longest} />{' '}
              <span className="text-xs font-medium text-[var(--ui-muted)]">days</span>
            </p>
          </div>
          <Link to="/student/progress" className="text-xs font-semibold text-[var(--ui-accent)] hover:underline">
            Analytics →
          </Link>
        </div>
      </div>

      {/* Asymmetric Split (7/5): Continue Learning Centerpiece + Weekly Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          {continueLearning ? (
            <TactileWrapper className="h-full">
              <div className="ui-card ui-card-interactive overflow-hidden grid grid-cols-1 sm:grid-cols-12 h-full group">
              <div className="sm:col-span-5">
                <CourseArtwork
                  theme={continueLearning.course.artworkTheme}
                  thumbnailUrl={continueLearning.course.thumbnailUrl}
                  title={continueLearning.course.title}
                  category={continueLearning.course.category}
                  className="h-44 sm:h-full min-h-[220px]"
                />
              </div>
              <div className="sm:col-span-7 p-6 flex flex-col justify-between gap-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="ui-kicker text-[var(--ui-accent)]">Continue Learning</span>
                    <StatusPill status={continueLearning.status} />
                  </div>
                  <h2 className="font-display text-xl font-bold text-[var(--ui-ink)] mt-2">
                    {continueLearning.course.title}
                  </h2>
                  {continueLearning.lastAccessedLesson && (
                    <p className="text-xs text-[var(--ui-muted)] mt-1.5">
                      Next up: <strong className="text-[var(--ui-ink)]">{continueLearning.lastAccessedLesson.title}</strong>
                    </p>
                  )}
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <CircularProgress value={continueLearning.progressPercent} size={52} />
                    <div className="flex-1 space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-[var(--ui-muted)] font-medium">
                          {continueLearning.completedRequiredCount} of {continueLearning.requiredCount} required items
                        </span>
                      </div>
                      <ProgressBar value={continueLearning.progressPercent} />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      to={
                        continueLearning.lastAccessedLesson?._id || continueLearning.firstLessonId
                          ? `/student/learn/${continueLearning.course._id}/${
                              continueLearning.lastAccessedLesson?._id || continueLearning.firstLessonId
                            }`
                          : `/student/explore/${continueLearning.course._id}`
                      }
                      className="ui-btn-primary px-5 py-2.5 text-xs font-semibold inline-flex items-center gap-2"
                    >
                      Resume Lesson
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </Link>
                    <Link to="/student/my-learning" className="ui-btn-ghost px-4 py-2.5 text-xs font-semibold">
                      My Learning
                    </Link>
                  </div>
                </div>
              </div>
              </div>
            </TactileWrapper>
          ) : (
            <EmptyState
              icon={BookOpen}
              title="Start your first learning path"
              description="Enroll in a published course from the Course Library to unlock lessons, Practice Labs, and certificates."
              action={
                <Link to="/student/explore" className="ui-btn-primary px-5 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5">
                  Browse Courses <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              }
            />
          )}
        </div>

        <div className="lg:col-span-5 ui-card p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="ui-kicker">Last 7 Days</p>
              <h2 className="font-display text-base font-bold text-[var(--ui-ink)] mt-0.5">
                Weekly Activity
              </h2>
            </div>
            <span className="font-mono-num text-[11px] text-[var(--ui-muted)]">Actions/day</span>
          </div>

          {!hasWeeklyActions ? (
            <div className="ui-inset rounded-[14px] h-48 flex flex-col items-center justify-center p-5 text-center">
              <p className="text-xs font-semibold text-[var(--ui-ink)]">No activity recorded this week</p>
              <p className="text-[11px] text-[var(--ui-muted)] mt-1">
                Complete a lesson or assessment to populate your weekly chart.
              </p>
            </div>
          ) : (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyActivity} margin={{ top: 8, right: 4, left: -26, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="rgba(15,23,42,0.07)" strokeDasharray="2 6" />
                  <XAxis
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#5B687A', fontFamily: 'JetBrains Mono' }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10.5, fill: '#8A96A8', fontFamily: 'JetBrains Mono' }}
                  />
                  <Tooltip content={<WeeklyTooltip />} cursor={{ fill: 'rgba(37,99,235,0.07)' }} />
                  <Bar dataKey="totalActions" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Unified Multi-Column Editorial Sheet for Practice, Assessments & Announcements */}
      <ScrollReveal>
        <section className="ui-card grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[var(--ui-line)]">
        <div className="p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-[var(--ui-ink)]">
              <FlaskConical className="w-4 h-4 text-[var(--ui-spark)]" />
              Upcoming Practice
            </span>
            <Link to="/student/practice" className="text-xs font-semibold text-[var(--ui-accent)] hover:underline">
              Practice Lab
            </Link>
          </div>
          {upcomingPractice.length === 0 ? (
            <p className="text-xs text-[var(--ui-muted)] py-3">No pending practice tasks.</p>
          ) : (
            <div className="divide-y divide-[var(--ui-line)]">
              {upcomingPractice.map((p) => (
                <Link key={p._id} to={`/student/practice/${p._id}`} className="block py-2.5 hover:bg-black/[0.02] rounded-[6px] px-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[var(--ui-ink)] truncate">{p.title}</p>
                    <StatusPill status={p.submissionStatus} />
                  </div>
                  <p className="text-[11px] text-[var(--ui-muted)] mt-0.5 truncate">{p.course?.title}</p>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-[var(--ui-ink)]">
              <ClipboardCheck className="w-4 h-4 text-[var(--ui-accent)]" />
              Pending Assessments
            </span>
            <Link to="/student/assessments" className="text-xs font-semibold text-[var(--ui-accent)] hover:underline">
              View All
            </Link>
          </div>
          {upcomingAssessments.length === 0 ? (
            <p className="text-xs text-[var(--ui-muted)] py-3">No pending assessments.</p>
          ) : (
            <div className="divide-y divide-[var(--ui-line)]">
              {upcomingAssessments.map((q) => (
                <Link key={q._id} to={`/student/assessments/${q._id}`} className="block py-2.5 hover:bg-black/[0.02] rounded-[6px] px-1">
                  <p className="text-xs font-semibold text-[var(--ui-ink)] truncate">{q.title}</p>
                  <p className="text-[11px] text-[var(--ui-muted)] mt-0.5 font-mono-num">
                    {q.course?.title} · {q.durationMinutes}m · {q.passingPercentage}% pass
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-[var(--ui-ink)]">
              <Megaphone className="w-4 h-4 text-[var(--ui-ok)]" />
              Announcements
            </span>
            <Link to="/student/notifications" className="text-xs font-semibold text-[var(--ui-accent)] hover:underline">
              Feed
            </Link>
          </div>
          {latestAnnouncements.length === 0 ? (
            <p className="text-xs text-[var(--ui-muted)] py-3">No announcements yet.</p>
          ) : (
            <div className="divide-y divide-[var(--ui-line)]">
              {latestAnnouncements.map((ann) => (
                <div key={ann._id} className="py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[var(--ui-ink)] truncate">{ann.title}</p>
                    <span className="text-[10px] font-bold uppercase text-[var(--ui-accent)] shrink-0">
                      {ann.scope}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--ui-muted)] mt-0.5 line-clamp-2">{ann.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
        </section>
      </ScrollReveal>

      {/* Recent Achievements + Recommended Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 ui-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="ui-kicker">Badges</p>
              <h2 className="font-display text-base font-bold text-[var(--ui-ink)]">Recent Achievements</h2>
            </div>
            <Link to="/student/achievements" className="text-xs font-semibold text-[var(--ui-accent)] hover:underline">
              All 16 →
            </Link>
          </div>
          {recentAchievements.length === 0 ? (
            <div className="ui-inset rounded-[12px] p-5 text-center text-xs text-[var(--ui-muted)]">
              Complete your first lesson to unlock <strong>First Step</strong>.
            </div>
          ) : (
            <StaggerGroup className="grid grid-cols-2 gap-3">
              {recentAchievements.map((b) => (
                <StaggerItem key={b.code}>
                  <TactileWrapper>
                    <div className="ui-clay p-3 flex items-center gap-2.5">
                      <BadgeArtwork code={b.code} unlocked={true} size={38} />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[var(--ui-ink)] truncate">{b.title}</p>
                        <p className="text-[10px] font-mono-num text-[var(--ui-muted)]">
                          {new Date(b.earnedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </TactileWrapper>
                </StaggerItem>
              ))}
            </StaggerGroup>
          )}
        </div>

        <div className="lg:col-span-7 ui-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="ui-kicker">Recommended</p>
              <h2 className="font-display text-base font-bold text-[var(--ui-ink)]">
                Explore Next Courses
              </h2>
            </div>
            <Link to="/student/explore" className="text-xs font-semibold text-[var(--ui-accent)] hover:underline">
              Full Catalog →
            </Link>
          </div>
          {recommendedCourses.length === 0 ? (
            <p className="text-xs text-[var(--ui-muted)] py-4">You&apos;ve enrolled in all currently published courses!</p>
          ) : (
            <div className="divide-y divide-[var(--ui-line)]">
              {recommendedCourses.map((c) => (
                <Link
                  key={c._id}
                  to={`/student/explore/${c._id}`}
                  className="py-3 flex items-center justify-between gap-4 hover:bg-[var(--ui-surface-subtle)]/60 rounded-[8px] px-2 -mx-2"
                >
                  <div className="min-w-0">
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--ui-accent)]">
                      {c.category} · {c.difficulty}
                    </span>
                    <p className="font-display text-sm font-bold text-[var(--ui-ink)] truncate">{c.title}</p>
                  </div>
                  <span className="text-xs font-semibold text-[var(--ui-muted)] shrink-0 inline-flex items-center gap-1">
                    Inspect <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {recentEnrollments.length > 1 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[var(--ui-ink)]">Recently Accessed</h2>
            <Link to="/student/my-learning" className="text-xs font-semibold text-[var(--ui-accent)] hover:underline">
              All Enrolled ({quickCounts.enrolledCount})
            </Link>
          </div>
          <div className="ui-card divide-y sm:divide-y-0 sm:divide-x divide-[var(--ui-line)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            {recentEnrollments.map((enr) => (
              <Link
                key={enr._id}
                to={
                  enr.lastAccessedLesson?._id || enr.firstLessonId
                    ? `/student/learn/${enr.course._id}/${enr.lastAccessedLesson?._id || enr.firstLessonId}`
                    : `/student/explore/${enr.course._id}`
                }
                className="p-4 space-y-2.5 hover:bg-[var(--ui-surface-subtle)]/50 transition-colors"
              >
                <span className="ui-kicker text-[var(--ui-accent)]">{enr.course.category}</span>
                <h3 className="font-display text-sm font-bold text-[var(--ui-ink)] line-clamp-1">
                  {enr.course.title}
                </h3>
                <ProgressBar value={enr.progressPercent} showLabel />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  ClipboardCheck,
  Award,
  FileBadge2,
  Layers,
  Clock,
  Star,
} from 'lucide-react';
import { api } from '../../lib/api';
import CourseArtwork from '../../components/CourseArtwork';
import BadgeArtwork from '../../components/BadgeArtwork';
import { ClayIconWell, SkeletonBlock } from '../../components/Primitives';
import {
  ARCHITECTURAL_EASE,
  TACTILE_SPRING,
  MaskedReveal,
  PerspectiveTiltShowcase,
  ScrollReveal,
  StaggerGroup,
  StaggerItem,
  TactileWrapper,
} from '../../components/MotionPrimitives';

const JOURNEY_STEPS = [
  {
    step: '01',
    title: 'Structured Curriculum',
    desc: 'Follow sequenced modules, rich code walkthroughs, videos, and downloadable resources without jumping ahead of prerequisites.',
    icon: BookOpen,
  },
  {
    step: '02',
    title: 'Practice Lab & Feedback',
    desc: 'Apply concepts immediately with practical tasks and code submissions reviewed directly by your course instructor.',
    icon: FlaskConical,
  },
  {
    step: '03',
    title: 'Timed Assessments',
    desc: 'Verify comprehension with server-timed knowledge checks, instant answer explanations, and transparent attempt tracking.',
    icon: ClipboardCheck,
  },
  {
    step: '04',
    title: 'Verifiable Certificates',
    desc: 'Unlock 16 collectible skill badges and generate downloadable PDF certificates with a public verification link.',
    icon: FileBadge2,
  },
];

export default function LandingPage() {
  const [featuredCourses, setFeaturedCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/courses?limit=3&sort=popular')
      .then((res) => setFeaturedCourses(res.courses || []))
      .catch(() => setFeaturedCourses([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
      {/* Editorial Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center py-6 sm:py-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-6 space-y-6"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-[var(--ui-line)] shadow-xs">
            <span className="w-2 h-2 rounded-full bg-[var(--ui-accent)] text-[var(--ui-accent)] ui-status-pulse" />
            <span className="text-[11px] font-bold tracking-wide text-[var(--ui-ink-soft)] uppercase">
              Upward · Learning Management System
            </span>
          </div>

          <MaskedReveal>
            <h1 className="font-display text-[clamp(34px,4.6vw,54px)] font-bold text-[var(--ui-ink)] leading-[1.04]">
              Structured learning built for genuine mastery.
            </h1>
          </MaskedReveal>

          <p className="text-[15.5px] text-[var(--ui-ink-soft)] leading-relaxed max-w-[540px]">
            Upward brings together sequential courses, hands-on practice labs, timed knowledge checks,
            consistency streaks, and verifiable completion certificates inside a calm workspace.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/register"
              className="group ui-btn-primary px-6 py-3 text-sm font-semibold inline-flex items-center gap-2"
            >
              Get Started Free
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
            <Link to="/courses" className="ui-btn-ghost px-5 py-3 text-sm font-semibold">
              Browse Course Library
            </Link>
          </div>
        </motion.div>

        {/* Tactile Workspace Showcase */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08, ease: ARCHITECTURAL_EASE }}
          className="lg:col-span-6"
        >
          <PerspectiveTiltShowcase>
            <div className="ui-card p-5 sm:p-6 relative">
              <div className="flex items-center justify-between pb-4 border-b border-[var(--ui-line)]">
                <div>
                  <p className="ui-kicker">Interactive Learning Workspace</p>
                  <h2 className="font-display text-base font-bold text-[var(--ui-ink)] mt-0.5">
                    Sequential Curriculum & Practice
                  </h2>
                </div>
                <span className="px-2.5 py-1 rounded-[9px] bg-[var(--ui-ok-soft)] text-[var(--ui-ok)] text-[11px] font-semibold">
                  Verified Progress
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 mt-4">
                <div className="sm:col-span-5 ui-inset rounded-[14px] p-3.5 space-y-2.5">
                  <p className="ui-kicker">Module 01 · Curriculum</p>
                  <motion.div
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2, duration: 0.35, ease: ARCHITECTURAL_EASE }}
                    className="bg-white rounded-[10px] p-2.5 border border-[var(--ui-line)] flex items-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[var(--ui-ok)] shrink-0" />
                    <span className="text-xs font-semibold text-[var(--ui-ink)] truncate">
                      1. Core Runtime Model
                    </span>
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.32, duration: 0.35, ease: ARCHITECTURAL_EASE }}
                    className="bg-[var(--ui-accent-soft)] rounded-[10px] p-2.5 border border-[var(--ui-accent)]/25 flex items-center gap-2"
                  >
                    <span className="w-2 h-2 rounded-full bg-[var(--ui-accent)] text-[var(--ui-accent)] ui-status-pulse shrink-0" />
                    <span className="text-xs font-semibold text-[var(--ui-accent-deep)] truncate">
                      2. Streams & File I/O
                    </span>
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.44, duration: 0.35, ease: ARCHITECTURAL_EASE }}
                    className="bg-white/60 rounded-[10px] p-2.5 border border-[var(--ui-line)] opacity-70 flex items-center gap-2"
                  >
                    <span className="w-2 h-2 rounded-full bg-[var(--ui-faint)] shrink-0" />
                    <span className="text-xs font-medium text-[var(--ui-muted)] truncate">
                      3. Final Knowledge Check
                    </span>
                  </motion.div>
                </div>

                <div className="sm:col-span-7 flex flex-col justify-between gap-3">
                  <div className="ui-clay rounded-[14px] p-4">
                    <p className="ui-kicker text-[var(--ui-accent)]">Practice & Mastery</p>
                    <p className="text-xs text-[var(--ui-ink-soft)] mt-1.5 leading-relaxed">
                      Submit code or documents, receive instructor feedback, and unlock verified course certificates automatically.
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 ui-card rounded-[14px] p-3.5">
                    <div className="flex items-center gap-3">
                      <BadgeArtwork code="FIRST_MILESTONE" unlocked={true} size={44} />
                      <div>
                        <p className="text-xs font-bold text-[var(--ui-ink)]">First Milestone</p>
                        <p className="text-[11px] text-[var(--ui-muted)]">16 Skill Achievements</p>
                      </div>
                    </div>
                    <span className="font-mono-num text-xs font-bold text-[var(--ui-accent-deep)]">
                      PDF Verified
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </PerspectiveTiltShowcase>
        </motion.div>
      </section>

      {/* Featured Published Courses */}
      <section className="py-12 border-t border-[var(--ui-line)]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <p className="ui-kicker">Published Library</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--ui-ink)] mt-1">
              Featured Courses
            </h2>
          </div>
          <Link
            to="/courses"
            className="text-xs font-bold text-[var(--ui-accent)] hover:text-[var(--ui-accent-deep)] inline-flex items-center gap-1.5"
          >
            Explore all published courses
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <SkeletonBlock className="h-72" />
            <SkeletonBlock className="h-72" />
            <SkeletonBlock className="h-72" />
          </div>
        ) : featuredCourses.length === 0 ? (
          <div className="ui-inset rounded-[18px] p-8 text-center">
            <p className="text-sm font-semibold text-[var(--ui-ink)]">
              No published courses yet.
            </p>
            <p className="text-xs text-[var(--ui-muted)] mt-1">
              Instructors can create and publish courses from the Course Studio.
            </p>
          </div>
        ) : (
          <StaggerGroup className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredCourses.map((course) => (
              <StaggerItem key={course._id}>
                <TactileWrapper className="h-full">
                  <Link
                    to={`/courses/${course._id}`}
                    className="ui-card overflow-hidden flex flex-col h-full hover:border-[var(--ui-line-strong)] transition-colors group"
                  >
                    <CourseArtwork
                      theme={course.artworkTheme}
                      thumbnailUrl={course.thumbnailUrl}
                      title={course.title}
                      category={course.category}
                      className="h-40"
                    />
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[var(--ui-muted)]">
                          <span>{course.difficulty}</span>
                          {course.reviewCount > 0 && (
                            <span className="inline-flex items-center gap-1 font-mono-num text-[var(--ui-ink)]">
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                              {course.averageRating} ({course.reviewCount})
                            </span>
                          )}
                        </div>
                        <h3 className="font-display text-lg font-bold text-[var(--ui-ink)] mt-1.5 group-hover:text-[var(--ui-accent)] transition-colors">
                          {course.title}
                        </h3>
                        <p className="text-xs text-[var(--ui-muted)] mt-1.5 line-clamp-2 leading-relaxed">
                          {course.subtitle || course.description}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-[var(--ui-line)] flex items-center justify-between text-[11px] font-medium text-[var(--ui-muted)]">
                        <span>{course.instructor?.name || 'Upward Instructor'}</span>
                        <span className="inline-flex items-center gap-3 font-mono-num">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {course.estimatedDuration}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Layers className="w-3 h-3" />
                            {course.lessonCount || 0} lessons
                          </span>
                        </span>
                      </div>
                    </div>
                  </Link>
                </TactileWrapper>
              </StaggerItem>
            ))}
          </StaggerGroup>
        )}
      </section>

      {/* Learning Journey Overview */}
      <ScrollReveal>
        <section className="py-12 border-t border-[var(--ui-line)]">
          <div className="max-w-xl mb-8">
            <p className="ui-kicker">How Upward Works</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--ui-ink)] mt-1">
              Every step counts toward real completion.
            </h2>
          </div>

          <div className="ui-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--ui-line)]">
            {JOURNEY_STEPS.map((item) => (
              <div key={item.step} className="p-6 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between">
                  <ClayIconWell icon={item.icon} tone="accent" />
                  <span className="font-mono-num text-xs font-bold text-[var(--ui-faint)]">
                    {item.step}
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-[var(--ui-ink)]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[var(--ui-muted)] mt-1.5 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* Achievement & Instructor Split (Pure Light Theme) */}
      <ScrollReveal>
        <section className="py-12 border-t border-[var(--ui-line)] grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 ui-card p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div>
            <p className="ui-kicker text-[var(--ui-accent)]">Achievements & Verification</p>
            <h2 className="font-display text-2xl font-bold text-[var(--ui-ink)] mt-1">
              Milestones backed by real records.
            </h2>
            <p className="text-sm text-[var(--ui-muted)] mt-2 leading-relaxed max-w-xl">
              Earn sixteen distinct achievement badges for lesson completion, quiz accuracy, practice
              approvals, community help, and study streaks. Completed courses issue verifiable PDF certificates.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            {['FIRST_STEP', 'PERFECT_SCORE', 'CONSISTENT_LEARNER', 'PRACTICE_PRO', 'CERTIFIED_LEARNER'].map(
              (code) => (
                <motion.div
                  key={code}
                  whileHover={{ y: -5, scale: 1.07 }}
                  transition={TACTILE_SPRING}
                  className="ui-clay p-2.5 rounded-[14px] cursor-default"
                >
                  <BadgeArtwork code={code} unlocked={true} size={52} />
                </motion.div>
              )
            )}
          </div>
        </div>

        <div className="lg:col-span-5 ui-card p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div>
            <ClayIconWell icon={Award} tone="accent" className="mb-4" />
            <p className="ui-kicker">Instructor Course Studio</p>
            <h2 className="font-display text-2xl font-bold text-[var(--ui-ink)] mt-1">
              Craft courses with clarity.
            </h2>
            <p className="text-sm text-[var(--ui-muted)] mt-2 leading-relaxed">
              Instructors structure modules, upload documents and videos, create Practice Lab tasks,
              grade submissions with direct feedback, and monitor learner analytics in one focused studio.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/register" className="ui-btn-primary px-5 py-2.5 text-xs font-semibold">
              Start Learning
            </Link>
            <Link to="/login" className="ui-btn-ghost px-5 py-2.5 text-xs font-semibold">
              Sign In
            </Link>
          </div>
        </div>
        </section>
      </ScrollReveal>
    </div>
  );
}

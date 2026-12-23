import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from 'framer-motion';
import {
  ArrowRight,
  Search,
  BookOpen,
  FlaskConical,
  ClipboardCheck,
  Award,
  FileBadge2,
  Layers,
  Clock,
  Star,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../../lib/api';
import CourseArtwork from '../../components/CourseArtwork';
import BadgeArtwork from '../../components/BadgeArtwork';
import { ClayIconWell, SkeletonBlock } from '../../components/Primitives';
import {
  ARCHITECTURAL_EASE,
  TACTILE_SPRING,
  ScrollReveal,
} from '../../components/MotionPrimitives';

const SEARCH_HINTS = [
  'Search Node.js...',
  'Search MongoDB...',
  'Search DSA...',
];

const JOURNEY_STEPS = [
  {
    step: '01',
    title: 'Structured Curriculum',
    desc: 'Follow sequenced modules, rich code walkthroughs, videos, and downloadable resources without skipping prerequisites.',
    icon: BookOpen,
  },
  {
    step: '02',
    title: 'Practice Lab & Feedback',
    desc: 'Apply concepts immediately with practical tasks and code submissions evaluated directly by your course instructor.',
    icon: FlaskConical,
  },
  {
    step: '03',
    title: 'Timed Assessments',
    desc: 'Verify comprehension with server-timed knowledge checks, instant answer explanations, and attempt history.',
    icon: ClipboardCheck,
  },
  {
    step: '04',
    title: 'Verifiable Certificates',
    desc: 'Unlock 16 collectible skill badges and download official PDF certificates with public verification IDs.',
    icon: FileBadge2,
  },
];

const FLAGSHIP_SPRING = { type: 'spring', stiffness: 320, damping: 28, mass: 0.8 };

const courseGridVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.065,
      delayChildren: 0.04,
    },
  },
};

const courseCardVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: FLAGSHIP_SPRING,
  },
};

function RealCourseMarquee({ courses, loading }) {
  if (loading) {
    return (
      <div className="mt-10 max-w-[1360px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <SkeletonBlock className="h-56" />
          <SkeletonBlock className="h-56 hidden sm:block" />
          <SkeletonBlock className="h-56 hidden lg:block" />
          <SkeletonBlock className="h-56 hidden lg:block" />
        </div>
      </div>
    );
  }

  if (!courses || courses.length === 0) {
    return null;
  }

  // Ensure enough cards per half-strip so the marquee stays continuous on wide displays
  const baseStrip =
    courses.length >= 4 ? courses : [...courses, ...courses];

  const renderCard = (course, key) => (
    <Link
      key={key}
      to={`/courses/${course._id}`}
      className="group w-[275px] sm:w-[300px] shrink-0 rounded-[18px] bg-white border border-[var(--ui-line)] shadow-[var(--ui-shadow-1)] overflow-hidden flex flex-col transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03] hover:-translate-y-1 hover:border-[rgba(37,99,235,0.42)] hover:shadow-[var(--ui-shadow-2)]"
    >
      <CourseArtwork
        theme={course.artworkTheme}
        thumbnailUrl={course.thumbnailUrl}
        title={course.title}
        category={course.category}
        className="h-32"
      />
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded-[7px] bg-[var(--ui-surface-subtle)] border border-[var(--ui-line)] text-[10.5px] font-semibold text-[var(--ui-ink-soft)] truncate max-w-[175px]">
              {course.category || 'Course'}
            </span>
            <span className="text-[10.5px] font-semibold text-[var(--ui-muted)] shrink-0">
              {course.difficulty}
            </span>
          </div>
          <h3 className="font-display text-[15px] font-bold text-[var(--ui-ink)] mt-2 line-clamp-1 group-hover:text-[var(--ui-accent)] transition-colors">
            {course.title}
          </h3>
        </div>

        <div className="pt-2.5 border-t border-[var(--ui-line)] flex items-center justify-between text-[11px] font-medium text-[var(--ui-muted)]">
          <span className="truncate max-w-[130px]">
            {course.instructor?.name || 'Upward Instructor'}
          </span>
          <span className="inline-flex items-center gap-2.5 font-mono-num shrink-0">
            <span className="inline-flex items-center gap-1">
              <Layers className="w-3 h-3" />
              {course.lessonCount || 0}
            </span>
            {course.estimatedDuration && (
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {course.estimatedDuration}
              </span>
            )}
          </span>
        </div>
      </div>
    </Link>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.34, ease: ARCHITECTURAL_EASE }}
      className="mt-10 max-w-[1380px] mx-auto"
    >
      <div
        className="upward-marquee-viewport overflow-hidden py-3"
        style={{
          maskImage: 'linear-gradient(to right, transparent, black 10%, black 90%, transparent)',
          WebkitMaskImage: 'linear-gradient(to right, transparent, black 10%, black 90%, transparent)',
        }}
      >
        <div className="upward-marquee-track">
          <div className="flex items-stretch gap-5 pr-5">
            {baseStrip.map((course, idx) => renderCard(course, `strip-a-${course._id}-${idx}`))}
          </div>
          <div className="flex items-stretch gap-5 pr-5" aria-hidden="true">
            {baseStrip.map((course, idx) => renderCard(course, `strip-b-${course._id}-${idx}`))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function LandingPage() {
  const navigate = useNavigate();
  const reducedMotion = Boolean(useReducedMotion());

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');
  const [heroSearch, setHeroSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [hintIndex, setHintIndex] = useState(0);

  useEffect(() => {
    api
      .get('/courses?limit=9&sort=popular')
      .then((res) => setCourses(res.courses || []))
      .catch(() => setCourses([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (reducedMotion || searchFocused || heroSearch) return undefined;
    const timer = window.setInterval(() => {
      setHintIndex((prev) => (prev + 1) % SEARCH_HINTS.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [reducedMotion, searchFocused, heroSearch]);

  const categories = ['All', ...new Set(courses.map((c) => c.category).filter(Boolean))];
  const visibleCourses = (
    activeCategory === 'All'
      ? courses
      : courses.filter((c) => c.category === activeCategory)
  ).slice(0, 6);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const q = heroSearch.trim();
    navigate(q ? `/courses?search=${encodeURIComponent(q)}` : '/courses');
  };

  return (
    <div className="w-full bg-white">
      {/* Quiet Architectural Grid Hero + Real Course Motion Strip */}
      <div className="relative overflow-hidden bg-gradient-to-b from-[var(--ui-bg)] via-white to-white">
        {/* Ultra-Quiet Static Blueprint Grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            maskImage: 'radial-gradient(ellipse 80% 72% at 50% 35%, #000 30%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(ellipse 80% 72% at 50% 35%, #000 30%, transparent 100%)',
            backgroundImage: [
              'linear-gradient(to right, rgba(15, 23, 42, 0.03) 1px, transparent 1px)',
              'linear-gradient(to bottom, rgba(15, 23, 42, 0.03) 1px, transparent 1px)',
              'radial-gradient(rgba(15, 23, 42, 0.09) 1px, transparent 1px)',
            ].join(', '),
            backgroundSize: '48px 48px, 48px 48px, 24px 24px',
            backgroundPosition: 'center top',
          }}
        />

        <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 pt-10 sm:pt-12 pb-10 sm:pb-12">
          <section className="max-w-[820px] mx-auto text-center">
            {/* Compact Minimal Eyebrow Badge */}
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: ARCHITECTURAL_EASE }}
              className="inline-flex items-center gap-2 rounded-full bg-white border border-[var(--ui-line)] px-3.5 py-1 shadow-xs mb-5"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--ui-accent)]" />
              <span className="text-[10.5px] font-bold tracking-[0.14em] uppercase text-[var(--ui-ink-soft)]">
                Upward · Learning Management System
              </span>
            </motion.div>

            {/* Tight Masked Two-Line Headline */}
            <h1 className="font-display text-[clamp(34px,4.8vw,60px)] font-bold text-[var(--ui-ink)] leading-[1.03] tracking-[-0.038em]">
              <span className="block overflow-hidden pb-[0.04em]">
                <motion.span
                  className="block"
                  initial={reducedMotion ? false : { y: '112%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={{ duration: 0.52, delay: 0.05, ease: ARCHITECTURAL_EASE }}
                >
                  Structured learning built
                </motion.span>
              </span>
              <span className="block overflow-hidden pb-[0.06em]">
                <motion.span
                  className="block"
                  initial={reducedMotion ? false : { y: '112%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={{ duration: 0.52, delay: 0.14, ease: ARCHITECTURAL_EASE }}
                >
                  for <span className="text-[var(--ui-accent)]">genuine mastery.</span>
                </motion.span>
              </span>
            </h1>

            {/* Compact Balanced Subtitle */}
            <motion.p
              initial={reducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.24, ease: ARCHITECTURAL_EASE }}
              className="text-[15px] sm:text-[16.5px] text-[var(--ui-ink-soft)] leading-relaxed max-w-[580px] mx-auto mt-4"
            >
              Sequential courses, instructor-reviewed practice labs, timed knowledge checks, and
              verifiable completion certificates inside one calm workspace.
            </motion.p>

            {/* Interactive Search + CTA Row */}
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.3, ease: ARCHITECTURAL_EASE }}
              className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 max-w-[650px] mx-auto"
            >
              <form
                onSubmit={handleHeroSearch}
                className="group relative flex-1 flex items-center rounded-[14px] bg-white border border-[var(--ui-line-strong)] shadow-[var(--ui-shadow-1)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-within:-translate-y-0.5 focus-within:border-[var(--ui-accent-bright)] focus-within:ring-4 focus-within:ring-[rgba(37,99,235,0.12)] focus-within:shadow-[0_14px_30px_-14px_rgba(29,78,216,0.22)]"
              >
                <Search className="w-4 h-4 text-[var(--ui-muted)] group-focus-within:text-[var(--ui-accent)] group-focus-within:translate-x-[1.5px] group-focus-within:scale-110 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] absolute left-4 pointer-events-none" />

                {!heroSearch && !searchFocused && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-10 right-24 text-left text-sm text-[var(--ui-faint)] truncate"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={hintIndex}
                        initial={reducedMotion ? false : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
                        transition={{ duration: 0.22, ease: ARCHITECTURAL_EASE }}
                        className="inline-block"
                      >
                        {SEARCH_HINTS[hintIndex]}
                      </motion.span>
                    </AnimatePresence>
                  </span>
                )}

                <input
                  type="text"
                  value={heroSearch}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setSearchFocused(false)}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder={searchFocused ? 'Search Node.js, MongoDB, DSA...' : ''}
                  aria-label="Search published courses"
                  className="w-full h-11 bg-transparent pl-10 pr-24 text-sm text-[var(--ui-ink)] placeholder:text-[var(--ui-faint)] focus:outline-none rounded-[14px]"
                />
                <button
                  type="submit"
                  className="absolute right-1.5 ui-btn-ink px-3.5 py-1.5 text-xs font-semibold rounded-[10px] cursor-pointer"
                >
                  Search
                </button>
              </form>

              <Link
                to="/register"
                className="group relative overflow-hidden ui-btn-primary h-11 px-6 text-sm font-semibold inline-flex items-center justify-center gap-2 rounded-[14px] shrink-0"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[320%]"
                />
                <span className="relative z-10">Get Started Free</span>
                <ArrowRight className="relative z-10 w-4 h-4 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-[4px]" />
              </Link>
            </motion.div>
          </section>

          {/* Real Course Motion Strip (Zero Fake UI / Zero Dummy Data) */}
          <RealCourseMarquee courses={courses} loading={loading} />
        </div>
      </div>

      {/* Pure White Published Library & Editorial Sections */}
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pb-16">
        {/* Centerpiece: Real Published Courses */}
        <section className="pt-8 pb-12 border-t border-[var(--ui-line)]">
          <div className="flex items-end justify-between gap-4 mb-5">
            <div>
              <p className="ui-kicker text-[var(--ui-accent)]">Published Library</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--ui-ink)] mt-1">
                Explore Real Courses
              </h2>
            </div>

            <Link
              to="/courses"
              className="group text-xs sm:text-sm font-bold text-[var(--ui-accent)] hover:text-[var(--ui-accent-deep)] inline-flex items-center gap-1.5 shrink-0 pb-0.5"
            >
              <span>All Courses</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {categories.map((cat) => {
              const active = activeCategory === cat;
              return (
                <motion.button
                  key={cat}
                  type="button"
                  whileHover={reducedMotion ? undefined : { y: -1.5 }}
                  transition={TACTILE_SPRING}
                  onClick={() => setActiveCategory(cat)}
                  className={`relative px-3.5 py-1.5 rounded-[10px] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'text-white'
                      : 'bg-[var(--ui-surface-subtle)] border border-[var(--ui-line)] text-[var(--ui-ink-soft)] hover:text-[var(--ui-ink)] hover:border-[var(--ui-line-strong)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="landing-cat-pill"
                      transition={TACTILE_SPRING}
                      className="absolute inset-0 bg-[var(--ui-ink)] rounded-[10px]"
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </motion.button>
              );
            })}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <SkeletonBlock className="h-72" />
              <SkeletonBlock className="h-72" />
              <SkeletonBlock className="h-72" />
            </div>
          ) : visibleCourses.length === 0 ? (
            <div className="ui-inset rounded-[18px] p-8 text-center">
              <p className="text-sm font-semibold text-[var(--ui-ink)]">
                No published courses found in this category.
              </p>
              <p className="text-xs text-[var(--ui-muted)] mt-1">
                Instructors can create and publish courses from the Course Studio.
              </p>
            </div>
          ) : (
            <motion.div
              key={`${activeCategory}-${visibleCourses.length}`}
              variants={reducedMotion ? undefined : courseGridVariants}
              initial={reducedMotion ? false : 'hidden'}
              whileInView="visible"
              viewport={{ once: true, amount: 0.15 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {visibleCourses.map((course) => (
                <motion.div
                  key={course._id}
                  variants={reducedMotion ? undefined : courseCardVariants}
                  whileHover={reducedMotion ? undefined : { y: -4 }}
                  transition={FLAGSHIP_SPRING}
                  className="h-full"
                >
                  <Link
                    to={`/courses/${course._id}`}
                    className="ui-card overflow-hidden flex flex-col h-full group transition-all duration-200 hover:border-[rgba(37,99,235,0.42)] hover:shadow-[var(--ui-shadow-2)]"
                  >
                    <CourseArtwork
                      theme={course.artworkTheme}
                      thumbnailUrl={course.thumbnailUrl}
                      title={course.title}
                      category={course.category}
                      className="h-44"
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
                </motion.div>
              ))}
            </motion.div>
          )}
        </section>

        {/* Architectural 4-Step Learning Ledger */}
        <ScrollReveal>
          <section className="py-12 border-t border-[var(--ui-line)]">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div className="max-w-xl">
                <p className="ui-kicker">How Upward Works</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--ui-ink)] mt-1">
                  Every step counts toward real completion.
                </h2>
              </div>
              <Link
                to="/verify"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ui-ink-soft)] hover:text-[var(--ui-accent)] transition-colors"
              >
                <ShieldCheck className="w-4 h-4 text-[var(--ui-accent)]" />
                Verify a Certificate ID
              </Link>
            </div>

            <div className="ui-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--ui-line)]">
              {JOURNEY_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="p-6 flex flex-col justify-between gap-4 transition-colors hover:bg-[var(--ui-surface-subtle)]/50"
                >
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

        {/* Achievement & Instructor Studio Split */}
        <ScrollReveal>
          <section className="py-12 border-t border-[var(--ui-line)] grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 ui-card-obsidian p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div>
                <p className="font-mono-num text-[10px] font-bold tracking-[0.16em] uppercase text-[#60A5FA]">
                  Achievements & Verification
                </p>
                <h2 className="font-display text-2xl font-bold text-white mt-1">
                  Milestones backed by real records.
                </h2>
                <p className="text-sm text-slate-300 mt-2 leading-relaxed max-w-xl">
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
                      className="bg-white/[0.08] border border-white/10 p-2.5 rounded-[14px] cursor-default"
                    >
                      <BadgeArtwork code={code} unlocked={true} size={52} />
                    </motion.div>
                  )
                )}
              </div>
            </div>

            <div className="lg:col-span-5 ui-card p-6 sm:p-8 flex flex-col justify-between gap-6">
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
    </div>
  );
}

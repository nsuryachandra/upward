import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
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
  MaskedReveal,
  ScrollReveal,
  StaggerGroup,
  StaggerItem,
  TactileWrapper,
} from '../../components/MotionPrimitives';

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

export default function LandingPage() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');
  const [heroSearch, setHeroSearch] = useState('');

  useEffect(() => {
    api
      .get('/courses?limit=9&sort=popular')
      .then((res) => setCourses(res.courses || []))
      .catch(() => setCourses([]))
      .finally(() => setLoading(false));
  }, []);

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
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-10 sm:pt-14">
      {/* Editorial Hero Masthead + Functional Catalog Search */}
      <section className="max-w-[920px] mx-auto text-center pt-4 sm:pt-6 pb-12 sm:pb-14">
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: ARCHITECTURAL_EASE }}
          className="inline-flex items-center gap-3 mb-5"
        >
          <span className="w-8 h-[1px] bg-[var(--ui-accent)]/50" />
          <span className="font-mono-num text-[10.5px] font-bold tracking-[0.2em] uppercase text-[var(--ui-accent)]">
            Upward · Learning Management System
          </span>
          <span className="w-8 h-[1px] bg-[var(--ui-accent)]/50" />
        </motion.div>

        <MaskedReveal>
          <h1 className="font-display text-[clamp(38px,5.8vw,72px)] font-bold text-[var(--ui-ink)] leading-[0.97] tracking-[-0.042em]">
            Structured learning built for{' '}
            <span className="text-[var(--ui-accent)]">genuine mastery.</span>
          </h1>
        </MaskedReveal>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.08, ease: ARCHITECTURAL_EASE }}
          className="text-[15.5px] sm:text-[17.5px] text-[var(--ui-ink-soft)] leading-relaxed max-w-[600px] mx-auto mt-5"
        >
          Sequential courses, instructor-reviewed practice labs, timed knowledge checks, and
          verifiable completion certificates inside one focused workspace.
        </motion.p>

        {/* Functional Search + Primary CTA Row */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.14, ease: ARCHITECTURAL_EASE }}
          className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 max-w-[680px] mx-auto"
        >
          <form onSubmit={handleHeroSearch} className="relative flex-1 flex items-center">
            <Search className="w-4 h-4 text-[var(--ui-muted)] absolute left-4 pointer-events-none" />
            <input
              type="text"
              value={heroSearch}
              onChange={(e) => setHeroSearch(e.target.value)}
              placeholder="Search published courses (e.g. Node.js, MongoDB, Git)..."
              aria-label="Search published courses"
              className="ui-input pl-10 pr-24 py-3 text-sm rounded-[14px]"
            />
            <button
              type="submit"
              className="absolute right-1.5 ui-btn-ink px-3.5 py-2 text-xs font-semibold rounded-[10px] cursor-pointer"
            >
              Search
            </button>
          </form>

          <Link
            to="/register"
            className="group ui-btn-primary px-6 py-3 text-sm font-semibold inline-flex items-center justify-center gap-2 rounded-[14px] shrink-0"
          >
            <span>Get Started Free</span>
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </motion.div>
      </section>

      {/* Centerpiece: Real Published Courses with Dynamic Category Filtering */}
      <section className="py-10 border-t border-[var(--ui-line)]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
          <div>
            <p className="ui-kicker text-[var(--ui-accent)]">Published Library</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--ui-ink)] mt-1">
              Explore Real Courses
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`relative px-3.5 py-1.5 rounded-[10px] text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'text-white'
                      : 'bg-white border border-[var(--ui-line)] text-[var(--ui-ink-soft)] hover:text-[var(--ui-ink)] hover:border-[var(--ui-line-strong)]'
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
                </button>
              );
            })}
            <Link
              to="/courses"
              className="ml-1 text-xs font-bold text-[var(--ui-accent)] hover:text-[var(--ui-accent-deep)] inline-flex items-center gap-1"
            >
              All Courses
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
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
          <StaggerGroup key={activeCategory} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleCourses.map((course) => (
              <StaggerItem key={course._id}>
                <TactileWrapper className="h-full">
                  <Link
                    to={`/courses/${course._id}`}
                    className="ui-card ui-card-interactive overflow-hidden flex flex-col h-full group"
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
                </TactileWrapper>
              </StaggerItem>
            ))}
          </StaggerGroup>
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
  );
}

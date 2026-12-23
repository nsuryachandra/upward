import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Search, Clock, Layers, Star, Bookmark, RotateCcw, BookOpen } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import CourseArtwork from '../../components/CourseArtwork';
import { PageHeader, EmptyState, ErrorBanner, SkeletonBlock } from '../../components/Primitives';
import { StaggerGroup, StaggerItem, TactileWrapper } from '../../components/MotionPrimitives';

export default function CourseCatalogPage({ insideWorkspace = false }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [savedIds, setSavedIds] = useState(new Set());
  const [enrolledIds, setEnrolledIds] = useState(new Set());

  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [category, setCategory] = useState(() => searchParams.get('category') || 'All');
  const [difficulty, setDifficulty] = useState('All');
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (category !== 'All') params.set('category', category);
      if (difficulty !== 'All') params.set('difficulty', difficulty);
      params.set('sort', sort);

      const [courseRes, catRes] = await Promise.all([
        api.get(`/courses?${params.toString()}`),
        api.get('/courses/categories'),
      ]);

      setCourses(courseRes.courses || []);
      setCategories(catRes.categories || []);

      if (user?.role === 'student') {
        const [savedRes, myEnrRes] = await Promise.all([
          api.get('/saved'),
          api.get('/enrollments/my'),
        ]);
        setSavedIds(new Set((savedRes.savedCourses || []).map((c) => c._id)));
        setEnrolledIds(new Set((myEnrRes.enrollments || []).map((e) => e.course._id)));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, category, difficulty, sort, user]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCatalog();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadCatalog]);

  const handleToggleSave = async (e, courseId) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const res = await api.post(`/saved/courses/${courseId}`);
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (res.saved) next.add(courseId);
        else next.delete(courseId);
        return next;
      });
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setDifficulty('All');
    setSort('newest');
  };

  const hasFilters = search || category !== 'All' || difficulty !== 'All' || sort !== 'newest';

  return (
    <div className={insideWorkspace ? '' : 'max-w-[1360px] mx-auto px-4 sm:px-6 py-8 sm:py-10'}>
      <PageHeader
        kicker="Course Library"
        title="Explore Published Courses"
        subtitle="Browse curated courses built with structured modules, practical exercises, and verified certificates."
        rightSlot={
          <span className="ui-inset px-3 py-1.5 rounded-[10px] font-mono-num text-xs font-semibold text-[var(--ui-ink)]">
            {courses.length} {courses.length === 1 ? 'course' : 'courses'}
          </span>
        }
      />

      {/* Search & Filter Bar */}
      <div className="ui-card p-3.5 mb-7 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[var(--ui-faint)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by course title, topic, or keyword..."
            className="ui-input pl-10"
          />
        </div>

        <div className="flex flex-wrap lg:flex-nowrap items-center gap-2.5 shrink-0">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            className="ui-input w-full sm:w-auto min-w-[165px]"
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            aria-label="Filter by difficulty"
            className="ui-input w-full sm:w-auto min-w-[130px]"
          >
            <option value="All">All Levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort courses"
            className="ui-input w-full sm:w-auto min-w-[140px]"
          >
            <option value="newest">Newest First</option>
            <option value="popular">Most Enrolled</option>
            <option value="rating">Highest Rated</option>
            <option value="title">Alphabetical</option>
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="ui-btn-ghost px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {error ? (
        <ErrorBanner message={error} onRetry={loadCatalog} />
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <SkeletonBlock key={n} className="h-80" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={hasFilters ? 'No courses match your filters' : 'Course library is empty'}
          description={
            hasFilters
              ? 'Try clearing your search terms or adjusting category and difficulty filters.'
              : 'Published courses will appear here once instructors release them.'
          }
          action={
            hasFilters && (
              <button type="button" onClick={resetFilters} className="ui-btn-primary px-4 py-2 text-xs font-semibold">
                Clear All Filters
              </button>
            )
          }
        />
      ) : (
        <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course) => {
            const isSaved = savedIds.has(course._id);
            const isEnrolled = enrolledIds.has(course._id);
            const detailLink = insideWorkspace ? `/student/explore/${course._id}` : `/courses/${course._id}`;

            return (
              <StaggerItem key={course._id}>
                <TactileWrapper className="h-full">
                  <div className="ui-card ui-card-interactive overflow-hidden flex flex-col h-full group">
                <div className="relative">
                  <Link to={detailLink}>
                    <CourseArtwork
                      theme={course.artworkTheme}
                      thumbnailUrl={course.thumbnailUrl}
                      title={course.title}
                      category={course.category}
                      className="h-44"
                    />
                  </Link>
                  {user?.role === 'student' && (
                    <button
                      type="button"
                      onClick={(e) => handleToggleSave(e, course._id)}
                      aria-label={isSaved ? 'Remove from saved courses' : 'Save course'}
                      className={`absolute top-3 right-3 w-8 h-8 rounded-[10px] flex items-center justify-center backdrop-blur-sm border transition-colors ${
                        isSaved
                          ? 'bg-[var(--ui-accent)] text-white border-transparent'
                          : 'bg-white/90 text-[var(--ui-ink)] border-black/10 hover:bg-white'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                    </button>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                      <span className="text-[var(--ui-muted)]">{course.difficulty}</span>
                      <div className="flex items-center gap-2">
                        {isEnrolled && (
                          <span className="px-2 py-0.5 rounded-[6px] bg-[var(--ui-ok-soft)] text-[var(--ui-ok)] text-[10.5px]">
                            Enrolled
                          </span>
                        )}
                        {course.reviewCount > 0 && (
                          <span className="inline-flex items-center gap-1 font-mono-num text-[var(--ui-ink)]">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                            {course.averageRating}
                          </span>
                        )}
                      </div>
                    </div>

                    <Link to={detailLink}>
                      <h3 className="font-display text-lg font-bold text-[var(--ui-ink)] mt-1.5 group-hover:text-[var(--ui-accent)] transition-colors">
                        {course.title}
                      </h3>
                    </Link>
                    <p className="text-xs text-[var(--ui-muted)] mt-1.5 line-clamp-2 leading-relaxed">
                      {course.subtitle || course.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[var(--ui-line)] flex items-center justify-between text-[11px] text-[var(--ui-muted)]">
                    <span className="inline-flex items-center gap-2 font-medium truncate max-w-[160px]">
                      <span className="w-5 h-5 rounded-full bg-[var(--ui-accent-soft)] text-[var(--ui-accent-deep)] font-bold text-[10px] flex items-center justify-center shrink-0">
                        {(course.instructor?.name || 'U').charAt(0).toUpperCase()}
                      </span>
                      <span className="truncate">{course.instructor?.name || 'Upward Instructor'}</span>
                    </span>
                    <span className="inline-flex items-center gap-3 font-mono-num">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {course.estimatedDuration}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Layers className="w-3 h-3" />
                        {course.lessonCount || 0}
                      </span>
                    </span>
                  </div>
                </div>
                  </div>
                </TactileWrapper>
              </StaggerItem>
            );
          })}
        </StaggerGroup>
      )}
    </div>
  );
}

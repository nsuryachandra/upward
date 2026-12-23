import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Trash2, ArrowRight, FileText, BookOpen } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import CourseArtwork from '../../components/CourseArtwork';
import { PageHeader, EmptyState, ErrorBanner, SkeletonBlock, SegmentedControl } from '../../components/Primitives';
import { StaggerGroup, StaggerItem, TactileWrapper } from '../../components/MotionPrimitives';

export default function SavedItemsPage() {
  const { toast } = useToast();
  const [savedCourses, setSavedCourses] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [tab, setTab] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/saved');
      setSavedCourses(res.savedCourses || []);
      setBookmarks(res.bookmarks || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleUnsaveCourse = async (courseId) => {
    try {
      await api.post(`/saved/courses/${courseId}`);
      setSavedCourses((prev) => prev.filter((c) => c._id !== courseId));
      toast.success('Course removed from saved items.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleRemoveBookmark = async (bookmarkId) => {
    try {
      await api.delete(`/saved/bookmarks/${bookmarkId}`);
      setBookmarks((prev) => prev.filter((b) => b._id !== bookmarkId));
      toast.success('Bookmark removed.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Personal Toolkit"
        title="Saved Items"
        subtitle="Quickly revisit bookmarked lessons, downloadable resources, and wishlisted courses."
      />

      <SegmentedControl
        layoutId="saved-tabs"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'all', label: 'All Saved', count: savedCourses.length + bookmarks.length },
          { value: 'courses', label: 'Courses', count: savedCourses.length },
          { value: 'bookmarks', label: 'Lessons & Resources', count: bookmarks.length },
        ]}
      />

      {error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : loading ? (
        <SkeletonBlock className="h-56" />
      ) : savedCourses.length === 0 && bookmarks.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved items yet"
          description="Save courses from the catalog or bookmark lessons and resources inside your learning workspace."
          action={
            <Link to="/student/explore" className="ui-btn-primary px-4 py-2 text-xs font-semibold">
              Explore Courses
            </Link>
          }
        />
      ) : (
        <div className="space-y-7">
          {(tab === 'all' || tab === 'courses') && savedCourses.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display text-base font-bold text-[var(--ui-ink)]">
                Saved Courses ({savedCourses.length})
              </h2>
              <StaggerGroup className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {savedCourses.map((c) => (
                  <StaggerItem key={c._id}>
                    <TactileWrapper className="h-full">
                      <div className="ui-card ui-card-interactive overflow-hidden flex flex-col justify-between h-full group">
                    <CourseArtwork
                      theme={c.artworkTheme}
                      thumbnailUrl={c.thumbnailUrl}
                      title={c.title}
                      category={c.category}
                      className="h-32"
                    />
                    <div className="p-4 space-y-3">
                      <div>
                        <h3 className="font-display text-sm font-bold text-[var(--ui-ink)]">{c.title}</h3>
                        <p className="text-[11px] text-[var(--ui-muted)]">{c.instructor?.name}</p>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          to={`/student/explore/${c._id}`}
                          className="ui-btn-primary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1"
                        >
                          View Course <ArrowRight className="w-3 h-3" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleUnsaveCourse(c._id)}
                          className="text-[var(--ui-muted)] hover:text-[var(--ui-danger)] p-1.5"
                          title="Remove"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                      </div>
                    </TactileWrapper>
                  </StaggerItem>
                ))}
              </StaggerGroup>
            </section>
          )}

          {(tab === 'all' || tab === 'bookmarks') && bookmarks.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display text-base font-bold text-[var(--ui-ink)]">
                Bookmarked Lessons & Resources ({bookmarks.length})
              </h2>
              <div className="ui-card divide-y divide-[var(--ui-line)]">
                {bookmarks.map((b) => (
                  <div key={b._id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="ui-clay w-9 h-9 flex items-center justify-center text-[var(--ui-accent)] shrink-0">
                        {b.itemType === 'resource' ? (
                          <FileText className="w-4 h-4" />
                        ) : (
                          <BookOpen className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[var(--ui-ink)] truncate">{b.title}</p>
                        <p className="text-[11px] text-[var(--ui-muted)] truncate">
                          {b.course?.title} {b.subtitle ? `· ${b.subtitle}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {b.course?._id && b.lesson?._id && (
                        <Link
                          to={`/student/learn/${b.course._id}/${b.lesson._id}`}
                          className="ui-btn-ghost px-3 py-1.5 text-xs font-semibold"
                        >
                          Open Lesson
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveBookmark(b._id)}
                        className="text-[var(--ui-muted)] hover:text-[var(--ui-danger)] p-1.5"
                        title="Remove bookmark"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

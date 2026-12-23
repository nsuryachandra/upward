import { useEffect, useState, useCallback } from 'react';
import { BookOpen, Search, Archive, RotateCcw } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import {
  PageHeader,
  StatusPill,
  EmptyState,
  ErrorBanner,
  SkeletonBlock,
} from '../../components/Primitives';

export default function AdminCoursesPage() {
  const { toast } = useToast();
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (category !== 'All') params.set('category', category);
      if (status !== 'all') params.set('status', status);

      const [cRes, catRes] = await Promise.all([
        api.get(`/admin/courses?${params.toString()}`),
        api.get('/admin/categories'),
      ]);
      setCourses(cRes.courses || []);
      setCategories(catRes.categories || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, category, status]);

  useEffect(() => {
    const t = setTimeout(() => load(), 180);
    return () => clearTimeout(t);
  }, [load]);

  const handleStatusChange = async (courseId, nextStatus) => {
    try {
      const res = await api.patch(`/admin/courses/${courseId}/status`, { status: nextStatus });
      toast.success(res.message);
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Catalog Review"
        title="Platform Courses"
        subtitle="Inspect courses across instructors and archive inappropriate or outdated content."
      />

      <div className="ui-card p-3.5 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--ui-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search courses..."
            className="ui-input pl-9"
          />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="ui-input sm:w-48 shrink-0">
          <option value="All">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="ui-input sm:w-40 shrink-0">
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : loading ? (
        <SkeletonBlock className="h-64" />
      ) : courses.length === 0 ? (
        <EmptyState icon={BookOpen} title="No courses found" description="Try adjusting your search filters." />
      ) : (
        <div className="ui-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[var(--ui-surface-subtle)] border-b border-[var(--ui-line)] text-[var(--ui-muted)]">
                  <th className="p-4 font-semibold">Course</th>
                  <th className="p-4 font-semibold">Instructor</th>
                  <th className="p-4 font-semibold">Category</th>
                  <th className="p-4 font-semibold">Status</th>
                  <th className="p-4 font-semibold font-mono-num">Enrollments</th>
                  <th className="p-4 font-semibold text-right">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ui-line)]">
                {courses.map((c) => (
                  <tr key={c._id}>
                    <td className="p-4 font-bold text-[var(--ui-ink)]">{c.title}</td>
                    <td className="p-4 text-[var(--ui-ink-soft)]">{c.instructor?.name}</td>
                    <td className="p-4">{c.category}</td>
                    <td className="p-4"><StatusPill status={c.status} /></td>
                    <td className="p-4 font-mono-num">{c.enrollmentCount || 0}</td>
                    <td className="p-4 text-right">
                      {c.status !== 'archived' ? (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(c._id, 'archived')}
                          className="ui-btn-ghost px-3 py-1.5 text-xs font-semibold text-[var(--ui-danger)] inline-flex items-center gap-1"
                        >
                          <Archive className="w-3.5 h-3.5" />
                          Archive
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(c._id, 'published')}
                          className="ui-btn-ghost px-3 py-1.5 text-xs font-semibold text-[var(--ui-ok)] inline-flex items-center gap-1"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Restore
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

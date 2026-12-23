import { useEffect, useState } from 'react';
import { FolderKanban, Plus, Trash2, Edit3 } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import {
  PageHeader,
  StatusPill,
  EmptyState,
  ErrorBanner,
  SkeletonBlock,
} from '../../components/Primitives';

export default function AdminCategoriesPage() {
  const { toast } = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [editing, setEditing] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/categories');
      setCategories(res.categories || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/admin/categories/${editing._id}`, { name, description });
        toast.success('Category updated.');
        setEditing(null);
      } else {
        await api.post('/admin/categories', { name, description });
        toast.success('Category created.');
      }
      setName('');
      setDescription('');
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleToggleActive = async (cat) => {
    try {
      await api.put(`/admin/categories/${cat._id}`, { isActive: !cat.isActive });
      toast.success('Category status updated.');
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/admin/categories/${id}`);
      toast.success('Category deleted.');
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <PageHeader
        kicker="Catalog Taxonomy"
        title="Course Categories"
        subtitle="Manage the official course categories available in the Course Studio and Discovery Library."
      />

      <form onSubmit={handleSave} className="ui-card p-5 flex flex-col sm:flex-row gap-3 items-end">
        <div className="flex-1 w-full">
          <label className="block text-xs font-semibold mb-1.5">
            {editing ? 'Rename Category' : 'New Category Name'}
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Cloud & DevOps"
            className="ui-input"
          />
        </div>
        <div className="flex-1 w-full">
          <label className="block text-xs font-semibold mb-1.5">Description</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short summary..."
            className="ui-input"
          />
        </div>
        <div className="flex gap-2 shrink-0">
          <button type="submit" className="ui-btn-primary px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5">
            <Plus className="w-4 h-4" />
            {editing ? 'Update' : 'Add'}
          </button>
          {editing && (
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setName('');
                setDescription('');
              }}
              className="ui-btn-ghost px-3 py-2.5 text-xs font-semibold"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : loading ? (
        <SkeletonBlock className="h-56" />
      ) : categories.length === 0 ? (
        <EmptyState icon={FolderKanban} title="No categories configured" description="Add your first course category above." />
      ) : (
        <div className="ui-card divide-y divide-[var(--ui-line)]">
          {categories.map((cat) => (
            <div key={cat._id} className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-sm font-bold text-[var(--ui-ink)]">{cat.name}</h3>
                  <StatusPill status={cat.isActive ? 'published' : 'inactive'} />
                </div>
                {cat.description && (
                  <p className="text-xs text-[var(--ui-muted)] mt-0.5">{cat.description}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleActive(cat)}
                  className="ui-btn-ghost px-3 py-1.5 text-xs font-semibold"
                >
                  {cat.isActive ? 'Deactivate' : 'Activate'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(cat);
                    setName(cat.name);
                    setDescription(cat.description || '');
                  }}
                  className="ui-clay w-8 h-8 flex items-center justify-center text-[var(--ui-muted)] hover:text-[var(--ui-accent)]"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cat._id)}
                  className="ui-clay w-8 h-8 flex items-center justify-center text-[var(--ui-muted)] hover:text-[var(--ui-danger)]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

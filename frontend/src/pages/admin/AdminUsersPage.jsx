import { useEffect, useState, useCallback } from 'react';
import { Users, UserPlus, Search } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import {
  PageHeader,
  StatusPill,
  EmptyState,
  ErrorBanner,
  SkeletonBlock,
} from '../../components/Primitives';

export default function AdminUsersPage() {
  const { toast } = useToast();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    role: 'instructor',
    headline: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (roleFilter !== 'all') params.set('role', roleFilter);
      if (statusFilter !== 'all') params.set('status', statusFilter);
      const res = await api.get(`/admin/users?${params.toString()}`);
      setUsers(res.users || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, statusFilter]);

  useEffect(() => {
    const t = setTimeout(() => load(), 180);
    return () => clearTimeout(t);
  }, [load]);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/admin/users', newUser);
      toast.success(res.message);
      setShowCreate(false);
      setNewUser({ name: '', email: '', password: '', role: 'instructor', headline: '' });
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleUpdateUser = async (userId, updates) => {
    try {
      const res = await api.patch(`/admin/users/${userId}`, updates);
      toast.success(res.message);
      await load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="User Governance"
        title="Platform Users"
        subtitle="Create authorized instructor accounts, manage roles, and activate or deactivate accounts."
        rightSlot={
          <button
            type="button"
            onClick={() => setShowCreate(!showCreate)}
            className="ui-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <UserPlus className="w-4 h-4" />
            Create User Account
          </button>
        }
      />

      {showCreate && (
        <form onSubmit={handleCreateUser} className="ui-card p-6 space-y-4">
          <h2 className="font-display text-base font-bold">Create Authorized Account</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Full Name</label>
              <input
                type="text"
                required
                value={newUser.name}
                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                className="ui-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Email Address</label>
              <input
                type="email"
                required
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                className="ui-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Initial Password (min 8 chars)</label>
              <input
                type="password"
                required
                minLength={8}
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                className="ui-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Role</label>
              <select
                value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                className="ui-input"
              >
                <option value="instructor">Instructor</option>
                <option value="student">Student</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1.5">Headline (Optional)</label>
              <input
                type="text"
                value={newUser.headline}
                onChange={(e) => setNewUser({ ...newUser, headline: e.target.value })}
                placeholder="e.g. Backend Engineering Instructor"
                className="ui-input"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="ui-btn-primary px-5 py-2 text-xs font-semibold">
              Create Account
            </button>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="ui-btn-ghost px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="ui-card p-3.5 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--ui-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search users by name or email..."
            className="ui-input pl-9"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="ui-input sm:w-40 shrink-0"
        >
          <option value="all">All Roles</option>
          <option value="student">Student</option>
          <option value="instructor">Instructor</option>
          <option value="admin">Admin</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="ui-input sm:w-40 shrink-0"
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Deactivated</option>
        </select>
      </div>

      {error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : loading ? (
        <SkeletonBlock className="h-64" />
      ) : users.length === 0 ? (
        <EmptyState icon={Users} title="No matching users" description="Adjust your search or role filters." />
      ) : (
        <div className="ui-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[var(--ui-surface-subtle)] border-b border-[var(--ui-line)] text-[var(--ui-muted)]">
                  <th className="p-4 font-semibold">User</th>
                  <th className="p-4 font-semibold">Role</th>
                  <th className="p-4 font-semibold">Status</th>
                  <th className="p-4 font-semibold">Joined</th>
                  <th className="p-4 font-semibold text-right">Account Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ui-line)]">
                {users.map((u) => (
                  <tr key={u._id}>
                    <td className="p-4">
                      <p className="font-bold text-[var(--ui-ink)]">{u.name}</p>
                      <p className="text-[11px] text-[var(--ui-muted)]">{u.email}</p>
                    </td>
                    <td className="p-4">
                      <select
                        value={u.role}
                        onChange={(e) => handleUpdateUser(u._id, { role: e.target.value })}
                        className="ui-input py-1 px-2 text-xs w-auto"
                      >
                        <option value="student">Student</option>
                        <option value="instructor">Instructor</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="p-4">
                      <StatusPill status={u.isActive ? 'published' : 'inactive'} />
                    </td>
                    <td className="p-4 font-mono-num text-[var(--ui-muted)]">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleUpdateUser(u._id, { isActive: !u.isActive })}
                        className={`px-3 py-1.5 rounded-[9px] text-xs font-semibold ${
                          u.isActive
                            ? 'text-[var(--ui-danger)] hover:bg-[var(--ui-danger-soft)]'
                            : 'text-[var(--ui-ok)] hover:bg-[var(--ui-ok-soft)]'
                        }`}
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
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

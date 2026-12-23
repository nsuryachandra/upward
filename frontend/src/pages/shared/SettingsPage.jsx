import { useState, useRef } from 'react';
import { Camera, Lock, UserCheck, Target } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { PageHeader, ClayIconWell } from '../../components/Primitives';

const TIMEZONES = [
  'Asia/Kolkata',
  'UTC',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Asia/Singapore',
];

export default function SettingsPage() {
  const { user, updateUserState, refreshUser } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef(null);

  const [profile, setProfile] = useState({
    name: user?.name || '',
    headline: user?.headline || '',
    bio: user?.bio || '',
    interests: (user?.interests || []).join(', '),
    dailyGoal: user?.dailyGoal || 2,
    timezone: user?.timezone || 'Asia/Kolkata',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const payload = {
        name: profile.name,
        headline: profile.headline,
        bio: profile.bio,
        interests: profile.interests
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        dailyGoal: Number(profile.dailyGoal),
        timezone: profile.timezone,
      };
      const res = await api.put('/users/profile', payload);
      updateUserState(res.user);
      toast.success('Profile settings saved.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.upload('/files/avatar', fd);
      updateUserState({ avatarUrl: res.avatarUrl });
      await refreshUser();
      toast.success('Profile picture updated.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmNewPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await api.put('/users/password', passwords);
      toast.success('Password updated successfully.');
      setPasswords({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      <PageHeader
        kicker="Account & Preferences"
        title="Profile & Settings"
        subtitle="Manage your personal information, learning goals, and account security."
      />

      <div className="space-y-6">
        {/* Avatar & Role Identity */}
        <section className="ui-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="w-16 h-16 rounded-[16px] object-cover border border-[var(--ui-line)]"
              />
            ) : (
              <div className="w-16 h-16 rounded-[16px] bg-[var(--ui-accent)] text-white font-display text-2xl font-bold flex items-center justify-center">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--ui-ink)]">{user?.name}</h2>
              <p className="text-xs text-[var(--ui-muted)]">{user?.email}</p>
              <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-[7px] bg-[var(--ui-accent-soft)] text-[var(--ui-accent-deep)] text-[10.5px] font-bold uppercase tracking-wider">
                {user?.role}
              </span>
            </div>
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAvatarUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploadingAvatar}
              onClick={() => fileInputRef.current?.click()}
              className="ui-btn-ghost px-4 py-2 text-xs font-semibold inline-flex items-center gap-2"
            >
              <Camera className="w-4 h-4" />
              {uploadingAvatar ? 'Uploading...' : 'Upload Photo'}
            </button>
          </div>
        </section>

        {/* Profile Form */}
        <form onSubmit={handleSaveProfile} className="ui-card p-6 space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-[var(--ui-line)]">
            <ClayIconWell icon={UserCheck} tone="accent" />
            <div>
              <p className="ui-kicker">Personal Details</p>
              <h2 className="font-display text-base font-bold text-[var(--ui-ink)]">
                Profile Information
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Full Name</label>
              <input
                type="text"
                required
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="ui-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Headline</label>
              <input
                type="text"
                value={profile.headline}
                onChange={(e) => setProfile({ ...profile, headline: e.target.value })}
                placeholder="e.g. Computer Science Student"
                className="ui-input"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Bio</label>
            <textarea
              rows={3}
              value={profile.bio}
              onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
              placeholder="Tell learners or instructors a bit about your focus..."
              className="ui-input"
            />
          </div>

          {user?.role === 'student' && (
            <div className="pt-4 border-t border-[var(--ui-line)] space-y-4">
              <div className="flex items-center gap-2.5">
                <Target className="w-4 h-4 text-[var(--ui-accent)]" />
                <h3 className="font-display text-sm font-bold text-[var(--ui-ink)]">
                  Study Goals & Interests
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Daily Lesson Goal
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={profile.dailyGoal}
                    onChange={(e) => setProfile({ ...profile, dailyGoal: e.target.value })}
                    className="ui-input font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Timezone</label>
                  <select
                    value={profile.timezone}
                    onChange={(e) => setProfile({ ...profile, timezone: e.target.value })}
                    className="ui-input"
                  >
                    {TIMEZONES.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Topic Interests (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={profile.interests}
                    onChange={(e) => setProfile({ ...profile, interests: e.target.value })}
                    placeholder="Backend Engineering, Databases"
                    className="ui-input"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="ui-btn-primary px-5 py-2.5 text-xs font-semibold"
            >
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>

        {/* Change Password */}
        <form onSubmit={handleChangePassword} className="ui-card p-6 space-y-4">
          <div className="flex items-center gap-3 pb-4 border-b border-[var(--ui-line)]">
            <ClayIconWell icon={Lock} />
            <div>
              <p className="ui-kicker">Security</p>
              <h2 className="font-display text-base font-bold text-[var(--ui-ink)]">
                Change Password
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Current Password</label>
              <input
                type="password"
                required
                value={passwords.currentPassword}
                onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                className="ui-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={passwords.newPassword}
                onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                className="ui-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">Confirm New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={passwords.confirmNewPassword}
                onChange={(e) =>
                  setPasswords({ ...passwords, confirmNewPassword: e.target.value })
                }
                className="ui-input"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingPassword}
              className="ui-btn-ink px-5 py-2.5 text-xs font-semibold"
            >
              {savingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

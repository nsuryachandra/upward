import { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Compass,
  BookOpen,
  FlaskConical,
  ClipboardCheck,
  TrendingUp,
  Award,
  FileBadge2,
  MessageSquare,
  StickyNote,
  Bookmark,
  CalendarDays,
  Settings,
  Users,
  FolderKanban,
  BarChart3,
  Megaphone,
  ShieldCheck,
  Activity,
  Bell,
  Search,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Layers,
  Inbox,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import BrandLogo from '../components/BrandLogo';
import { ARCHITECTURAL_EASE, TACTILE_SPRING } from '../components/MotionPrimitives';

const NAV_BY_ROLE = {
  student: [
    {
      group: 'Learn',
      items: [
        { to: '/student', label: 'Overview', icon: LayoutDashboard, end: true },
        { to: '/student/explore', label: 'Explore', icon: Compass },
        { to: '/student/my-learning', label: 'My Learning', icon: BookOpen },
        { to: '/student/practice', label: 'Practice Lab', icon: FlaskConical },
        { to: '/student/assessments', label: 'Assessments', icon: ClipboardCheck },
      ],
    },
    {
      group: 'Growth',
      items: [
        { to: '/student/progress', label: 'My Progress', icon: TrendingUp },
        { to: '/student/achievements', label: 'Achievements', icon: Award },
        { to: '/student/certificates', label: 'Certificates', icon: FileBadge2 },
      ],
    },
    {
      group: 'Toolkit',
      items: [
        { to: '/student/discussions', label: 'Discussions', icon: MessageSquare },
        { to: '/student/notes', label: 'My Notes', icon: StickyNote },
        { to: '/student/saved', label: 'Saved Items', icon: Bookmark },
        { to: '/student/planner', label: 'Planner', icon: CalendarDays },
        { to: '/student/settings', label: 'Settings', icon: Settings },
      ],
    },
  ],
  instructor: [
    {
      group: 'Studio',
      items: [
        { to: '/instructor', label: 'Overview', icon: LayoutDashboard, end: true },
        { to: '/instructor/courses', label: 'Course Studio', icon: Layers },
        { to: '/instructor/learners', label: 'Learners', icon: Users },
        { to: '/instructor/practice', label: 'Practice Lab', icon: FlaskConical },
        { to: '/instructor/assessments', label: 'Assessments', icon: ClipboardCheck },
        { to: '/instructor/submissions', label: 'Submissions', icon: Inbox },
      ],
    },
    {
      group: 'Engagement',
      items: [
        { to: '/instructor/analytics', label: 'Analytics', icon: BarChart3 },
        { to: '/instructor/discussions', label: 'Discussions', icon: MessageSquare },
        { to: '/instructor/announcements', label: 'Announcements', icon: Megaphone },
        { to: '/instructor/settings', label: 'Settings', icon: Settings },
      ],
    },
  ],
  admin: [
    {
      group: 'Platform',
      items: [
        { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
        { to: '/admin/users', label: 'Users', icon: Users },
        { to: '/admin/courses', label: 'Courses', icon: BookOpen },
        { to: '/admin/categories', label: 'Categories', icon: FolderKanban },
      ],
    },
    {
      group: 'Governance',
      items: [
        { to: '/admin/moderation', label: 'Moderation', icon: ShieldCheck },
        { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
        { to: '/admin/announcements', label: 'Announcements', icon: Megaphone },
        { to: '/admin/activity', label: 'Activity', icon: Activity },
        { to: '/admin/settings', label: 'Settings', icon: Settings },
      ],
    },
  ],
};

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hoveredNav, setHoveredNav] = useState(null);

  // Notifications dropdown
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const notifRef = useRef(null);

  // Global search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef(null);

  const navGroups = NAV_BY_ROLE[user?.role] || [];
  const notificationsRoute =
    user?.role === 'instructor'
      ? '/instructor/notifications'
      : user?.role === 'admin'
        ? '/admin/announcements'
        : '/student/notifications';

  const fetchNotifications = async () => {
    try {
      const data = await api.get('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // ignore transient fetch errors
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await api.get(`/users/search?q=${encodeURIComponent(trimmed)}`);
        setSearchResults(res);
        setSearchOpen(true);
      } catch {
        setSearchResults(null);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const renderNavContent = (isMobile = false) => {
    const isCollapsed = !isMobile && collapsed;
    const homeRoute =
      user?.role === 'admin' ? '/admin' : user?.role === 'instructor' ? '/instructor' : '/student';

    return (
      <div className="flex flex-col h-full">
        <div
          className={`group/header h-[64px] flex items-center border-b border-[var(--ui-line)] shrink-0 ${
            isCollapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          {isCollapsed ? (
            <div className="group/logo relative w-10 h-10 flex items-center justify-center">
              <Link
                to={homeRoute}
                aria-label="Upward Home"
                className="flex items-center justify-center transition-opacity duration-150 group-hover/logo:opacity-0 group-focus-within/logo:opacity-0"
              >
                <BrandLogo collapsed={true} size="sm" showTagline={false} />
              </Link>
              <button
                type="button"
                onClick={() => setCollapsed(false)}
                aria-label="Expand sidebar"
                title="Expand sidebar"
                className="absolute inset-0 flex items-center justify-center rounded-[10px] ui-clay text-[var(--ui-ink)] opacity-0 pointer-events-none group-hover/logo:opacity-100 group-hover/logo:pointer-events-auto group-focus-within/logo:opacity-100 group-focus-within/logo:pointer-events-auto transition-opacity duration-150"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              <Link
                to={homeRoute}
                onClick={() => isMobile && setMobileOpen(false)}
              >
                <BrandLogo collapsed={false} size="sm" showTagline={false} />
              </Link>
              {!isMobile && (
                <button
                  type="button"
                  onClick={() => setCollapsed(true)}
                  aria-label="Collapse sidebar"
                  title="Collapse sidebar"
                  className="text-[var(--ui-muted)] hover:text-[var(--ui-ink)] p-1.5 rounded-[8px] hover:bg-black/5 transition-colors"
                >
                  <PanelLeftClose className="w-4 h-4" />
                </button>
              )}
              {isMobile && (
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="text-[var(--ui-muted)] hover:text-[var(--ui-ink)] p-1.5"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {navGroups.map((grp) => (
            <div key={grp.group}>
              {!isCollapsed && (
                <p className="ui-kicker px-2.5 mb-2">{grp.group}</p>
              )}
              <div
                className="space-y-0.5"
                onMouseLeave={() => setHoveredNav(null)}
              >
                {grp.items.map((item) => {
                  const Icon = item.icon;
                  const hoverKey = `${isMobile ? 'm' : 'd'}-${item.to}`;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onMouseEnter={() => setHoveredNav(hoverKey)}
                      onClick={() => isMobile && setMobileOpen(false)}
                      title={isCollapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        `group/nav relative flex items-center py-2 rounded-[11px] text-[13px] font-semibold transition-colors ${
                          isCollapsed ? 'justify-center px-0' : 'gap-2.5 px-2.5'
                        } ${
                          isActive
                            ? 'text-[var(--ui-accent-deep)]'
                            : 'text-[var(--ui-ink-soft)] hover:text-[var(--ui-ink)]'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {!isActive && hoveredNav === hoverKey && (
                            <motion.span
                              layoutId={isMobile ? 'sidebar-hover-mobile' : 'sidebar-hover-desktop'}
                              transition={TACTILE_SPRING}
                              className="absolute inset-0 bg-black/[0.04] rounded-[11px]"
                            />
                          )}
                          {isActive && (
                            <motion.span
                              layoutId={isMobile ? 'sidebar-pill-mobile' : 'sidebar-pill-desktop'}
                              transition={TACTILE_SPRING}
                              className="absolute inset-0 bg-[var(--ui-accent-soft)] rounded-[11px] flex items-center"
                            >
                              {!isCollapsed && (
                                <span className="w-[3px] h-4 rounded-r-full bg-[var(--ui-accent)]" />
                              )}
                            </motion.span>
                          )}
                          <Icon
                            className="w-4 h-4 shrink-0 relative z-10 transition-transform duration-200 group-hover/nav:scale-110"
                            strokeWidth={1.85}
                          />
                          {!isCollapsed && (
                            <span className="truncate relative z-10">{item.label}</span>
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-[var(--ui-line)] shrink-0">
          <button
            type="button"
            onClick={handleLogout}
            title={isCollapsed ? 'Sign Out' : undefined}
            className={`w-full flex items-center py-2 rounded-[11px] text-[13px] font-semibold text-[var(--ui-muted)] hover:text-[var(--ui-danger)] hover:bg-[var(--ui-danger-soft)] transition-colors ${
              isCollapsed ? 'justify-center px-0' : 'gap-2.5 px-2.5'
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!isCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex">
      {/* Desktop Sidebar with smooth spring width transition */}
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 72 : 236 }}
        transition={TACTILE_SPRING}
        className="hidden lg:flex flex-col sticky top-0 h-screen bg-white/90 backdrop-blur-xl border-r border-[var(--ui-line)] shrink-0 overflow-hidden"
      >
        {renderNavContent(false)}
      </motion.aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-[256px] h-full bg-white border-r border-[var(--ui-line)]"
            >
              {renderNavContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-30 h-[64px] px-4 sm:px-7 bg-white/75 backdrop-blur-xl border-b border-[var(--ui-line)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden ui-clay w-9 h-9 flex items-center justify-center text-[var(--ui-ink)]"
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Role-scoped Global Search */}
            <div ref={searchRef} className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--ui-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => searchResults && setSearchOpen(true)}
                placeholder={
                  user?.role === 'admin'
                    ? 'Search courses or users...'
                    : user?.role === 'instructor'
                      ? 'Search your courses or discussions...'
                      : 'Search courses, notes, discussions...'
                }
                className="w-full bg-white border border-[var(--ui-line-strong)] rounded-[11px] pl-9 pr-3 py-1.5 text-xs text-[var(--ui-ink)] placeholder:text-[var(--ui-faint)] focus:outline-none focus:border-[var(--ui-accent)]"
              />

              <AnimatePresence>
                {searchOpen && searchResults && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.98 }}
                    transition={TACTILE_SPRING}
                    className="absolute left-0 right-0 mt-2 ui-card p-3 z-50 max-h-80 overflow-y-auto space-y-3"
                  >
                  {searchResults.courses?.length === 0 &&
                  searchResults.notes?.length === 0 &&
                  searchResults.discussions?.length === 0 &&
                  searchResults.users?.length === 0 ? (
                    <p className="text-xs text-[var(--ui-muted)] text-center py-3">
                      No matching items found.
                    </p>
                  ) : (
                    <>
                      {searchResults.courses?.length > 0 && (
                        <div>
                          <p className="ui-kicker px-2 mb-1">Courses</p>
                          {searchResults.courses.map((c) => (
                            <Link
                              key={c._id}
                              to={
                                user?.role === 'instructor'
                                  ? `/instructor/courses/${c._id}/edit`
                                  : user?.role === 'admin'
                                    ? '/admin/courses'
                                    : `/courses/${c._id}`
                              }
                              onClick={() => setSearchOpen(false)}
                              className="block px-2.5 py-1.5 rounded-[8px] text-xs font-medium hover:bg-black/5 text-[var(--ui-ink)]"
                            >
                              {c.title}{' '}
                              <span className="text-[var(--ui-muted)]">· {c.category}</span>
                            </Link>
                          ))}
                        </div>
                      )}
                      {searchResults.notes?.length > 0 && (
                        <div>
                          <p className="ui-kicker px-2 mb-1">My Notes</p>
                          {searchResults.notes.map((n) => (
                            <Link
                              key={n._id}
                              to="/student/notes"
                              onClick={() => setSearchOpen(false)}
                              className="block px-2.5 py-1.5 rounded-[8px] text-xs font-medium hover:bg-black/5 text-[var(--ui-ink)]"
                            >
                              {n.title}
                            </Link>
                          ))}
                        </div>
                      )}
                      {searchResults.discussions?.length > 0 && (
                        <div>
                          <p className="ui-kicker px-2 mb-1">Discussions</p>
                          {searchResults.discussions.map((d) => (
                            <Link
                              key={d._id}
                              to={
                                user?.role === 'instructor'
                                  ? '/instructor/discussions'
                                  : '/student/discussions'
                              }
                              onClick={() => setSearchOpen(false)}
                              className="block px-2.5 py-1.5 rounded-[8px] text-xs font-medium hover:bg-black/5 text-[var(--ui-ink)]"
                            >
                              {d.title}
                            </Link>
                          ))}
                        </div>
                      )}
                      {searchResults.users?.length > 0 && (
                        <div>
                          <p className="ui-kicker px-2 mb-1">Users</p>
                          {searchResults.users.map((u) => (
                            <Link
                              key={u._id}
                              to="/admin/users"
                              onClick={() => setSearchOpen(false)}
                              className="block px-2.5 py-1.5 rounded-[8px] text-xs font-medium hover:bg-black/5 text-[var(--ui-ink)]"
                            >
                              {u.name} <span className="text-[var(--ui-muted)]">({u.role})</span>
                            </Link>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Right Controls: Notifications & Profile */}
          <div className="flex items-center gap-3">
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen(!notifOpen)}
                aria-label="Notifications"
                className="ui-clay w-9 h-9 flex items-center justify-center relative text-[var(--ui-ink)]"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--ui-accent)] text-white text-[10px] font-mono-num font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.98 }}
                    transition={TACTILE_SPRING}
                    className="absolute right-0 mt-2 w-80 sm:w-96 ui-card p-4 z-50"
                  >
                  <div className="flex items-center justify-between pb-2.5 border-b border-[var(--ui-line)]">
                    <span className="font-display text-sm font-bold">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="text-[11px] font-semibold text-[var(--ui-accent)] hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[var(--ui-line)]">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-[var(--ui-muted)] py-6 text-center">
                        You&apos;re all caught up.
                      </p>
                    ) : (
                      notifications.slice(0, 6).map((n) => (
                        <Link
                          key={n._id}
                          to={n.link || notificationsRoute}
                          onClick={() => setNotifOpen(false)}
                          className={`block py-2.5 px-1.5 rounded-[8px] hover:bg-black/[0.03] ${
                            !n.isRead ? 'bg-[var(--ui-accent-soft)]/40' : ''
                          }`}
                        >
                          <p className="text-xs font-semibold text-[var(--ui-ink)]">{n.title}</p>
                          <p className="text-[11px] text-[var(--ui-muted)] mt-0.5 line-clamp-2">
                            {n.message}
                          </p>
                        </Link>
                      ))
                    )}
                  </div>
                  <Link
                    to={notificationsRoute}
                    onClick={() => setNotifOpen(false)}
                    className="block text-center text-xs font-semibold text-[var(--ui-accent)] pt-2.5 mt-1 border-t border-[var(--ui-line)] hover:underline"
                  >
                    View all notifications
                  </Link>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <Link
              to={`/${user?.role}/settings`}
              className="flex items-center gap-2.5 pl-1 pr-2.5 py-1 rounded-[12px] hover:bg-black/[0.04] transition-colors"
            >
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="w-8 h-8 rounded-[10px] object-cover border border-[var(--ui-line)]"
                />
              ) : (
                <div className="w-8 h-8 rounded-[10px] bg-gradient-to-br from-[#2563EB] to-[#0B0F19] text-white text-xs font-bold flex items-center justify-center shadow-xs">
                  {user?.name?.charAt(0).toUpperCase() || 'U'}
                </div>
              )}
              <div className="hidden sm:block text-left leading-tight">
                <p className="text-xs font-semibold text-[var(--ui-ink)] max-w-[130px] truncate">
                  {user?.name}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-muted)]">
                  {user?.role}
                </p>
              </div>
            </Link>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 sm:px-7 py-6 sm:py-8 max-w-[1440px] w-full mx-auto">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10, scale: 0.996 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.24, ease: ARCHITECTURAL_EASE }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
}

import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import BrandLogo from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { ARCHITECTURAL_EASE, TACTILE_SPRING, TopScrollProgress } from '../components/MotionPrimitives';

export default function PublicLayout() {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const dashboardHref =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'instructor'
        ? '/instructor'
        : '/student';

  return (
    <div className="min-h-screen flex flex-col">
      <TopScrollProgress />
      <header className="sticky top-0 z-40 px-4 sm:px-6 pt-3">
        <div className="max-w-[1360px] mx-auto ui-glass rounded-[18px] h-[60px] px-4 sm:px-6 flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0">
            <BrandLogo size="sm" />
          </Link>

          <nav className="hidden md:flex items-center gap-1 ui-inset p-1 rounded-[12px]">
            {[
              { to: '/', label: 'Overview', end: true },
              { to: '/courses', label: 'Course Library', end: false },
            ].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative px-3.5 py-1.5 rounded-[9px] text-xs font-semibold transition-colors ${
                    isActive ? 'text-[var(--ui-ink)]' : 'text-[var(--ui-muted)] hover:text-[var(--ui-ink)]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="public-nav-pill"
                        transition={TACTILE_SPRING}
                        className="absolute inset-0 bg-white rounded-[9px] shadow-xs border border-black/5"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            {user ? (
              <Link
                to={dashboardHref}
                className="ui-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                Open Workspace
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="ui-btn-ghost px-4 py-2 text-xs font-semibold">
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="ui-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  Get Started
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation menu"
            className="md:hidden ui-clay w-9 h-9 flex items-center justify-center text-[var(--ui-ink)]"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: ARCHITECTURAL_EASE }}
              className="md:hidden max-w-[1360px] mx-auto mt-2 ui-card p-4 space-y-2"
            >
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 rounded-[10px] text-sm font-semibold text-[var(--ui-ink)] hover:bg-black/5"
              >
                Overview
              </Link>
              <Link
                to="/courses"
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 rounded-[10px] text-sm font-semibold text-[var(--ui-ink)] hover:bg-black/5"
              >
                Course Library
              </Link>
              <div className="pt-2 border-t border-[var(--ui-line)] flex gap-2">
                {user ? (
                  <Link
                    to={dashboardHref}
                    onClick={() => setMobileOpen(false)}
                    className="ui-btn-primary w-full py-2.5 text-xs font-semibold text-center"
                  >
                    Open Workspace
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="ui-btn-ghost flex-1 py-2.5 text-xs font-semibold text-center"
                    >
                      Sign In
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className="ui-btn-primary flex-1 py-2.5 text-xs font-semibold text-center"
                    >
                      Get Started
                    </Link>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: ARCHITECTURAL_EASE }}
        >
          <Outlet />
        </motion.div>
      </main>

      <footer className="border-t border-[var(--ui-line)] mt-16 bg-white/60">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <BrandLogo size="sm" />
            <p className="text-xs text-[var(--ui-muted)] mt-2.5 max-w-md">
              Structured courses, sequential mastery, hands-on practice labs, and verifiable completion certificates.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-semibold text-[var(--ui-muted)]">
            {location.pathname === '/' && (
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('upward:replay-intro'))}
                className="hover:text-[var(--ui-ink)] transition-colors cursor-pointer"
              >
                Replay Intro
              </button>
            )}
            <Link to="/courses" className="hover:text-[var(--ui-ink)]">
              Published Courses
            </Link>
            <Link to="/login" className="hover:text-[var(--ui-ink)]">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-[var(--ui-ink)]">
              Create Student Account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

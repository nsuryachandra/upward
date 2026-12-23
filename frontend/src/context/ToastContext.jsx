import { createContext, useContext, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X, Award } from 'lucide-react';
import { Link } from 'react-router-dom';
import BadgeArtwork from '../components/BadgeArtwork';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [badgeQueue, setBadgeQueue] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'info', duration = 4000) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
    },
    [removeToast]
  );

  const celebrateBadges = useCallback((badges = []) => {
    if (Array.isArray(badges) && badges.length > 0) {
      setBadgeQueue((prev) => [...prev, ...badges]);
    }
  }, []);

  const currentBadge = badgeQueue[0] || null;
  const dismissBadge = () => setBadgeQueue((prev) => prev.slice(1));

  return (
    <ToastContext.Provider
      value={{
        toast: {
          success: (msg) => showToast(msg, 'success'),
          error: (msg) => showToast(msg, 'error', 5500),
          info: (msg) => showToast(msg, 'info'),
        },
        celebrateBadges,
      }}
    >
      {children}

      {/* Toast stack */}
      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        <AnimatePresence>
          {toasts.map((t) => {
            const Icon =
              t.type === 'success' ? CheckCircle2 : t.type === 'error' ? AlertCircle : Info;
            const toneClass =
              t.type === 'success'
                ? 'text-[var(--ui-ok)] bg-[var(--ui-ok-soft)]'
                : t.type === 'error'
                  ? 'text-[var(--ui-danger)] bg-[var(--ui-danger-soft)]'
                  : 'text-[var(--ui-accent)] bg-[var(--ui-accent-soft)]';

            return (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 14, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.97 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-auto ui-glass rounded-[14px] p-3.5 flex items-start gap-3"
              >
                <div className={`w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0 ${toneClass}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <p className="text-[13px] font-medium text-[var(--ui-ink)] leading-snug flex-1 pt-0.5">
                  {t.message}
                </p>
                <button
                  type="button"
                  onClick={() => removeToast(t.id)}
                  aria-label="Dismiss notification"
                  className="text-[var(--ui-muted)] hover:text-[var(--ui-ink)] p-0.5"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Achievement Unlock Celebration Modal */}
      <AnimatePresence>
        {currentBadge && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.88, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className="ui-card max-w-md w-full p-7 text-center relative overflow-hidden"
            >
              <div className="flex justify-center mb-4">
                <motion.div
                  initial={{ rotate: -12, scale: 0.7 }}
                  animate={{ rotate: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 0.08 }}
                  className="p-3 ui-clay rounded-[20px]"
                >
                  <BadgeArtwork code={currentBadge.code} unlocked={true} size={92} />
                </motion.div>
              </div>
              <p className="ui-kicker text-[var(--ui-accent)] mb-1">Achievement Unlocked</p>
              <h3 className="font-display text-2xl font-bold text-[var(--ui-ink)]">
                {currentBadge.title}
              </h3>
              <p className="text-sm text-[var(--ui-muted)] mt-2 leading-relaxed">
                {currentBadge.description}
              </p>
              <div className="mt-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--ui-accent-soft)] text-[var(--ui-accent-deep)] text-xs font-semibold">
                <Award className="w-3.5 h-3.5" />
                {currentBadge.category} · {currentBadge.rarity || 'Milestone'}
              </div>
              <div className="mt-6 flex items-center justify-center gap-3">
                <Link
                  to="/student/achievements"
                  onClick={dismissBadge}
                  className="ui-btn-ghost px-4 py-2.5 text-xs font-semibold"
                >
                  View Gallery
                </Link>
                <button
                  type="button"
                  onClick={dismissBadge}
                  className="ui-btn-primary px-5 py-2.5 text-xs font-semibold"
                >
                  Continue Learning
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}

import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, RefreshCw, X } from 'lucide-react';
import { ARCHITECTURAL_EASE, TACTILE_SPRING, MaskedReveal } from './MotionPrimitives';

export function ClayIconWell({ icon: Icon, tone = 'neutral', className = '' }) {
  const toneColor =
    tone === 'accent'
      ? 'text-[var(--ui-accent)]'
      : tone === 'ok'
        ? 'text-[var(--ui-ok)]'
        : tone === 'warn'
          ? 'text-[var(--ui-warn)]'
          : tone === 'danger'
            ? 'text-[var(--ui-danger)]'
            : 'text-[var(--ui-ink)]';

  return (
    <div className={`ui-clay w-9 h-9 flex items-center justify-center shrink-0 ${toneColor} ${className}`}>
      <Icon className="w-4 h-4" strokeWidth={1.9} />
    </div>
  );
}

export function PageHeader({ kicker, title, subtitle, rightSlot }) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
      <div>
        {kicker && (
          <motion.p
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: ARCHITECTURAL_EASE }}
            className="ui-kicker mb-1.5"
          >
            {kicker}
          </motion.p>
        )}
        <MaskedReveal>
          <h1 className="font-display text-[clamp(24px,3vw,34px)] font-bold text-[var(--ui-ink)] leading-[1.08]">
            {title}
          </h1>
        </MaskedReveal>
        {subtitle && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.35, delay: 0.08, ease: ARCHITECTURAL_EASE }}
            className="text-sm text-[var(--ui-muted)] mt-1.5 max-w-[640px] leading-relaxed"
          >
            {subtitle}
          </motion.p>
        )}
      </div>
      {rightSlot && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.06, ease: ARCHITECTURAL_EASE }}
          className="flex items-center gap-3 shrink-0 flex-wrap"
        >
          {rightSlot}
        </motion.div>
      )}
    </div>
  );
}

export function SegmentedControl({ options, value, onChange, layoutId = 'seg-pill' }) {
  return (
    <div className="ui-inset p-1 rounded-[13px] inline-flex items-center gap-1 flex-wrap">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`relative px-3.5 py-1.5 text-xs font-semibold rounded-[9px] transition-colors ${
              active ? 'text-[var(--ui-ink)]' : 'text-[var(--ui-muted)] hover:text-[var(--ui-ink)]'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 380, damping: 32, mass: 0.9 }}
                className="absolute inset-0 bg-white rounded-[9px] shadow-sm border border-black/5"
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              {opt.label}
              {opt.count !== undefined && (
                <span className="font-mono-num text-[10.5px] text-[var(--ui-muted)]">
                  {opt.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function ProgressBar({ value = 0, height = 'h-2', showLabel = false }) {
  const safeVal = Math.max(0, Math.min(100, Number(value) || 0));
  const complete = safeVal >= 100;
  return (
    <div className="w-full">
      <div className={`ui-inset w-full ${height} rounded-full overflow-hidden p-[1px]`}>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${safeVal}%` }}
          transition={{ duration: 0.65, ease: ARCHITECTURAL_EASE }}
          className={`h-full rounded-full ${
            complete
              ? 'bg-gradient-to-r from-[#059669] to-[#10B981]'
              : 'bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#38BDF8] ui-progress-sheen'
          }`}
        />
      </div>
      {showLabel && (
        <div className="flex justify-between items-center mt-1 text-[11px] font-mono-num text-[var(--ui-muted)]">
          <span>Progress</span>
          <span className="font-semibold text-[var(--ui-ink)]">{safeVal}%</span>
        </div>
      )}
    </div>
  );
}

export function CircularProgress({ value = 0, size = 54, strokeWidth = 4.5 }) {
  const safeVal = Math.max(0, Math.min(100, Number(value) || 0));
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (safeVal / 100) * circ;
  const strokeColor = safeVal >= 100 ? '#059669' : '#2563EB';

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(15, 23, 42, 0.08)"
          strokeWidth={strokeWidth}
        />
        {safeVal > 0 && (
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circ}
            initial={{ strokeDashoffset: circ }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 0.72, ease: ARCHITECTURAL_EASE }}
          />
        )}
      </svg>
      <span className="absolute font-mono-num text-[11px] font-bold text-[var(--ui-ink)]">
        {safeVal}%
      </span>
    </div>
  );
}

export function StatusPill({ status }) {
  const styles = {
    published: 'bg-[var(--ui-ok-soft)] text-[var(--ui-ok)]',
    completed: 'bg-[var(--ui-ok-soft)] text-[var(--ui-ok)]',
    passed: 'bg-[var(--ui-ok-soft)] text-[var(--ui-ok)]',
    active: 'bg-[var(--ui-accent-soft)] text-[var(--ui-accent-deep)]',
    submitted: 'bg-[var(--ui-accent-soft)] text-[var(--ui-accent-deep)]',
    under_review: 'bg-[var(--ui-warn-soft)] text-[var(--ui-warn)]',
    needs_improvement: 'bg-[var(--ui-danger-soft)] text-[var(--ui-danger)]',
    draft: 'bg-black/5 text-[var(--ui-muted)]',
    archived: 'bg-black/5 text-[var(--ui-muted)]',
    not_started: 'bg-black/5 text-[var(--ui-muted)]',
    failed: 'bg-[var(--ui-danger-soft)] text-[var(--ui-danger)]',
    inactive: 'bg-[var(--ui-danger-soft)] text-[var(--ui-danger)]',
  };

  const labels = {
    published: 'Published',
    completed: 'Completed',
    passed: 'Passed',
    active: 'In Progress',
    submitted: 'Submitted',
    under_review: 'Under Review',
    needs_improvement: 'Needs Improvement',
    draft: 'Draft',
    archived: 'Archived',
    not_started: 'Not Started',
    failed: 'Needs Retry',
    inactive: 'Deactivated',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-[8px] text-[11px] font-semibold ${
        styles[status] || styles.draft
      }`}
    >
      {labels[status] || status}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.36, ease: ARCHITECTURAL_EASE }}
      className="ui-inset rounded-[18px] p-8 sm:p-10 text-center flex flex-col items-center justify-center"
    >
      {Icon && (
        <motion.div
          whileHover={{ y: -2, scale: 1.05 }}
          transition={TACTILE_SPRING}
          className="ui-clay w-12 h-12 rounded-[14px] flex items-center justify-center text-[var(--ui-muted)] mb-3.5"
        >
          <Icon className="w-5 h-5" />
        </motion.div>
      )}
      <h3 className="font-display text-base font-semibold text-[var(--ui-ink)]">{title}</h3>
      {description && (
        <p className="text-[13px] text-[var(--ui-muted)] mt-1.5 max-w-md leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </motion.div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  return (
    <div className="ui-card p-6 border-[var(--ui-danger)]/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <ClayIconWell icon={AlertTriangle} tone="danger" />
        <div>
          <p className="text-sm font-semibold text-[var(--ui-ink)]">Unable to load data</p>
          <p className="text-xs text-[var(--ui-muted)] mt-0.5">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="ui-btn-ghost px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}

export function SkeletonBlock({ className = 'h-32' }) {
  return <div className={`ui-skeleton rounded-[18px] ${className}`} />;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = false,
  onConfirm,
  onCancel,
  loading = false,
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={TACTILE_SPRING}
            className="ui-card max-w-md w-full p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <ClayIconWell icon={AlertTriangle} tone={danger ? 'danger' : 'warn'} />
                <h3 className="font-display text-lg font-bold text-[var(--ui-ink)]">{title}</h3>
              </div>
              <button
                type="button"
                onClick={onCancel}
                aria-label="Close dialog"
                className="text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[var(--ui-muted)] mt-3 leading-relaxed">{message}</p>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={onCancel}
                disabled={loading}
                className="ui-btn-ghost px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={loading}
                className={`px-4 py-2 text-xs font-semibold rounded-[12px] text-white ${
                  danger
                    ? 'bg-[var(--ui-danger)] hover:brightness-110'
                    : 'ui-btn-primary'
                }`}
              >
                {loading ? 'Processing...' : confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

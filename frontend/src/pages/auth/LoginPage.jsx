import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Eye, EyeOff, AlertCircle, ArrowRight, Loader2, Mail, Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const ROLE_REDIRECT = {
  student: '/student',
  instructor: '/instructor',
  admin: '/admin',
};

const REMEMBERED_EMAIL_KEY = 'upward_remembered_email';
const FLAGSHIP_SPRING = { type: 'spring', stiffness: 320, damping: 28, mass: 0.8 };
const REVEAL_EASE = [0.22, 1, 0.36, 1];

const formStagger = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.03,
    },
  },
};

const itemVariant = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: FLAGSHIP_SPRING,
  },
};

export default function LoginPage() {
  const { login, sessionMessage, clearSessionMessage } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const reducedMotion = Boolean(useReducedMotion());

  const [email, setEmail] = useState(() => {
    try {
      return window.localStorage.getItem(REMEMBERED_EMAIL_KEY) || '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(() => {
    try {
      return Boolean(window.localStorage.getItem(REMEMBERED_EMAIL_KEY));
    } catch {
      return false;
    }
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showResetHelp, setShowResetHelp] = useState(false);
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const authRequiredNotice = location.state?.authRequired
    ? 'Please sign in to access that page.'
    : sessionMessage;

  const triggerError = (message) => {
    setError(message);
    setShakeKey((k) => k + 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    clearSessionMessage();

    if (!email.trim() || !password) {
      triggerError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const normalizedEmail = email.trim();
      const loggedUser = await login(normalizedEmail, password, rememberMe);
      try {
        if (rememberMe) {
          window.localStorage.setItem(REMEMBERED_EMAIL_KEY, normalizedEmail);
        } else {
          window.localStorage.removeItem(REMEMBERED_EMAIL_KEY);
        }
      } catch {
        // Ignore storage restrictions
      }
      toast.success(`Welcome back, ${loggedUser.name}.`);
      const destination = ROLE_REDIRECT[loggedUser.role] || '/student';
      navigate(destination, { replace: true });
    } catch (err) {
      triggerError(err.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, x: -16, filter: 'blur(3px)' }}
      animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
      exit={reducedMotion ? undefined : { opacity: 0, x: 16, filter: 'blur(3px)' }}
      transition={{ duration: 0.24, ease: REVEAL_EASE }}
    >
      <div>
        <h2 className="font-display text-xl font-bold text-[var(--ui-ink)] leading-tight">
          Sign in to Upward
        </h2>
        <p className="text-xs text-[var(--ui-muted)] mt-1">
          Enter your credentials to open your workspace.
        </p>
      </div>

      {authRequiredNotice && (
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: REVEAL_EASE }}
          className="mt-4 p-2.5 rounded-[12px] bg-[var(--ui-warn-soft)] text-[var(--ui-warn)] text-xs font-medium flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{authRequiredNotice}</span>
        </motion.div>
      )}

      <AnimatePresence mode="wait">
        {error && (
          <motion.div
            key={shakeKey}
            initial={reducedMotion ? false : { opacity: 0, x: -8 }}
            animate={
              reducedMotion ? { opacity: 1 } : { opacity: 1, x: [0, -7, 7, -4, 4, 0] }
            }
            exit={{ opacity: 0 }}
            transition={{ duration: 0.34 }}
            role="alert"
            className="mt-4 p-2.5 rounded-[12px] bg-[var(--ui-danger-soft)] text-[var(--ui-danger)] text-xs font-medium flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.form
        onSubmit={handleSubmit}
        variants={reducedMotion ? undefined : formStagger}
        initial={reducedMotion ? false : 'hidden'}
        animate="visible"
        className="mt-5 space-y-4"
        noValidate
      >
        <motion.div variants={reducedMotion ? undefined : itemVariant}>
          <label htmlFor="login-email" className="block text-xs font-semibold text-[var(--ui-ink)] mb-1.5">
            Email Address
          </label>
          <div className="relative group">
            <Mail className="pointer-events-none w-4 h-4 text-[var(--ui-faint)] group-focus-within:text-[var(--ui-accent)] group-focus-within:translate-x-[1.5px] group-focus-within:scale-110 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError('');
              }}
              placeholder="you@example.com"
              className="ui-input h-11 py-0 pl-10"
              required
            />
          </div>
        </motion.div>

        <motion.div variants={reducedMotion ? undefined : itemVariant}>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="login-password" className="block text-xs font-semibold text-[var(--ui-ink)]">
              Password
            </label>
            <button
              type="button"
              onClick={() => setShowResetHelp((prev) => !prev)}
              className="text-xs font-semibold text-[var(--ui-accent)] hover:text-[var(--ui-accent-deep)] hover:underline transition-colors cursor-pointer"
            >
              Forgot password?
            </button>
          </div>

          <div className="relative group">
            <Lock className="pointer-events-none w-4 h-4 text-[var(--ui-faint)] group-focus-within:text-[var(--ui-accent)] group-focus-within:translate-x-[1.5px] group-focus-within:scale-110 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError('');
              }}
              placeholder="Enter your password"
              className="ui-input h-11 py-0 pl-10 pr-10"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ui-muted)] hover:text-[var(--ui-ink)] transition-colors rounded p-1 cursor-pointer"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={showPassword ? 'hide' : 'show'}
                  initial={reducedMotion ? false : { scale: 0.7, rotate: -18, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  exit={reducedMotion ? undefined : { scale: 0.7, rotate: 18, opacity: 0 }}
                  transition={FLAGSHIP_SPRING}
                  className="block"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </motion.span>
              </AnimatePresence>
            </button>
          </div>

          <AnimatePresence>
            {showResetHelp && (
              <motion.div
                initial={reducedMotion ? false : { opacity: 0, height: 0, marginTop: 0 }}
                animate={{ opacity: 1, height: 'auto', marginTop: 8 }}
                exit={{ opacity: 0, height: 0, marginTop: 0 }}
                transition={{ duration: 0.22, ease: REVEAL_EASE }}
                className="overflow-hidden"
              >
                <div className="p-2.5 rounded-[12px] bg-[var(--ui-surface-subtle)] border border-[var(--ui-line)] text-[11.5px] text-[var(--ui-ink-soft)] leading-relaxed">
                  Once signed in, update your password under{' '}
                  <span className="font-semibold text-[var(--ui-ink)]">Settings</span>. If locked
                  out, ask your Upward administrator to reset your credentials.
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        <motion.div variants={reducedMotion ? undefined : itemVariant}>
          <label
            htmlFor="remember-me"
            className="inline-flex items-center gap-2 cursor-pointer select-none group"
          >
            <span className="relative inline-flex items-center justify-center w-4 h-4">
              <input
                id="remember-me"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="peer sr-only"
              />
              <span className="w-4 h-4 rounded-[5px] border border-[var(--ui-line-strong)] bg-white transition-colors duration-150 peer-checked:bg-[var(--ui-accent)] peer-checked:border-[var(--ui-accent)] peer-focus-visible:ring-3 peer-focus-visible:ring-[rgba(37,99,235,0.2)] flex items-center justify-center">
                <svg
                  viewBox="0 0 12 10"
                  fill="none"
                  className="w-2.5 h-2.5 text-white"
                  aria-hidden="true"
                >
                  <motion.path
                    d="M1.5 5.2L4.5 8.2L10.5 1.8"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={false}
                    animate={{ pathLength: rememberMe ? 1 : 0, opacity: rememberMe ? 1 : 0 }}
                    transition={{ duration: reducedMotion ? 0 : 0.2, ease: REVEAL_EASE }}
                  />
                </svg>
              </span>
            </span>
            <span className="text-xs font-medium text-[var(--ui-ink-soft)] group-hover:text-[var(--ui-ink)] transition-colors">
              Remember me for 7 days
            </span>
          </label>
        </motion.div>

        <motion.div variants={reducedMotion ? undefined : itemVariant} className="pt-0.5">
          <motion.button
            type="submit"
            disabled={submitting}
            whileTap={reducedMotion ? undefined : { scale: 0.98 }}
            transition={FLAGSHIP_SPRING}
            className="group relative overflow-hidden ui-btn-primary w-full h-11 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[320%]"
            />
            <AnimatePresence mode="wait" initial={false}>
              {submitting ? (
                <motion.span
                  key="loading"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: REVEAL_EASE }}
                  className="relative z-10 inline-flex items-center gap-2"
                >
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing in...</span>
                </motion.span>
              ) : (
                <motion.span
                  key="idle"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: REVEAL_EASE }}
                  className="relative z-10 inline-flex items-center gap-2"
                >
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-[4px]" />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </motion.div>
      </motion.form>

      <p className="text-xs text-[var(--ui-muted)] text-center mt-5">
        New to Upward?{' '}
        <Link to="/register" className="font-semibold text-[var(--ui-accent)] hover:underline">
          Create a Student account
        </Link>
      </p>
    </motion.div>
  );
}

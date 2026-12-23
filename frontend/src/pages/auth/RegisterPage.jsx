import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Eye, EyeOff, AlertCircle, ArrowRight, Loader2, User, Mail, Lock, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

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

export default function RegisterPage() {
  const { register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const reducedMotion = Boolean(useReducedMotion());

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      next.name = 'Full name must be at least 2 characters.';
    }
    if (!form.email.trim() || !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!form.password || form.password.length < 8) {
      next.password = 'At least 8 characters required.';
    }
    if (form.password !== form.confirmPassword) {
      next.confirmPassword = 'Passwords do not match.';
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      setShakeKey((k) => k + 1);
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const user = await register(
        form.name.trim(),
        form.email.trim(),
        form.password,
        form.confirmPassword
      );
      toast.success(`Welcome to Upward, ${user.name}!`);
      navigate('/student', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Registration failed. Please check your details.');
      setShakeKey((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  };

  const passwordStrength = (() => {
    const pwd = form.password;
    if (!pwd) return { level: 0, label: '', color: 'var(--ui-line-strong)', pct: '0%' };
    let score = 0;
    if (pwd.length >= 8) score += 1;
    if (/[a-z]/.test(pwd) && /[A-Z0-9]/.test(pwd)) score += 1;
    if (pwd.length >= 10 && /[^A-Za-z0-9]/.test(pwd)) score += 1;
    if (score <= 1) return { level: 1, label: 'Weak', color: 'var(--ui-danger)', pct: '34%' };
    if (score === 2) return { level: 2, label: 'Fair', color: 'var(--ui-warn)', pct: '68%' };
    return { level: 3, label: 'Strong', color: 'var(--ui-ok)', pct: '100%' };
  })();

  const passwordsMatch = Boolean(
    form.confirmPassword && form.password && form.password === form.confirmPassword
  );

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, x: 16, filter: 'blur(3px)' }}
      animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
      exit={reducedMotion ? undefined : { opacity: 0, x: -16, filter: 'blur(3px)' }}
      transition={{ duration: 0.24, ease: REVEAL_EASE }}
    >
      <div>
        <h2 className="font-display text-xl font-bold text-[var(--ui-ink)] leading-tight">
          Create your Student account
        </h2>
        <p className="text-xs text-[var(--ui-muted)] mt-1">
          Start learning with sequential modules, practice labs, and quizzes.
        </p>
      </div>

      <AnimatePresence mode="wait">
        {serverError && (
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
            <span>{serverError}</span>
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
          <label htmlFor="reg-name" className="block text-xs font-semibold text-[var(--ui-ink)] mb-1.5">
            Full Name
          </label>
          <div className="relative group">
            <User className="pointer-events-none w-4 h-4 text-[var(--ui-faint)] group-focus-within:text-[var(--ui-accent)] group-focus-within:translate-x-[1.5px] group-focus-within:scale-110 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              value={form.name}
              onChange={(e) => {
                setForm({ ...form, name: e.target.value });
                if (errors.name) setErrors({ ...errors, name: '' });
              }}
              placeholder="Ananya Sharma"
              className="ui-input h-11 py-0 pl-10"
              required
            />
          </div>
          {errors.name && <p className="text-[11px] text-[var(--ui-danger)] mt-1">{errors.name}</p>}
        </motion.div>

        <motion.div variants={reducedMotion ? undefined : itemVariant}>
          <label htmlFor="reg-email" className="block text-xs font-semibold text-[var(--ui-ink)] mb-1.5">
            Email Address
          </label>
          <div className="relative group">
            <Mail className="pointer-events-none w-4 h-4 text-[var(--ui-faint)] group-focus-within:text-[var(--ui-accent)] group-focus-within:translate-x-[1.5px] group-focus-within:scale-110 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => {
                setForm({ ...form, email: e.target.value });
                if (errors.email) setErrors({ ...errors, email: '' });
              }}
              placeholder="you@example.com"
              className="ui-input h-11 py-0 pl-10"
              required
            />
          </div>
          {errors.email && <p className="text-[11px] text-[var(--ui-danger)] mt-1">{errors.email}</p>}
        </motion.div>

        {/* Compact 2-Column Password Grid on Desktop */}
        <motion.div
          variants={reducedMotion ? undefined : itemVariant}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
        >
          <div>
            <label htmlFor="reg-password" className="block text-xs font-semibold text-[var(--ui-ink)] mb-1.5">
              Password
            </label>
            <div className="relative group">
              <Lock className="pointer-events-none w-3.5 h-3.5 text-[var(--ui-faint)] group-focus-within:text-[var(--ui-accent)] group-focus-within:translate-x-[1.5px] group-focus-within:scale-110 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => {
                  setForm({ ...form, password: e.target.value });
                  if (errors.password) setErrors({ ...errors, password: '' });
                }}
                placeholder="8+ chars"
                className="ui-input h-11 py-0 pl-8.5 pr-8.5"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--ui-muted)] hover:text-[var(--ui-ink)] transition-colors rounded p-0.5 cursor-pointer"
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
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </motion.span>
                </AnimatePresence>
              </button>
            </div>
            {errors.password && (
              <p className="text-[11px] text-[var(--ui-danger)] mt-1">{errors.password}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-confirm" className="block text-xs font-semibold text-[var(--ui-ink)] mb-1.5">
              Confirm Password
            </label>
            <div className="relative group">
              <Lock className="pointer-events-none w-3.5 h-3.5 text-[var(--ui-faint)] group-focus-within:text-[var(--ui-accent)] group-focus-within:translate-x-[1.5px] group-focus-within:scale-110 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="reg-confirm"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={(e) => {
                  setForm({ ...form, confirmPassword: e.target.value });
                  if (errors.confirmPassword) setErrors({ ...errors, confirmPassword: '' });
                }}
                placeholder="Re-enter password"
                className="ui-input h-11 py-0 pl-8.5 pr-8.5"
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--ui-muted)] hover:text-[var(--ui-ink)] transition-colors rounded p-0.5 cursor-pointer"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={showConfirmPassword ? 'hide' : 'show'}
                    initial={reducedMotion ? false : { scale: 0.7, rotate: -18, opacity: 0 }}
                    animate={{ scale: 1, rotate: 0, opacity: 1 }}
                    exit={reducedMotion ? undefined : { scale: 0.7, rotate: 18, opacity: 0 }}
                    transition={FLAGSHIP_SPRING}
                    className="block"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                  </motion.span>
                </AnimatePresence>
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="text-[11px] text-[var(--ui-danger)] mt-1">{errors.confirmPassword}</p>
            )}
          </div>
        </motion.div>

        {/* Minimal Password Strength Bar + Inline Match Checkmark */}
        {(form.password || passwordsMatch) && (
          <div className="flex items-center justify-between gap-3 pt-0.5">
            <div className="flex-1 flex items-center gap-2 min-w-0">
              <div className="h-1 flex-1 rounded-full bg-[var(--ui-line)] overflow-hidden">
                <motion.div
                  initial={false}
                  animate={{
                    width: passwordStrength.pct,
                    backgroundColor: passwordStrength.color,
                  }}
                  transition={{ duration: reducedMotion ? 0 : 0.28, ease: REVEAL_EASE }}
                  className="h-full rounded-full"
                />
              </div>
              {passwordStrength.label && (
                <span
                  className="text-[11px] font-semibold shrink-0"
                  style={{ color: passwordStrength.color }}
                >
                  {passwordStrength.label}
                </span>
              )}
            </div>

            {passwordsMatch && (
              <motion.span
                initial={reducedMotion ? false : { opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={FLAGSHIP_SPRING}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--ui-ok)] shrink-0"
              >
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Matches</span>
              </motion.span>
            )}
          </div>
        )}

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
                  <span>Creating Account...</span>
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
                  <span>Create Student Account</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-[4px]" />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </motion.div>
      </motion.form>

      <p className="text-xs text-[var(--ui-muted)] text-center mt-4">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-[var(--ui-accent)] hover:underline">
          Sign in here
        </Link>
      </p>
      <p className="text-[11px] text-[var(--ui-muted)] text-center mt-1.5">
        By creating an account, you agree to our Terms &amp; Privacy Policy.
      </p>
    </motion.div>
  );
}

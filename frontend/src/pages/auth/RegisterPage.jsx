import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import AuthStudioShell from '../../components/AuthStudioShell';

export default function RegisterPage() {
  const { register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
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
      next.password = 'Password must be at least 8 characters long.';
    }
    if (form.password !== form.confirmPassword) {
      next.confirmPassword = 'Passwords do not match.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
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
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthStudioShell
      kicker="Student Registration"
      headline="Begin a structured path toward real mastery."
      subtitle="Join published courses for free, build practical projects in Practice Lab, and earn verifiable PDF certificates."
      highlights={[
        'Free enrollment across all published courses',
        'Personal study notes, bookmarks, and weekly study planner',
        'Track streaks, analytics, and unlock 16 custom badges',
      ]}
    >
      <div className="ui-card p-7 sm:p-9">
        <p className="ui-kicker text-[var(--ui-accent)]">Learner Registration</p>
        <h1 className="font-display text-2xl sm:text-[28px] font-bold text-[var(--ui-ink)] mt-1.5 leading-tight">
          Create your Student account
        </h1>
        <p className="text-xs text-[var(--ui-muted)] mt-1.5">
          Start learning with sequential modules, practice labs, and quizzes.
        </p>

        {serverError && (
          <div className="mt-5 p-3 rounded-[12px] bg-[var(--ui-danger-soft)] text-[var(--ui-danger)] text-xs font-medium flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="reg-name" className="block text-xs font-semibold text-[var(--ui-ink)] mb-1.5">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ananya Sharma"
              className="ui-input"
              required
            />
            {errors.name && <p className="text-[11px] text-[var(--ui-danger)] mt-1">{errors.name}</p>}
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-semibold text-[var(--ui-ink)] mb-1.5">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
              className="ui-input"
              required
            />
            {errors.email && <p className="text-[11px] text-[var(--ui-danger)] mt-1">{errors.email}</p>}
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-xs font-semibold text-[var(--ui-ink)] mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="At least 8 characters"
                className="ui-input pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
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
            <input
              id="reg-confirm"
              type={showPassword ? 'text' : 'password'}
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              placeholder="Repeat your password"
              className="ui-input"
              required
            />
            {errors.confirmPassword && (
              <p className="text-[11px] text-[var(--ui-danger)] mt-1">{errors.confirmPassword}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="group ui-btn-primary w-full py-3 text-sm font-semibold inline-flex items-center justify-center gap-2 mt-2 cursor-pointer"
          >
            <span>{submitting ? 'Creating Account...' : 'Create Student Account'}</span>
            {!submitting && (
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
            )}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[var(--ui-line)] flex items-center justify-between text-xs">
          <span className="text-[var(--ui-muted)]">Already have an account?</span>
          <Link to="/login" className="font-semibold text-[var(--ui-accent)] hover:underline">
            Sign in here →
          </Link>
        </div>
      </div>
    </AuthStudioShell>
  );
}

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
  const [focusedField, setFocusedField] = useState(null);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [registerSuccess, setRegisterSuccess] = useState(false);

  const companionMood = registerSuccess
    ? 'success'
    : serverError || Object.keys(errors).length > 0
      ? 'error'
      : focusedField === 'password'
        ? showPassword
          ? 'peek'
          : 'password'
        : focusedField === 'text'
          ? 'email'
          : 'idle';

  const companionCaption =
    companionMood === 'password'
      ? 'Keeping your password private'
      : companionMood === 'peek'
        ? 'Peeking while password is visible'
        : companionMood === 'email'
          ? 'Setting up your profile'
          : companionMood === 'error'
            ? 'Please check the highlighted fields'
            : companionMood === 'success'
              ? 'Account created — welcome!'
              : 'Create your free learner account';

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
      setRegisterSuccess(true);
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
      companionMood={companionMood}
      typingProgress={form.name.length + form.email.length}
      companionCaption={companionCaption}
    >
      <div>
        <h1 className="font-display text-2xl font-bold text-[var(--ui-ink)] leading-tight">
          Create your Student account
        </h1>
        <p className="text-xs text-[var(--ui-muted)] mt-1">
          Start learning with sequential modules, practice labs, and quizzes.
        </p>

        {serverError && (
          <div className="mt-4 p-3 rounded-[12px] bg-[var(--ui-danger-soft)] text-[var(--ui-danger)] text-xs font-medium flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5" noValidate>
          <div>
            <label htmlFor="reg-name" className="block text-xs font-semibold text-[var(--ui-ink)] mb-1.5">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              value={form.name}
              onFocus={() => setFocusedField('text')}
              onBlur={() => setFocusedField((prev) => (prev === 'text' ? null : prev))}
              onChange={(e) => {
                setForm({ ...form, name: e.target.value });
                if (errors.name) setErrors({ ...errors, name: '' });
              }}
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
              onFocus={() => setFocusedField('text')}
              onBlur={() => setFocusedField((prev) => (prev === 'text' ? null : prev))}
              onChange={(e) => {
                setForm({ ...form, email: e.target.value });
                if (errors.email) setErrors({ ...errors, email: '' });
              }}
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
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField((prev) => (prev === 'password' ? null : prev))}
                onChange={(e) => {
                  setForm({ ...form, password: e.target.value });
                  if (errors.password) setErrors({ ...errors, password: '' });
                }}
                placeholder="At least 8 characters"
                className="ui-input pr-10"
                required
              />
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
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
              onFocus={() => setFocusedField('password')}
              onBlur={() => setFocusedField((prev) => (prev === 'password' ? null : prev))}
              onChange={(e) => {
                setForm({ ...form, confirmPassword: e.target.value });
                if (errors.confirmPassword) setErrors({ ...errors, confirmPassword: '' });
              }}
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

        <p className="text-xs text-[var(--ui-muted)] text-center mt-5">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[var(--ui-accent)] hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </AuthStudioShell>
  );
}

import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import AuthStudioShell from '../../components/AuthStudioShell';

const ROLE_REDIRECT = {
  student: '/student',
  instructor: '/instructor',
  admin: '/admin',
};

export default function LoginPage() {
  const { login, sessionMessage, clearSessionMessage } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const authRequiredNotice = location.state?.authRequired
    ? 'Please sign in to access that page.'
    : sessionMessage;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    clearSessionMessage();

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedUser = await login(email.trim(), password);
      toast.success(`Welcome back, ${loggedUser.name}.`);
      const destination = ROLE_REDIRECT[loggedUser.role] || '/student';
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthStudioShell
      kicker="Account Access"
      headline="Pick up right where your focus left off."
      subtitle="Sign in to access your enrolled courses, Practice Lab evaluations, timed knowledge checks, and verified credentials."
      highlights={[
        'Role-verified sessions for Students, Instructors, and Admins',
        'Real-time progress syncing across lessons and practice tasks',
        'Verifiable PDF completion certificates and 16 skill badges',
      ]}
    >
      <div>
        <h2 className="auth-stagger-item font-display text-2xl font-bold text-[var(--ui-ink)] leading-tight">
          Sign in to Upward
        </h2>
        <p className="auth-stagger-item text-xs text-[var(--ui-muted)] mt-1">
          Enter your credentials to open your workspace.
        </p>

        {authRequiredNotice && (
          <div className="mt-4 p-3 rounded-[12px] bg-[var(--ui-warn-soft)] text-[var(--ui-warn)] text-xs font-medium flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{authRequiredNotice}</span>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 rounded-[12px] bg-[var(--ui-danger-soft)] text-[var(--ui-danger)] text-xs font-medium flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div className="auth-stagger-item">
            <label htmlFor="login-email" className="block text-xs font-semibold text-[var(--ui-ink)] mb-1.5">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="ui-input"
              required
            />
          </div>

          <div className="auth-stagger-item">
            <label htmlFor="login-password" className="block text-xs font-semibold text-[var(--ui-ink)] mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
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
          </div>

          <div className="auth-stagger-item pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="group ui-btn-primary w-full py-3 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
              {!submitting && (
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              )}
            </button>
          </div>
        </form>

        <p className="auth-stagger-item text-xs text-[var(--ui-muted)] text-center mt-6">
          New to Upward?{' '}
          <Link to="/register" className="font-semibold text-[var(--ui-accent)] hover:underline">
            Create a Student account
          </Link>
        </p>
      </div>
    </AuthStudioShell>
  );
}

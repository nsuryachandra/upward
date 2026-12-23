import { Link, useLocation } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import BrandLogo from '../../components/BrandLogo';

const ROLE_LABELS = {
  student: 'Student',
  instructor: 'Instructor',
  admin: 'Administrator',
};

const DASHBOARD_PATHS = {
  student: '/student',
  instructor: '/instructor',
  admin: '/admin',
};

export default function AccessDeniedPage({ requiredRoles = [] }) {
  const { user } = useAuth();
  const location = useLocation();

  const currentRole = user?.role || 'guest';
  const currentLabel = ROLE_LABELS[currentRole] || currentRole;
  const requiredLabel =
    requiredRoles.length > 0
      ? requiredRoles.map((r) => ROLE_LABELS[r] || r).join(' or ')
      : 'Authorized personnel';
  const dashboardPath = DASHBOARD_PATHS[currentRole] || '/';

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <div className="mb-6">
        <Link to={dashboardPath}>
          <BrandLogo />
        </Link>
      </div>

      <div className="ui-card max-w-lg w-full p-8 sm:p-10 text-center">
        <div className="mx-auto w-14 h-14 ui-clay rounded-[16px] flex items-center justify-center text-[var(--ui-danger)] mb-5">
          <ShieldAlert className="w-7 h-7" />
        </div>

        <p className="ui-kicker text-[var(--ui-danger)]">403 — Access Denied</p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--ui-ink)] mt-2">
          This area is restricted.
        </h1>
        <p className="text-sm text-[var(--ui-muted)] mt-3 leading-relaxed">
          You are currently signed in as a <strong className="text-[var(--ui-ink)]">{currentLabel}</strong>.
          This area is reserved for <strong className="text-[var(--ui-ink)]">{requiredLabel}</strong> accounts.
        </p>

        <div className="ui-inset rounded-[14px] p-4 mt-6 text-left space-y-2 text-xs">
          <div className="flex justify-between items-center gap-4">
            <span className="text-[var(--ui-muted)] font-medium">Current Role</span>
            <span className="font-mono-num font-semibold text-[var(--ui-ink)]">{currentLabel}</span>
          </div>
          <div className="flex justify-between items-center gap-4 border-t border-[var(--ui-line)] pt-2">
            <span className="text-[var(--ui-muted)] font-medium">Required Role</span>
            <span className="font-mono-num font-semibold text-[var(--ui-accent-deep)]">{requiredLabel}</span>
          </div>
          <div className="flex justify-between items-center gap-4 border-t border-[var(--ui-line)] pt-2">
            <span className="text-[var(--ui-muted)] font-medium">Requested Page</span>
            <span className="font-mono-num text-[var(--ui-ink-soft)] truncate max-w-[230px]">
              {location.pathname}
            </span>
          </div>
        </div>

        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to={dashboardPath}
            className="ui-btn-primary px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-2 w-full sm:w-auto justify-center"
          >
            <ArrowLeft className="w-4 h-4" />
            Return to {currentLabel} Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

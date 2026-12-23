import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AccessDeniedPage from '../pages/system/AccessDeniedPage';
import BrandLogo from './BrandLogo';

export default function ProtectedRoute({ allowedRoles = [], children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <BrandLogo />
        <div className="flex items-center gap-2 text-xs font-medium text-[var(--ui-muted)]">
          <span className="w-2 h-2 rounded-full bg-[var(--ui-accent)] animate-pulse" />
          Verifying workspace access...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname, authRequired: true }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <AccessDeniedPage requiredRoles={allowedRoles} />;
  }

  return children;
}

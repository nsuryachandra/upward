import { Link } from 'react-router-dom';
import { Compass, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import BrandLogo from '../../components/BrandLogo';

export default function NotFoundPage() {
  const { user } = useAuth();
  const homePath =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'instructor'
        ? '/instructor'
        : user?.role === 'student'
          ? '/student'
          : '/';

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <div className="mb-6">
        <Link to={homePath}>
          <BrandLogo />
        </Link>
      </div>
      <div className="ui-card max-w-md w-full p-8 text-center">
        <div className="mx-auto w-14 h-14 ui-clay rounded-[16px] flex items-center justify-center text-[var(--ui-accent)] mb-5">
          <Compass className="w-7 h-7" />
        </div>
        <p className="ui-kicker">404 — Page Not Found</p>
        <h1 className="font-display text-2xl font-bold text-[var(--ui-ink)] mt-2">
          We couldn&apos;t find that page.
        </h1>
        <p className="text-sm text-[var(--ui-muted)] mt-2.5 leading-relaxed">
          The page or learning resource you requested may have moved or does not exist.
        </p>
        <Link
          to={homePath}
          className="ui-btn-primary px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-2 mt-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>
      </div>
    </div>
  );
}

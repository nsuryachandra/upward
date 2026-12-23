import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { CheckCircle2, ShieldX, Search } from 'lucide-react';
import { api } from '../../lib/api';
import BrandLogo from '../../components/BrandLogo';
import { SkeletonBlock } from '../../components/Primitives';

export default function VerifyCertificatePage() {
  const { certificateId } = useParams();
  const navigate = useNavigate();
  const [cert, setCert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [invalid, setInvalid] = useState(false);
  const [lookupId, setLookupId] = useState(certificateId || '');

  useEffect(() => {
    setLookupId(certificateId || '');
    if (!certificateId) {
      setCert(null);
      setInvalid(false);
      setLoading(false);
      return;
    }
    setLoading(true);
    setInvalid(false);
    api
      .get(`/certificates/verify/${encodeURIComponent(certificateId)}`)
      .then((res) => {
        setCert(res.certificate);
        setInvalid(false);
      })
      .catch(() => {
        setCert(null);
        setInvalid(true);
      })
      .finally(() => setLoading(false));
  }, [certificateId]);

  const handleLookup = (e) => {
    e.preventDefault();
    if (lookupId.trim()) {
      navigate(`/verify/${encodeURIComponent(lookupId.trim())}`);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <div className="text-center mb-8">
        <p className="ui-kicker text-[var(--ui-accent)]">Credential Verification</p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--ui-ink)] mt-1">
          Verify Upward Certificate
        </h1>
        <form onSubmit={handleLookup} className="mt-4 flex gap-2 max-w-md mx-auto">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--ui-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={lookupId}
              onChange={(e) => setLookupId(e.target.value)}
              placeholder="Enter Certificate ID (e.g. UPW-2026-...)"
              className="ui-input pl-9 font-mono-num text-xs"
            />
          </div>
          <button type="submit" className="ui-btn-primary px-4 py-2 text-xs font-semibold">
            Verify
          </button>
        </form>
      </div>

      {loading ? (
        <SkeletonBlock className="h-64" />
      ) : cert ? (
        <div className="ui-card p-8 border-[var(--ui-ok)]/30">
          <div className="flex items-center justify-between gap-4 pb-5 border-b border-[var(--ui-line)]">
            <BrandLogo size="sm" />
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--ui-ok-soft)] text-[var(--ui-ok)] text-xs font-bold">
              <CheckCircle2 className="w-4 h-4" />
              Verified Certificate
            </span>
          </div>

          <div className="py-6 space-y-4">
            <div>
              <p className="ui-kicker">Awarded To</p>
              <p className="font-display text-2xl font-bold text-[var(--ui-ink)] mt-1">
                {cert.studentName}
              </p>
            </div>
            <div>
              <p className="ui-kicker">Completed Course</p>
              <p className="font-display text-lg font-bold text-[var(--ui-accent-deep)] mt-1">
                {cert.courseTitle}
              </p>
            </div>
          </div>

          <div className="ui-inset rounded-[14px] p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <p className="text-[var(--ui-muted)] font-medium">Instructor</p>
              <p className="font-semibold text-[var(--ui-ink)] mt-0.5">{cert.instructorName}</p>
            </div>
            <div>
              <p className="text-[var(--ui-muted)] font-medium">Completion Date</p>
              <p className="font-mono-num font-semibold text-[var(--ui-ink)] mt-0.5">
                {new Date(cert.issuedAt).toLocaleDateString()}
              </p>
            </div>
            <div>
              <p className="text-[var(--ui-muted)] font-medium">Certificate ID</p>
              <p className="font-mono-num font-bold text-[var(--ui-accent-deep)] mt-0.5">
                {cert.certificateId}
              </p>
            </div>
          </div>

          <p className="text-[11px] text-[var(--ui-muted)] mt-5 text-center">
            Issuing Platform: {cert.platform}
          </p>
        </div>
      ) : invalid ? (
        <div className="ui-card p-8 text-center">
          <div className="mx-auto w-12 h-12 ui-clay rounded-[14px] flex items-center justify-center text-[var(--ui-danger)] mb-4">
            <ShieldX className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-[var(--ui-ink)]">
            Certificate Not Found
          </h2>
          <p className="text-xs text-[var(--ui-muted)] mt-2 max-w-md mx-auto leading-relaxed">
            No valid Upward certificate matches identifier <code className="font-mono-num">{certificateId}</code>.
            Check the identifier for typos and try again.
          </p>
          <Link to="/" className="ui-btn-ghost px-4 py-2 text-xs font-semibold inline-block mt-5">
            Return Home
          </Link>
        </div>
      ) : null}
    </div>
  );
}

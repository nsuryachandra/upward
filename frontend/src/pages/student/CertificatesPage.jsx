import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileBadge2, Download, Copy, ExternalLink, Award, CheckCircle2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import BrandLogo from '../../components/BrandLogo';
import { PageHeader, EmptyState, ErrorBanner, SkeletonBlock } from '../../components/Primitives';
import { StaggerGroup, StaggerItem, TactileWrapper } from '../../components/MotionPrimitives';

export default function CertificatesPage() {
  const { toast, celebrateBadges } = useToast();
  const [certificates, setCertificates] = useState([]);
  const [eligibleCourses, setEligibleCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generatingId, setGeneratingId] = useState(null);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/certificates');
      setCertificates(res.certificates || []);
      setEligibleCourses(res.eligibleCourses || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleGenerate = async (courseId) => {
    setGeneratingId(courseId);
    try {
      const res = await api.post('/certificates/generate', { courseId });
      toast.success(res.message);
      if (res.newlyUnlockedBadges?.length > 0) {
        celebrateBadges(res.newlyUnlockedBadges);
      }
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setGeneratingId(null);
    }
  };

  const handleCopyVerifyLink = (certId) => {
    const url = `${window.location.origin}/verify/${certId}`;
    navigator.clipboard.writeText(url);
    toast.success('Verification link copied to clipboard.');
  };

  return (
    <div className="space-y-7">
      <PageHeader
        kicker="Verified Credentials"
        title="Certificates"
        subtitle="Generate official PDF certificates for completed courses and share public verification links."
      />

      {error ? (
        <ErrorBanner message={error} onRetry={load} />
      ) : loading ? (
        <SkeletonBlock className="h-64" />
      ) : (
        <>
          {/* Eligible Courses Ready to Claim */}
          {eligibleCourses.length > 0 && (
            <section className="ui-card p-6 border-[var(--ui-accent)]/30 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--ui-accent-deep)]">
                <Award className="w-4 h-4" />
                <span>Ready to Claim ({eligibleCourses.length})</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {eligibleCourses.map((ec) => (
                  <div
                    key={ec.courseId}
                    className="ui-inset rounded-[14px] p-4 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-[var(--ui-ink)]">{ec.title}</p>
                      <p className="text-[11px] text-[var(--ui-ok)] font-semibold">
                        All course requirements completed
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={generatingId === ec.courseId}
                      onClick={() => handleGenerate(ec.courseId)}
                      className="ui-btn-primary px-4 py-2 text-xs font-semibold shrink-0"
                    >
                      {generatingId === ec.courseId ? 'Generating...' : 'Generate Certificate'}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Earned Certificates */}
          {certificates.length === 0 ? (
            <EmptyState
              icon={FileBadge2}
              title="No certificates issued yet"
              description="Complete all required lessons, practice activities, and assessments in an enrolled course to earn your Upward certificate."
              action={
                <Link to="/student/my-learning" className="ui-btn-primary px-4 py-2 text-xs font-semibold">
                  Go to My Learning
                </Link>
              }
            />
          ) : (
            <StaggerGroup className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {certificates.map((cert) => (
                <StaggerItem key={cert._id}>
                  <TactileWrapper>
                    <div className="ui-card ui-card-interactive p-6 space-y-5">
                  {/* Certificate Preview Sheet */}
                  <div className="rounded-[16px] border-2 border-[#1D4ED8]/20 bg-gradient-to-br from-[#F8FAFF] to-[#EFF4FF] p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <BrandLogo size="sm" />
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--ui-ok)]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Verified
                      </span>
                    </div>
                    <div className="py-2">
                      <p className="ui-kicker">Certificate of Completion</p>
                      <p className="font-display text-lg font-bold text-[var(--ui-ink)] mt-1">
                        {cert.studentName}
                      </p>
                      <p className="text-xs text-[var(--ui-muted)] mt-1">has completed</p>
                      <p className="font-display text-base font-bold text-[var(--ui-accent-deep)] mt-0.5">
                        {cert.courseTitle}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-black/10 flex flex-wrap justify-between gap-2 text-[11px] text-[var(--ui-muted)]">
                      <span>Instructor: {cert.instructorName}</span>
                      <span className="font-mono-num">{cert.certificateId}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <span className="text-xs font-mono-num text-[var(--ui-muted)]">
                      Issued {new Date(cert.issuedAt).toLocaleDateString()}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyVerifyLink(cert.certificateId)}
                        className="ui-btn-ghost px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Copy Link
                      </button>
                      <Link
                        to={`/verify/${cert.certificateId}`}
                        className="ui-btn-ghost px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Verify
                      </Link>
                      <a
                        href={`/api/v1/certificates/${cert.certificateId}/download`}
                        className="ui-btn-primary px-3.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download PDF
                      </a>
                    </div>
                  </div>
                    </div>
                  </TactileWrapper>
                </StaggerItem>
              ))}
            </StaggerGroup>
          )}
        </>
      )}
    </div>
  );
}

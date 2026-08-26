import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { AuthorizationRequest, StudentProfile } from '../types';
import { getAuthorizationRequestById, getStudentById, approveAuthorizationRequest, rejectAuthorizationRequest } from '../services';
import { useLanguage } from '../contexts/LanguageContext';
import pageStyles from '../shared/styles/Page.module.css';
import btnStyles from '../shared/styles/Buttons.module.css';
import styles from './AuthorizationRequestDetail.module.css';

const AVATAR_COLORS = ['#1e3a8a', '#4f46e5', '#7c3aed', '#059669', '#d97706', '#dc2626'];

function getAvatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function formatDate(iso: string, lang: string) {
  const d = new Date(iso);
  const locale = lang === 'en' ? 'en-IN' : lang === 'mr' ? 'mr-IN' : 'hi-IN';
  return d.toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' }) + ' - ' +
    d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }) + ' IST';
}

export default function AuthorizationRequestDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const [request, setRequest] = useState<AuthorizationRequest | null>(null);
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    getAuthorizationRequestById(id).then((r) => {
      if (!r) { setLoading(false); return; }
      setRequest(r);
      getStudentById(r.studentProfileId).then((s) => {
        if (s) setStudent(s);
        setLoading(false);
      });
    });
  }, [id]);

  async function handleApprove() {
    if (!request) return;
    await approveAuthorizationRequest(request.id);
    setRequest((prev) => prev ? { ...prev, status: 'APPROVED' as const, reviewedAt: new Date().toISOString() } : prev);
  }

  async function handleReject() {
    if (!request) return;
    await rejectAuthorizationRequest(request.id);
    setRequest((prev) => prev ? { ...prev, status: 'REJECTED' as const, reviewedAt: new Date().toISOString() } : prev);
  }

  if (loading) {
    return <div className={pageStyles.subtext}>{t('common.loading')}</div>;
  }

  if (!request) {
    return (
      <div>
        <p>{t('auth.noRequests')}</p>
        <button className={`${btnStyles.btn} ${btnStyles.btnGhost}`} onClick={() => navigate('/authorization-requests')} style={{ marginTop: '1rem' }}>
          &larr; {t('authDetail.backToRequests')}
        </button>
      </div>
    );
  }

  const isPending = request.status === 'PENDING';

  return (
    <div>
      <div className={styles.backLink}>
        <button className={styles.backBtn} onClick={() => navigate('/authorization-requests')}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m15 18-6-6 6-6"/></svg>
          {t('authDetail.backToRequests')}
        </button>
      </div>

      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.heading}>{t('authDetail.title')}</h1>
          <p className={styles.subtitle}>{t('authDetail.subtitle')}</p>
        </div>
        <span className={`${pageStyles.status} ${
          request.status === 'PENDING' ? pageStyles.statusPending :
          request.status === 'APPROVED' ? pageStyles.statusApproved : pageStyles.statusRejected
        }`}>
          <span className={pageStyles.statusDot} />
          {t(`auth.${request.status.toLowerCase()}`)}
        </span>
      </div>

      <div className={styles.bentoGrid}>
        {/* Left Column: Student Identification */}
        <div className={styles.profileCard}>
          <div className={styles.profilePhotoWrap}>
            <div className={styles.profilePhoto}>
              {student?.photoPath ? (
                <img src={student.photoPath} alt={request.studentName} />
              ) : (
                <div className={styles.profileInitial} style={{ background: getAvatarColor(request.studentName) }}>
                  {request.studentName.charAt(0)}
                </div>
              )}
            </div>
          </div>
          <h2 className={styles.profileName}>{request.studentName}</h2>
          <p className={styles.profileId}>PRN: {request.studentId}</p>
          <div className={styles.profileBatch}>
            <span className={styles.profileBatchLabel}>{t('authDetail.batch')}</span>
            <span className={styles.profileBatchValue}>{student?.batchId ?? 'N/A'}</span>
          </div>
        </div>

        {/* Right Column: Hardware Security Diff & Action */}
        <div className={styles.detailsColumn}>
          <div className={styles.infoCard}>
            <h3 className={styles.cardTitle}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect width="14" height="20" x="5" y="2" rx="2" /><line x1="12" x2="12.01" y1="18" y2="18" /></svg>
              Hardware & Device Fingerprint Diff
            </h3>

            <div className={styles.deviceDiffGrid}>
              <div className={styles.deviceBox}>
                <div className={styles.deviceBoxTitle}>
                  <span>Previously Registered Device</span>
                  <span style={{ color: 'var(--color-error)', fontWeight: 700 }}>REVOKING</span>
                </div>
                <div className={styles.deviceHardwareId}>DEV-9A8B-7C6D-01</div>
                <div className={styles.deviceProp}>Platform: Windows App (Desktop)</div>
                <div className={styles.deviceProp}>OS: Windows 11 Build 22631</div>
                <div className={styles.deviceProp}>Last Activity: 3 days ago</div>
              </div>

              <div className={`${styles.deviceBox} ${styles.deviceBoxActive}`}>
                <div className={styles.deviceBoxTitle}>
                  <span style={{ color: 'var(--color-primary)' }}>New Requesting Device</span>
                  <span style={{ color: 'var(--color-success)', fontWeight: 700 }}>INCOMING</span>
                </div>
                <div className={styles.deviceHardwareId}>DEV-3F2E-1D0C-88</div>
                <div className={styles.deviceProp}>Platform: Android (Flutter Mobile)</div>
                <div className={styles.deviceProp}>OS: Android 14.0 (ARM64)</div>
                <div className={styles.deviceProp}>Requested: {formatDate(request.requestedAt, language)}</div>
              </div>
            </div>

            <div style={{ fontSize: '0.75rem', color: 'var(--color-on-surface-subtle)', background: 'var(--color-surface-container)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-lg)' }}>
              <strong>Security Protocol Notice:</strong> Approving this request will immediately invalidate security tokens associated with the previous device hardware fingerprint and transfer full session authorization to the new device.
            </div>
          </div>

          <div className={styles.actionCard}>
            <div>
              <div className={styles.actionTitle}>{t('authDetail.actionRequired')}</div>
              <div className={styles.actionSubtitle}>{t('authDetail.actionDesc')}</div>
            </div>
            <div className={styles.actionButtons}>
              {isPending ? (
                <>
                  <button className={`${btnStyles.btn} ${btnStyles.btnDanger}`} onClick={handleReject}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    {t('authDetail.reject')}
                  </button>
                  <button className={`${btnStyles.btn} ${btnStyles.btnSuccess}`} onClick={handleApprove}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                    {t('authDetail.approve')}
                  </button>
                </>
              ) : (
                <div style={{ fontWeight: 600, color: 'var(--color-on-surface-subtle)', fontSize: '0.875rem' }}>
                  {t('authDetail.reviewed')} ({request.status})
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

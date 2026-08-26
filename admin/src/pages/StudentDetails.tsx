import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { StudentProfile, StudentAccess } from '../types';
import { getStudentById, getStudentAccess, updateStudentAccessStatus } from '../services';
import { useLanguage } from '../contexts/LanguageContext';
import StatusUpdateModal from '../components/StatusUpdateModal';
import pageStyles from '../shared/styles/Page.module.css';
import btnStyles from '../shared/styles/Buttons.module.css';
import styles from './StudentDetails.module.css';

type StatusValue = StudentAccess['status'];

function formatDate(iso: string, lang: string) {
  const locale = lang === 'en' ? 'en-US' : lang === 'mr' ? 'mr-IN' : 'hi-IN';
  return new Date(iso).toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function StudentDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [accessStatus, setAccessStatus] = useState<StatusValue>('PENDING');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const { t, language } = useLanguage();

  useEffect(() => {
    if (!id) return;
    Promise.all([getStudentById(id), getStudentAccess(id)]).then(([s, a]) => {
      setStudent(s ?? null);
      setAccessStatus(a?.status ?? 'PENDING');
      setLoading(false);
    });
  }, [id]);

  async function handleStatusConfirm(newStatus: StatusValue) {
    if (!id) return;
    await updateStudentAccessStatus(id, newStatus);
    setAccessStatus(newStatus);
    setShowModal(false);
  }

  if (loading) {
    return <div className={pageStyles.subtext}>{t('common.loading')}</div>;
  }

  if (!student) {
    return (
      <div>
        <p>{t('studentDetail.notFound')}</p>
        <button className={`${btnStyles.btn} ${btnStyles.btnGhost}`} onClick={() => navigate('/students')} style={{ marginTop: '1rem' }}>
          &larr; {t('studentDetail.backToList')}
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className={styles.breadcrumbRow}>
        <div>
          <nav className={pageStyles.breadcrumb}>
            <a className={pageStyles.breadcrumbLink} onClick={() => navigate('/students')}>{t('admission.breadcrumbStudents')}</a>
            <span className={pageStyles.breadcrumbSeparator}>/</span>
            <span className={pageStyles.breadcrumbCurrent}>{student.name}</span>
          </nav>
          <h1 className={pageStyles.heading}>{student.name}</h1>
        </div>
        <button className={`${btnStyles.btn} ${btnStyles.btnGhost}`} onClick={() => navigate('/students')}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          {t('studentDetail.backToList')}
        </button>
      </div>

      <div className={styles.bentoGrid}>
        {/* Left Column: Digital ID badge & Full data list */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>{t('studentDetail.admissionDetails')}</h2>
            <span className={`${pageStyles.status} ${accessStatus === 'ACTIVE' ? pageStyles.statusActive : pageStyles.statusPending}`}>
              {accessStatus}
            </span>
          </div>
          <div className={styles.cardBody}>
            {/* Digital ID Card Preview */}
            <div className={styles.idCardPreview}>
              <div className={styles.idCardTop}>
                <span className={styles.idCardBrand}>New Unique Computers &middot; Student ID</span>
                <span style={{ fontSize: '0.75rem', opacity: 0.8 }}>MSCIT Portal</span>
              </div>
              <div className={styles.idCardContent}>
                {student.photoPath ? (
                  <img src={student.photoPath} alt={student.name} className={styles.idCardPhoto} />
                ) : (
                  <div className={styles.idCardPhoto}>{student.name.charAt(0)}</div>
                )}
                <div className={styles.idCardDetails}>
                  <div className={styles.idCardName}>{student.name}</div>
                  <div className={styles.idCardPrn}>PRN: {student.studentId}</div>
                  <div style={{ fontSize: '0.75rem', opacity: 0.85, marginTop: '0.25rem' }}>Batch: {student.batchId}</div>
                </div>
              </div>
              <div className={styles.idCardBarcode} />
            </div>

            <dl className={styles.dl}>
              <div className={styles.dlRow}>
                <dt>{t('studentDetail.studentIdPrn')}</dt>
                <dd style={{ fontFamily: 'var(--font-mono)' }}>{student.studentId}</dd>
              </div>
              <div className={styles.dlRow}>
                <dt>{t('studentDetail.fullName')}</dt>
                <dd>{student.name}</dd>
              </div>
              <div className={styles.dlRow}>
                <dt>{t('studentDetail.email')}</dt>
                <dd>{student.email || '—'}</dd>
              </div>
              <div className={styles.dlRow}>
                <dt>{t('studentDetail.mobile')}</dt>
                <dd>{student.mobile || '—'}</dd>
              </div>
              <div className={styles.dlRow}>
                <dt>{t('studentDetail.batch')}</dt>
                <dd>{student.batchId}</dd>
              </div>
              <div className={styles.dlRow}>
                <dt>{t('studentDetail.course')}</dt>
                <dd>{student.courseInfo}</dd>
              </div>
              <div className={styles.dlRow}>
                <dt>{t('studentDetail.institute')}</dt>
                <dd>{student.instituteId}</dd>
              </div>
              <div className={styles.dlRow}>
                <dt>{t('studentDetail.created')}</dt>
                <dd>{formatDate(student.createdAt, language)}</dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Right Column: Access status & Performance */}
        <div className={styles.rightColumn}>
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>{t('studentDetail.accessStatus')}</h2>
            </div>
            <div className={styles.cardBody}>
              <div className={styles.statusRow}>
                <span style={{ color: 'var(--color-on-surface-subtle)', fontSize: '0.875rem' }}>Current State</span>
                <span className={`${pageStyles.status} ${
                  accessStatus === 'ACTIVE' ? pageStyles.statusActive :
                  accessStatus === 'PENDING' ? pageStyles.statusPending :
                  accessStatus === 'EXPIRED' ? pageStyles.statusExpired : pageStyles.statusRevoked
                }`}>
                  <span className={pageStyles.statusDot} />
                  {accessStatus}
                </span>
              </div>
              <div className={styles.statusActions}>
                <button className={`${btnStyles.btn} ${btnStyles.btnPrimary}`} onClick={() => setShowModal(true)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                  {t('studentDetail.updateStatus')}
                </button>
              </div>
            </div>
          </div>

          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>Academic Activity</h2>
            </div>
            <div className={styles.cardBody} style={{ textAlign: 'center', padding: '2rem 1.5rem' }}>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ color: 'var(--color-primary)', margin: '0 auto 0.75rem' }}>
                <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
              </svg>
              <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: 'var(--color-on-surface)' }}>Sync Engine Connected</div>
              <p style={{ fontSize: '0.8125rem', color: 'var(--color-on-surface-subtle)', marginTop: '0.25rem' }}>
                Student test results and practice metrics will automatically populate when synchronized from the student application.
              </p>
            </div>
          </div>
        </div>
      </div>

      {showModal && (
        <StatusUpdateModal
          studentName={student.name}
          currentStatus={accessStatus}
          onConfirm={handleStatusConfirm}
          onCancel={() => setShowModal(false)}
        />
      )}
    </div>
  );
}

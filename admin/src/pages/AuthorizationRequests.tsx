import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AuthorizationRequest, StudentProfile } from '../types';
import { getAuthorizationRequests, getStudentById } from '../services';
import { useLanguage } from '../contexts/LanguageContext';
import pageStyles from '../shared/styles/Page.module.css';
import styles from './AuthorizationRequests.module.css';

type TabFilter = 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED';

const AVATAR_COLORS = ['#1e3a8a', '#4f46e5', '#7c3aed', '#059669', '#d97706', '#dc2626'];

function getAvatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function formatRelativeTime(iso: string, lang: string) {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  const timeStr = d.toLocaleTimeString(lang === 'en' ? 'en-US' : lang === 'mr' ? 'mr-IN' : 'hi-IN', { hour: 'numeric', minute: '2-digit', hour12: true });

  if (diffDays === 0) return `${lang === 'en' ? 'Today' : 'आज'}, ${timeStr}`;
  if (diffDays === 1) return `${lang === 'en' ? 'Yesterday' : 'काल'}, ${timeStr}`;
  return d.toLocaleDateString(lang === 'en' ? 'en-US' : 'en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) + ', ' + timeStr;
}

const TAB_LABELS: Record<string, string> = {
  ALL: 'auth.all',
  PENDING: 'auth.pending',
  APPROVED: 'auth.approved',
  REJECTED: 'auth.rejected',
};

export default function AuthorizationRequests() {
  const [requests, setRequests] = useState<AuthorizationRequest[]>([]);
  const [students, setStudents] = useState<Map<string, StudentProfile>>(new Map());
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabFilter>('ALL');
  const navigate = useNavigate();
  const { t, language } = useLanguage();

  useEffect(() => {
    getAuthorizationRequests().then((reqs) => {
      setRequests(reqs);
      const ids = [...new Set(reqs.map((r) => r.studentProfileId))];
      Promise.all(ids.map((id) => getStudentById(id))).then((profiles) => {
        const map = new Map<string, StudentProfile>();
        profiles.forEach((p) => { if (p) map.set(p.id, p); });
        setStudents(map);
        setLoading(false);
      });
    });
  }, []);

  const counts = useMemo(() => ({
    ALL: requests.length,
    PENDING: requests.filter((r) => r.status === 'PENDING').length,
    APPROVED: requests.filter((r) => r.status === 'APPROVED').length,
    REJECTED: requests.filter((r) => r.status === 'REJECTED').length,
  }), [requests]);

  const filtered = useMemo(() => {
    if (activeTab === 'ALL') return requests;
    return requests.filter((r) => r.status === activeTab);
  }, [requests, activeTab]);

  if (loading) {
    return <div className={pageStyles.subtext}>{t('common.loading')}</div>;
  }

  return (
    <div>
      <nav className={pageStyles.breadcrumb}>
        <span className={pageStyles.breadcrumbLink}>Admin</span>
        <span className={pageStyles.breadcrumbSeparator}>/</span>
        <span className={pageStyles.breadcrumbCurrent}>{t('auth.title')}</span>
      </nav>

      <div className={pageStyles.pageHeader}>
        <div>
          <h1 className={pageStyles.heading}>{t('auth.title')}</h1>
          <p className={pageStyles.subtext}>Review and resolve device re-authorization requests from enrolled students</p>
        </div>
      </div>

      <div className={styles.listPanel}>
        <div className={styles.toolbar}>
          <div className={styles.tabs}>
            {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as TabFilter[]).map((tab) => (
              <button
                key={tab}
                className={`${styles.tab} ${activeTab === tab ? styles.tabActive : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                {t(TAB_LABELS[tab])}
                <span className={styles.tabCount}>{counts[tab]}</span>
              </button>
            ))}
          </div>
        </div>

        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>{t('auth.student')}</th>
                <th>{t('auth.id')} (PRN)</th>
                <th>{t('auth.requestedTime')}</th>
                <th>{t('dashboard.status')}</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className={styles.emptyRow}>
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ color: 'var(--color-outline)', margin: '0 auto 0.75rem' }}><rect width="18" height="18" x="3" y="3" rx="2"/><path d="m9 12 2 2 4-4"/></svg>
                    <div style={{ fontWeight: 600, color: 'var(--color-on-surface)' }}>{t('auth.noRequests')}</div>
                    <div style={{ fontSize: '0.75rem', marginTop: '0.25rem' }}>No requests in this queue category</div>
                  </td>
                </tr>
              ) : (
                filtered.map((r) => {
                  const s = students.get(r.studentProfileId);
                  return (
                    <tr
                      key={r.id}
                      className={styles.tableRow}
                      onClick={() => navigate(`/authorization-requests/${r.id}`)}
                    >
                      <td>
                        <div className={styles.studentCell}>
                          {s?.photoPath ? (
                            <img src={s.photoPath} alt={r.studentName} className={styles.avatarImg} />
                          ) : (
                            <div className={styles.avatarInitial} style={{ background: getAvatarColor(r.studentName) }}>
                              {r.studentName.charAt(0)}
                            </div>
                          )}
                          <div>
                            <div className={styles.studentName}>{r.studentName}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--color-on-surface-subtle)' }}>Batch: {s?.batchId ?? 'N/A'}</div>
                          </div>
                        </div>
                      </td>
                      <td><span className={styles.idCell}>{r.studentId}</span></td>
                      <td className={styles.timeCell}>{formatRelativeTime(r.requestedAt, language)}</td>
                      <td>
                        <span className={`${styles.statusBadge} ${
                          r.status === 'PENDING' ? styles.statusPending :
                          r.status === 'APPROVED' ? styles.statusApproved : styles.statusRejected
                        }`}>
                          <span className={styles.dot} />
                          {t(`auth.${r.status.toLowerCase()}`)}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--color-primary)' }}>
                          Review &rarr;
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

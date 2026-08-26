import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { DashboardStats, Batch, AuthorizationRequest } from '../types';
import { getDashboardStats, getBatches, getAuthorizationRequests, approveAuthorizationRequest, rejectAuthorizationRequest } from '../services';
import { useLanguage } from '../contexts/LanguageContext';
import {
  StudentsIcon,
  CheckIcon,
  CrossIcon,
  ClockIcon,
  BatchIcon,
  AdmitIcon,
  BroadcastIcon,
  AuthIcon,
} from '../shared/icons';
import pageStyles from '../shared/styles/Page.module.css';
import btnStyles from '../shared/styles/Buttons.module.css';
import styles from './Dashboard.module.css';

const AVATAR_COLORS = ['#1e3a8a', '#4f46e5', '#7c3aed', '#059669', '#d97706', '#dc2626'];

function getAvatarColor(str: string) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [authRequests, setAuthRequests] = useState<AuthorizationRequest[]>([]);
  const navigate = useNavigate();
  const { t } = useLanguage();

  useEffect(() => {
    Promise.all([getDashboardStats(), getBatches(), getAuthorizationRequests()]).then(([s, b, a]) => {
      setStats(s);
      setBatches(b);
      setAuthRequests(a);
    });
  }, []);

  async function handleQuickApprove(id: string) {
    await approveAuthorizationRequest(id);
    setAuthRequests((prev) => prev.map((r) => r.id === id ? { ...r, status: 'APPROVED' } : r));
    setStats((prev) => prev ? { ...prev, pendingAuthorizations: Math.max(0, prev.pendingAuthorizations - 1) } : prev);
  }

  async function handleQuickReject(id: string) {
    await rejectAuthorizationRequest(id);
    setAuthRequests((prev) => prev.map((r) => r.id === id ? { ...r, status: 'REJECTED' } : r));
    setStats((prev) => prev ? { ...prev, pendingAuthorizations: Math.max(0, prev.pendingAuthorizations - 1) } : prev);
  }

  if (!stats) {
    return (
      <div className={pageStyles.subtext} role="status" aria-live="polite">
        {t('common.loading')}
      </div>
    );
  }

  const availableCapacity = batches
    .filter((b) => b.status === 'ACTIVE')
    .reduce((sum, b) => sum + (b.capacity - b.enrolledCount), 0);

  const pendingAuth = authRequests.filter((r) => r.status === 'PENDING');
  const activeRate = stats.totalStudents > 0 ? Math.round((stats.activeStudents / stats.totalStudents) * 100) : 0;

  return (
    <div>
      <div className={styles.dashboardHeader}>
        <div>
          <h1 className={styles.welcomeTitle}>{t('dashboard.title')}</h1>
          <p className={styles.welcomeSubtitle}>Institute Operational Telemetry & Live Controls</p>
        </div>
        <div className={styles.quickActions}>
          <button className={`${btnStyles.btn} ${btnStyles.btnPrimary}`} onClick={() => navigate('/students/admit')}>
            <AdmitIcon size={16} />
            {t('students.addStudent')}
          </button>
          <button className={`${btnStyles.btn} ${btnStyles.btnGhost}`} onClick={() => navigate('/broadcasts')}>
            <BroadcastIcon size={16} />
            {t('broadcast.create')}
          </button>
        </div>
      </div>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statCardTop}>
            <div>
              <span className={styles.statLabel}>{t('dashboard.totalStudents')}</span>
              <div className={styles.statValue}>{stats.totalStudents.toLocaleString()}</div>
            </div>
            <div className={`${styles.statIconWrap} ${styles.statIconPrimary}`}>
              <StudentsIcon size={22} />
            </div>
          </div>
          <div className={styles.statFooter}>
            <span>{t('dashboard.enrolledAll')}</span>
            <span style={{ color: 'var(--color-success)', fontWeight: 600 }}>Active Roster</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statCardTop}>
            <div>
              <span className={styles.statLabel}>{t('dashboard.activeStudents')}</span>
              <div className={styles.statValue}>{stats.activeStudents.toLocaleString()}</div>
            </div>
            <div className={`${styles.statIconWrap} ${styles.statIconSuccess}`}>
              <CheckIcon size={22} />
            </div>
          </div>
          <div className={styles.statFooter}>
            <span>{activeRate}% Participation</span>
            <span style={{ color: 'var(--color-success)', fontWeight: 600 }}>↑ Nominal</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statCardTop}>
            <div>
              <span className={styles.statLabel}>{t('dashboard.pendingAuthorizations')}</span>
              <div className={styles.statValue} style={{ color: stats.pendingAuthorizations > 0 ? 'var(--color-warning)' : 'inherit' }}>
                {stats.pendingAuthorizations}
              </div>
            </div>
            <div className={`${styles.statIconWrap} ${styles.statIconWarning}`}>
              <ClockIcon size={22} />
            </div>
          </div>
          <div className={styles.statFooter}>
            <span>{t('dashboard.requiresReview')}</span>
            {stats.pendingAuthorizations > 0 && (
              <button
                className={`${btnStyles.btn} ${btnStyles.btnGhost}`}
                style={{ height: 'auto', padding: '0 0.375rem', fontSize: '0.6875rem' }}
                onClick={() => navigate('/authorization-requests')}
              >
                Review &rarr;
              </button>
            )}
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statCardTop}>
            <div>
              <span className={styles.statLabel}>{t('dashboard.batchesConfigured')}</span>
              <div className={styles.statValue}>{stats.totalBatches}</div>
            </div>
            <div className={`${styles.statIconWrap} ${styles.statIconPurple}`}>
              <BatchIcon size={22} />
            </div>
          </div>
          <div className={styles.statFooter}>
            <span>{availableCapacity} Seats Available</span>
            <span style={{ color: 'var(--color-primary)', fontWeight: 600 }}>Capacity OK</span>
          </div>
        </div>
      </div>

      <div className={styles.gridTwoCols}>
        {/* Batch Capacity Heatmap */}
        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <div className={styles.panelTitle}>
              <BatchIcon size={18} />
              {t('dashboard.batchCapacity')}
            </div>
            <button className={styles.panelActionBtn} onClick={() => navigate('/batches')}>
              Manage Batches &rarr;
            </button>
          </div>
          <div className={styles.tableWrapper}>
            <table className={styles.batchTable}>
              <thead>
                <tr>
                  <th>{t('batches.name')}</th>
                  <th>Seat Occupancy</th>
                  <th>Remaining</th>
                  <th>{t('batches.status')}</th>
                </tr>
              </thead>
              <tbody>
                {batches.map((b) => {
                  const remaining = b.capacity - b.enrolledCount;
                  const pct = b.capacity > 0 ? Math.round((b.enrolledCount / b.capacity) * 100) : 0;
                  const barColor = pct >= 95 ? 'var(--color-error)' : pct >= 75 ? 'var(--color-warning)' : 'var(--color-success)';

                  return (
                    <tr key={b.batchId}>
                      <td style={{ fontWeight: 600 }}>{b.batchName}</td>
                      <td className={styles.batchCapacityCell}>
                        <div className={styles.batchCapacityBar}>
                          <div className={styles.batchCapacityFill} style={{ width: `${pct}%`, background: barColor }} />
                        </div>
                        <div className={styles.batchCapacityText}>
                          <span>{b.enrolledCount} / {b.capacity}</span>
                          <span>{pct}%</span>
                        </div>
                      </td>
                      <td style={{ fontWeight: 600, color: remaining === 0 ? 'var(--color-error)' : 'var(--color-on-surface)' }}>
                        {remaining} {remaining === 1 ? 'seat' : 'seats'}
                      </td>
                      <td>
                        <span className={`${pageStyles.status} ${b.status === 'ACTIVE' ? pageStyles.statusActive : b.status === 'FULL' ? pageStyles.statusFull : pageStyles.statusInactive}`}>
                          <span className={pageStyles.statusDot} />
                          {b.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pending Authorization Triage */}
        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <div className={styles.panelTitle}>
              <AuthIcon size={18} />
              {t('dashboard.authRequests')}
            </div>
            <button className={styles.panelActionBtn} onClick={() => navigate('/authorization-requests')}>
              View Queue ({pendingAuth.length}) &rarr;
            </button>
          </div>
          <div className={styles.panelBody}>
            {pendingAuth.length === 0 ? (
              <div className={styles.emptyState}>
                <CheckIcon size={36} color="var(--color-success)" style={{ marginBottom: '0.5rem' }} />
                <div style={{ fontWeight: 600, color: 'var(--color-on-surface)' }}>{t('dashboard.noPending')}</div>
                <div style={{ fontSize: '0.75rem', marginTop: '0.25rem' }}>All student re-authorizations are resolved</div>
              </div>
            ) : (
              <ul className={styles.authList}>
                {pendingAuth.slice(0, 3).map((req) => (
                  <li key={req.id} className={styles.authItem}>
                    <div className={styles.authItemLeft}>
                      <div className={styles.authAvatar} style={{ background: getAvatarColor(req.studentName) }}>
                        {req.studentName.charAt(0)}
                      </div>
                      <div>
                        <div className={styles.authName}>{req.studentName}</div>
                        <div className={styles.authMeta}>PRN: {req.prn} &middot; {new Date(req.requestedAt).toLocaleDateString()}</div>
                      </div>
                    </div>
                    <div className={styles.authActions}>
                      <button className={styles.rejectMiniBtn} onClick={() => handleQuickReject(req.id)} title="Reject">
                        <CrossIcon size={14} strokeWidth={2.5} />
                      </button>
                      <button className={styles.approveMiniBtn} onClick={() => handleQuickApprove(req.id)} title="Approve">
                        <CheckIcon size={14} strokeWidth={3} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

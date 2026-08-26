import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import type { StudentWithAccess, Batch } from '../types';
import { getStudents, getBatches } from '../services';
import { useLanguage } from '../contexts/LanguageContext';
import {
  SearchIcon,
  ImportIcon,
  AdmitIcon,
  CrossIcon,
  ArrowRightIcon,
  ArrowLeftIcon,
} from '../shared/icons';
import pageStyles from '../shared/styles/Page.module.css';
import btnStyles from '../shared/styles/Buttons.module.css';
import styles from './StudentList.module.css';

const PAGE_SIZE = 8;
const AVATAR_COLORS = ['#1e3a8a', '#4f46e5', '#7c3aed', '#059669', '#d97706', '#dc2626'];

function getAvatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function StudentList() {
  const [students, setStudents] = useState<StudentWithAccess[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [search, setSearch] = useState('');
  const [batchFilter, setBatchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [quickViewStudent, setQuickViewStudent] = useState<StudentWithAccess | null>(null);

  const navigate = useNavigate();
  const { t } = useLanguage();

  useEffect(() => {
    getStudents().then(setStudents);
    getBatches().then(setBatches);
  }, []);

  const batchMap = useMemo(() => {
    const m = new Map<string, string>();
    batches.forEach((b) => m.set(b.batchId, b.batchName));
    return m;
  }, [batches]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return students.filter((s) => {
      const matchSearch = s.name.toLowerCase().includes(q) || s.studentId.toLowerCase().includes(q);
      const matchBatch = !batchFilter || s.batchId === batchFilter;
      const matchStatus = !statusFilter || s.accessStatus === statusFilter;
      return matchSearch && matchBatch && matchStatus;
    });
  }, [students, search, batchFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.heading}>{t('students.title')}</h1>
          <p className={styles.subtext}>{t('students.subtitle')}</p>
        </div>
        <div className={styles.headerActions}>
          <button className={`${btnStyles.btn} ${btnStyles.btnGhost}`} onClick={() => navigate('/students/import')}>
            <ImportIcon size={16} />
            {t('nav.import')}
          </button>
          <button className={`${btnStyles.btn} ${btnStyles.btnPrimary}`} onClick={() => navigate('/students/admit')}>
            <AdmitIcon size={16} />
            {t('students.addStudent')}
          </button>
        </div>
      </div>

      <div className={styles.filterBar}>
        <div className={styles.searchWrapper}>
          <SearchIcon size={16} className={styles.searchIcon} />
          <input
            className={styles.searchInput}
            placeholder={t('students.searchPlaceholder')}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <div className={styles.selectWrapper}>
          <select
            className={styles.select}
            value={batchFilter}
            onChange={(e) => { setBatchFilter(e.target.value); setPage(1); }}
          >
            <option value="">{t('students.allBatches')}</option>
            {batches.map((b) => (
              <option key={b.batchId} value={b.batchId}>{b.batchName}</option>
            ))}
          </select>
          <svg className={styles.selectChevron} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6"/></svg>
        </div>
        <div className={styles.selectWrapper}>
          <select
            className={styles.select}
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          >
            <option value="">{t('students.allStatuses')}</option>
            <option value="ACTIVE">Active</option>
            <option value="PENDING">Pending</option>
            <option value="EXPIRED">Expired</option>
            <option value="REVOKED">Revoked</option>
          </select>
          <svg className={styles.selectChevron} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6"/></svg>
        </div>
      </div>

      <div className={styles.tableContainer}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.thAvatar}></th>
              <th>{t('students.name')}</th>
              <th>{t('students.prn')}</th>
              <th>{t('students.batch')}</th>
              <th>{t('dashboard.status')}</th>
              <th>{t('students.admissionDate')}</th>
              <th style={{ textAlign: 'right' }}>{t('students.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--color-on-surface-subtle)' }}>
                  {t('students.noStudents')}
                </td>
              </tr>
            ) : (
              paged.map((s) => (
                <tr key={s.id}>
                  <td>
                    {s.photoPath ? (
                      <img src={s.photoPath} alt={s.name} className={styles.avatarImg} />
                    ) : (
                      <div className={styles.avatarInitial} style={{ background: getAvatarColor(s.name) }}>
                        {s.name.charAt(0)}
                      </div>
                    )}
                  </td>
                  <td className={styles.nameCell}>{s.name}</td>
                  <td><span className={styles.prnBadge}>{s.studentId}</span></td>
                  <td>{batchMap.get(s.batchId) ?? s.batchId}</td>
                  <td>
                    <span className={`${pageStyles.status} ${
                      s.accessStatus === 'ACTIVE' ? pageStyles.statusActive :
                      s.accessStatus === 'PENDING' ? pageStyles.statusPending :
                      s.accessStatus === 'EXPIRED' ? pageStyles.statusExpired : pageStyles.statusRevoked
                    }`}>
                      <span className={pageStyles.statusDot} />
                      {s.accessStatus}
                    </span>
                  </td>
                  <td>{formatDate(s.createdAt)}</td>
                  <td>
                    <div className={styles.actionsCell} style={{ justifyContent: 'flex-end' }}>
                      <button className={styles.iconBtn} title="Quick Preview" onClick={() => setQuickViewStudent(s)}>
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                      </button>
                      <button className={styles.iconBtn} title="Full Profile" onClick={() => navigate(`/students/${s.id}`)}>
                        <ArrowRightIcon size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className={styles.pagination}>
        <span className={styles.paginationInfo}>
          Showing {filtered.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1} to{' '}
          {Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length} students
        </span>
        <div className={styles.paginationButtons}>
          <button className={styles.pageBtn} disabled={currentPage <= 1} onClick={() => setPage((p) => p - 1)}>
            <ArrowLeftIcon size={14} />
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              className={`${styles.pageBtn} ${n === currentPage ? styles.pageBtnActive : ''}`}
              onClick={() => setPage(n)}
            >
              {n}
            </button>
          ))}
          <button className={styles.pageBtn} disabled={currentPage >= totalPages} onClick={() => setPage((p) => p + 1)}>
            <ArrowRightIcon size={14} />
          </button>
        </div>
      </div>

      {/* Slide-over quick preview */}
      {quickViewStudent && (
        <>
          <div className={styles.slideOverBackdrop} onClick={() => setQuickViewStudent(null)} />
          <div className={styles.slideOver}>
            <div className={styles.slideOverHeader}>
              <span className={styles.slideOverTitle}>Student Overview</span>
              <button className={styles.iconBtn} onClick={() => setQuickViewStudent(null)}>
                <CrossIcon size={16} />
              </button>
            </div>
            <div className={styles.slideOverBody}>
              <div style={{ textAlign: 'center', padding: '1rem 0' }}>
                <div style={{
                  width: '4.5rem',
                  height: '4.5rem',
                  borderRadius: 'var(--radius-xl)',
                  background: getAvatarColor(quickViewStudent.name),
                  color: '#ffffff',
                  fontSize: '1.75rem',
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 0.75rem',
                }}>
                  {quickViewStudent.name.charAt(0)}
                </div>
                <h3 style={{ fontSize: '1.125rem', fontWeight: 700 }}>{quickViewStudent.name}</h3>
                <span className={styles.prnBadge} style={{ marginTop: '0.25rem', display: 'inline-block' }}>
                  {quickViewStudent.studentId}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem', marginTop: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', borderBottom: '1px solid var(--color-outline-variant)', paddingBottom: '0.5rem' }}>
                  <span style={{ color: 'var(--color-on-surface-subtle)' }}>Batch</span>
                  <span style={{ fontWeight: 600 }}>{batchMap.get(quickViewStudent.batchId) ?? quickViewStudent.batchId}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', borderBottom: '1px solid var(--color-outline-variant)', paddingBottom: '0.5rem' }}>
                  <span style={{ color: 'var(--color-on-surface-subtle)' }}>Course</span>
                  <span style={{ fontWeight: 600 }}>{quickViewStudent.courseInfo}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', borderBottom: '1px solid var(--color-outline-variant)', paddingBottom: '0.5rem' }}>
                  <span style={{ color: 'var(--color-on-surface-subtle)' }}>Access Status</span>
                  <span className={`${pageStyles.status} ${quickViewStudent.accessStatus === 'ACTIVE' ? pageStyles.statusActive : pageStyles.statusPending}`}>
                    {quickViewStudent.accessStatus}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', borderBottom: '1px solid var(--color-outline-variant)', paddingBottom: '0.5rem' }}>
                  <span style={{ color: 'var(--color-on-surface-subtle)' }}>Joined</span>
                  <span>{formatDate(quickViewStudent.createdAt)}</span>
                </div>
              </div>

              <div style={{ marginTop: '1.5rem', display: 'flex', gap: '0.5rem' }}>
                <button
                  className={`${btnStyles.btn} ${btnStyles.btnPrimary}`}
                  style={{ width: '100%' }}
                  onClick={() => {
                    const id = quickViewStudent.id;
                    setQuickViewStudent(null);
                    navigate(`/students/${id}`);
                  }}
                >
                  View Full Profile &rarr;
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

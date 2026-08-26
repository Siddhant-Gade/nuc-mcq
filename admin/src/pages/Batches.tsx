import { useEffect, useState, useMemo } from 'react';
import type { Batch } from '../types';
import { getBatches, createBatch, deleteBatch } from '../services';
import { useLanguage } from '../contexts/LanguageContext';
import CreateBatchModal from '../components/CreateBatchModal';
import ConfirmModal from '../components/ConfirmModal';
import pageStyles from '../shared/styles/Page.module.css';
import btnStyles from '../shared/styles/Buttons.module.css';
import styles from './Batches.module.css';

export default function Batches() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Batch | null>(null);
  const { t } = useLanguage();

  useEffect(() => {
    getBatches().then((b) => { setBatches(b); setLoading(false); });
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return batches.filter((b) => b.batchName.toLowerCase().includes(q) || b.batchId.toLowerCase().includes(q));
  }, [batches, search]);

  async function handleCreate(data: { batchId: string; batchName: string; instituteId: string; capacity: number }) {
    const newBatch = await createBatch({
      ...data,
      enrolledCount: 0,
      status: 'ACTIVE',
    });
    setBatches((prev) => [...prev, newBatch]);
    setShowCreate(false);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await deleteBatch(deleteTarget.batchId);
    setBatches((prev) => prev.filter((b) => b.batchId !== deleteTarget.batchId));
    setDeleteTarget(null);
  }

  if (loading) {
    return <div className={pageStyles.subtext}>{t('common.loading')}</div>;
  }

  return (
    <div>
      <nav className={pageStyles.breadcrumb}>
        <span className={pageStyles.breadcrumbLink}>Admin</span>
        <span className={pageStyles.breadcrumbSeparator}>/</span>
        <span className={pageStyles.breadcrumbCurrent}>{t('batches.title')}</span>
      </nav>

      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.heading}>{t('batches.title')}</h1>
          <p className={styles.subtext}>{t('batches.subtitle')}</p>
        </div>
        <button className={`${btnStyles.btn} ${btnStyles.btnPrimary}`} onClick={() => setShowCreate(true)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          {t('batches.createBatch')}
        </button>
      </div>

      <div className={styles.filterBar}>
        <div className={styles.searchWrapper}>
          <svg className={styles.searchIcon} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
          </svg>
          <input
            className={styles.searchInput}
            placeholder={t('batches.searchPlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className={styles.tableContainer}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>{t('batches.batchName')}</th>
              <th>{t('batches.batchId')}</th>
              <th style={{ textAlign: 'center' }}>Seat Utilization</th>
              <th style={{ textAlign: 'center' }}>{t('batches.enrolled')} / {t('batches.capacity')}</th>
              <th style={{ textAlign: 'center' }}>{t('batches.remaining')}</th>
              <th>{t('batches.status')}</th>
              <th style={{ textAlign: 'right' }}>{t('batches.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-on-surface-subtle)' }}>
                  {t('batches.noBatches')}
                </td>
              </tr>
            ) : (
              filtered.map((b) => {
                const remaining = b.capacity - b.enrolledCount;
                const pct = b.capacity > 0 ? Math.round((b.enrolledCount / b.capacity) * 100) : 0;
                const fillBg = pct >= 95 ? 'var(--color-error)' : pct >= 75 ? 'var(--color-warning)' : 'var(--color-success)';

                return (
                  <tr key={b.batchId}>
                    <td className={styles.nameCell}>{b.batchName}</td>
                    <td><span className={styles.idCell}>{b.batchId}</span></td>
                    <td style={{ textAlign: 'center' }}>
                      <div className={styles.capacityBar}>
                        <div className={styles.capacityFill} style={{ width: `${pct}%`, background: fillBg }} />
                      </div>
                      <span style={{ fontSize: '0.6875rem', color: 'var(--color-on-surface-subtle)' }}>{pct}% Filled</span>
                    </td>
                    <td style={{ textAlign: 'center', fontWeight: 600 }}>{b.enrolledCount} / {b.capacity}</td>
                    <td style={{ textAlign: 'center', fontWeight: 700, color: remaining === 0 ? 'var(--color-error)' : 'var(--color-success)' }}>
                      {remaining}
                    </td>
                    <td>
                      <span className={`${pageStyles.status} ${b.status === 'ACTIVE' ? pageStyles.statusActive : b.status === 'FULL' ? pageStyles.statusFull : pageStyles.statusInactive}`}>
                        <span className={pageStyles.statusDot} />
                        {b.status}
                      </span>
                    </td>
                    <td className={styles.actionsCell}>
                      <button
                        className={styles.deleteBtn}
                        title={t('batches.delete')}
                        onClick={() => setDeleteTarget(b)}
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {showCreate && (
        <CreateBatchModal
          onConfirm={handleCreate}
          onCancel={() => setShowCreate(false)}
        />
      )}

      {deleteTarget && (
        <ConfirmModal
          title={t('batches.deleteTitle')}
          message={t('batches.deleteMsg')}
          fields={[{ label: t('batches.batchName'), value: deleteTarget.batchName }]}
          confirmLabel={t('batches.confirmDelete')}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}

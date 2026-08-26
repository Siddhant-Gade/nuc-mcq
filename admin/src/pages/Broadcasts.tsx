import { useEffect, useState, useMemo, useCallback } from 'react';
import type { Broadcast } from '../types';
import { getBroadcasts, createBroadcast, updateBroadcast, publishBroadcast, deleteBroadcast } from '../services';
import { useLanguage } from '../contexts/LanguageContext';
import ConfirmModal from '../components/ConfirmModal';
import BroadcastFormModal from '../components/BroadcastFormModal';
import pageStyles from '../shared/styles/Page.module.css';
import btnStyles from '../shared/styles/Buttons.module.css';
import styles from './Broadcasts.module.css';

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function Broadcasts() {
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingBroadcast, setEditingBroadcast] = useState<Broadcast | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Broadcast | null>(null);
  const { t } = useLanguage();

  const loadBroadcasts = useCallback(() => {
    setLoading(true);
    setError(null);
    getBroadcasts()
      .then((b) => { setBroadcasts(b); setLoading(false); })
      .catch(() => { setError(t('common.loadError')); setLoading(false); });
  }, [t]);

  useEffect(() => {
    loadBroadcasts();
  }, [loadBroadcasts]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return broadcasts.filter((b) => b.title.toLowerCase().includes(q) || b.message.toLowerCase().includes(q));
  }, [broadcasts, search]);

  function handleCreate() {
    setEditingBroadcast(null);
    setShowForm(true);
  }

  function handleEdit(b: Broadcast) {
    setEditingBroadcast(b);
    setShowForm(true);
  }

  async function handleFormConfirm(data: { title: string; message: string }, action: 'draft' | 'publish') {
    try {
      if (editingBroadcast) {
        if (action === 'publish') {
          const updated = await updateBroadcast(editingBroadcast.id, { title: data.title, message: data.message, status: 'PUBLISHED' });
          setBroadcasts((prev) => prev.map((b) => b.id === updated.id ? updated : b));
        } else {
          const updated = await updateBroadcast(editingBroadcast.id, { title: data.title, message: data.message });
          setBroadcasts((prev) => prev.map((b) => b.id === updated.id ? updated : b));
        }
      } else {
        if (action === 'publish') {
          const created = await createBroadcast({ title: data.title, message: data.message, status: 'PUBLISHED' });
          const published = await publishBroadcast(created.id);
          setBroadcasts((prev) => [...prev, published]);
        } else {
          const created = await createBroadcast({ title: data.title, message: data.message, status: 'DRAFT' });
          setBroadcasts((prev) => [...prev, created]);
        }
      }
      setShowForm(false);
      setEditingBroadcast(null);
    } catch {
      setError(t('common.actionError'));
    }
  }

  async function handlePublish(b: Broadcast) {
    try {
      const published = await publishBroadcast(b.id);
      setBroadcasts((prev) => prev.map((x) => x.id === published.id ? published : x));
    } catch {
      setError(t('common.actionError'));
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await deleteBroadcast(deleteTarget.id);
      setBroadcasts((prev) => prev.filter((b) => b.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch {
      setError(t('common.actionError'));
      setDeleteTarget(null);
    }
  }

  if (loading) {
    return <div className={pageStyles.subtext}>{t('common.loading')}</div>;
  }

  return (
    <div>
      <nav className={pageStyles.breadcrumb}>
        <span className={pageStyles.breadcrumbLink}>Admin</span>
        <span className={pageStyles.breadcrumbSeparator}>/</span>
        <span className={pageStyles.breadcrumbCurrent}>{t('broadcast.title')}</span>
      </nav>

      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.heading}>{t('broadcast.title')}</h1>
          <p className={styles.subtext}>{t('broadcast.subtitle')}</p>
        </div>
        <button className={`${btnStyles.btn} ${btnStyles.btnPrimary}`} onClick={handleCreate}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          {t('broadcast.create')}
        </button>
      </div>

      {error && (
        <div className={pageStyles.errorBanner}>
          <span>{error}</span>
          <button className={pageStyles.errorRetryBtn} onClick={loadBroadcasts}>{t('common.retry')}</button>
        </div>
      )}

      <div className={styles.filterBar}>
        <div className={styles.searchWrapper}>
          <svg className={styles.searchIcon} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
          </svg>
          <input
            className={styles.searchInput}
            placeholder={t('broadcast.searchPlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className={styles.tableContainer}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>{t('broadcast.titleHeader')}</th>
              <th>{t('broadcast.message')}</th>
              <th>{t('broadcast.status')}</th>
              <th>{t('broadcast.created')}</th>
              <th>{t('broadcast.published')}</th>
              <th style={{ textAlign: 'right' }}>{t('broadcast.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-on-surface-subtle)' }}>
                  {t('broadcast.noBroadcasts')}
                </td>
              </tr>
            ) : (
              filtered.map((b) => (
                <tr key={b.id}>
                  <td className={styles.nameCell}>{b.title}</td>
                  <td className={styles.messageCell}>{b.message}</td>
                  <td>
                    <span className={`${pageStyles.status} ${b.status === 'PUBLISHED' ? pageStyles.statusActive : pageStyles.statusDraft}`}>
                      <span className={pageStyles.statusDot} />
                      {b.status === 'PUBLISHED' ? t('broadcast.publishedStatus') : t('broadcast.draft')}
                    </span>
                  </td>
                  <td className={styles.dateCell}>{formatDate(b.createdAt)}</td>
                  <td className={styles.dateCell}>{formatDate(b.publishedAt)}</td>
                  <td className={styles.actionsCell}>
                    {b.status === 'DRAFT' && (
                      <button className={`${styles.iconBtn} ${styles.publishBtn}`} title={t('broadcast.publish')} onClick={() => handlePublish(b)}>
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                      </button>
                    )}
                    <button className={styles.iconBtn} title={t('broadcast.edit')} onClick={() => handleEdit(b)}>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                    </button>
                    <button className={`${styles.iconBtn} ${styles.deleteBtn}`} title={t('broadcast.delete')} onClick={() => setDeleteTarget(b)}>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <BroadcastFormModal
          broadcast={editingBroadcast}
          onConfirm={handleFormConfirm}
          onCancel={() => { setShowForm(false); setEditingBroadcast(null); }}
        />
      )}

      {deleteTarget && (
        <ConfirmModal
          title={t('broadcast.deleteTitle')}
          message={t('broadcast.deleteMsg')}
          fields={[{ label: t('broadcast.titleLabel'), value: deleteTarget.title }]}
          confirmLabel={t('broadcast.confirmDelete')}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}

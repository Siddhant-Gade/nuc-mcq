import { useEffect, useState, useMemo, useCallback } from 'react';
import type { StudyMaterial } from '../types';
import { getStudyMaterials, createStudyMaterial, updateStudyMaterial, publishStudyMaterial, deleteStudyMaterial } from '../services';
import { useLanguage } from '../contexts/LanguageContext';
import ConfirmModal from '../components/ConfirmModal';
import StudyMaterialFormModal from '../components/StudyMaterialFormModal';
import pageStyles from '../shared/styles/Page.module.css';
import btnStyles from '../shared/styles/Buttons.module.css';
import styles from './StudyMaterials.module.css';

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function fileTypeName(mime: string): string {
  if (mime.includes('pdf')) return 'PDF Document';
  if (mime.includes('wordprocessingml') || mime.includes('msword')) return 'Word Doc';
  if (mime.includes('presentationml') || mime.includes('powerpoint')) return 'PowerPoint';
  return 'File';
}

export default function StudyMaterials() {
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<StudyMaterial | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StudyMaterial | null>(null);
  const { t } = useLanguage();

  const loadMaterials = useCallback(() => {
    setLoading(true);
    setError(null);
    getStudyMaterials()
      .then((m) => { setMaterials(m); setLoading(false); })
      .catch(() => { setError(t('common.loadError')); setLoading(false); });
  }, [t]);

  useEffect(() => {
    loadMaterials();
  }, [loadMaterials]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return materials.filter((m) => m.title.toLowerCase().includes(q) || m.fileName.toLowerCase().includes(q));
  }, [materials, search]);

  function handleUpload() {
    setEditingMaterial(null);
    setShowForm(true);
  }

  function handleEdit(m: StudyMaterial) {
    setEditingMaterial(m);
    setShowForm(true);
  }

  async function handleFormConfirm(data: { title: string; description: string; file: File | null }, action: 'draft' | 'publish') {
    try {
      if (editingMaterial) {
        const updateData: Partial<Pick<StudyMaterial, 'title' | 'description' | 'status'>> = {
          title: data.title,
          description: data.description,
        };
        if (action === 'publish') updateData.status = 'PUBLISHED';
        const updated = await updateStudyMaterial(editingMaterial.id, updateData);
        setMaterials((prev) => prev.map((m) => m.id === updated.id ? updated : m));
      } else if (data.file) {
        const created = await createStudyMaterial({
          title: data.title,
          description: data.description,
          fileName: data.file.name,
          fileType: data.file.type || 'application/pdf',
          fileSize: data.file.size,
          status: action === 'publish' ? 'PUBLISHED' : 'DRAFT',
        });
        if (action === 'publish') {
          const published = await publishStudyMaterial(created.id);
          setMaterials((prev) => [...prev, published]);
        } else {
          setMaterials((prev) => [...prev, created]);
        }
      }
      setShowForm(false);
      setEditingMaterial(null);
    } catch {
      setError(t('common.actionError'));
    }
  }

  async function handlePublish(m: StudyMaterial) {
    try {
      const published = await publishStudyMaterial(m.id);
      setMaterials((prev) => prev.map((x) => x.id === published.id ? published : x));
    } catch {
      setError(t('common.actionError'));
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await deleteStudyMaterial(deleteTarget.id);
      setMaterials((prev) => prev.filter((m) => m.id !== deleteTarget.id));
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
        <span className={pageStyles.breadcrumbCurrent}>{t('material.title')}</span>
      </nav>

      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.heading}>{t('material.title')}</h1>
          <p className={styles.subtext}>{t('material.subtitle')}</p>
        </div>
        <button className={`${btnStyles.btn} ${btnStyles.btnPrimary}`} onClick={handleUpload}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          {t('material.upload')}
        </button>
      </div>

      {error && (
        <div className={pageStyles.errorBanner}>
          <span>{error}</span>
          <button className={pageStyles.errorRetryBtn} onClick={loadMaterials}>{t('common.retry')}</button>
        </div>
      )}

      <div className={styles.filterBar}>
        <div className={styles.searchWrapper}>
          <svg className={styles.searchIcon} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
          </svg>
          <input
            className={styles.searchInput}
            placeholder={t('material.searchPlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className={styles.tableContainer}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>{t('material.titleHeader')}</th>
              <th>{t('material.fileName')}</th>
              <th>Type</th>
              <th>{t('material.fileSize')}</th>
              <th>{t('material.status')}</th>
              <th>{t('material.created')}</th>
              <th style={{ textAlign: 'right' }}>{t('material.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-on-surface-subtle)' }}>
                  {t('material.noMaterials')}
                </td>
              </tr>
            ) : (
              filtered.map((m) => (
                <tr key={m.id}>
                  <td className={styles.nameCell}>{m.title}</td>
                  <td><span className={styles.fileCell}>{m.fileName}</span></td>
                  <td><span className={styles.typeBadge}>{fileTypeName(m.fileType)}</span></td>
                  <td className={styles.sizeCell}>{formatFileSize(m.fileSize)}</td>
                  <td>
                    <span className={`${pageStyles.status} ${m.status === 'PUBLISHED' ? pageStyles.statusActive : pageStyles.statusDraft}`}>
                      <span className={pageStyles.statusDot} />
                      {m.status === 'PUBLISHED' ? t('material.publishedStatus') : t('material.draft')}
                    </span>
                  </td>
                  <td className={styles.dateCell}>{formatDate(m.createdAt)}</td>
                  <td className={styles.actionsCell}>
                    {m.status === 'DRAFT' && (
                      <button className={`${styles.iconBtn} ${styles.publishBtn}`} title={t('material.publish')} onClick={() => handlePublish(m)}>
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                      </button>
                    )}
                    <button className={styles.iconBtn} title={t('material.edit')} onClick={() => handleEdit(m)}>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                    </button>
                    <button className={`${styles.iconBtn} ${styles.deleteBtn}`} title={t('material.delete')} onClick={() => setDeleteTarget(m)}>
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
        <StudyMaterialFormModal
          material={editingMaterial}
          onConfirm={handleFormConfirm}
          onCancel={() => { setShowForm(false); setEditingMaterial(null); }}
        />
      )}

      {deleteTarget && (
        <ConfirmModal
          title={t('material.deleteTitle')}
          message={t('material.deleteMsg')}
          fields={[{ label: t('material.titleLabel'), value: deleteTarget.title }]}
          confirmLabel={t('material.confirmDelete')}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}

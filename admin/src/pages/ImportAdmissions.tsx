import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ImportRow, ValidatedImportRow, ImportResult } from '../types';
import { downloadTemplate, parseCsvFile, validateRows, executeImport } from '../services/importService';
import { useLanguage } from '../contexts/LanguageContext';
import btnStyles from '../shared/styles/Buttons.module.css';
import styles from './ImportAdmissions.module.css';

type Step = 'upload' | 'validate' | 'review' | 'importing' | 'done';

function formatBytes(b: number) {
  if (b < 1024) return b + ' B';
  return (b / 1024).toFixed(1) + ' KB';
}

export default function ImportAdmissions() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const fileRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>('upload');
  const [dragOver, setDragOver] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [validated, setValidated] = useState<ValidatedImportRow[]>([]);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [loading, setLoading] = useState(false);

  const validCount = validated.filter((r) => r.status === 'valid').length;
  const invalidCount = validated.length - validCount;

  const handleFile = useCallback(async (f: File) => {
    setFile(f);
    setLoading(true);
    const parsed = await parseCsvFile(f);
    setRows(parsed);
    setLoading(false);
    setStep('validate');
  }, []);

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f && (f.name.endsWith('.csv') || f.type === 'text/csv')) {
      handleFile(f);
    }
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) handleFile(f);
  }

  async function onValidate() {
    setLoading(true);
    const v = await validateRows(rows);
    setValidated(v);
    setLoading(false);
    setStep('review');
  }

  async function onImport() {
    setLoading(true);
    setStep('importing');
    const r = await executeImport(validated);
    setResult(r);
    setLoading(false);
    setStep('done');
  }

  function onReset() {
    setFile(null);
    setRows([]);
    setValidated([]);
    setResult(null);
    setStep('upload');
  }

  const steps: { key: Step; labelKey: string }[] = [
    { key: 'upload', labelKey: 'import.uploadCsv' },
    { key: 'validate', labelKey: 'auth.pending' },
    { key: 'review', labelKey: 'import.validationResults' },
    { key: 'importing', labelKey: 'import.importing' },
    { key: 'done', labelKey: 'import.importComplete' },
  ];
  const stepIdx = steps.findIndex((s) => s.key === step);

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <button className={styles.backLink} onClick={() => navigate('/students')}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m15 18-6-6 6-6"/></svg>
            {t('common.back')}
          </button>
          <div>
            <h1 className={styles.title}>{t('import.title')}</h1>
            <p className={styles.subtitle}>{t('import.subtitle')}</p>
          </div>
        </div>
      </div>

      <div className={styles.steps}>
        {steps.map((s, i) => (
          <div key={s.key} style={{ display: 'flex', alignItems: 'center' }}>
            <div className={`${styles.step} ${i === stepIdx ? styles.stepActive : ''} ${i < stepIdx ? styles.stepDone : ''}`}>
              <span className={styles.stepNum}>{i < stepIdx ? '✓' : i + 1}</span>
              {t(s.labelKey)}
            </div>
            {i < steps.length - 1 && <div className={styles.stepConnector} />}
          </div>
        ))}
      </div>

      {step === 'upload' && (
        <div className={styles.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2 className={styles.cardTitle}>{t('import.uploadCsv')}</h2>
              <p className={styles.cardDesc}>{t('import.uploadDesc')}</p>
            </div>
            <button className={`${btnStyles.btn} ${btnStyles.btnGhost}`} onClick={downloadTemplate}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
              {t('import.downloadTemplate')}
            </button>
          </div>

          <div
            className={`${styles.dropZone} ${dragOver ? styles.dropZoneActive : ''}`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            onClick={() => fileRef.current?.click()}
          >
            <div className={styles.dropIcon}>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>
            </div>
            <p className={styles.dropText}>{dragOver ? t('import.dropHere') : t('import.dragDrop')}</p>
            <p className={styles.dropHint}>{t('import.orClick')}</p>
          </div>

          <input ref={fileRef} type="file" accept=".csv,text/csv" style={{ display: 'none' }} onChange={onFileChange} />

          {loading && <div className={styles.emptyState}>{t('import.parsing')}</div>}
        </div>
      )}

      {step === 'validate' && file && (
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>{t('import.fileLoaded')}</h2>
          <p className={styles.cardDesc}>{t('import.reviewBeforeValidate')}</p>

          <div className={styles.fileInfo}>
            <div className={styles.fileIcon}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>
            </div>
            <div className={styles.fileDetails}>
              <div className={styles.fileName}>{file.name}</div>
              <div className={styles.fileSize}>{formatBytes(file.size)} &middot; {rows.length} rows parsed</div>
            </div>
            <button className={styles.fileRemove} onClick={onReset}>
              &times;
            </button>
          </div>

          {rows.length > 0 && (
            <div className={styles.tableWrap} style={{ marginTop: '1.25rem' }}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>{t('studentDetail.studentIdPrn')}</th>
                    <th>{t('studentDetail.fullName')}</th>
                    <th>{t('studentDetail.email')}</th>
                    <th>{t('studentDetail.mobile')}</th>
                    <th>{t('studentDetail.batch')}</th>
                    <th>{t('studentDetail.course')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 10).map((r, i) => (
                    <tr key={i}>
                      <td>{i + 1}</td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>{r.studentId}</td>
                      <td style={{ fontWeight: 600 }}>{r.name}</td>
                      <td>{r.email}</td>
                      <td>{r.mobile}</td>
                      <td>{r.batchId}</td>
                      <td>{r.courseInfo}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rows.length > 10 && <div className={styles.emptyState}>Showing preview of first 10 of {rows.length} rows</div>}
            </div>
          )}

          <div className={styles.actions}>
            <button className={`${btnStyles.btn} ${btnStyles.btnGhost}`} onClick={onReset}>{t('admission.cancel')}</button>
            <button className={`${btnStyles.btn} ${btnStyles.btnPrimary}`} onClick={onValidate} disabled={loading}>
              {loading ? <span className={styles.spinner} /> : null}
              {t('import.validateRows').replace('{n}', String(rows.length))} &rarr;
            </button>
          </div>
        </div>
      )}

      {step === 'review' && (
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>{t('import.validationResults')}</h2>
          <p className={styles.cardDesc}>{t('import.reviewResults')}</p>

          <div className={styles.summary}>
            <div className={`${styles.summaryCard} ${styles.summaryTotal}`}>
              <div className={styles.summaryNumber}>{validated.length}</div>
              <div className={styles.summaryLabel}>{t('import.totalRows')}</div>
            </div>
            <div className={`${styles.summaryCard} ${styles.summaryValid}`}>
              <div className={styles.summaryNumber}>{validCount}</div>
              <div className={styles.summaryLabel}>{t('import.valid')}</div>
            </div>
            <div className={`${styles.summaryCard} ${styles.summaryInvalid}`}>
              <div className={styles.summaryNumber}>{invalidCount}</div>
              <div className={styles.summaryLabel}>{t('import.invalidSkipped')}</div>
            </div>
          </div>

          {validated.length > 0 && (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>{t('studentDetail.studentIdPrn')}</th>
                    <th>{t('studentDetail.fullName')}</th>
                    <th>{t('studentDetail.email')}</th>
                    <th>{t('import.status')}</th>
                    <th>{t('import.issues')}</th>
                  </tr>
                </thead>
                <tbody>
                  {validated.map((r, i) => (
                    <tr key={i}>
                      <td>{i + 1}</td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>{r.studentId}</td>
                      <td style={{ fontWeight: 600 }}>{r.name}</td>
                      <td>{r.email}</td>
                      <td>
                        {r.status === 'valid' && <span className={styles.badgeValid}>{t('import.valid')}</span>}
                        {r.status === 'duplicate' && <span className={styles.badgeDuplicate}>Duplicate</span>}
                        {(r.status === 'missing_field' || r.status === 'invalid_email') && (
                          <span className={styles.badgeInvalid}>Invalid</span>
                        )}
                      </td>
                      <td className={styles.errorCell}>{r.errors.join('; ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className={styles.actions}>
            <button className={`${btnStyles.btn} ${btnStyles.btnGhost}`} onClick={() => setStep('validate')}>{t('import.back')}</button>
            <button className={`${btnStyles.btn} ${btnStyles.btnSuccess}`} disabled={validCount === 0 || loading} onClick={onImport}>
              {loading ? <span className={styles.spinner} /> : null}
              {t('import.importStudents').replace('{n}', String(validCount)).replace('{s}', validCount !== 1 ? 's' : '')} &rarr;
            </button>
          </div>
        </div>
      )}

      {step === 'importing' && (
        <div className={styles.card}>
          <div className={styles.emptyState}>
            <div className={styles.spinner} style={{ width: '2.5rem', height: '2.5rem', borderWidth: '3px', margin: '0 auto 1rem', borderTopColor: 'var(--color-primary)' }} />
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--color-on-surface)' }}>{t('import.importing')}</h3>
            <p style={{ color: 'var(--color-on-surface-subtle)', marginTop: '0.25rem' }}>Creating student profiles & allocating access credentials...</p>
          </div>
        </div>
      )}

      {step === 'done' && result && (
        <div className={styles.card} style={{ textAlign: 'center' }}>
          <div className={styles.successIcon}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
          <h2 className={styles.cardTitle}>{t('import.importComplete')}</h2>
          <p className={styles.cardDesc}>{t('import.processFinished')}</p>

          <div className={styles.resultSummary}>
            <div className={`${styles.resultCard} ${styles.summaryTotal}`}>
              <div className={styles.summaryNumber}>{result.totalRows}</div>
              <div className={styles.summaryLabel}>{t('import.totalProcessed')}</div>
            </div>
            <div className={`${styles.resultCard} ${styles.resultCardSuccess}`}>
              <div className={styles.summaryNumber}>{result.validRows}</div>
              <div className={styles.summaryLabel}>{t('import.imported')}</div>
            </div>
            <div className={`${styles.resultCard} ${styles.resultCardError}`}>
              <div className={styles.summaryNumber}>{result.skippedRows}</div>
              <div className={styles.summaryLabel}>{t('import.skipped')}</div>
            </div>
          </div>

          <div className={styles.actions} style={{ justifyContent: 'center' }}>
            <button className={`${btnStyles.btn} ${btnStyles.btnGhost}`} onClick={onReset}>{t('import.importAnother')}</button>
            <button className={`${btnStyles.btn} ${btnStyles.btnPrimary}`} onClick={() => navigate('/students')}>{t('import.goToList')} &rarr;</button>
          </div>
        </div>
      )}
    </div>
  );
}

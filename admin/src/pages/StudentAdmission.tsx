import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Batch } from '../types';
import { getActiveBatches, createStudent } from '../services';
import { useLanguage } from '../contexts/LanguageContext';
import pageStyles from '../shared/styles/Page.module.css';
import btnStyles from '../shared/styles/Buttons.module.css';
import styles from './StudentAdmission.module.css';

interface FormData {
  studentId: string;
  name: string;
  email: string;
  mobile: string;
  batchId: string;
  courseInfo: string;
  photo: File | null;
}

interface FormErrors {
  studentId?: string;
  name?: string;
  batchId?: string;
  photo?: string;
}

export default function StudentAdmission() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [form, setForm] = useState<FormData>({
    studentId: '',
    name: '',
    email: '',
    mobile: '',
    batchId: '',
    courseInfo: 'MSCIT',
    photo: null,
  });
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { t } = useLanguage();
  const navigate = useNavigate();

  useEffect(() => {
    getActiveBatches().then(setBatches);
  }, []);

  function validate(): FormErrors {
    const e: FormErrors = {};
    if (!form.studentId.trim()) e.studentId = t('admission.errStudentIdRequired');
    if (!form.name.trim()) e.name = t('admission.errNameRequired');
    if (!form.batchId) e.batchId = t('admission.errBatchRequired');
    if (form.photo && form.photo.size > 10240 * 100) e.photo = t('admission.errPhotoSize');
    return e;
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setForm((prev) => ({ ...prev, photo: file }));
    if (file) {
      setPhotoPreviewUrl(URL.createObjectURL(file));
      setErrors((prev) => ({ ...prev, photo: undefined }));
    } else {
      setPhotoPreviewUrl(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setSubmitting(true);
    await createStudent({
      studentId: form.studentId.trim(),
      name: form.name.trim(),
      email: form.email.trim(),
      mobile: form.mobile.trim(),
      instituteId: 'INST001',
      batchId: form.batchId,
      photoPath: photoPreviewUrl || '',
      courseInfo: form.courseInfo,
    });
    setSubmitting(false);
    setSubmitted(true);
  }

  function handleReset() {
    setSubmitted(false);
    setForm({ studentId: '', name: '', email: '', mobile: '', batchId: '', courseInfo: 'MSCIT', photo: null });
    setPhotoPreviewUrl(null);
    setErrors({});
  }

  if (submitted) {
    return (
      <div className={styles.successBox}>
        <div className={styles.successIcon}>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
        </div>
        <h2 className={styles.successTitle}>{t('admission.successTitle')}</h2>
        <p className={styles.successMsg}>{t('admission.successMsg')}</p>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className={`${btnStyles.btn} ${btnStyles.btnGhost}`} onClick={handleReset}>
            {t('admission.addAnother')}
          </button>
          <button className={`${btnStyles.btn} ${btnStyles.btnPrimary}`} onClick={() => navigate('/students')}>
            View Students Roster &rarr;
          </button>
        </div>
      </div>
    );
  }

  const selectedBatch = batches.find((b) => b.batchId === form.batchId);
  const batchPct = selectedBatch && selectedBatch.capacity > 0 ? Math.round((selectedBatch.enrolledCount / selectedBatch.capacity) * 100) : 0;

  return (
    <div>
      <nav className={pageStyles.breadcrumb}>
        <a className={pageStyles.breadcrumbLink} onClick={() => navigate('/students')}>{t('admission.breadcrumbStudents')}</a>
        <span className={pageStyles.breadcrumbSeparator}>/</span>
        <span className={pageStyles.breadcrumbCurrent}>{t('admission.breadcrumbAdmission')}</span>
      </nav>

      <div className={pageStyles.pageHeader}>
        <div>
          <h1 className={pageStyles.heading}>{t('admission.title')}</h1>
          <p className={pageStyles.subtext}>Register and allocate official access credentials for a student</p>
        </div>
      </div>

      <form className={styles.formGrid} onSubmit={handleSubmit}>
        <div className={styles.leftColumn}>
          {/* Card 1: Student Information */}
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>{t('admission.studentInfo')}</h2>
              <p className={styles.cardDescription}>{t('admission.studentInfoDesc')}</p>
            </div>
            <div className={styles.cardBody}>
              <div className={styles.fieldGrid}>
                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="name">{t('admission.fullName')} *</label>
                  <input
                    id="name"
                    name="name"
                    className={`${styles.input} ${errors.name ? styles.inputError : ''}`}
                    placeholder={t('admission.fullNamePlaceholder')}
                    value={form.name}
                    onChange={handleChange}
                  />
                  {errors.name && <span className={styles.errorText}>{errors.name}</span>}
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="studentId">{t('admission.studentId')} (PRN) *</label>
                  <input
                    id="studentId"
                    name="studentId"
                    className={`${styles.input} ${errors.studentId ? styles.inputError : ''}`}
                    placeholder={t('admission.studentIdPlaceholder')}
                    value={form.studentId}
                    onChange={handleChange}
                  />
                  {errors.studentId && <span className={styles.errorText}>{errors.studentId}</span>}
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="email">{t('admission.emailAddress')}</label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    className={styles.input}
                    placeholder="student@example.com"
                    value={form.email}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.label} htmlFor="mobile">{t('admission.mobileNumber')}</label>
                  <input
                    id="mobile"
                    name="mobile"
                    className={styles.input}
                    placeholder="+91 98765 43210"
                    value={form.mobile}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Batch Allocation */}
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>{t('admission.batchAssignment')}</h2>
              <p className={styles.cardDescription}>{t('admission.batchAssignmentDesc')}</p>
            </div>
            <div className={styles.cardBody}>
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="batchId">{t('admission.availableBatches')} *</label>
                <select
                  id="batchId"
                  name="batchId"
                  className={`${styles.select} ${errors.batchId ? styles.inputError : ''}`}
                  value={form.batchId}
                  onChange={handleChange}
                >
                  <option value="">{t('admission.selectBatch')}</option>
                  {batches.map((b) => (
                    <option key={b.batchId} value={b.batchId}>
                      {b.batchName} ({b.capacity - b.enrolledCount} seats available)
                    </option>
                  ))}
                </select>
                {errors.batchId && <span className={styles.errorText}>{errors.batchId}</span>}
              </div>

              {selectedBatch && (
                <div className={styles.batchInfo}>
                  <div className={styles.batchInfoTitle}>
                    {selectedBatch.batchName} &middot; Capacity Telemetry
                  </div>
                  <div className={styles.batchInfoBar}>
                    <div className={styles.batchInfoFill} style={{ width: `${batchPct}%` }} />
                  </div>
                  <div className={styles.batchInfoText}>
                    <span>{selectedBatch.enrolledCount} of {selectedBatch.capacity} seats filled</span>
                    <span style={{ fontWeight: 700 }}>{selectedBatch.capacity - selectedBatch.enrolledCount} seats open</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Card 3: Photo Upload */}
        <div className={styles.rightColumn}>
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>{t('admission.officialPhoto')}</h2>
              <p className={styles.cardDescription}>{t('admission.photoDesc')}</p>
            </div>
            <div className={styles.cardBody}>
              <div className={styles.photoUpload} onClick={() => fileInputRef.current?.click()}>
                {photoPreviewUrl ? (
                  <div className={styles.photoPreview}>
                    <img src={photoPreviewUrl} alt="Preview" className={styles.photoPreviewImg} />
                    <span className={styles.photoName}>{form.photo?.name}</span>
                    <span className={styles.photoSize}>{form.photo && (form.photo.size / 1024).toFixed(1)} KB</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-primary)', fontWeight: 600 }}>Click to replace photo</span>
                  </div>
                ) : (
                  <>
                    <div className={styles.photoIcon}>
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                    </div>
                    <span className={styles.photoLabel}>{t('admission.upload')}</span>
                    <span className={styles.photoHint}>Click or drag & drop JPG / PNG</span>
                  </>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className={styles.hiddenInput}
                onChange={handlePhotoChange}
              />
              {errors.photo && <p className={styles.errorText} style={{ marginTop: '0.5rem' }}>{errors.photo}</p>}
            </div>
          </div>
        </div>

        <div className={styles.actionBar}>
          <button type="button" className={`${btnStyles.btn} ${btnStyles.btnGhost}`} onClick={() => navigate('/students')}>
            {t('admission.cancel')}
          </button>
          <button type="submit" className={`${btnStyles.btn} ${btnStyles.btnPrimary}`} disabled={submitting}>
            {submitting ? t('admission.saving') : t('admission.saveStudent')}
          </button>
        </div>
      </form>
    </div>
  );
}

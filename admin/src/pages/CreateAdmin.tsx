import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createAdmin } from '../services';
import { useLanguage } from '../contexts/LanguageContext';
import ConfirmModal from '../components/ConfirmModal';
import pageStyles from '../shared/styles/Page.module.css';
import btnStyles from '../shared/styles/Buttons.module.css';
import styles from './CreateAdmin.module.css';

interface FormErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

function getPasswordStrength(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw) || /[^a-zA-Z0-9]/.test(pw)) score++;
  if (pw.length >= 12) score++;
  return score;
}

function strengthColor(score: number) {
  if (score <= 1) return 'var(--color-error)';
  if (score === 2) return 'var(--color-warning)';
  if (score === 3) return 'var(--color-info)';
  return 'var(--color-success)';
}

export default function CreateAdmin() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [showConfirm, setShowConfirm] = useState(false);

  const strength = getPasswordStrength(password);
  const strengthKey = strength <= 1 ? 'createAdmin.weak' : strength === 2 ? 'createAdmin.fair' : strength === 3 ? 'createAdmin.good' : 'createAdmin.strong';

  function validate(): FormErrors {
    const e: FormErrors = {};
    if (!name.trim()) e.name = t('createAdmin.errNameRequired');
    if (!email.trim()) e.email = t('createAdmin.errEmailRequired');
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = t('createAdmin.errEmailInvalid');
    if (!password) e.password = t('createAdmin.errPasswordRequired');
    else if (password.length < 8) e.password = t('createAdmin.errPasswordLength');
    if (password !== confirmPassword) e.confirmPassword = t('createAdmin.errPasswordMatch');
    return e;
  }

  function handleCreateClick() {
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    setShowConfirm(true);
  }

  async function handleConfirm() {
    await createAdmin({ name: name.trim(), email: email.trim(), password });
    setShowConfirm(false);
    navigate('/students');
  }

  return (
    <div>
      <nav className={pageStyles.breadcrumb}>
        <span className={pageStyles.breadcrumbLink}>Admin</span>
        <span className={pageStyles.breadcrumbSeparator}>/</span>
        <span className={pageStyles.breadcrumbCurrent}>{t('createAdmin.title')}</span>
      </nav>

      <div className={pageStyles.pageHeader}>
        <div>
          <h1 className={pageStyles.heading}>{t('createAdmin.title')}</h1>
          <p className={styles.subtext}>{t('createAdmin.subtitle')}</p>
        </div>
      </div>

      <div className={styles.formCard}>
        <form className={styles.form} onSubmit={(e) => { e.preventDefault(); handleCreateClick(); }}>
          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="7" r="4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></svg>
              {t('createAdmin.adminInfo')}
            </h2>
            <div className={styles.fieldGrid}>
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="fullName">{t('createAdmin.fullName')} *</label>
                <input
                  id="fullName"
                  className={`${styles.input} ${errors.name ? styles.inputError : ''}`}
                  placeholder={t('createAdmin.fullNamePlaceholder')}
                  value={name}
                  onChange={(e) => { setName(e.target.value); setErrors((p) => { const n = { ...p }; delete n.name; return n; }); }}
                />
                {errors.name && <span className={styles.errorText}>{errors.name}</span>}
              </div>
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="email">{t('createAdmin.emailAddress')} *</label>
                <input
                  id="email"
                  type="email"
                  className={`${styles.input} ${errors.email ? styles.inputError : ''}`}
                  placeholder={t('createAdmin.emailPlaceholder')}
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setErrors((p) => { const n = { ...p }; delete n.email; return n; }); }}
                />
                {errors.email && <span className={styles.errorText}>{errors.email}</span>}
              </div>
            </div>
          </div>

          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              {t('createAdmin.accountSecurity')}
            </h2>
            <div className={styles.fieldGrid}>
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="password">{t('createAdmin.password')} *</label>
                <div className={styles.passwordWrap}>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    className={`${styles.input} ${errors.password ? styles.inputError : ''}`}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setErrors((p) => { const n = { ...p }; delete n.password; return n; }); }}
                  />
                  <button type="button" className={styles.togglePw} onClick={() => setShowPassword((p) => !p)}>
                    {showPassword ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" x2="23" y1="1" y2="23"/></svg>
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                    )}
                  </button>
                </div>
                {errors.password && <span className={styles.errorText}>{errors.password}</span>}
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="confirmPassword">{t('createAdmin.confirmPassword')} *</label>
                <input
                  id="confirmPassword"
                  type="password"
                  className={`${styles.input} ${errors.confirmPassword ? styles.inputError : ''}`}
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => { setConfirmPassword(e.target.value); setErrors((p) => { const n = { ...p }; delete n.confirmPassword; return n; }); }}
                />
                {errors.confirmPassword && <span className={styles.errorText}>{errors.confirmPassword}</span>}
              </div>
            </div>

            {password && (
              <div className={styles.strengthBox}>
                <div className={styles.strengthRow}>
                  <span className={styles.strengthLabel}>{t('createAdmin.strength')}</span>
                  <div className={styles.strengthBar}>
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className={styles.strengthSegment} style={{ background: i <= strength ? strengthColor(strength) : 'var(--color-outline-variant)' }} />
                    ))}
                  </div>
                  <span className={styles.strengthText} style={{ color: strengthColor(strength) }}>{t(strengthKey)}</span>
                </div>
                <ul className={styles.requirements}>
                  <li className={password.length >= 8 ? styles.reqMet : ''}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                    {t('createAdmin.atLeast8')}
                  </li>
                  <li className={/[a-z]/.test(password) && /[A-Z]/.test(password) ? styles.reqMet : ''}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                    {t('createAdmin.mixCase')}
                  </li>
                  <li className={/[0-9]/.test(password) || /[^a-zA-Z0-9]/.test(password) ? styles.reqMet : ''}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                    {t('createAdmin.numberOrSymbol')}
                  </li>
                </ul>
              </div>
            )}
          </div>

          <div className={styles.notice}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>
            <p>{t('createAdmin.noticeText')}</p>
          </div>

          <div className={styles.actions}>
            <button type="button" className={`${btnStyles.btn} ${btnStyles.btnGhost}`} onClick={() => navigate(-1)}>
              {t('admission.cancel')}
            </button>
            <button type="submit" className={`${btnStyles.btn} ${btnStyles.btnPrimary}`}>
              {t('createAdmin.createBtn')}
            </button>
          </div>
        </form>
      </div>

      {showConfirm && (
        <ConfirmModal
          title={t('createAdmin.confirmTitle')}
          message={t('createAdmin.confirmMsg')}
          fields={[
            { label: 'Name', value: name },
            { label: 'Email', value: email },
          ]}
          confirmLabel={t('createAdmin.createBtn')}
          onConfirm={handleConfirm}
          onCancel={() => setShowConfirm(false)}
        />
      )}
    </div>
  );
}

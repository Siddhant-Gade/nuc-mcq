import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import type { Theme, Language } from '../types';
import pageStyles from '../shared/styles/Page.module.css';
import btnStyles from '../shared/styles/Buttons.module.css';
import styles from './Settings.module.css';

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [emailNotifs, setEmailNotifs] = useState(true);
  const [autoApprove, setAutoApprove] = useState(false);
  const [sessionTimeout, setSessionTimeout] = useState('30');
  const [savedToast, setSavedToast] = useState(false);

  function handleSave() {
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3000);
  }

  const themes: { key: Theme; label: string; icon: React.ReactNode }[] = [
    {
      key: 'light',
      label: t('settings.themeLight'),
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
      ),
    },
    {
      key: 'dark',
      label: t('settings.themeDark'),
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
      ),
    },
    {
      key: 'system',
      label: t('settings.themeSystem'),
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
      ),
    },
  ];

  const languages: { key: Language; label: string; native: string }[] = [
    { key: 'en', label: 'English', native: 'English' },
    { key: 'mr', label: 'Marathi', native: 'मराठी' },
    { key: 'hi', label: 'Hindi', native: 'हिन्दी' },
  ];

  return (
    <div className={styles.page}>
      <nav className={pageStyles.breadcrumb}>
        <span className={pageStyles.breadcrumbLink}>Admin</span>
        <span className={pageStyles.breadcrumbSeparator}>/</span>
        <span className={pageStyles.breadcrumbCurrent}>{t('settings.title')}</span>
      </nav>

      <div className={styles.header}>
        <h1 className={styles.title}>{t('settings.title')}</h1>
        <p className={styles.subtitle}>{t('settings.subtitle')}</p>
      </div>

      {savedToast && (
        <div className={styles.toast}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          {t('settings.savedSuccess')}
        </div>
      )}

      {/* Appearance */}
      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>{t('settings.appearance')}</h2>
        <p className={styles.sectionDesc}>{t('settings.themeDesc')}</p>
        <div className={styles.themeGrid}>
          {themes.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`${styles.themeCard} ${theme === item.key ? styles.themeCardActive : ''}`}
              onClick={() => setTheme(item.key)}
            >
              <span className={styles.themeIcon}>{item.icon}</span>
              <span className={styles.themeLabel}>{item.label}</span>
              {theme === item.key && (
                <span className={styles.themeCheck}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Language */}
      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>{t('settings.language')}</h2>
        <p className={styles.sectionDesc}>{t('settings.languageDesc')}</p>
        <div className={styles.langGrid}>
          {languages.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`${styles.langCard} ${language === item.key ? styles.langCardActive : ''}`}
              onClick={() => setLanguage(item.key)}
            >
              <span className={styles.langLabel}>{item.label}</span>
              <span className={styles.langNative}>{item.native}</span>
              {language === item.key && (
                <span className={styles.langCheck}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Preferences & System Toggles */}
      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>{t('settings.notifications')}</h2>
        <div className={styles.settingRow}>
          <div className={styles.settingInfo}>
            <span className={styles.settingLabel}>{t('settings.emailNotifs')}</span>
            <span className={styles.settingDesc}>{t('settings.emailNotifsDesc')}</span>
          </div>
          <button
            type="button"
            className={`${styles.toggle} ${emailNotifs ? styles.toggleOn : ''}`}
            onClick={() => setEmailNotifs(!emailNotifs)}
          >
            <span className={styles.toggleKnob} />
          </button>
        </div>
        <div className={styles.settingRow}>
          <div className={styles.settingInfo}>
            <span className={styles.settingLabel}>{t('settings.autoApprove')}</span>
            <span className={styles.settingDesc}>{t('settings.autoApproveDesc')}</span>
          </div>
          <button
            type="button"
            className={`${styles.toggle} ${autoApprove ? styles.toggleOn : ''}`}
            onClick={() => setAutoApprove(!autoApprove)}
          >
            <span className={styles.toggleKnob} />
          </button>
        </div>
        <div className={styles.settingRow}>
          <div className={styles.settingInfo}>
            <span className={styles.settingLabel}>{t('settings.sessionTimeout')}</span>
            <span className={styles.settingDesc}>{t('settings.sessionTimeoutDesc')}</span>
          </div>
          <select
            className={styles.linkBtn}
            value={sessionTimeout}
            onChange={(e) => setSessionTimeout(e.target.value)}
          >
            <option value="15">15 {t('settings.minutes')}</option>
            <option value="30">30 {t('settings.minutes')}</option>
            <option value="60">60 {t('settings.minutes')}</option>
          </select>
        </div>
      </div>

      {/* Account Info */}
      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>{t('settings.account')}</h2>
        <div className={styles.accountRow}>
          <span className={styles.accountLabel}>{t('settings.name')}</span>
          <span className={styles.accountValue}>{user?.name ?? 'Admin User'}</span>
        </div>
        <div className={styles.accountRow}>
          <span className={styles.accountLabel}>{t('settings.email')}</span>
          <span className={styles.accountValue}>{user?.email ?? 'admin@newuniquecomputers.com'}</span>
        </div>
        <div className={styles.accountRow}>
          <span className={styles.accountLabel}>{t('settings.role')}</span>
          <span className={`${pageStyles.status} ${pageStyles.statusActive}`}>Administrator</span>
        </div>
        <button type="button" className={styles.linkBtn} onClick={() => navigate('/create-admin')}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="7" r="4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>
          {t('settings.createAnotherAdmin')}
        </button>
      </div>

      {/* App Version Info */}
      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>{t('settings.aboutApp')}</h2>
        <div className={styles.appRow}>
          <span className={styles.appLabel}>{t('settings.appVersion')}</span>
          <span className={styles.appValue} style={{ fontFamily: 'var(--font-mono)' }}>v2.4.0 (Build 2026.1)</span>
        </div>
        <div className={styles.appRow}>
          <span className={styles.appLabel}>Institution ID</span>
          <span className={styles.appValue} style={{ fontFamily: 'var(--font-mono)' }}>INST001 &middot; New Unique Computers</span>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
        <button className={`${btnStyles.btn} ${btnStyles.btnPrimary}`} onClick={handleSave}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
          {t('settings.saveChanges')}
        </button>
      </div>
    </div>
  );
}

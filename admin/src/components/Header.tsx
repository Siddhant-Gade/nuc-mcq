import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import type { Theme, Language } from '../services/settingsStorage';
import type { Notification } from '../types';
import { getNotifications, getUnreadCount, markAsRead, markAllAsRead } from '../services/notificationService';
import {
  SearchIcon,
  SunIcon,
  MoonIcon,
  GlobeIcon,
  BellIcon,
  HelpIcon,
  CheckIcon,
  AdminIcon,
  SettingsIcon,
  ArrowRightIcon,
} from '../shared/icons';
import CommandPalette from './CommandPalette';
import HelpModal from './HelpModal';
import styles from './Header.module.css';

const THEME_OPTIONS: { value: Theme; labelKey: string }[] = [
  { value: 'light', labelKey: 'theme.light' },
  { value: 'dark', labelKey: 'theme.dark' },
  { value: 'system', labelKey: 'theme.system' },
];

const LANGUAGE_OPTIONS: { value: Language; label: string; native: string }[] = [
  { value: 'en', label: 'English', native: 'English' },
  { value: 'mr', label: 'Marathi', native: 'मराठी' },
  { value: 'hi', label: 'Hindi', native: 'हिन्दी' },
];

interface HeaderProps {
  onToggleMobileMenu?: () => void;
}

export default function Header({ onToggleMobileMenu }: HeaderProps) {
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const profileRef = useRef<HTMLDivElement>(null);
  const themeRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const navigate = useNavigate();
  const { theme, resolved, setTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();

  // Keyboard shortcut Ctrl+K / Cmd+K
  useEffect(() => {
    function handleGlobalKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    }
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const loadNotifications = useCallback(async () => {
    const [notifs, count] = await Promise.all([getNotifications(), getUnreadCount()]);
    setNotifications(notifs);
    setUnreadCount(count);
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
      if (themeRef.current && !themeRef.current.contains(e.target as Node)) setThemeOpen(false);
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  async function handleNotifClick(notif: Notification) {
    if (!notif.isRead) {
      await markAsRead(notif.id);
      loadNotifications();
    }
    if (notif.relatedRoute) {
      setNotifOpen(false);
      navigate(notif.relatedRoute);
    }
  }

  async function handleMarkAllRead() {
    await markAllAsRead();
    loadNotifications();
  }

  function formatTime(isoStr: string) {
    const diff = Math.floor((Date.now() - new Date(isoStr).getTime()) / 60000);
    if (diff < 1) return 'Just now';
    if (diff < 60) return `${diff}m ago`;
    if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
    return `${Math.floor(diff / 1440)}d ago`;
  }

  return (
    <>
      <header className={styles.header}>
        {/* Mobile Hamburger */}
        {onToggleMobileMenu && (
          <button className={styles.mobileMenuBtn} onClick={onToggleMobileMenu} aria-label="Toggle navigation">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
          </button>
        )}

        {/* Global Omnibar Trigger */}
        <button
          className={styles.searchTrigger}
          onClick={() => setCommandPaletteOpen(true)}
          title="Open Global Spotlight (Ctrl+K)"
        >
          <SearchIcon size={16} />
          <span className={styles.searchPlaceholder}>{t('header.searchPlaceholder')}</span>
          <kbd className={styles.searchKbd}>Ctrl K</kbd>
        </button>

        {/* Action Controls */}
        <div className={styles.actions}>
          {/* Theme Selector */}
          <div className={styles.popoverWrap} ref={themeRef}>
            <button className={styles.iconBtn} title="Theme" onClick={() => setThemeOpen((p) => !p)}>
              {resolved === 'dark' ? <MoonIcon size={18} /> : <SunIcon size={18} />}
            </button>
            {themeOpen && (
              <div className={styles.dropdown}>
                {THEME_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    className={`${styles.dropdownItem} ${theme === opt.value ? styles.dropdownItemActive : ''}`}
                    onClick={() => { setTheme(opt.value); setThemeOpen(false); }}
                  >
                    <span>{t(opt.labelKey)}</span>
                    {theme === opt.value && (
                      <CheckIcon size={14} style={{ marginLeft: 'auto' }} />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Language Dropdown */}
          <div className={styles.popoverWrap} ref={langRef}>
            <button className={styles.iconBtn} title="Language" onClick={() => setLangOpen((p) => !p)}>
              <GlobeIcon size={18} />
            </button>
            {langOpen && (
              <div className={styles.dropdown}>
                {LANGUAGE_OPTIONS.map((l) => (
                  <button
                    key={l.value}
                    className={`${styles.dropdownItem} ${language === l.value ? styles.dropdownItemActive : ''}`}
                    onClick={() => { setLanguage(l.value); setLangOpen(false); }}
                  >
                    <span>{l.native}</span>
                    <span style={{ fontSize: '0.6875rem', color: 'var(--color-on-surface-muted)', marginLeft: 'auto' }}>{l.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Notification Hub */}
          <div className={styles.popoverWrap} ref={notifRef}>
            <button className={styles.iconBtn} title={t('header.notifications')} onClick={() => setNotifOpen((p) => !p)}>
              <BellIcon size={18} />
              {unreadCount > 0 && <span className={styles.notifBadge}>{unreadCount > 9 ? '9+' : unreadCount}</span>}
            </button>
            {notifOpen && (
              <div className={styles.notifPanel}>
                <div className={styles.notifHeader}>
                  <span className={styles.notifTitle}>{t('header.notifications')}</span>
                  {unreadCount > 0 && (
                    <button className={styles.markAllBtn} onClick={handleMarkAllRead}>
                      {t('notif.markAllRead')}
                    </button>
                  )}
                </div>
                <ul className={styles.notifList}>
                  {notifications.length === 0 ? (
                    <div className={styles.notifEmpty}>{t('notif.empty')}</div>
                  ) : (
                    notifications.map((n) => (
                      <li key={n.id}>
                        <button
                          className={`${styles.notifItem} ${!n.isRead ? styles.notifItemUnread : ''}`}
                          onClick={() => handleNotifClick(n)}
                        >
                          {!n.isRead && <span className={styles.notifDot} />}
                          <div className={styles.notifContent}>
                            <div className={styles.notifItemTitle}>{n.title}</div>
                            <div className={styles.notifItemMsg}>{n.message}</div>
                            <div className={styles.notifItemTime}>{formatTime(n.createdAt)}</div>
                          </div>
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            )}
          </div>

          {/* Help Button */}
          <button className={styles.iconBtn} title={t('header.help')} onClick={() => setHelpOpen(true)}>
            <HelpIcon size={18} />
          </button>

          <div className={styles.divider} />

          {/* Profile Capsule */}
          <div className={styles.popoverWrap} ref={profileRef}>
            <button className={styles.userCapsule} onClick={() => setProfileOpen((p) => !p)}>
              <div className={styles.avatar}>A</div>
              <span className={styles.userCapsuleName}>Admin</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6"/></svg>
            </button>
            {profileOpen && (
              <div className={styles.dropdown}>
                <button className={styles.dropdownItem} onClick={() => { setProfileOpen(false); navigate('/create-admin'); }}>
                  <AdminIcon size={16} />
                  <span>{t('header.myProfile')}</span>
                </button>
                <button className={styles.dropdownItem} onClick={() => { setProfileOpen(false); navigate('/settings'); }}>
                  <SettingsIcon size={16} />
                  <span>{t('header.settings')}</span>
                </button>
                <div className={styles.dropdownDivider} />
                <button className={`${styles.dropdownItem} ${styles.logoutItem}`} style={{ color: 'var(--color-error)' }} onClick={() => { setProfileOpen(false); navigate('/login'); }}>
                  <ArrowRightIcon size={16} />
                  <span>{t('header.logout')}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <CommandPalette isOpen={commandPaletteOpen} onClose={() => setCommandPaletteOpen(false)} />
      {helpOpen && <HelpModal onClose={() => setHelpOpen(false)} />}
    </>
  );
}

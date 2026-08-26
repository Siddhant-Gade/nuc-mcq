import { useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { getAuthorizationRequests } from '../services';
import {
  DashboardIcon,
  StudentsIcon,
  ImportIcon,
  AuthIcon,
  BatchIcon,
  BroadcastIcon,
  MaterialIcon,
  AdminIcon,
  SettingsIcon,
  LaptopIcon,
} from '../shared/icons';
import styles from './Sidebar.module.css';

function NavIcon({ icon }: { icon: string }) {
  const icons: Record<string, ReactNode> = {
    dashboard: <DashboardIcon size={18} />,
    students: <StudentsIcon size={18} />,
    import: <ImportIcon size={18} />,
    auth: <AuthIcon size={18} />,
    batches: <BatchIcon size={18} />,
    broadcast: <BroadcastIcon size={18} />,
    materials: <MaterialIcon size={18} />,
    admin: <AdminIcon size={18} />,
    settings: <SettingsIcon size={18} />,
    landing: <LaptopIcon size={18} />,
  };
  return icons[icon] ?? <DashboardIcon size={18} />;
}

interface SidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export default function Sidebar({ mobileOpen = false, onCloseMobile }: SidebarProps) {
  const { t } = useLanguage();
  const [pendingAuthCount, setPendingAuthCount] = useState(0);

  useEffect(() => {
    getAuthorizationRequests().then((reqs) => {
      setPendingAuthCount(reqs.filter((r) => r.status === 'PENDING').length);
    });
  }, []);

  const academicItems = [
    { to: '/dashboard', label: t('nav.dashboard'), icon: 'dashboard' },
    { to: '/students', label: t('nav.students'), icon: 'students' },
    { to: '/students/import', label: t('nav.import'), icon: 'import' },
    { to: '/authorization-requests', label: t('nav.auth'), icon: 'auth', badge: pendingAuthCount > 0 ? pendingAuthCount : undefined },
    { to: '/batches', label: t('nav.batches'), icon: 'batches' },
  ];

  const distributionItems = [
    { to: '/broadcasts', label: t('nav.broadcasts'), icon: 'broadcast' },
    { to: '/study-materials', label: t('nav.materials'), icon: 'materials' },
  ];

  const systemItems = [
    { to: '/create-admin', label: t('nav.admin'), icon: 'admin' },
    { to: '/settings', label: t('nav.settings'), icon: 'settings' },
    { to: '/', label: 'Public Landing Page', icon: 'landing' },
  ];

  return (
    <aside className={`${styles.sidebar} ${mobileOpen ? styles.sidebarOpen : ''}`}>
      <div className={styles.logoSection}>
        <img
          src="/logo.png"
          alt="New Unique Computers"
          className={styles.logoBadge}
          style={{ objectFit: 'cover', padding: 0 }}
        />
        <div>
          <h1 className={styles.logoTitle}>New Unique</h1>
          <p className={styles.logoSubtitle}>Admin Portal</p>
        </div>
      </div>

      <nav className={styles.nav}>
        <div className={styles.sectionGroup}>
          <span className={styles.sectionTitle}>Academics & Roster</span>
          <ul className={styles.navList}>
            {academicItems.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === '/dashboard'}
                  onClick={onCloseMobile}
                  className={({ isActive }) => `${styles.navLink} ${isActive ? styles.active : ''}`}
                >
                  <span className={styles.navIcon}><NavIcon icon={item.icon} /></span>
                  <span className={styles.navLabel}>{item.label}</span>
                  {item.badge !== undefined && (
                    <span className={styles.badge}>{item.badge}</span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.sectionGroup}>
          <span className={styles.sectionTitle}>Distribution & Comms</span>
          <ul className={styles.navList}>
            {distributionItems.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  onClick={onCloseMobile}
                  className={({ isActive }) => `${styles.navLink} ${isActive ? styles.active : ''}`}
                >
                  <span className={styles.navIcon}><NavIcon icon={item.icon} /></span>
                  <span className={styles.navLabel}>{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.sectionGroup}>
          <span className={styles.sectionTitle}>System & Governance</span>
          <ul className={styles.navList}>
            {systemItems.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  onClick={onCloseMobile}
                  className={({ isActive }) => `${styles.navLink} ${isActive ? styles.active : ''}`}
                >
                  <span className={styles.navIcon}><NavIcon icon={item.icon} /></span>
                  <span className={styles.navLabel}>{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      <div className={styles.footerSection}>
        <div className={styles.footerBrand}>
          <span className={styles.statusDot} />
          <span>MKCL Center 0124 Connected</span>
        </div>
      </div>
    </aside>
  );
}

import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { getStudents, getBatches } from '../services';
import type { StudentWithAccess, Batch } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import {
  SearchIcon,
  ArrowRightIcon,
  AdmitIcon,
  StudentsIcon,
  BatchIcon,
} from '../shared/icons';
import styles from './CommandPalette.module.css';

interface CommandItem {
  id: string;
  title: string;
  subtitle?: string;
  category: 'navigation' | 'actions' | 'students' | 'batches';
  path?: string;
  action?: () => void;
  badge?: string;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [students, setStudents] = useState<StudentWithAccess[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { t } = useLanguage();

  useEffect(() => {
    if (isOpen) {
      Promise.all([getStudents(), getBatches()]).then(([s, b]) => {
        setStudents(s);
        setBatches(b);
      });
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
      setActiveIndex(0);
    }
  }, [isOpen]);

  const navItems: CommandItem[] = useMemo(() => [
    { id: 'nav-dash', title: t('nav.dashboard'), subtitle: 'System overview & telemetry', category: 'navigation', path: '/dashboard' },
    { id: 'nav-landing', title: 'Public Landing Page', subtitle: 'Institutional marketing & admissions portal', category: 'navigation', path: '/' },
    { id: 'nav-students', title: t('nav.students'), subtitle: 'Manage enrolled student roster', category: 'navigation', path: '/students' },
    { id: 'nav-admit', title: t('students.addStudent'), subtitle: 'Register and onboard a new student', category: 'actions', path: '/students/admit' },
    { id: 'nav-import', title: t('nav.import'), subtitle: 'Batch import CSV admissions', category: 'actions', path: '/students/import' },
    { id: 'nav-auth', title: t('nav.auth'), subtitle: 'Review device authorization requests', category: 'navigation', path: '/authorization-requests' },
    { id: 'nav-batches', title: t('nav.batches'), subtitle: 'Batch capacity and scheduling', category: 'navigation', path: '/batches' },
    { id: 'nav-broadcasts', title: t('nav.broadcasts'), subtitle: 'Publish student announcements', category: 'navigation', path: '/broadcasts' },
    { id: 'nav-materials', title: t('nav.materials'), subtitle: 'Distribute study notes & PDFs', category: 'navigation', path: '/study-materials' },
    { id: 'nav-admin', title: t('nav.admin'), subtitle: 'Create administrative account', category: 'actions', path: '/create-admin' },
    { id: 'nav-settings', title: t('nav.settings'), subtitle: 'Appearance, locale & alerts', category: 'navigation', path: '/settings' },
  ], [t]);

  const studentItems: CommandItem[] = useMemo(() => students.map((s) => ({
    id: `student-${s.id}`,
    title: s.name,
    subtitle: `PRN: ${s.studentId} • Batch: ${s.batchId}`,
    category: 'students' as const,
    path: `/students/${s.id}`,
    badge: s.accessStatus,
  })), [students]);

  const batchItems: CommandItem[] = useMemo(() => batches.map((b) => ({
    id: `batch-${b.batchId}`,
    title: b.batchName,
    subtitle: `Code: ${b.batchId} • ${b.enrolledCount}/${b.capacity} Seats`,
    category: 'batches' as const,
    path: '/batches',
    badge: b.status,
  })), [batches]);

  const allItems = useMemo(() => [
    ...navItems,
    ...studentItems,
    ...batchItems,
  ], [navItems, studentItems, batchItems]);

  const filtered = useMemo(() => {
    if (!query.trim()) return allItems.slice(0, 10);
    const q = query.toLowerCase();
    return allItems.filter(
      (item) => item.title.toLowerCase().includes(q) || (item.subtitle && item.subtitle.toLowerCase().includes(q))
    ).slice(0, 12);
  }, [allItems, query]);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev < filtered.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : filtered.length - 1));
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      executeItem(filtered[activeIndex]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  }

  function executeItem(item: CommandItem) {
    if (item.action) {
      item.action();
    } else if (item.path) {
      navigate(item.path);
    }
    onClose();
  }

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={onClose} role="dialog" aria-modal="true">
      <div className={styles.modal} onClick={(e) => e.stopPropagation()} onKeyDown={handleKeyDown}>
        <div className={styles.searchBar}>
          <SearchIcon size={20} className={styles.searchIcon} />
          <input
            ref={inputRef}
            className={styles.searchInput}
            placeholder={t('header.search') + " (e.g. Students, Batches, Settings)..."}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <span className={styles.kbdEsc}>ESC</span>
        </div>

        <ul className={styles.resultsList}>
          {filtered.length === 0 ? (
            <div className={styles.emptyState}>No matching commands or records found</div>
          ) : (
            filtered.map((item, index) => (
              <li key={item.id}>
                <button
                  className={`${styles.item} ${index === activeIndex ? styles.itemActive : ''}`}
                  onClick={() => executeItem(item)}
                  onMouseEnter={() => setActiveIndex(index)}
                >
                  <div className={styles.itemIcon}>
                    {item.category === 'navigation' && <ArrowRightIcon size={16} />}
                    {item.category === 'actions' && <AdmitIcon size={16} />}
                    {item.category === 'students' && <StudentsIcon size={16} />}
                    {item.category === 'batches' && <BatchIcon size={16} />}
                  </div>
                  <div className={styles.itemContent}>
                    <div className={styles.itemTitle}>{item.title}</div>
                    {item.subtitle && <div className={styles.itemSubtitle}>{item.subtitle}</div>}
                  </div>
                  {item.badge && <span className={styles.itemBadge}>{item.badge}</span>}
                </button>
              </li>
            ))
          )}
        </ul>

        <div className={styles.footer}>
          <div className={styles.shortcuts}>
            <span className={styles.shortcut}><kbd>↑</kbd><kbd>↓</kbd> to navigate</span>
            <span className={styles.shortcut}><kbd>↵</kbd> to select</span>
          </div>
          <span>New Unique Computers Spotlight</span>
        </div>
      </div>
    </div>
  );
}

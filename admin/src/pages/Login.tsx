import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { getStudents, getStudentAccess } from '../services';
import type { StudentProfile, StudentAccess } from '../types';
import {
  SunIcon,
  MoonIcon,
  ArrowLeftIcon,
  MailIcon,
  LockIcon,
  UserIcon,
  PhoneIcon,
  ShieldCheckIcon,
  LaptopIcon,
  SmartphoneIcon,
} from '../shared/icons';
import pageStyles from '../shared/styles/Page.module.css';
import styles from './Login.module.css';

export default function Login() {
  const [role, setRole] = useState<'admin' | 'student'>('admin');
  
  // Admin credentials
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Student credentials
  const [studentPrn, setStudentPrn] = useState('');
  const [studentMobile, setStudentMobile] = useState('');
  const [matchedStudent, setMatchedStudent] = useState<StudentProfile | null>(null);
  const [studentAccess, setStudentAccess] = useState<StudentAccess | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const { resolved, setTheme } = useTheme();
  const navigate = useNavigate();

  async function handleAdminSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Please provide both email and password.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await login(email.trim(), password);
      navigate('/admin');
    } catch {
      setError('Invalid admin credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleStudentSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!studentPrn.trim()) {
      setError('Please enter your Student PRN / Registration ID.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const allStudents = await getStudents();
      const match = allStudents.find(
        (s) => s.studentId.toLowerCase() === studentPrn.trim().toLowerCase() ||
               s.name.toLowerCase().includes(studentPrn.trim().toLowerCase())
      );

      if (match) {
        setMatchedStudent(match);
        const acc = await getStudentAccess(match.id);
        setStudentAccess(acc ?? null);
      } else {
        setError('No enrolled student found with PRN: ' + studentPrn);
        setMatchedStudent(null);
      }
    } catch {
      setError('Could not verify student credentials.');
    } finally {
      setLoading(false);
    }
  }

  function fillDemoAdmin() {
    setEmail('admin@newuniquecomputers.com');
    setPassword('admin123');
    setError(null);
  }

  function fillDemoStudent() {
    setStudentPrn('PRN-2025-001');
    setStudentMobile('9876543210');
    setError(null);
    setMatchedStudent(null);
  }

  return (
    <div className={styles.page}>
      {/* Top Floating Controls */}
      <div className={styles.topControls}>
        <button className={styles.backHomeBtn} onClick={() => navigate('/')}>
          <ArrowLeftIcon size={16} />
          Back to Institute Home
        </button>

        <button
          className={styles.themeToggleBtn}
          onClick={() => setTheme(resolved === 'dark' ? 'light' : 'dark')}
          title="Toggle Light / Dark theme"
        >
          {resolved === 'dark' ? <SunIcon size={16} /> : <MoonIcon size={16} />}
        </button>
      </div>

      <div className={styles.card}>
        <div className={styles.header}>
          <img
            src="/logo.png"
            alt="New Unique Computers"
            className={styles.logoMark}
            style={{ objectFit: 'cover', padding: 0 }}
          />
          <h1 className={styles.title}>New Unique Computers</h1>
          <p className={styles.subtitle}>Institutional Assessment & Management Deck</p>
        </div>

        {/* Role Toggle */}
        <div className={styles.roleTabs}>
          <button
            type="button"
            className={`${styles.roleTab} ${role === 'admin' ? styles.roleTabActive : ''}`}
            onClick={() => { setRole('admin'); setError(null); }}
          >
            Staff & Admin
          </button>
          <button
            type="button"
            className={`${styles.roleTab} ${role === 'student' ? styles.roleTabActive : ''}`}
            onClick={() => { setRole('student'); setError(null); }}
          >
            Student PRN Access
          </button>
        </div>

        {error && (
          <div className={styles.errorBanner}>
            <ShieldCheckIcon size={18} />
            <span>{error}</span>
          </div>
        )}

        {/* ADMIN FORM */}
        {role === 'admin' && (
          <>
            <div className={styles.demoBanner}>
              <span>Demo Administrator</span>
              <button type="button" className={styles.demoBtn} onClick={fillDemoAdmin}>Auto-Fill</button>
            </div>

            <form className={styles.form} onSubmit={handleAdminSubmit}>
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="adminEmail">Email Address</label>
                <div className={styles.inputWrap}>
                  <MailIcon size={16} className={styles.inputIcon} />
                  <input
                    id="adminEmail"
                    type="email"
                    className={styles.input}
                    placeholder="admin@newuniquecomputers.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="adminPw">Password</label>
                <div className={styles.inputWrap}>
                  <LockIcon size={16} className={styles.inputIcon} />
                  <input
                    id="adminPw"
                    type={showPassword ? 'text' : 'password'}
                    className={styles.input}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className={styles.togglePw}
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      {showPassword ? (
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      ) : (
                        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                      )}
                    </svg>
                  </button>
                </div>
              </div>

              <button type="submit" className={styles.submitBtn} disabled={loading}>
                {loading ? 'Authenticating...' : 'Enter Admin Command Deck →'}
              </button>
            </form>
          </>
        )}

        {/* STUDENT FORM */}
        {role === 'student' && (
          <>
            <div className={styles.demoBanner}>
              <span>Demo Student PRN</span>
              <button type="button" className={styles.demoBtn} onClick={fillDemoStudent}>Auto-Fill</button>
            </div>

            <form className={styles.form} onSubmit={handleStudentSubmit}>
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="studentPrn">Student PRN / Roll ID</label>
                <div className={styles.inputWrap}>
                  <UserIcon size={16} className={styles.inputIcon} />
                  <input
                    id="studentPrn"
                    className={styles.input}
                    placeholder="e.g. PRN-2025-001"
                    value={studentPrn}
                    onChange={(e) => setStudentPrn(e.target.value)}
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="studentMobile">Registered Mobile (Optional)</label>
                <div className={styles.inputWrap}>
                  <PhoneIcon size={16} className={styles.inputIcon} />
                  <input
                    id="studentMobile"
                    type="tel"
                    className={styles.input}
                    placeholder="e.g. 9876543210"
                    value={studentMobile}
                    onChange={(e) => setStudentMobile(e.target.value)}
                  />
                </div>
              </div>

              <button type="submit" className={styles.submitBtn} disabled={loading}>
                {loading ? 'Verifying...' : 'Verify Student Access →'}
              </button>
            </form>

            {matchedStudent && (
              <div className={styles.studentResultCard}>
                <div className={styles.studentResultHeader}>
                  <div>
                    <div className={styles.studentResultName}>{matchedStudent.name}</div>
                    <div className={styles.studentResultMeta}>PRN: {matchedStudent.studentId} &middot; Batch: {matchedStudent.batchId}</div>
                  </div>
                  <span className={`${pageStyles.status} ${studentAccess?.status === 'ACTIVE' ? pageStyles.statusActive : pageStyles.statusPending}`}>
                    {studentAccess?.status ?? 'ACTIVE'}
                  </span>
                </div>
                <div style={{ fontSize: '0.8125rem', color: 'var(--color-on-surface-subtle)' }}>
                  Course: <strong>{matchedStudent.courseInfo}</strong>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                  <button className={`${pageStyles.errorRetryBtn}`} style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.375rem' }} onClick={() => alert('Launching Flutter Android APK download...')}>
                    <SmartphoneIcon size={14} /> Android APK
                  </button>
                  <button className={`${pageStyles.errorRetryBtn}`} style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.375rem' }} onClick={() => alert('Launching Windows PC Exam App download...')}>
                    <LaptopIcon size={14} /> Windows App
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        <div className={styles.securityNote}>
          <ShieldCheckIcon size={14} />
          <span>Official MKCL Certified Center Authentication</span>
        </div>
      </div>
    </div>
  );
}

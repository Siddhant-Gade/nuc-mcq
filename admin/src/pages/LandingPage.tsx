import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import { getBatches } from '../services';
import type { Batch, Language } from '../types';
import {
  SunIcon,
  MoonIcon,
  CheckIcon,
  ClockIcon,
  ArrowRightIcon,
  MapPinIcon,
  PhoneIcon,
  AwardIcon,
  LaptopIcon,
  ShieldCheckIcon,
  ChartBarIcon,
  MaterialIcon,
} from '../shared/icons';
import formStyles from '../shared/styles/Form.module.css';
import btnStyles from '../shared/styles/Buttons.module.css';
import styles from './LandingPage.module.css';

interface CourseItem {
  id: string;
  category: 'all' | 'gov' | 'accounting' | 'coding' | 'office' | 'design';
  title: string;
  badge: string;
  duration: string;
  description: string;
  features: string[];
}

const COURSES: CourseItem[] = [
  {
    id: 'mscit',
    category: 'gov',
    title: 'MSCIT (Maharashtra State Certificate in IT)',
    badge: 'Government Certified (MKCL)',
    duration: '3 Months / 120 Hours',
    description: 'The premier computer literacy course recognized for government and private sector employment across Maharashtra.',
    features: [
      'MS Office 365 (Word, Excel, PowerPoint)',
      'Digital Citizenship, Netiquette & Cyber Security',
      'Operating Systems & Hardware Basics',
      'MSBTE Recognized Final Certificate',
    ],
  },
  {
    id: 'tally',
    category: 'accounting',
    title: 'Tally Prime with GST & E-Way Billing',
    badge: 'Industry Standard',
    duration: '2.5 Months / 90 Hours',
    description: 'Master practical corporate bookkeeping, Goods and Service Tax (GST) returns, inventory tracking, and balance sheet finalization.',
    features: [
      'Company Creation & Ledger Grouping',
      'GST, TDS, TCS Calculations & Invoicing',
      'Inventory Management & Order Processing',
      'Bank Reconciliation & Financial Reports',
    ],
  },
  {
    id: 'excel',
    category: 'office',
    title: 'Advance Excel, Power BI & Data Analytics',
    badge: 'High Demand',
    duration: '1.5 Months / 60 Hours',
    description: 'Transform raw data into actionable dashboards and executive reports using modern Excel formulas and Power BI workflows.',
    features: [
      'XLOOKUP, INDEX/MATCH, Dynamic Arrays',
      'Power Query Data Cleaning & Automation',
      'Interactive Pivot Tables & Slicers',
      'Power BI Dashboard & KPI Design',
    ],
  },
  {
    id: 'python',
    category: 'coding',
    title: 'Python Programming & Web Basics',
    badge: 'Software Engineering',
    duration: '3.5 Months / 110 Hours',
    description: 'Build modern software applications, scripts, and API backends with clean Python code and database persistence.',
    features: [
      'Python Syntax, Functions & OOPs Concepts',
      'File Handling, JSON & API Integration',
      'SQLite / PostgreSQL Database Integration',
      'Mini Project & Capstone Portfolio',
    ],
  },
  {
    id: 'dtp',
    category: 'design',
    title: 'DTP & Professional Graphic Design',
    badge: 'Creative Career',
    duration: '2.5 Months / 80 Hours',
    description: 'Create banners, social media creatives, brochures, visiting cards, and publication layouts with industry-standard design tools.',
    features: [
      'Adobe Photoshop Photo Editing & Retouching',
      'CorelDraw Vector Art & Logo Design',
      'PageMaker & Marathi Font Typing (Krutidev/Shree)',
      'Print Production & Color Separation',
    ],
  },
  {
    id: 'hardware',
    category: 'coding',
    title: 'Hardware & Networking Fundamentals',
    badge: 'Technical Support',
    duration: '2 Months / 60 Hours',
    description: 'Learn PC building, motherboard diagnostics, operating system deployment, WiFi network security, and printer maintenance.',
    features: [
      'Computer Assembling & Part Troubleshooting',
      'Windows / Linux OS Installation & Drivers',
      'LAN Cabling, Switch & Router Configuration',
      'System Optimization & Virus Removal',
    ],
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { resolved, setTheme } = useTheme();
  const { language, setLanguage } = useLanguage();

  const [activeFilter, setActiveFilter] = useState<'all' | 'gov' | 'accounting' | 'coding' | 'office' | 'design'>('all');
  const [batches, setBatches] = useState<Batch[]>([]);
  
  // Interactive Simulator state
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [isAnswerRevealed, setIsAnswerRevealed] = useState(false);
  const [simSeconds, setSimSeconds] = useState(48);

  // Inquiry Form state
  const [inquiryName, setInquiryName] = useState('');
  const [inquiryMobile, setInquiryMobile] = useState('');
  const [inquiryCourse, setInquiryCourse] = useState('MSCIT');
  const [inquiryTiming, setInquiryTiming] = useState('Morning');
  const [inquirySuccess, setInquirySuccess] = useState(false);

  useEffect(() => {
    getBatches().then((b) => setBatches(b));
    const timer = setInterval(() => {
      setSimSeconds((s) => (s > 0 ? s - 1 : 60));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const filteredCourses = activeFilter === 'all' 
    ? COURSES 
    : COURSES.filter((c) => c.category === activeFilter);

  function handleSelectAnswer(idx: number) {
    setSelectedAnswer(idx);
    setIsAnswerRevealed(true);
  }

  function handleInquirySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!inquiryName.trim() || !inquiryMobile.trim()) return;
    setInquirySuccess(true);
    setTimeout(() => {
      setInquiryName('');
      setInquiryMobile('');
      setInquirySuccess(false);
    }, 4000);
  }

  return (
    <div className={styles.landingWrapper}>
      <div className={styles.ambientGlowTop} />
      <div className={styles.ambientGlowMid} />

      {/* ====================================================================
          Navigation Header
          ==================================================================== */}
      <nav className={styles.navbar}>
        <div className={styles.navContainer}>
          <a href="#" className={styles.brand}>
            <img
              src="/logo.png"
              alt="New Unique Computers Logo"
              className={styles.brandLogo}
              style={{ objectFit: 'cover' }}
            />
            <div className={styles.brandText}>
              <span className={styles.brandTitle}>New Unique Computers</span>
              <span className={styles.brandBadge}>MSCIT Authorized Center</span>
            </div>
          </a>

          <ul className={styles.navLinks}>
            <li><a href="#courses" className={styles.navLink}>Courses</a></li>
            <li><a href="#app-features" className={styles.navLink}>Student App</a></li>
            <li><a href="#simulator" className={styles.navLink}>Test Simulator</a></li>
            <li><a href="#batch-schedule" className={styles.navLink}>Batches</a></li>
            <li><a href="#testimonials" className={styles.navLink}>Reviews</a></li>
            <li><a href="#inquiry" className={styles.navLink}>Admissions</a></li>
            <li><a href="#contact" className={styles.navLink}>Contact</a></li>
          </ul>

          <div className={styles.navActions}>
            {/* Language Switcher */}
            <select
              className={styles.controlBtn}
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              aria-label="Language selection"
            >
              <option value="en">EN</option>
              <option value="mr">मराठी</option>
              <option value="hi">हिंदी</option>
            </select>

            {/* Theme Switcher */}
            <button
              className={styles.controlBtn}
              onClick={() => setTheme(resolved === 'dark' ? 'light' : 'dark')}
              title={`Switch to ${resolved === 'dark' ? 'Light' : 'Dark'} Mode`}
              aria-label="Toggle theme"
            >
              {resolved === 'dark' ? <SunIcon size={16} /> : <MoonIcon size={16} />}
            </button>

            {/* Admin Command Deck Entry CTA */}
            <button
              className={`${btnStyles.btn} ${btnStyles.btnPrimary}`}
              onClick={() => navigate('/admin')}
            >
              <LaptopIcon size={15} />
              Admin Portal &rarr;
            </button>
          </div>
        </div>
      </nav>

      {/* ====================================================================
          Hero Section
          ==================================================================== */}
      <section className={styles.heroSection}>
        <div className={styles.heroGrid}>
          <div>
            <div className={styles.heroTag}>
              <AwardIcon size={14} />
              MKCL Authorized & ISO Certified Institute
            </div>
            <h1 className={styles.heroHeading}>
              Empowering Next-Gen <span className={styles.heroHighlight}>MSCIT Excellence</span> & Professional IT Skills.
            </h1>
            <p className={styles.heroDescription}>
              Join over 15,000 students achieving 99.4% exam distinction. Hands-on computer lab training in MSCIT, Tally Prime, Advance Excel, and modern programming with offline-capable desktop & mobile practice test engines.
            </p>
            <div className={styles.heroCtaRow}>
              <a href="#courses" className={`${styles.btnLg} ${styles.btnPrimaryLg}`}>
                Explore Courses & Syllabus
                <ArrowRightIcon size={18} />
              </a>
              <a href="#inquiry" className={`${styles.btnLg} ${styles.btnOutlineLg}`}>
                Inquire for Admission
              </a>
            </div>

            {/* Stats Ribbon */}
            <div className={styles.statsRibbon}>
              <div className={styles.statItem}>
                <div className={styles.statValue}>15,000+</div>
                <div className={styles.statLabel}>Students Certified</div>
              </div>
              <div className={styles.statItem}>
                <div className={styles.statValue} style={{ color: 'var(--color-primary)' }}>99.4%</div>
                <div className={styles.statLabel}>Pass Rate</div>
              </div>
              <div className={styles.statItem}>
                <div className={styles.statValue}>20+ Yrs</div>
                <div className={styles.statLabel}>Teaching Legacy</div>
              </div>
              <div className={styles.statItem}>
                <div className={styles.statValue} style={{ color: 'var(--color-success)' }}>100%</div>
                <div className={styles.statLabel}>Hands-on Labs</div>
              </div>
            </div>
          </div>

          {/* Interactive Live Flutter Test Engine Simulator Widget */}
          <div className={styles.simulatorFrame} id="simulator">
            <div className={styles.simulatorTopBar}>
              <div className={styles.simulatorDots}>
                <span className={`${styles.simDot} ${styles.simDotRed}`} />
                <span className={`${styles.simDot} ${styles.simDotYellow}`} />
                <span className={`${styles.simDot} ${styles.simDotGreen}`} />
              </div>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-on-surface-subtle)', fontFamily: 'var(--font-mono)' }}>
                MSCIT Offline Exam Engine
              </span>
              <span className={`${styles.courseTrackBadge}`} style={{ fontSize: '0.625rem' }}>
                SYNC READY
              </span>
            </div>

            <div className={styles.simulatorBody}>
              <div className={styles.simHeader}>
                <span className={styles.simQuestionNum}>Sample Assessment &middot; Q 14 of 50</span>
                <div className={styles.simTimer}>
                  <ClockIcon size={14} />
                  00:{simSeconds < 10 ? `0${simSeconds}` : simSeconds}
                </div>
              </div>

              <div className={styles.simQuestionText}>
                Which keyboard shortcut in Microsoft Windows 11 allows you to instantly lock your workstation screen?
              </div>

              <div className={styles.simOptionsList}>
                {[
                  'Windows Key + L',
                  'Ctrl + Shift + Esc',
                  'Alt + F4',
                  'Windows Key + D',
                ].map((opt, idx) => {
                  const isCorrect = idx === 0;
                  const isSelected = selectedAnswer === idx;
                  let className = styles.simOption;
                  if (isSelected) className += ` ${styles.simOptionSelected}`;
                  if (isAnswerRevealed && isCorrect) className += ` ${styles.simOptionCorrect}`;

                  return (
                    <div
                      key={idx}
                      className={className}
                      onClick={() => handleSelectAnswer(idx)}
                    >
                      <div className={styles.simRadio}>
                        {isSelected && <div className={styles.simRadioInner} />}
                      </div>
                      <span>{opt}</span>
                    </div>
                  );
                })}
              </div>

              <div className={styles.simFooter}>
                <span style={{ fontSize: '0.75rem', color: isAnswerRevealed ? 'var(--color-success)' : 'var(--color-on-surface-subtle)', fontWeight: 600 }}>
                  {isAnswerRevealed ? '✓ Correct! Windows Key + L locks desktop.' : 'Click an option to test simulator'}
                </span>
                <button
                  className={`${btnStyles.btn} ${btnStyles.btnGhost}`}
                  style={{ fontSize: '0.75rem', height: '1.875rem' }}
                  onClick={() => { setSelectedAnswer(null); setIsAnswerRevealed(false); }}
                >
                  Reset Question
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          Course Catalog Section
          ==================================================================== */}
      <section id="courses" className={styles.sectionWrapper}>
        <div className={styles.sectionHeaderCenter}>
          <span className={styles.sectionTag}>Industry-Aligned Curriculum</span>
          <h2 className={styles.sectionTitle}>Master Certified Computer Courses</h2>
          <p className={styles.sectionSubtitle}>
            From foundational digital literacy to corporate GST accounting and Python development, our certified courses give you the practical edge.
          </p>
        </div>

        {/* Filter Pills */}
        <div className={styles.courseFilterRow}>
          {[
            { key: 'all', label: 'All Programs' },
            { key: 'gov', label: 'Government Certified' },
            { key: 'accounting', label: 'Accounting & GST' },
            { key: 'office', label: 'Analytics & Office' },
            { key: 'coding', label: 'Programming & Tech' },
            { key: 'design', label: 'Design & Media' },
          ].map((tab) => (
            <button
              key={tab.key}
              className={`${styles.courseFilterPill} ${activeFilter === tab.key ? styles.courseFilterPillActive : ''}`}
              onClick={() => setActiveFilter(tab.key as any)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Course Cards Grid */}
        <div className={styles.courseGrid}>
          {filteredCourses.map((course) => (
            <div key={course.id} className={styles.courseCard}>
              <div className={styles.courseCardTop}>
                <div className={styles.courseBadgeRow}>
                  <span className={styles.courseTrackBadge}>{course.badge}</span>
                  <span className={styles.courseDuration}>
                    <ClockIcon size={14} />
                    {course.duration}
                  </span>
                </div>
                <h3 className={styles.courseName}>{course.title}</h3>
                <p className={styles.courseDesc}>{course.description}</p>
                <ul className={styles.courseFeatures}>
                  {course.features.map((feat, i) => (
                    <li key={i} className={styles.courseFeatureItem}>
                      <CheckIcon size={16} color="var(--color-success)" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className={styles.courseCardBottom}>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--color-on-surface-subtle)' }}>
                  Batches Available
                </span>
                <a href="#inquiry" className={`${btnStyles.btn} ${btnStyles.btnPrimary}`} style={{ fontSize: '0.8125rem', height: '2rem' }}>
                  Inquire Now &rarr;
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ====================================================================
          Student App & Engine Feature Showcase
          ==================================================================== */}
      <section id="app-features" className={styles.sectionWrapper} style={{ background: 'var(--color-surface-container)' }}>
        <div className={styles.sectionHeaderCenter}>
          <span className={styles.sectionTag}>Smart Learning Technology</span>
          <h2 className={styles.sectionTitle}>Built for High-Speed Assessment</h2>
          <p className={styles.sectionSubtitle}>
            Our companion Flutter student application (Android + Windows) gives every enrolled student offline practice capability, personalized diagnostics, and instant synchronization.
          </p>
        </div>

        <div className={styles.featuresGrid}>
          <div className={styles.featureCard}>
            <div className={`${styles.featureIconBox} ${styles.featureIconBlue}`}>
              <LaptopIcon size={24} />
            </div>
            <h3 className={styles.featureTitle}>Offline Test Execution</h3>
            <p className={styles.featureText}>
              Take mock exams and practice quizzes with zero network latency. The question bank is securely preloaded on your laptop or mobile phone.
            </p>
          </div>

          <div className={styles.featureCard}>
            <div className={`${styles.featureIconBox} ${styles.featureIconPurple}`}>
              <ChartBarIcon size={24} />
            </div>
            <h3 className={styles.featureTitle}>Deep Speed Analytics</h3>
            <p className={styles.featureText}>
              Measure question response times down to the second. Identify weak chapters (MS Excel formulas, Hardware definitions) with visual breakdown charts.
            </p>
          </div>

          <div className={styles.featureCard}>
            <div className={`${styles.featureIconBox} ${styles.featureIconGreen}`}>
              <MaterialIcon size={24} />
            </div>
            <h3 className={styles.featureTitle}>Digital Study Notes</h3>
            <p className={styles.featureText}>
              Directly download PDF summary guides, question banks, typing charts, and instructor presentation slides on your personal device.
            </p>
          </div>

          <div className={styles.featureCard}>
            <div className={`${styles.featureIconBox} ${styles.featureIconOrange}`}>
              <ShieldCheckIcon size={24} />
            </div>
            <h3 className={styles.featureTitle}>Hardware Authorization</h3>
            <p className={styles.featureText}>
              Enterprise-grade device locking protects student assessment validity. One-click administrator approval allows seamless device transfers.
            </p>
          </div>
        </div>
      </section>

      {/* ====================================================================
          Live Batch Schedule & Seat Telemetry
          ==================================================================== */}
      <section id="batch-schedule" className={styles.sectionWrapper}>
        <div className={styles.sectionHeaderCenter}>
          <span className={styles.sectionTag}>Real-Time Availability</span>
          <h2 className={styles.sectionTitle}>Upcoming Batch Schedule</h2>
          <p className={styles.sectionSubtitle}>
            Flexible batch timings designed for school students, college attendees, and working professionals.
          </p>
        </div>

        <div className={styles.batchContainer}>
          <div className={styles.batchGrid}>
            {batches.length === 0 ? (
              <div style={{ textAlign: 'center', gridColumn: '1 / -1', padding: '2rem', color: 'var(--color-on-surface-subtle)' }}>
                Loading live batches from portal database...
              </div>
            ) : (
              batches.map((b) => {
                const remaining = b.capacity - b.enrolledCount;
                const pct = b.capacity > 0 ? Math.round((b.enrolledCount / b.capacity) * 100) : 0;
                const fillBg = pct >= 95 ? 'var(--color-error)' : pct >= 75 ? 'var(--color-warning)' : 'var(--color-success)';

                return (
                  <div key={b.batchId} className={styles.batchBox}>
                    <div>
                      <div className={styles.batchTitle}>{b.batchName}</div>
                      <div className={styles.batchTiming}>Institute Center &middot; {b.batchId}</div>
                    </div>

                    <div>
                      <div className={styles.batchProgressWrap}>
                        <div className={styles.batchProgressBar}>
                          <div className={styles.batchProgressFill} style={{ width: `${pct}%`, background: fillBg }} />
                        </div>
                        <div className={styles.batchSeatDetails}>
                          <span style={{ color: 'var(--color-on-surface-subtle)' }}>{pct}% Filled</span>
                          <span style={{ color: remaining === 0 ? 'var(--color-error)' : 'var(--color-success)' }}>
                            {remaining} {remaining === 1 ? 'Seat Left' : 'Seats Left'}
                          </span>
                        </div>
                      </div>

                      <a
                        href="#inquiry"
                        className={`${btnStyles.btn} ${btnStyles.btnGhost}`}
                        style={{ width: '100%', fontSize: '0.75rem', height: '2rem' }}
                      >
                        Reserve Seat &rarr;
                      </a>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* ====================================================================
          Student Reviews & Testimonials
          ==================================================================== */}
      <section id="testimonials" className={styles.sectionWrapper} style={{ background: 'var(--color-surface-container)' }}>
        <div className={styles.sectionHeaderCenter}>
          <span className={styles.sectionTag}>Verified Student Feedback</span>
          <h2 className={styles.sectionTitle}>What Our Alumni Say</h2>
          <p className={styles.sectionSubtitle}>
            Hear from students who built their digital skills and passed state computer certifications with distinction.
          </p>
        </div>

        <div className={styles.featuresGrid}>
          {[
            {
              name: 'Pooja Kulkarni',
              course: 'MSCIT Distinction Holder (96%)',
              text: 'The offline practice tests in the student app helped me build immense confidence. The practical sessions on MS Excel and Typing made all the difference in my final exam.',
              stars: 5,
            },
            {
              name: 'Amit Deshmukh',
              course: 'Tally Prime with GST Certified',
              text: 'Thanks to New Unique Computers, I learned practical GST voucher entry, bank reconciliation, and balance sheet preparation. I secured an accountant position right after course completion.',
              stars: 5,
            },
            {
              name: 'Sneha Patil',
              course: 'Advance Excel & Power BI',
              text: 'Excellent lab facility and personalized attention from instructors. Learning dynamic dashboards, VLOOKUP, and Power Query has accelerated my day-to-day office productivity.',
              stars: 5,
            },
          ].map((review, i) => (
            <div key={i} className={styles.featureCard}>
              <div style={{ color: '#f59e0b', fontSize: '1.125rem', marginBottom: '0.75rem' }}>
                {'★'.repeat(review.stars)}
              </div>
              <p style={{ fontSize: '0.875rem', lineHeight: '1.6', color: 'var(--color-on-surface)', fontStyle: 'italic', marginBottom: '1.25rem' }}>
                "{review.text}"
              </p>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: 'var(--color-on-surface)' }}>{review.name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--color-primary)', fontWeight: 600 }}>{review.course}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ====================================================================
          Admission Inquiry & Lead Generation Form
          ==================================================================== */}
      <section id="inquiry" className={styles.sectionWrapper}>
        <div className={styles.inquiryGrid}>
          <div className={styles.inquiryInfo}>
            <div>
              <span className={styles.sectionTag}>Enrollment Open</span>
              <h2 className={styles.sectionTitle}>Get in Touch for Admission</h2>
              <p className={styles.sectionSubtitle}>
                Leave your contact details and our admissions coordinator will reach out with the detailed syllabus, course fee structure, and batch schedule.
              </p>

              <ul className={styles.inquiryPerks}>
                <li className={styles.inquiryPerkItem}>
                  <CheckIcon size={20} color="var(--color-success)" strokeWidth={3} />
                  <span>Free Career Consultation & Course Syllabus Demo</span>
                </li>
                <li className={styles.inquiryPerkItem}>
                  <CheckIcon size={20} color="var(--color-success)" strokeWidth={3} />
                  <span>100% Practical Computer Lab Allocations (1:1 PC Ratio)</span>
                </li>
                <li className={styles.inquiryPerkItem}>
                  <CheckIcon size={20} color="var(--color-success)" strokeWidth={3} />
                  <span>Official Government-Recognized Certification</span>
                </li>
              </ul>
            </div>

            <div style={{ padding: '1rem', background: 'var(--color-surface-container)', borderRadius: 'var(--radius-xl)', fontSize: '0.8125rem' }}>
              <strong>Direct Admissions Helpline:</strong> +91 98220 12345 / 0217-2345678
            </div>
          </div>

          <div>
            {inquirySuccess ? (
              <div style={{ textAlign: 'center', padding: '3rem 1.5rem', background: 'var(--color-success-light)', borderRadius: 'var(--radius-xl)', border: '1px solid var(--color-success-border)' }}>
                <div style={{ width: '3.5rem', height: '3.5rem', borderRadius: '50%', background: 'var(--color-success)', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
                  <CheckIcon size={28} color="#ffffff" strokeWidth={3} />
                </div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-success)' }}>Inquiry Received Successfully!</h3>
                <p style={{ fontSize: '0.875rem', color: 'var(--color-on-surface)', marginTop: '0.5rem' }}>
                  Thank you, <strong>{inquiryName || 'Student'}</strong>. Our counselor will contact you at <strong>{inquiryMobile}</strong> shortly.
                </p>
              </div>
            ) : (
              <form className={styles.inquiryForm} onSubmit={handleInquirySubmit}>
                <div className={styles.formRow}>
                  <div className={formStyles.formGroup}>
                    <label className={formStyles.label} htmlFor="inqName">Full Name *</label>
                    <input
                      id="inqName"
                      className={formStyles.input}
                      placeholder="e.g. Rahul Sharma"
                      value={inquiryName}
                      onChange={(e) => setInquiryName(e.target.value)}
                      required
                    />
                  </div>
                  <div className={formStyles.formGroup}>
                    <label className={formStyles.label} htmlFor="inqMobile">Mobile Number *</label>
                    <input
                      id="inqMobile"
                      type="tel"
                      className={formStyles.input}
                      placeholder="e.g. 9876543210"
                      value={inquiryMobile}
                      onChange={(e) => setInquiryMobile(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className={styles.formRow}>
                  <div className={formStyles.formGroup}>
                    <label className={formStyles.label} htmlFor="inqCourse">Course of Interest</label>
                    <select
                      id="inqCourse"
                      className={formStyles.input}
                      value={inquiryCourse}
                      onChange={(e) => setInquiryCourse(e.target.value)}
                    >
                      <option value="MSCIT">MSCIT (Government Certified)</option>
                      <option value="Tally Prime">Tally Prime with GST</option>
                      <option value="Advance Excel">Advance Excel & Power BI</option>
                      <option value="Python Programming">Python Programming</option>
                      <option value="DTP Graphics">DTP & Graphic Design</option>
                      <option value="Hardware">Hardware & Networking</option>
                    </select>
                  </div>
                  <div className={formStyles.formGroup}>
                    <label className={formStyles.label} htmlFor="inqTiming">Preferred Batch Timing</label>
                    <select
                      id="inqTiming"
                      className={formStyles.input}
                      value={inquiryTiming}
                      onChange={(e) => setInquiryTiming(e.target.value)}
                    >
                      <option value="Morning">Morning (08:00 AM - 10:00 AM)</option>
                      <option value="Noon">Noon (11:00 AM - 01:00 PM)</option>
                      <option value="Evening">Evening (04:00 PM - 06:00 PM)</option>
                      <option value="Weekend">Weekend Fast-Track</option>
                    </select>
                  </div>
                </div>

                <button type="submit" className={`${styles.btnLg} ${styles.btnPrimaryLg}`} style={{ width: '100%' }}>
                  Submit Admission Inquiry &rarr;
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* ====================================================================
          Institute Location, Contact & Facilities
          ==================================================================== */}
      <section id="contact" className={styles.sectionWrapper} style={{ background: 'var(--color-surface-container)' }}>
        <div className={styles.sectionHeaderCenter}>
          <span className={styles.sectionTag}>Visit Our Institute</span>
          <h2 className={styles.sectionTitle}>Center Location & Facilities</h2>
          <p className={styles.sectionSubtitle}>
            Equipped with modern computer hardware, air-conditioned labs, and high-speed fiber internet.
          </p>
        </div>

        <div className={styles.featuresGrid}>
          <div className={styles.featureCard}>
            <div className={`${styles.featureIconBox} ${styles.featureIconBlue}`}>
              <MapPinIcon size={24} />
            </div>
            <h3 className={styles.featureTitle}>Institute Address</h3>
            <p className={styles.featureText}>
              <strong>New Unique Computers</strong><br />
              MKCL Authorized Learning Center Code: 0124<br />
              Station Road, Near Central Bus Stand, Solapur, Maharashtra - 413001
            </p>
          </div>

          <div className={styles.featureCard}>
            <div className={`${styles.featureIconBox} ${styles.featureIconGreen}`}>
              <ClockIcon size={24} />
            </div>
            <h3 className={styles.featureTitle}>Operating Hours</h3>
            <p className={styles.featureText}>
              <strong>Monday – Saturday:</strong> 08:00 AM – 08:00 PM<br />
              <strong>Sunday:</strong> 09:00 AM – 01:00 PM (Special Batches)<br />
              <strong>Lab Practice:</strong> Open throughout the day
            </p>
          </div>

          <div className={styles.featureCard}>
            <div className={`${styles.featureIconBox} ${styles.featureIconPurple}`}>
              <PhoneIcon size={24} />
            </div>
            <h3 className={styles.featureTitle}>Contact Information</h3>
            <p className={styles.featureText}>
              <strong>Phone:</strong> +91 98220 12345<br />
              <strong>Email:</strong> info@newuniquecomputers.com<br />
              <strong>WhatsApp:</strong> Available for instant syllabus queries
            </p>
          </div>
        </div>
      </section>

      {/* ====================================================================
          Institutional Footer
          ==================================================================== */}
      <footer className={styles.footer}>
        <div className={styles.footerContainer}>
          <div>
            <div className={styles.brand} style={{ marginBottom: '1rem' }}>
              <img
                src="/logo.png"
                alt="New Unique Computers"
                className={styles.brandLogo}
                style={{ width: '2.5rem', height: '2.5rem' }}
              />
              <span className={styles.brandTitle} style={{ fontSize: '1.0625rem' }}>New Unique Computers</span>
            </div>
            <p style={{ fontSize: '0.8125rem', color: 'var(--color-on-surface-subtle)', lineHeight: '1.6', maxWidth: '24rem' }}>
              Maharashtra's trusted government-recognized computer academy. Providing cutting-edge IT education, MSCIT, accounting, and coding training since 2004.
            </p>
          </div>

          <div>
            <h4 className={styles.footerColTitle}>Popular Courses</h4>
            <ul className={styles.footerLinks}>
              <li><a href="#courses" className={styles.footerLink}>MSCIT Certification</a></li>
              <li><a href="#courses" className={styles.footerLink}>Tally Prime with GST</a></li>
              <li><a href="#courses" className={styles.footerLink}>Advance Excel & Analytics</a></li>
              <li><a href="#courses" className={styles.footerLink}>Python Web Development</a></li>
              <li><a href="#courses" className={styles.footerLink}>DTP & Graphic Design</a></li>
            </ul>
          </div>

          <div>
            <h4 className={styles.footerColTitle}>Platform & Tools</h4>
            <ul className={styles.footerLinks}>
              <li><a href="#simulator" className={styles.footerLink}>Sample Test Simulator</a></li>
              <li><a href="#app-features" className={styles.footerLink}>Student Android App</a></li>
              <li><a href="#app-features" className={styles.footerLink}>Student Windows PC App</a></li>
              <li><a href="#batch-schedule" className={styles.footerLink}>Batch Telemetry</a></li>
              <li><button onClick={() => navigate('/login')} className={styles.footerLink} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>Student / Admin Login</button></li>
            </ul>
          </div>

          <div>
            <h4 className={styles.footerColTitle}>Staff & Administration</h4>
            <ul className={styles.footerLinks}>
              <li><button onClick={() => navigate('/admin')} className={styles.footerLink} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontWeight: 700, color: 'var(--color-primary)' }}>Admin Command Deck &rarr;</button></li>
              <li><button onClick={() => navigate('/students')} className={styles.footerLink} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>Student Roster</button></li>
              <li><button onClick={() => navigate('/authorization-requests')} className={styles.footerLink} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>Authorization Queue</button></li>
              <li><button onClick={() => navigate('/settings')} className={styles.footerLink} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>System Settings</button></li>
            </ul>
          </div>
        </div>

        <div className={styles.footerBottom}>
          <div>&copy; {new Date().getFullYear()} New Unique Computers. All rights reserved. MKCL Center Authorized.</div>
          <div style={{ display: 'flex', gap: '1.5rem' }}>
            <span>MSCIT Partner Center</span>
            <span>Tally Authorized Academy</span>
            <span>ISO 9001:2015 Certified</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

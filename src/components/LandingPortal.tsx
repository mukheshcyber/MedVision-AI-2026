import React, { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Hash,
  Headphones,
  Lock,
  LogIn,
  Mail,
  ScanEye,
  ShieldCheck,
  TrendingUp,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import {
  AuthSession,
  loginWithId,
  registerUser,
} from '../utils/authStorage';

interface LandingPortalProps {
  onAuthenticated: (session: AuthSession) => void;
}

const CAPABILITIES = [
  {
    icon: ScanEye,
    title: 'Grad-CAM Explainable Viewer',
    desc: 'Inspect chest radiographs with darkroom window/leveling, inversion, zoom, bounding boxes, and adjustable attention heatmaps.',
  },
  {
    icon: Activity,
    title: 'Image Preprocessing Lab',
    desc: 'Compare raw scans against grayscale normalization, histogram equalization, edge enhancement, and 224×224 CNN input previews.',
  },
  {
    icon: FileText,
    title: 'Structured Clinical Reports',
    desc: 'Generate ACR-aligned drafts with electronic sign-off, Print/PDF export, TXT download, and FHIR-inspired JSON bundles.',
  },
  {
    icon: TrendingUp,
    title: 'Longitudinal Tracking',
    desc: 'Monitor cardiothoracic ratio (CTR) and pathology severity evolution across multiple patient visits with clear trend deltas.',
  },
  {
    icon: ShieldCheck,
    title: 'CDS Evaluation & Governance',
    desc: 'Audit consistency, relevance, explainability, and latency SLA with explicit human-in-the-loop oversight checks.',
  },
  {
    icon: Headphones,
    title: 'MedVision AI Help Desk',
    desc: 'Gemini-powered guidance for medical terminology, AI concepts, specialist referrals, and platform navigation (no medicine advice).',
  },
];

const WORKFLOW_STEPS = [
  { step: '01', title: 'Register & Sign In', desc: 'Create your private account to receive a unique MV-XXXXXX User ID with isolated patient records.' },
  { step: '02', title: 'Upload Chest X-Ray', desc: 'Drop any PNG, JPG, or WebP radiograph with clinical indication and view projection.' },
  { step: '03', title: 'Inspect & Verify', desc: 'Review Grad-CAM overlays, preprocessing histograms, confidence scores, and confirm or dismiss findings.' },
  { step: '04', title: 'Report & Track', desc: 'Build ACR-aligned reports, sign electronically, export PDF/FHIR, and compare longitudinal visits.' },
];

const FAQS = [
  {
    q: 'How do I get my User ID to sign in?',
    a: 'Click "Login / Sign up", switch to the Register tab, and create an account. A unique MV-XXXXXX User ID is automatically generated and pre-filled into the Sign in form.',
  },
  {
    q: 'Are other users’ X-ray records visible in my account?',
    a: 'No. Every User ID has strictly isolated storage so only your own uploaded studies appear in your Worklist.',
  },
  {
    q: 'Does MedVision AI replace a radiologist?',
    a: 'No. MedVision AI is a clinical decision-support prototype. All AI-generated highlights and drafts must be verified by a qualified radiologist.',
  },
  {
    q: 'Does the Help Desk prescribe medicines?',
    a: 'No. The Help Desk explains medical terminology, AI concepts, and which doctor/specialist to consult, but never recommends medicines or prescriptions.',
  },
];

export const LandingPortal: React.FC<LandingPortalProps> = ({ onAuthenticated }) => {
  const [showCurtain, setShowCurtain] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Auth form state
  const [userId, setUserId] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [generatedNotice, setGeneratedNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Auto-unmount curtain after animation completes
  useEffect(() => {
    const timer = window.setTimeout(() => setShowCurtain(false), 2250);
    return () => window.clearTimeout(timer);
  }, []);

  const openAuth = (targetMode: 'login' | 'register') => {
    setMode(targetMode);
    setError('');
    if (targetMode === 'register') setGeneratedNotice('');
    setAuthModalOpen(true);
  };

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const session = await loginWithId(userId, password);
        onAuthenticated(session);
      } else {
        const created = await registerUser({
          fullName,
          email,
          password,
          confirmPassword,
        });
        setUserId(created.id);
        setPassword('');
        setConfirmPassword('');
        setFullName('');
        setEmail('');
        setMode('login');
        setGeneratedNotice(
          `Account created for ${created.fullName}! Your generated User ID is ${created.id} — enter your password to sign in.`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mv-landing">
      {/* Theatrical Split-Curtain Intro Reveal */}
      {showCurtain && (
        <div
          className="mv-curtain-overlay"
          onClick={() => setShowCurtain(false)}
          title="Click to skip intro"
        >
          <div className="mv-curtain-panel mv-curtain-left" />
          <div className="mv-curtain-panel mv-curtain-right" />
          <div className="mv-curtain-title">
            <div className="mv-curtain-wordmark">
              <span style={{ color: '#f8fafc', textShadow: '0 0 28px rgba(255,255,255,0.45)' }}>
                MED
              </span>
              <span style={{ color: '#22d3ee', textShadow: '0 0 34px rgba(34,211,238,0.8)' }}>
                VISION
              </span>
            </div>
            <div className="mv-curtain-sub">INTELLIGENT CHEST X-RAY ANALYSIS</div>
          </div>
        </div>
      )}

      {/* Luxury Clean Top Navbar */}
      <header className="mv-landing-nav">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              background: 'linear-gradient(135deg, #06b6d4, #0f4c81)',
              display: 'grid',
              placeItems: 'center',
              boxShadow: '0 6px 16px rgba(8,145,178,0.28)',
            }}
          >
            <Activity size={18} color="#fff" strokeWidth={2.5} />
          </div>
          <span style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em', color: '#0f172a' }}>
            MedVision AI
          </span>
        </div>

        <nav className="mv-landing-links" aria-label="Landing Navigation">
          <button type="button" className="mv-landing-link" onClick={() => scrollTo('start')}>
            Start
          </button>
          <button type="button" className="mv-landing-link" onClick={() => scrollTo('capabilities')}>
            Capabilities
          </button>
          <button type="button" className="mv-landing-link" onClick={() => scrollTo('workflow')}>
            Workflow
          </button>
          <button type="button" className="mv-landing-link" onClick={() => scrollTo('faq')}>
            FAQ
          </button>
        </nav>

        <button type="button" className="mv-pill-dark" onClick={() => openAuth('login')}>
          Login / Sign up
        </button>
      </header>

      {/* Editorial Centered Hero */}
      <section id="start" className="mv-hero">
        {/* Soft Atmospheric Clouds + Abstract Diagnostic Horizon Artwork */}
        <svg
          className="mv-hero-visual"
          viewBox="0 0 1200 420"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="halo" cx="50%" cy="45%" r="48%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.32" />
              <stop offset="55%" stopColor="#0ea5e9" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#e2e8f0" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="wingGlass" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0f172a" stopOpacity="0" />
              <stop offset="22%" stopColor="#0f172a" stopOpacity="0.88" />
              <stop offset="50%" stopColor="#1e293b" stopOpacity="0.96" />
              <stop offset="78%" stopColor="#0f172a" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* luminous cloud backdrop */}
          <ellipse cx="260" cy="180" rx="220" ry="110" fill="white" opacity="0.65" />
          <ellipse cx="600" cy="145" rx="280" ry="130" fill="white" opacity="0.82" />
          <ellipse cx="940" cy="185" rx="230" ry="115" fill="white" opacity="0.65" />
          <ellipse cx="600" cy="240" rx="460" ry="160" fill="url(#halo)" />

          {/* sleek sculptural medical horizon + pulse line */}
          <path
            d="M40 330 Q 340 245, 600 280 T 1160 250 L 1160 420 L 40 420 Z"
            fill="url(#wingGlass)"
          />
          <path
            d="M160 315 L 445 315 L 480 265 L 520 355 L 560 235 L 605 335 L 640 295 L 680 315 L 1040 315"
            stroke="#22d3ee"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.9"
          />
          <circle cx="560" cy="235" r="9" fill="#38bdf8" />
          <circle cx="560" cy="235" r="24" fill="#38bdf8" opacity="0.22" />
        </svg>

        <div className="mv-hero-content">
          <div className="mv-hero-eyebrow">RADIOLOGY INTELLIGENCE</div>
          <h1 className="mv-hero-title">
            <span className="mv-hero-title-accent">Med</span>
            <span className="mv-hero-title-main">Vision</span>
          </h1>
          <p className="mv-hero-tagline">
            Clarity when every scan matters. AI-assisted chest X-ray analysis, structured clinical reporting, and longitudinal progression tracking.
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <button type="button" className="mv-pill-light" onClick={() => openAuth('login')}>
              Sign in
            </button>
            <button type="button" className="mv-pill-dark" onClick={() => openAuth('register')}>
              Register Free
            </button>
          </div>
        </div>
      </section>

      {/* Capabilities Section */}
      <section id="capabilities" className="mv-landing-section">
        <div className="mv-section-eyebrow">Platform Capabilities</div>
        <h2 className="mv-section-heading">Built for modern radiology workflows</h2>
        <p style={{ margin: 0, color: '#475569', fontSize: 15.5, maxWidth: 620, lineHeight: 1.6 }}>
          Unifying imaging inspection, explainable AI overlays, clinical evaluation, structured reporting, and patient history inside one fast web workstation.
        </p>

        <div className="mv-feature-grid">
          {CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <div key={cap.title} className="mv-feature-card">
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 11,
                    background: 'rgba(8, 145, 178, 0.1)',
                    display: 'grid',
                    placeItems: 'center',
                    marginBottom: 14,
                  }}
                >
                  <Icon size={20} color="#0284c7" />
                </div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', marginBottom: 6 }}>
                  {cap.title}
                </div>
                <div style={{ fontSize: 13.5, color: '#475569', lineHeight: 1.55 }}>
                  {cap.desc}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Workflow Section */}
      <section
        id="workflow"
        style={{ background: '#0b1220', color: '#f8fafc', padding: '68px 24px' }}
      >
        <div style={{ maxWidth: 1120, margin: '0 auto' }}>
          <div className="mv-section-eyebrow" style={{ color: '#22d3ee' }}>
            How It Works
          </div>
          <h2 className="mv-section-heading" style={{ color: '#f8fafc' }}>
            From X-ray upload to signed report
          </h2>
          <div className="mv-feature-grid">
            {WORKFLOW_STEPS.map((w) => (
              <div
                key={w.step}
                style={{
                  background: '#111a2c',
                  border: '1px solid #1f2e47',
                  borderRadius: 16,
                  padding: 22,
                }}
              >
                <div className="mono" style={{ fontSize: 12, color: '#22d3ee', marginBottom: 8 }}>
                  STEP {w.step}
                </div>
                <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>{w.title}</div>
                <div style={{ fontSize: 13.5, color: '#94a3b8', lineHeight: 1.55 }}>{w.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="mv-landing-section">
        <div className="mv-section-eyebrow">FAQ</div>
        <h2 className="mv-section-heading">Common questions</h2>
        <div className="mv-feature-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
          {FAQS.map((item) => (
            <div key={item.q} className="mv-feature-card">
              <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginBottom: 6 }}>
                {item.q}
              </div>
              <div style={{ fontSize: 13.5, color: '#475569', lineHeight: 1.55 }}>{item.a}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer
        style={{
          borderTop: '1px solid rgba(15, 23, 42, 0.08)',
          padding: '26px 24px',
          textAlign: 'center',
          fontSize: 12.5,
          color: '#64748b',
        }}
      >
        <strong>MedVision AI</strong> · Intelligent Chest X-Ray Analysis & Clinical Reporting · Decision-support prototype requiring radiologist verification.
      </footer>

      {/* Darkroom Login / Register Modal */}
      {authModalOpen && (
        <div
          className="modal-backdrop"
          style={{ zIndex: 200 }}
          onClick={() => setAuthModalOpen(false)}
        >
          <div
            className="auth-card"
            style={{ maxWidth: 440, color: '#f1f5f9' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                padding: '20px 24px 16px',
                borderBottom: '1px solid var(--border)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="brand-mark" style={{ width: 32, height: 32, borderRadius: 8 }}>
                    <Activity size={17} strokeWidth={2.4} />
                  </div>
                  <span style={{ fontSize: 17, fontWeight: 700, letterSpacing: '-0.02em' }}>
                    {mode === 'login' ? 'Sign in to MedVision AI' : 'Create your account'}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setAuthModalOpen(false)}
                  aria-label="Close"
                >
                  <X size={16} />
                </button>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 4,
                  background: 'var(--bg-root)',
                  border: '1px solid var(--border)',
                  borderRadius: 9,
                  padding: 4,
                  marginTop: 15,
                }}
              >
                <button
                  type="button"
                  className={`nav-tab ${mode === 'login' ? 'active' : ''}`}
                  style={{ justifyContent: 'center' }}
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                >
                  <LogIn size={14} /> Sign In
                </button>
                <button
                  type="button"
                  className={`nav-tab ${mode === 'register' ? 'active' : ''}`}
                  style={{ justifyContent: 'center' }}
                  onClick={() => {
                    setMode('register');
                    setError('');
                    setGeneratedNotice('');
                  }}
                >
                  <UserPlus size={14} /> Register
                </button>
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              style={{ padding: '18px 24px 22px', display: 'flex', flexDirection: 'column', gap: 13 }}
            >
              {generatedNotice && mode === 'login' && (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 8,
                    background: 'rgba(16, 185, 129, 0.12)',
                    border: '1px solid rgba(16, 185, 129, 0.4)',
                    color: '#6ee7b7',
                    fontSize: 12.5,
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 8,
                    lineHeight: 1.45,
                  }}
                >
                  <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{generatedNotice}</span>
                </div>
              )}

              {mode === 'login' ? (
                <div>
                  <label className="form-label">User ID</label>
                  <div style={{ position: 'relative' }}>
                    <Hash
                      size={15}
                      style={{
                        position: 'absolute',
                        left: 11,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: 'var(--text-muted)',
                        pointerEvents: 'none',
                      }}
                    />
                    <input
                      className="input mono"
                      style={{ paddingLeft: 34 }}
                      placeholder="e.g., MV-482910"
                      value={userId}
                      onChange={(e) => setUserId(e.target.value)}
                      required
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <label className="form-label">Full Name</label>
                    <div style={{ position: 'relative' }}>
                      <User
                        size={15}
                        style={{
                          position: 'absolute',
                          left: 11,
                          top: '50%',
                          transform: 'translateY(-50%)',
                          color: 'var(--text-muted)',
                          pointerEvents: 'none',
                        }}
                      />
                      <input
                        className="input"
                        style={{ paddingLeft: 34 }}
                        placeholder="e.g., Dr. Rohan Kulkarni, MD"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="form-label">Email</label>
                    <div style={{ position: 'relative' }}>
                      <Mail
                        size={15}
                        style={{
                          position: 'absolute',
                          left: 11,
                          top: '50%',
                          transform: 'translateY(-50%)',
                          color: 'var(--text-muted)',
                          pointerEvents: 'none',
                        }}
                      />
                      <input
                        className="input"
                        type="email"
                        style={{ paddingLeft: 34 }}
                        placeholder="name@hospital.org"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="form-label">Password</label>
                <div style={{ position: 'relative' }}>
                  <Lock
                    size={15}
                    style={{
                      position: 'absolute',
                      left: 11,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--text-muted)',
                      pointerEvents: 'none',
                    }}
                  />
                  <input
                    className="input"
                    type={showPassword ? 'text' : 'password'}
                    style={{ paddingLeft: 34, paddingRight: 36 }}
                    placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label="Toggle password visibility"
                    style={{
                      position: 'absolute',
                      right: 9,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      padding: 2,
                    }}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {mode === 'register' && (
                <div>
                  <label className="form-label">Confirm Password</label>
                  <div style={{ position: 'relative' }}>
                    <Lock
                      size={15}
                      style={{
                        position: 'absolute',
                        left: 11,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: 'var(--text-muted)',
                        pointerEvents: 'none',
                      }}
                    />
                    <input
                      className="input"
                      type={showPassword ? 'text' : 'password'}
                      style={{ paddingLeft: 34 }}
                      placeholder="Re-enter password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>
              )}

              {error && (
                <div
                  style={{
                    padding: '9px 12px',
                    borderRadius: 8,
                    background: 'var(--critical-soft)',
                    border: '1px solid rgba(239, 68, 68, 0.35)',
                    color: '#fca5a5',
                    fontSize: 12.5,
                  }}
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting}
                style={{ marginTop: 2, padding: '10px 14px' }}
              >
                {submitting
                  ? mode === 'login'
                    ? 'Signing in...'
                    : 'Creating account...'
                  : mode === 'login'
                    ? 'Sign in'
                    : 'Create Account'}
              </button>

              <div
                style={{
                  paddingTop: 10,
                  borderTop: '1px solid var(--border)',
                  fontSize: 11,
                  color: 'var(--text-muted)',
                  textAlign: 'center',
                }}
              >
                Demo auth stored locally in your browser (SHA-256 hashed).
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

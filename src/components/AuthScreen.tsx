import React, { useState } from 'react';
import {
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
} from 'lucide-react';
import {
  AuthSession,
  loginWithId,
  registerUser,
} from '../utils/authStorage';

interface AuthScreenProps {
  onAuthenticated: (session: AuthSession) => void;
}

const HIGHLIGHTS = [
  {
    icon: ScanEye,
    title: 'Grad-CAM Viewer',
    desc: 'Explainable heatmaps & darkroom controls',
  },
  {
    icon: FileText,
    title: 'Clinical Reports',
    desc: 'ACR structured drafts, PDF & FHIR export',
  },
  {
    icon: TrendingUp,
    title: 'Progression',
    desc: 'Multi-visit CTR & severity trends',
  },
  {
    icon: Headphones,
    title: 'AI Help Desk',
    desc: 'Medical, doctor & workflow guidance',
  },
];

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [userId, setUserId] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [generatedNotice, setGeneratedNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setError('');
    if (next === 'register') {
      setGeneratedNotice('');
    }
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
    <div className="auth-page">
      <div className="auth-shell">
        {/* Left: MedVision AI Brand & Feature Showcase */}
        <section className="auth-hero">
          <div className="auth-logo-badge" aria-hidden="true">
            <svg width="38" height="38" viewBox="0 0 40 40" fill="none">
              <rect x="4" y="6" width="32" height="28" rx="7" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
              <path
                d="M8 21h5l3.5-8 5 14 3.5-6H32"
                stroke="#ffffff"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <span className="badge badge-cyan" style={{ marginBottom: 12 }}>
            AI-POWERED RADIOLOGY INTELLIGENCE
          </span>

          <h1 className="auth-brand-heading">MedVision AI</h1>
          <p
            style={{
              margin: '12px 0 0',
              fontSize: 15.5,
              color: '#cbd5e1',
              lineHeight: 1.6,
              maxWidth: 440,
            }}
          >
            Intelligent chest X-ray analysis, structured clinical reporting, automated triage, and longitudinal disease progression tracking in one unified workstation.
          </p>

          <div className="auth-feature-grid">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="auth-feature-item">
                  <div
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 8,
                      background: 'rgba(6, 182, 212, 0.14)',
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={15} color="#22d3ee" />
                  </div>
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: '#f1f5f9' }}>
                      {item.title}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.35 }}>
                      {item.desc}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            style={{
              marginTop: 20,
              fontSize: 11.5,
              color: 'var(--text-muted)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <ShieldCheck size={14} color="#10b981" />
            <span>Isolated records per User ID · Decision-support prototype · Verify with a radiologist</span>
          </div>
        </section>

        {/* Right: Login & Sign Up Card */}
        <section className="auth-card" aria-label="Sign In or Register">
          <div
            style={{
              padding: '20px 24px 16px',
              borderBottom: '1px solid var(--border)',
            }}
          >
            <div style={{ fontSize: 17, fontWeight: 700, letterSpacing: '-0.02em' }}>
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 3 }}>
              {mode === 'login'
                ? 'Sign in with your User ID to access your private workstation.'
                : 'Register to get a unique User ID (MV-XXXXXX) for login.'}
            </div>

            {/* Toggle */}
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
                onClick={() => switchMode('login')}
              >
                <LogIn size={14} /> Sign In
              </button>
              <button
                type="button"
                className={`nav-tab ${mode === 'register' ? 'active' : ''}`}
                style={{ justifyContent: 'center' }}
                onClick={() => switchMode('register')}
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
                marginTop: 2,
                paddingTop: 11,
                borderTop: '1px solid var(--border)',
                fontSize: 11,
                color: 'var(--text-muted)',
                textAlign: 'center',
                lineHeight: 1.4,
              }}
            >
              Demo auth stored locally in your browser (SHA-256 hashed).
            </div>
          </form>
        </section>
      </div>
    </div>
  );
};

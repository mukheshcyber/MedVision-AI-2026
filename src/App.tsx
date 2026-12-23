import { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Eye,
  FileText,
  FlaskConical,
  Info,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  ShieldCheck,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { DEMO_STUDIES } from './data/demoStudies';
import { ActiveTab, FindingDecision, StructuredReport, Study } from './types/radiology';
import { WorklistView } from './components/WorklistView';
import { DiagnosticViewer } from './components/DiagnosticViewer';
import { ImageProcessingLab } from './components/ImageProcessingLab';
import { ClinicalAnalyticsView } from './components/ClinicalAnalyticsView';
import { CdsEvaluationView } from './components/CdsEvaluationView';
import { StructuredReportEditor } from './components/StructuredReportEditor';
import { ProgressionTracker } from './components/ProgressionTracker';
import { UploadStudyModal } from './components/UploadStudyModal';
import { ClinicalChatDrawer } from './components/ClinicalChatDrawer';
import { LandingPortal } from './components/LandingPortal';
import { AuthSession, DEMO_USER_ID, getCurrentSession, logoutUser } from './utils/authStorage';
import { generateStructuredReportFromFindings } from './utils/reportGenerator';

function storageKeyForUser(userId: string) {
  return `medvision-ai-studies-v2:${userId.toUpperCase()}`;
}

function loadStudiesForUser(userId: string): Study[] {
  try {
    const raw = window.localStorage.getItem(storageKeyForUser(userId));
    if (raw) {
      const parsed = JSON.parse(raw) as Study[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  // Only the seeded demo account receives the sample hospital cohort
  return userId.toUpperCase() === DEMO_USER_ID ? DEMO_STUDIES : [];
}

export function App() {
  const [session, setSession] = useState<AuthSession | null>(() => getCurrentSession());
  const [studies, setStudies] = useState<Study[]>(() => {
    const current = getCurrentSession();
    return current ? loadStudiesForUser(current.userId) : [];
  });
  const [selectedStudyId, setSelectedStudyId] = useState<string>(() => {
    const current = getCurrentSession();
    const initial = current ? loadStudiesForUser(current.userId) : [];
    return initial[0]?.id ?? '';
  });
  const [activeTab, setActiveTab] = useState<ActiveTab>('worklist');
  const [showUpload, setShowUpload] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!session) return;
    try {
      window.localStorage.setItem(storageKeyForUser(session.userId), JSON.stringify(studies));
    } catch {
      // Ignore quota errors (e.g., very large uploaded base64 images)
    }
  }, [studies, session]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(id);
  }, [toast]);

  const notify = (msg: string) => setToast(msg);

  const selectedStudy =
    studies.find((s) => s.id === selectedStudyId) ?? studies[0] ?? null;

  const handleAuthenticated = (newSession: AuthSession) => {
    const userStudies = loadStudiesForUser(newSession.userId);
    setSession(newSession);
    setStudies(userStudies);
    setSelectedStudyId(userStudies[0]?.id ?? '');
    setActiveTab('worklist');
    setShowChat(false);
    setShowUpload(false);
    notify(`Welcome, ${newSession.fullName}`);
  };

  const handleSelectStudy = (id: string, tab?: ActiveTab) => {
    setSelectedStudyId(id);
    if (tab) setActiveTab(tab);
  };

  const handleUpdateFindingDecision = (
    studyId: string,
    findingId: string,
    decision: FindingDecision
  ) => {
    setStudies((prev) =>
      prev.map((study) => {
        if (study.id !== studyId) return study;
        return {
          ...study,
          status: study.status === 'Pending Review' ? 'In Review' : study.status,
          findings: study.findings.map((f) => (f.id === findingId ? { ...f, decision } : f)),
        };
      })
    );
    notify(`Finding marked as ${decision}`);
  };

  const handleUpdateReport = (studyId: string, report: StructuredReport) => {
    setStudies((prev) =>
      prev.map((study) => (study.id === studyId ? { ...study, report } : study))
    );
  };

  const handleRegenerateReport = (studyId: string) => {
    setStudies((prev) =>
      prev.map((study) => {
        if (study.id !== studyId) return study;
        return {
          ...study,
          status: study.status === 'Final Signed' ? study.status : 'Preliminary',
          report: generateStructuredReportFromFindings(study),
        };
      })
    );
  };

  const handleSignReport = (studyId: string, signerName: string) => {
    const signedAt = new Date().toLocaleString();
    setStudies((prev) =>
      prev.map((study) => {
        if (study.id !== studyId) return study;
        return {
          ...study,
          status: 'Final Signed',
          report: {
            ...study.report,
            signedBy: signerName,
            signedAt,
          },
        };
      })
    );
  };

  const handleStudyCreated = (newStudy: Study) => {
    setStudies((prev) => [newStudy, ...prev]);
    setSelectedStudyId(newStudy.id);
    setShowUpload(false);
    setActiveTab('viewer');
    notify(`Analyzed ${newStudy.patientName} (${newStudy.accession})`);
  };

  const handleCopySummary = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify('Longitudinal summary copied to clipboard');
    } catch {
      notify('Unable to copy summary');
    }
  };

  const handleLogout = () => {
    logoutUser();
    setSession(null);
    setStudies([]);
    setSelectedStudyId('');
    setShowChat(false);
    setShowUpload(false);
  };

  if (!session) {
    return <LandingPortal onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <Activity size={19} strokeWidth={2.4} />
          </div>
          <div>
            <div className="brand-title">MedVision AI</div>
            <div className="brand-subtitle">Chest X-Ray Intelligence & Reporting</div>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Primary Workspace">
          <button
            className={`nav-tab ${activeTab === 'worklist' ? 'active' : ''}`}
            onClick={() => setActiveTab('worklist')}
          >
            <LayoutDashboard size={14} /> Worklist
          </button>
          <button
            className={`nav-tab ${activeTab === 'viewer' ? 'active' : ''}`}
            onClick={() => setActiveTab('viewer')}
          >
            <Eye size={14} /> Diagnostic Viewer
          </button>
          <button
            className={`nav-tab ${activeTab === 'imagelab' ? 'active' : ''}`}
            onClick={() => setActiveTab('imagelab')}
          >
            <FlaskConical size={14} /> Image Lab
          </button>
          <button
            className={`nav-tab ${activeTab === 'analytics' ? 'active' : ''}`}
            onClick={() => setActiveTab('analytics')}
          >
            <BarChart3 size={14} /> Analytics
          </button>
          <button
            className={`nav-tab ${activeTab === 'evaluation' ? 'active' : ''}`}
            onClick={() => setActiveTab('evaluation')}
          >
            <ShieldCheck size={14} /> Evaluation
          </button>
          <button
            className={`nav-tab ${activeTab === 'report' ? 'active' : ''}`}
            onClick={() => setActiveTab('report')}
          >
            <FileText size={14} /> Clinical Report
          </button>
          <button
            className={`nav-tab ${activeTab === 'progression' ? 'active' : ''}`}
            onClick={() => setActiveTab('progression')}
          >
            <TrendingUp size={14} /> Progression
          </button>
        </nav>

        <div className="topbar-actions">
          <button
            className={`btn btn-sm ${showChat ? 'btn-primary' : 'btn-secondary'}`}
            title="Open MedVision AI Help Desk"
            onClick={() => setShowChat((v) => !v)}
          >
            <MessageSquare size={14} /> Help Desk
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => setShowUpload(true)}>
            <Upload size={14} /> Analyze X-Ray
          </button>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              paddingLeft: 8,
              borderLeft: '1px solid var(--border)',
            }}
          >
            <div style={{ textAlign: 'right', lineHeight: 1.15 }}>
              <div style={{ fontSize: 12, fontWeight: 600, maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {session.fullName}
              </div>
              <div className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                {session.userId}
              </div>
            </div>
            <button
              className="btn btn-ghost btn-sm"
              onClick={handleLogout}
              title="Sign out"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </header>

      <div className="disclaimer-bar">
        <div className="disclaimer-left">
          <Info size={13} />
          <span>
            Clinical Decision-Support Prototype — Demo cohort uses synthetic radiographs & simulated AI outputs. Always verify findings with a qualified radiologist.
          </span>
        </div>
        {selectedStudy && activeTab !== 'worklist' && (
          <div className="active-patient-pill">
            <span>ACTIVE:</span>
            <strong>{selectedStudy.patientName}</strong>
            <span>({selectedStudy.mrn})</span>
            <span>·</span>
            <span>{selectedStudy.accession}</span>
          </div>
        )}
      </div>

      <main className="main-content">
        {activeTab === 'worklist' && (
          <WorklistView
            studies={studies}
            selectedStudyId={selectedStudyId}
            onSelectStudy={handleSelectStudy}
            onOpenUpload={() => setShowUpload(true)}
          />
        )}
        {activeTab !== 'worklist' && !selectedStudy && (
          <div className="card" style={{ textAlign: 'center', padding: '56px 24px' }}>
            <Upload size={34} color="#22d3ee" style={{ marginBottom: 12 }} />
            <h2 style={{ margin: '0 0 8px', fontSize: 18 }}>No Records Yet for {session.fullName}</h2>
            <p style={{ margin: '0 auto 18px', maxWidth: 460, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              Your account ({session.userId}) is isolated so other users’ records never appear here. Upload a chest X-ray to unlock the Diagnostic Viewer, Image Lab, Analytics, Evaluation, Clinical Report, and Progression tracker.
            </p>
            <button className="btn btn-primary" onClick={() => setShowUpload(true)}>
              <Upload size={15} /> Upload First Chest X-Ray
            </button>
          </div>
        )}
        {activeTab === 'viewer' && selectedStudy && (
          <DiagnosticViewer
            study={selectedStudy}
            onUpdateFindingDecision={handleUpdateFindingDecision}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onRegenerateReport={handleRegenerateReport}
          />
        )}
        {activeTab === 'imagelab' && selectedStudy && (
          <ImageProcessingLab study={selectedStudy} />
        )}
        {activeTab === 'analytics' && selectedStudy && (
          <ClinicalAnalyticsView studies={studies} study={selectedStudy} />
        )}
        {activeTab === 'evaluation' && selectedStudy && (
          <CdsEvaluationView
            studies={studies}
            study={selectedStudy}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}
        {activeTab === 'report' && selectedStudy && (
          <StructuredReportEditor
            study={selectedStudy}
            onUpdateReport={handleUpdateReport}
            onRegenerateReport={handleRegenerateReport}
            onSignReport={handleSignReport}
            onNotify={notify}
          />
        )}
        {activeTab === 'progression' && selectedStudy && (
          <ProgressionTracker study={selectedStudy} onCopySummary={handleCopySummary} />
        )}
      </main>

      {showUpload && (
        <UploadStudyModal
          onClose={() => setShowUpload(false)}
          onStudyCreated={handleStudyCreated}
        />
      )}

      <ClinicalChatDrawer
        study={selectedStudy}
        userName={session.fullName}
        open={showChat}
        onClose={() => setShowChat(false)}
      />

      {toast && (
        <div className="toast">
          <CheckCircle2 size={15} color="#22d3ee" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;

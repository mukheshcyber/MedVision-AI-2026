import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Search,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { Study, TriagePriority } from '../types/radiology';

interface WorklistViewProps {
  studies: Study[];
  selectedStudyId: string;
  onSelectStudy: (studyId: string, goToTab?: 'viewer' | 'report' | 'progression') => void;
  onOpenUpload: () => void;
}

const PRIORITY_ORDER: Record<TriagePriority, number> = {
  Critical: 0,
  Urgent: 1,
  Routine: 2,
  Normal: 3,
};

export const WorklistView: React.FC<WorklistViewProps> = ({
  studies,
  selectedStudyId,
  onSelectStudy,
  onOpenUpload,
}) => {
  const [query, setQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | TriagePriority>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | Study['status']>('ALL');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...studies]
      .filter((s) => {
        if (priorityFilter !== 'ALL' && s.priority !== priorityFilter) return false;
        if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
        if (!q) return true;
        return (
          s.patientName.toLowerCase().includes(q) ||
          s.mrn.toLowerCase().includes(q) ||
          s.accession.toLowerCase().includes(q) ||
          s.indication.toLowerCase().includes(q) ||
          s.findings.some((f) => f.name.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
  }, [studies, query, priorityFilter, statusFilter]);

  const criticalCount = studies.filter((s) => s.priority === 'Critical').length;
  const pendingCount = studies.filter((s) => s.status !== 'Final Signed').length;
  const signedCount = studies.filter((s) => s.status === 'Final Signed').length;
  const avgInference = Math.round(
    studies.reduce((acc, s) => acc + s.inferenceTimeMs, 0) / Math.max(1, studies.length)
  );

  const priorityBadge = (p: TriagePriority) => {
    if (p === 'Critical') return 'badge badge-critical';
    if (p === 'Urgent') return 'badge badge-urgent';
    if (p === 'Routine') return 'badge badge-routine';
    return 'badge badge-normal';
  };

  return (
    <div>
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span>Critical AI Alerts</span>
            <AlertTriangle size={16} color="#ef4444" />
          </div>
          <div className="kpi-value" style={{ color: '#fca5a5' }}>
            {criticalCount}
          </div>
          <div className="kpi-meta">Prioritized at top of reading queue</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-top">
            <span>Pending Radiologist Review</span>
            <Clock size={16} color="#f59e0b" />
          </div>
          <div className="kpi-value" style={{ color: '#fcd34d' }}>
            {pendingCount}
          </div>
          <div className="kpi-meta">Of {studies.length} total active chest X-ray studies</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-top">
            <span>Reports Final Signed</span>
            <CheckCircle2 size={16} color="#10b981" />
          </div>
          <div className="kpi-value" style={{ color: '#6ee7b7' }}>
            {signedCount}
          </div>
          <div className="kpi-meta">ACR-structured electronic sign-off</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-top">
            <span>Mean AI Inference Time</span>
            <Activity size={16} color="#22d3ee" />
          </div>
          <div className="kpi-value" style={{ color: '#67e8f9' }}>
            {avgInference}
            <span style={{ fontSize: 14, fontWeight: 500, marginLeft: 4 }}>ms</span>
          </div>
          <div className="kpi-meta">Multi-label triage & heatmap pipeline</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header" style={{ flexWrap: 'wrap' }}>
          <div>
            <h2 className="card-title">AI-Prioritized Radiology Worklist</h2>
            <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
              Unified queue ranking chest radiographs by predicted clinical urgency. Click any study to open the Diagnostic Viewer.
            </p>
          </div>
          <button className="btn btn-primary btn-sm" onClick={onOpenUpload}>
            <Upload size={14} /> Upload Chest X-Ray
          </button>
        </div>

        <div className="card-body" style={{ borderBottom: '1px solid var(--border)', padding: '12px 18px' }}>
          <div className="filter-bar">
            <div className="search-input-wrap">
              <Search size={15} />
              <input
                className="input search-input"
                placeholder="Search patient, MRN, accession, finding, or clinical indication..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <select
              className="select"
              style={{ width: 165 }}
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as 'ALL' | TriagePriority)}
            >
              <option value="ALL">All Priorities</option>
              <option value="Critical">Critical Only</option>
              <option value="Urgent">Urgent</option>
              <option value="Routine">Routine</option>
              <option value="Normal">Normal</option>
            </select>
            <select
              className="select"
              style={{ width: 175 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | Study['status'])}
            >
              <option value="ALL">All Statuses</option>
              <option value="Pending Review">Pending Review</option>
              <option value="In Review">In Review</option>
              <option value="Preliminary">Preliminary</option>
              <option value="Final Signed">Final Signed</option>
            </select>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Priority</th>
                <th>Patient / MRN</th>
                <th>Accession & View</th>
                <th>Primary AI Finding</th>
                <th>CTR</th>
                <th>Visits</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
                    {studies.length === 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                          No chest X-ray records in this account yet
                        </div>
                        <div style={{ fontSize: 12.5, maxWidth: 420 }}>
                          Records are isolated per User ID so other users’ data never appears here. Upload your first X-ray to begin.
                        </div>
                        <button className="btn btn-primary btn-sm" onClick={onOpenUpload} style={{ marginTop: 4 }}>
                          <Upload size={13} /> Upload Chest X-Ray
                        </button>
                      </div>
                    ) : (
                      'No matching studies found. Try clearing filters or upload a new chest X-ray.'
                    )}
                  </td>
                </tr>
              ) : (
                filtered.map((study) => {
                  const topFinding = study.findings[0];
                  const isSelected = study.id === selectedStudyId;
                  return (
                    <tr
                      key={study.id}
                      className={isSelected ? 'selected-row' : undefined}
                      onClick={() => onSelectStudy(study.id, 'viewer')}
                    >
                      <td>
                        <span className={priorityBadge(study.priority)}>
                          {study.priority === 'Critical' && <AlertTriangle size={11} />}
                          {study.priority}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>
                          {study.patientName}
                          {study.isUploaded && (
                            <span className="badge badge-cyan" style={{ marginLeft: 7, fontSize: 10 }}>
                              Uploaded
                            </span>
                          )}
                        </div>
                        <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          {study.mrn} · {study.age}
                          {study.sex}
                        </div>
                      </td>
                      <td>
                        <div className="mono" style={{ fontSize: 12.5 }}>
                          {study.accession}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          {study.view} · {new Date(study.examDate).toLocaleDateString()}
                        </div>
                      </td>
                      <td style={{ maxWidth: 280 }}>
                        <div style={{ fontWeight: 500, marginBottom: 2 }}>
                          {topFinding ? topFinding.name : 'No findings'}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                          {topFinding ? `${topFinding.probability.toFixed(1)}% confidence · ${topFinding.location}` : study.indication}
                        </div>
                      </td>
                      <td>
                        <span
                          className="mono"
                          style={{
                            color: study.ctr > 0.5 ? '#fcd34d' : '#94a3b8',
                            fontWeight: study.ctr > 0.5 ? 600 : 400,
                          }}
                        >
                          {study.ctr.toFixed(2)}
                        </span>
                      </td>
                      <td>
                        <span className="badge badge-neutral">
                          {study.visits.length} {study.visits.length === 1 ? 'visit' : 'visits'}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            study.status === 'Final Signed'
                              ? 'badge-normal'
                              : study.status === 'Preliminary'
                                ? 'badge-routine'
                                : 'badge-neutral'
                          }`}
                        >
                          {study.status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button
                            className="btn btn-secondary btn-sm"
                            title="Open Diagnostic Viewer"
                            onClick={() => onSelectStudy(study.id, 'viewer')}
                          >
                            <Eye size={13} /> View
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            title="Structured Report"
                            onClick={() => onSelectStudy(study.id, 'report')}
                          >
                            <FileText size={13} />
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            title="Disease Progression"
                            onClick={() => onSelectStudy(study.id, 'progression')}
                          >
                            <TrendingUp size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

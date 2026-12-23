import React, { useState } from 'react';
import {
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileJson,
  FileText,
  Printer,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { StructuredReport, Study } from '../types/radiology';
import { buildFhirBundle, formatReportAsText } from '../utils/reportGenerator';

interface StructuredReportEditorProps {
  study: Study;
  onUpdateReport: (studyId: string, report: StructuredReport) => void;
  onRegenerateReport: (studyId: string) => void;
  onSignReport: (studyId: string, signerName: string) => void;
  onNotify: (msg: string) => void;
}

export const StructuredReportEditor: React.FC<StructuredReportEditorProps> = ({
  study,
  onUpdateReport,
  onRegenerateReport,
  onSignReport,
  onNotify,
}) => {
  const [signerName, setSignerName] = useState(
    study.report.signedBy || 'Dr. Kavita Iyer, MD (Radiology)'
  );
  const r = study.report;

  const updateTop = (field: keyof Pick<StructuredReport, 'technique' | 'comparison' | 'impression' | 'recommendations'>, val: string) => {
    onUpdateReport(study.id, { ...r, [field]: val });
  };

  const updateFindingField = (field: keyof StructuredReport['findings'], val: string) => {
    onUpdateReport(study.id, {
      ...r,
      findings: { ...r.findings, [field]: val },
    });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatReportAsText(study));
      onNotify('Structured report copied to clipboard');
    } catch {
      onNotify('Unable to copy automatically — please use Download TXT');
    }
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([formatReportAsText(study)], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${study.accession}-clinical-report.txt`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Downloaded ${study.accession}-clinical-report.txt`);
  };

  const handleDownloadFhir = () => {
    const bundle = buildFhirBundle(study);
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${study.accession}-fhir-diagnostic-report.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Exported FHIR-inspired DiagnosticReport JSON');
  };

  const handlePrint = () => {
    window.print();
  };

  const isSigned = study.status === 'Final Signed';

  return (
    <div className="report-grid">
      {/* Main Structured Report Document */}
      <div className="card">
        <div className="card-header" style={{ flexWrap: 'wrap' }}>
          <div>
            <h2 className="card-title">
              <FileText size={16} color="#22d3ee" /> ACR-Aligned Structured Clinical Report
            </h2>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
              Editable structured reporting synced with confirmed AI findings
            </div>
          </div>
          <div className="no-print" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => {
                onRegenerateReport(study.id);
                onNotify('Draft regenerated from active AI findings');
              }}
            >
              <RefreshCw size={13} /> Sync from AI
            </button>
            <button className="btn btn-secondary btn-sm" onClick={handleCopy}>
              <ClipboardCopy size={13} /> Copy
            </button>
            <button className="btn btn-secondary btn-sm" onClick={handleDownloadTxt}>
              <Download size={13} /> TXT
            </button>
            <button className="btn btn-secondary btn-sm" onClick={handleDownloadFhir}>
              <FileJson size={13} /> FHIR JSON
            </button>
            <button className="btn btn-primary btn-sm" onClick={handlePrint}>
              <Printer size={13} /> Print / PDF
            </button>
          </div>
        </div>

        <div className="card-body">
          <div className="report-meta-grid">
            <div className="meta-item">
              <span>Patient</span>
              <strong>
                {study.patientName} ({study.age}
                {study.sex})
              </strong>
            </div>
            <div className="meta-item">
              <span>MRN / Accession</span>
              <strong className="mono">
                {study.mrn} · {study.accession}
              </strong>
            </div>
            <div className="meta-item">
              <span>Exam Date & View</span>
              <strong>
                {new Date(study.examDate).toLocaleDateString()} · {study.view}
              </strong>
            </div>
            <div className="meta-item">
              <span>Referring Physician</span>
              <strong>{study.referringPhysician}</strong>
            </div>
            <div className="meta-item">
              <span>Department</span>
              <strong>{study.department}</strong>
            </div>
            <div className="meta-item">
              <span>Report Status</span>
              <span className={`badge ${isSigned ? 'badge-normal' : 'badge-urgent'}`}>
                {isSigned ? 'Final Signed' : study.status}
              </span>
            </div>
          </div>

          <div className="report-field">
            <label>Clinical Indication</label>
            <div style={{ fontSize: 13, color: 'var(--text-primary)', padding: '2px 0 4px' }}>
              {study.indication}
            </div>
          </div>

          <div className="report-field">
            <label>Technique</label>
            <textarea
              className="textarea"
              rows={2}
              value={r.technique}
              onChange={(e) => updateTop('technique', e.target.value)}
            />
          </div>

          <div className="report-field">
            <label>Comparison</label>
            <textarea
              className="textarea"
              rows={1}
              value={r.comparison}
              onChange={(e) => updateTop('comparison', e.target.value)}
            />
          </div>

          <div
            style={{
              borderTop: '1px solid var(--border)',
              paddingTop: 14,
              marginTop: 14,
              marginBottom: 14,
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', color: 'var(--text-secondary)', marginBottom: 12 }}>
              FINDINGS (BY ANATOMICAL REGION)
            </div>

            <div className="report-field">
              <label>Lungs & Airways</label>
              <textarea
                className="textarea"
                rows={2}
                value={r.findings.lungsAndAirways}
                onChange={(e) => updateFindingField('lungsAndAirways', e.target.value)}
              />
            </div>
            <div className="report-field">
              <label>Pleura</label>
              <textarea
                className="textarea"
                rows={2}
                value={r.findings.pleura}
                onChange={(e) => updateFindingField('pleura', e.target.value)}
              />
            </div>
            <div className="report-field">
              <label>Heart & Great Vessels</label>
              <textarea
                className="textarea"
                rows={2}
                value={r.findings.heartAndVessels}
                onChange={(e) => updateFindingField('heartAndVessels', e.target.value)}
              />
            </div>
            <div className="report-field">
              <label>Mediastinum & Hilum</label>
              <textarea
                className="textarea"
                rows={1}
                value={r.findings.mediastinumAndHilum}
                onChange={(e) => updateFindingField('mediastinumAndHilum', e.target.value)}
              />
            </div>
            <div className="report-field">
              <label>Bones & Soft Tissues</label>
              <textarea
                className="textarea"
                rows={1}
                value={r.findings.bonesAndSoftTissues}
                onChange={(e) => updateFindingField('bonesAndSoftTissues', e.target.value)}
              />
            </div>
          </div>

          <div className="report-field">
            <label>Impression</label>
            <textarea
              className="textarea"
              rows={3}
              value={r.impression}
              onChange={(e) => updateTop('impression', e.target.value)}
              style={{ fontWeight: 500 }}
            />
          </div>

          <div className="report-field">
            <label>Recommendations / Follow-Up</label>
            <textarea
              className="textarea"
              rows={2}
              value={r.recommendations}
              onChange={(e) => updateTop('recommendations', e.target.value)}
            />
          </div>

          {isSigned && r.signedBy && (
            <div
              style={{
                marginTop: 14,
                padding: '12px 14px',
                borderRadius: 10,
                background: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                fontSize: 12.5,
              }}
            >
              <CheckCircle2 size={18} color="#10b981" />
              <div>
                <strong>Electronically Signed:</strong> {r.signedBy}{' '}
                <span className="mono" style={{ color: 'var(--text-muted)' }}>
                  ({r.signedAt})
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Side Panel: Sign-off & Active AI Findings Summary */}
      <div className="no-print" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <ShieldCheck size={15} color="#10b981" /> Radiologist Sign-Off
            </h3>
          </div>
          <div className="card-body">
            <label className="form-label">Signing Radiologist</label>
            <input
              className="input"
              value={signerName}
              onChange={(e) => setSignerName(e.target.value)}
              style={{ marginBottom: 12 }}
            />
            <button
              className="btn btn-success"
              style={{ width: '100%' }}
              onClick={() => {
                onSignReport(study.id, signerName.trim() || 'Attending Radiologist');
                onNotify('Report marked as Final Signed');
              }}
            >
              <CheckCircle2 size={15} /> {isSigned ? 'Update Final Signature' : 'Approve & Sign Final Report'}
            </button>
            <p style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 10, lineHeight: 1.45 }}>
              Human-in-the-loop verification ensures every AI-suggested finding is reviewed before clinical release.
            </p>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Synced AI Detections</h3>
          </div>
          <div className="card-body">
            {study.findings.map((f) => (
              <div
                key={f.id}
                style={{
                  padding: '9px 10px',
                  borderRadius: 8,
                  background: 'var(--bg-root)',
                  border: '1px solid var(--border)',
                  marginBottom: 8,
                  opacity: f.decision === 'dismissed' ? 0.45 : 1,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                  <strong style={{ fontSize: 12.5 }}>{f.name}</strong>
                  <span className="mono" style={{ fontSize: 11.5, color: '#67e8f9' }}>
                    {f.probability.toFixed(0)}%
                  </span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                  {f.location} · <span style={{ textTransform: 'uppercase' }}>{f.decision}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

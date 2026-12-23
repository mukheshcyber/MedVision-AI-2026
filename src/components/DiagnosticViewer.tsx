import React, { useState } from 'react';
import {
  Check,
  Columns,
  Contrast,
  FileText,
  Flame,
  RotateCcw,
  ScanSearch,
  Sparkles,
  TrendingUp,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { FindingDecision, Study } from '../types/radiology';
import { XrayCanvas } from './XrayCanvas';

interface DiagnosticViewerProps {
  study: Study;
  onUpdateFindingDecision: (studyId: string, findingId: string, decision: FindingDecision) => void;
  onNavigateTab: (tab: 'report' | 'progression') => void;
  onRegenerateReport: (studyId: string) => void;
}

export const DiagnosticViewer: React.FC<DiagnosticViewerProps> = ({
  study,
  onUpdateFindingDecision,
  onNavigateTab,
  onRegenerateReport,
}) => {
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [heatmapOpacity, setHeatmapOpacity] = useState(0.55);
  const [showBoxes, setShowBoxes] = useState(true);
  const [compareMode, setCompareMode] = useState(false);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(105);
  const [invert, setInvert] = useState(false);
  const [zoom, setZoom] = useState(1);

  const priorVisit = study.visits.length > 1 ? study.visits[study.visits.length - 2] : null;

  const resetViewport = () => {
    setBrightness(100);
    setContrast(105);
    setInvert(false);
    setZoom(1);
    setHeatmapOpacity(0.55);
  };

  const barColor = (severity: string) => {
    if (severity === 'Critical') return '#ef4444';
    if (severity === 'High') return '#f59e0b';
    if (severity === 'Moderate') return '#3b82f6';
    return '#10b981';
  };

  const severityBadge = (sev: string) => {
    if (sev === 'Critical') return 'badge badge-critical';
    if (sev === 'High') return 'badge badge-high';
    if (sev === 'Moderate') return 'badge badge-moderate';
    if (sev === 'Low') return 'badge badge-low';
    return 'badge badge-normal';
  };

  return (
    <div className="viewer-grid">
      {/* Left: Darkroom Imaging Stage */}
      <div className="viewer-stage">
        <div className="viewer-toolbar">
          <div className="toolbar-group">
            <button
              className={`btn btn-sm ${showHeatmap ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setShowHeatmap((v) => !v)}
            >
              <Flame size={14} /> Grad-CAM
            </button>
            <button
              className={`btn btn-sm ${showBoxes ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setShowBoxes((v) => !v)}
            >
              <ScanSearch size={14} /> Regions
            </button>
            <button
              className={`btn btn-sm ${invert ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setInvert((v) => !v)}
            >
              <Contrast size={14} /> Invert
            </button>
            <button
              className={`btn btn-sm ${compareMode ? 'btn-primary' : 'btn-secondary'}`}
              disabled={!priorVisit}
              title={priorVisit ? `Compare with ${priorVisit.date}` : 'No prior visit available'}
              onClick={() => setCompareMode((v) => !v)}
            >
              <Columns size={14} /> Compare Prior
            </button>
          </div>
          <div className="toolbar-group">
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.15).toFixed(2))))}
              title="Zoom out"
            >
              <ZoomOut size={14} />
            </button>
            <span className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)', minWidth: 42, textAlign: 'center' }}>
              {Math.round(zoom * 100)}%
            </span>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
              title="Zoom in"
            >
              <ZoomIn size={14} />
            </button>
            <button className="btn btn-ghost btn-sm" onClick={resetViewport} title="Reset Viewport">
              <RotateCcw size={14} /> Reset
            </button>
          </div>
        </div>

        <div className={`viewer-canvas-area ${compareMode && priorVisit ? 'compare-mode' : ''}`}>
          <XrayCanvas
            preset={study.preset}
            uploadedImageUrl={study.uploadedImageUrl}
            ctr={study.ctr}
            heatmap={study.heatmap}
            findings={study.findings}
            showHeatmap={showHeatmap}
            heatmapOpacity={heatmapOpacity}
            showBoxes={showBoxes}
            brightness={brightness}
            contrast={contrast}
            invert={invert}
            zoom={zoom}
            tagLabel={`CURRENT · ${study.view} · ${new Date(study.examDate).toLocaleDateString()}`}
            canvasLabel={`${study.accession} | CTR ${study.ctr.toFixed(2)} | ${study.view}`}
          />
          {compareMode && priorVisit && (
            <XrayCanvas
              preset={priorVisit.preset}
              ctr={priorVisit.ctr}
              heatmap={study.heatmap}
              showHeatmap={showHeatmap}
              heatmapOpacity={heatmapOpacity * 0.85}
              intensityScale={priorVisit.heatmapIntensityScale}
              brightness={brightness}
              contrast={contrast}
              invert={invert}
              zoom={zoom}
              tagLabel={`PRIOR · ${priorVisit.date} · ${priorVisit.accession}`}
              canvasLabel={`PRIOR | CTR ${priorVisit.ctr.toFixed(2)} | ${priorVisit.trend}`}
            />
          )}
        </div>

        <div className="viewer-controls-footer">
          <div className="slider-control">
            <div className="slider-control-head">
              <span>Window / Brightness</span>
              <span>{brightness}%</span>
            </div>
            <input
              type="range"
              min={50}
              max={170}
              value={brightness}
              onChange={(e) => setBrightness(Number(e.target.value))}
            />
          </div>
          <div className="slider-control">
            <div className="slider-control-head">
              <span>Level / Contrast</span>
              <span>{contrast}%</span>
            </div>
            <input
              type="range"
              min={60}
              max={180}
              value={contrast}
              onChange={(e) => setContrast(Number(e.target.value))}
            />
          </div>
          <div className="slider-control">
            <div className="slider-control-head">
              <span>Grad-CAM Opacity</span>
              <span>{Math.round(heatmapOpacity * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(heatmapOpacity * 100)}
              onChange={(e) => setHeatmapOpacity(Number(e.target.value) / 100)}
            />
          </div>
        </div>
      </div>

      {/* Right: AI Pathology Analysis & Radiologist-in-the-Loop Panel */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <Sparkles size={15} color="#22d3ee" /> AI Findings Analysis
              </h3>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                {study.modelName} · {study.inferenceTimeMs} ms
              </div>
            </div>
            <span
              className={`badge ${
                study.priority === 'Critical'
                  ? 'badge-critical'
                  : study.priority === 'Urgent'
                    ? 'badge-urgent'
                    : study.priority === 'Routine'
                      ? 'badge-routine'
                      : 'badge-normal'
              }`}
            >
              {study.priority}
            </span>
          </div>
          <div className="card-body">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 8,
                marginBottom: 14,
                padding: 10,
                borderRadius: 8,
                background: 'var(--bg-root)',
                border: '1px solid var(--border)',
              }}
            >
              <div>
                <div style={{ fontSize: 10.5, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  CTR Ratio
                </div>
                <div
                  className="mono"
                  style={{ fontSize: 15, fontWeight: 700, color: study.ctr > 0.5 ? '#fcd34d' : '#6ee7b7' }}
                >
                  {study.ctr.toFixed(2)}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 10.5, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Confidence
                </div>
                <div className="mono" style={{ fontSize: 15, fontWeight: 700, color: '#67e8f9' }}>
                  {study.aiConfidence}%
                </div>
              </div>
              <div>
                <div style={{ fontSize: 10.5, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Prior Visits
                </div>
                <div className="mono" style={{ fontSize: 15, fontWeight: 700 }}>
                  {study.visits.length}
                </div>
              </div>
            </div>

            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 12 }}>
              <strong style={{ color: 'var(--text-primary)' }}>Clinical Indication:</strong> {study.indication}
            </div>

            {study.findings.map((finding) => (
              <div
                key={finding.id}
                className={`finding-card ${finding.decision}`}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{finding.name}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 1 }}>
                      {finding.category} · {finding.location}
                    </div>
                  </div>
                  <span className={severityBadge(finding.severity)}>{finding.severity}</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, fontSize: 11.5 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Predicted probability</span>
                  <span className="mono" style={{ fontWeight: 600, color: barColor(finding.severity) }}>
                    {finding.probability.toFixed(1)}%
                  </span>
                </div>
                <div className="prob-bar-track">
                  <div
                    className="prob-bar-fill"
                    style={{ width: `${finding.probability}%`, background: barColor(finding.severity) }}
                  />
                </div>

                <p style={{ margin: '6px 0 8px', fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  {finding.description}
                </p>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className={`btn btn-sm ${finding.decision === 'accepted' ? 'btn-success' : 'btn-secondary'}`}
                      onClick={() => onUpdateFindingDecision(study.id, finding.id, 'accepted')}
                    >
                      <Check size={12} /> {finding.decision === 'accepted' ? 'Confirmed' : 'Confirm'}
                    </button>
                    <button
                      className={`btn btn-sm ${finding.decision === 'dismissed' ? 'btn-danger' : 'btn-ghost'}`}
                      onClick={() => onUpdateFindingDecision(study.id, finding.id, 'dismissed')}
                    >
                      <X size={12} /> {finding.decision === 'dismissed' ? 'Dismissed' : 'Dismiss'}
                    </button>
                  </div>
                  <span className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    {finding.decision}
                  </span>
                </div>
              </div>
            ))}

            {study.imageMetrics && (
              <div
                style={{
                  marginTop: 12,
                  padding: 12,
                  borderRadius: 10,
                  background: 'var(--bg-root)',
                  border: '1px solid var(--border)',
                }}
              >
                <div style={{ fontSize: 11.5, fontWeight: 600, marginBottom: 8, color: 'var(--accent-bright)' }}>
                  Uploaded Image Telemetry (Client-Side Histogram)
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 42, marginBottom: 8 }}>
                  {study.imageMetrics.histogram.map((val, idx) => {
                    const max = Math.max(...study.imageMetrics!.histogram, 1);
                    return (
                      <div
                        key={idx}
                        style={{
                          flex: 1,
                          height: `${Math.max(8, (val / max) * 100)}%`,
                          background: 'linear-gradient(180deg, #22d3ee, #0369a1)',
                          borderRadius: '2px 2px 0 0',
                        }}
                      />
                    );
                  })}
                </div>
                <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
                  <span>{study.imageMetrics.width}×{study.imageMetrics.height}px</span>
                  <span>Asym: {study.imageMetrics.asymmetryIndex.toFixed(1)}%</span>
                  <span>Q: {study.imageMetrics.qualityScore.toFixed(0)}/100</span>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
              <button
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={() => {
                  onRegenerateReport(study.id);
                  onNavigateTab('report');
                }}
              >
                <FileText size={14} /> Build Structured Report
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => onNavigateTab('progression')}
              >
                <TrendingUp size={14} /> Progression
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

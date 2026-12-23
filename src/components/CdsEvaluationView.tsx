import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Scale,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { ActiveTab, Study } from '../types/radiology';
import { evaluateCohortAverage, evaluateStudyCDS } from '../utils/cdsEvaluator';

interface CdsEvaluationViewProps {
  studies: Study[];
  study: Study;
  onNavigateTab: (tab: ActiveTab) => void;
}

export const CdsEvaluationView: React.FC<CdsEvaluationViewProps> = ({
  studies,
  study,
  onNavigateTab,
}) => {
  const [dailyVolume, setDailyVolume] = useState(180);
  const [baselineMinutes, setBaselineMinutes] = useState(6.5);
  const [timeSavedPct, setTimeSavedPct] = useState(28);

  const evaluation = useMemo(() => evaluateStudyCDS(study), [study]);
  const cohortAvg = useMemo(() => evaluateCohortAverage(studies), [studies]);

  // Operational business acumen estimator (transparent illustrative calculation)
  const minutesSavedPerStudy = baselineMinutes * (timeSavedPct / 100);
  const hoursSavedPerDay = (dailyVolume * minutesSavedPerStudy) / 60;
  const monthlyHoursSaved = hoursSavedPerDay * 26;
  const extraCapacityPerDay = Math.floor(
    (hoursSavedPerDay * 60) / Math.max(1, baselineMinutes - minutesSavedPerStudy)
  );

  const scoreColor = (score: number) =>
    score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#ef4444';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header */}
      <div className="card">
        <div className="card-header" style={{ flexWrap: 'wrap' }}>
          <div>
            <span className="badge badge-cyan" style={{ marginBottom: 6 }}>
              PHASE 4 OF 5 · CDS EVALUATION, GOVERNANCE & ROI
            </span>
            <h2 className="card-title" style={{ fontSize: 17 }}>
              <ShieldCheck size={18} color="#22d3ee" /> AI Clinical Decision Support Evaluation — {study.patientName}
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: 12.5, color: 'var(--text-secondary)' }}>
              Audits consistency, clinical relevance, explainability, and latency SLA with human-in-the-loop governance checks.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div
              style={{
                padding: '6px 12px',
                borderRadius: 10,
                background: 'var(--bg-root)',
                border: `1px solid ${scoreColor(evaluation.overallScore)}66`,
                textAlign: 'right',
              }}
            >
              <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Study CDS Score
              </div>
              <div className="mono" style={{ fontSize: 20, fontWeight: 700, color: scoreColor(evaluation.overallScore) }}>
                {evaluation.overallScore}
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>/100</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Evaluation Pillars */}
      <div className="kpi-grid" style={{ marginBottom: 0 }}>
        {evaluation.pillars.map((p) => {
          const cohortVal =
            p.key === 'consistency'
              ? cohortAvg.consistency
              : p.key === 'relevance'
                ? cohortAvg.relevance
                : p.key === 'explainability'
                  ? cohortAvg.explainability
                  : cohortAvg.performance;
          return (
            <div key={p.key} className="kpi-card">
              <div className="kpi-top">
                <span>{p.label}</span>
                <span
                  className={`badge ${
                    p.status === 'Pass'
                      ? 'badge-normal'
                      : p.status === 'Review'
                        ? 'badge-urgent'
                        : 'badge-critical'
                  }`}
                >
                  {p.status}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <div className="kpi-value" style={{ color: scoreColor(p.score) }}>
                  {p.score}%
                </div>
                <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  Cohort avg: {cohortVal}%
                </span>
              </div>
              <div className="prob-bar-track" style={{ margin: '2px 0 4px' }}>
                <div
                  className="prob-bar-fill"
                  style={{ width: `${p.score}%`, background: scoreColor(p.score) }}
                />
              </div>
              <div className="kpi-meta" style={{ lineHeight: 1.4 }}>{p.rationale}</div>
            </div>
          );
        })}
      </div>

      <div className="docs-grid">
        {/* AI Ethics & Governance Checklist */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Scale size={15} color="#22d3ee" /> AI Ethics, Safety & Oversight Checklist
            </h3>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="btn btn-secondary btn-sm" onClick={() => onNavigateTab('viewer')}>
                <Eye size={12} /> Viewer
              </button>
              <button className="btn btn-secondary btn-sm" onClick={() => onNavigateTab('report')}>
                <FileText size={12} /> Report
              </button>
            </div>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {evaluation.governanceChecks.map((chk) => (
              <div
                key={chk.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: 9,
                  background: 'var(--bg-root)',
                  border: '1px solid var(--border)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                }}
              >
                {chk.status === 'Pass' ? (
                  <CheckCircle2 size={16} color="#10b981" style={{ marginTop: 2, flexShrink: 0 }} />
                ) : chk.status === 'Warning' ? (
                  <AlertTriangle size={16} color="#f59e0b" style={{ marginTop: 2, flexShrink: 0 }} />
                ) : (
                  <Clock size={16} color="#3b82f6" style={{ marginTop: 2, flexShrink: 0 }} />
                )}
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: 13 }}>{chk.title}</strong>
                    <span className="badge badge-neutral" style={{ fontSize: 10 }}>
                      {chk.category}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2, lineHeight: 1.45 }}>
                    {chk.detail}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Business Acumen / Operational ROI Estimator */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <TrendingUp size={15} color="#22d3ee" /> Operational Impact & Workflow ROI Estimator
            </h3>
            <span className="badge badge-neutral">Illustrative Model</span>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="slider-control">
              <div className="slider-control-head">
                <span>Daily Chest X-Ray Volume</span>
                <strong>{dailyVolume} studies/day</strong>
              </div>
              <input
                type="range"
                min={30}
                max={600}
                step={10}
                value={dailyVolume}
                onChange={(e) => setDailyVolume(Number(e.target.value))}
              />
            </div>

            <div className="slider-control">
              <div className="slider-control-head">
                <span>Baseline Radiologist Read + Report Time</span>
                <strong>{baselineMinutes.toFixed(1)} min/study</strong>
              </div>
              <input
                type="range"
                min={2.5}
                max={12}
                step={0.5}
                value={baselineMinutes}
                onChange={(e) => setBaselineMinutes(Number(e.target.value))}
              />
            </div>

            <div className="slider-control">
              <div className="slider-control-head">
                <span>Estimated Time Saved with AI Pre-Drafting</span>
                <strong>{timeSavedPct}%</strong>
              </div>
              <input
                type="range"
                min={5}
                max={50}
                step={1}
                value={timeSavedPct}
                onChange={(e) => setTimeSavedPct(Number(e.target.value))}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginTop: 4 }}>
              <div style={{ padding: 12, borderRadius: 10, background: 'var(--bg-root)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 10.5, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Hours Saved / Day
                </div>
                <div className="mono" style={{ fontSize: 20, fontWeight: 700, color: '#67e8f9', marginTop: 4 }}>
                  {hoursSavedPerDay.toFixed(1)}h
                </div>
              </div>
              <div style={{ padding: 12, borderRadius: 10, background: 'var(--bg-root)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 10.5, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Monthly Saved
                </div>
                <div className="mono" style={{ fontSize: 20, fontWeight: 700, color: '#6ee7b7', marginTop: 4 }}>
                  {monthlyHoursSaved.toFixed(0)}h
                </div>
              </div>
              <div style={{ padding: 12, borderRadius: 10, background: 'var(--bg-root)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 10.5, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Extra Capacity
                </div>
                <div className="mono" style={{ fontSize: 20, fontWeight: 700, color: '#fcd34d', marginTop: 4 }}>
                  +{extraCapacityPerDay}
                </div>
              </div>
            </div>

            <p style={{ margin: 0, fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.5 }}>
              Illustrative capacity estimate assuming 26 operating days/month. Actual clinical ROI must be validated
              via prospective workflow studies measuring false-positive overhead and radiologist review time.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

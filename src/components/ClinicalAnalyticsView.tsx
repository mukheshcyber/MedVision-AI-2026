import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import {
  Activity,
  BarChart3,
  BrainCircuit,
  ShieldAlert,
} from 'lucide-react';
import { Study } from '../types/radiology';
import {
  aggregatePathologies,
  analyzePatientPattern,
  buildCorrelationDataset,
  pearsonCorrelation,
} from '../utils/clinicalAnalytics';

interface ClinicalAnalyticsViewProps {
  studies: Study[];
  study: Study;
}

export const ClinicalAnalyticsView: React.FC<ClinicalAnalyticsViewProps> = ({
  studies,
  study,
}) => {

  const analysis = useMemo(() => analyzePatientPattern(study), [study]);
  const aggregates = useMemo(() => aggregatePathologies(studies), [studies]);
  const correlation = useMemo(() => buildCorrelationDataset(studies), [studies]);

  const confSevR = useMemo(
    () =>
      pearsonCorrelation(
        correlation.map((d) => d.confidence),
        correlation.map((d) => d.severityScore)
      ),
    [correlation]
  );

  const ctrSevR = useMemo(
    () =>
      pearsonCorrelation(
        correlation.map((d) => d.ctr),
        correlation.map((d) => d.severityScore)
      ),
    [correlation]
  );

  const priorityColor = (priority: Study['priority']) => {
    if (priority === 'Critical') return '#ef4444';
    if (priority === 'Urgent') return '#f59e0b';
    if (priority === 'Routine') return '#3b82f6';
    return '#10b981';
  };

  const severityIndexColor =
    analysis.severityIndex >= 80
      ? '#ef4444'
      : analysis.severityIndex >= 55
        ? '#f59e0b'
        : analysis.severityIndex >= 30
          ? '#3b82f6'
          : '#10b981';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Patient Context & Pattern Recognition Header */}
      <div className="card">
        <div className="card-header" style={{ flexWrap: 'wrap' }}>
          <div>
            <span className="badge badge-cyan" style={{ marginBottom: 6 }}>
              PHASE 3 OF 5 · CLINICAL FINDINGS & ML PATTERN ANALYSIS
            </span>
            <h2 className="card-title" style={{ fontSize: 17 }}>
              <BrainCircuit size={18} color="#22d3ee" /> {analysis.patternCluster} — {study.patientName}
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: 12.5, color: 'var(--text-secondary)' }}>
              {analysis.patternSummary}
            </p>
          </div>
          <div
            style={{
              padding: '8px 14px',
              borderRadius: 10,
              background: 'var(--bg-root)',
              border: `1px solid ${severityIndexColor}66`,
              textAlign: 'right',
            }}
          >
            <div style={{ fontSize: 10.5, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Composite Severity Index
            </div>
            <div className="mono" style={{ fontSize: 22, fontWeight: 700, color: severityIndexColor }}>
              {analysis.severityIndex}
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>/100</span>
            </div>
          </div>
        </div>

        <div className="card-body">
          <div className="docs-grid">
            {/* Risk Modifiers */}
            <div style={{ background: 'var(--bg-root)', border: '1px solid var(--border)', borderRadius: 10, padding: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#67e8f9', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                <ShieldAlert size={14} /> Patient Context & Risk Modifiers
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                <span className="badge badge-neutral mono">Age {study.age}{study.sex}</span>
                <span className="badge badge-neutral mono">View: {study.view}</span>
                <span className="badge badge-neutral mono">CTR: {study.ctr.toFixed(2)}</span>
                <span className="badge badge-neutral mono">{study.visits.length} Visit(s)</span>
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: 'var(--text-secondary)', display: 'grid', gap: 4 }}>
                {analysis.riskFactors.map((rf, i) => (
                  <li key={i}>{rf}</li>
                ))}
              </ul>
            </div>

            {/* Ranked Differential Diagnoses */}
            <div style={{ background: 'var(--bg-root)', border: '1px solid var(--border)', borderRadius: 10, padding: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#67e8f9', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Activity size={14} /> Pattern-Driven Differential Considerations
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {analysis.differentials.map((d, i) => (
                  <div
                    key={i}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 8,
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <strong style={{ fontSize: 12.5 }}>{d.condition}</strong>
                      <span
                        className={`badge ${
                          d.likelihood === 'High'
                            ? 'badge-urgent'
                            : d.likelihood === 'Moderate'
                              ? 'badge-routine'
                              : 'badge-neutral'
                        }`}
                      >
                        {d.likelihood}
                      </span>
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                      {d.rationale}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Cohort Charts: Findings vs Severity & Pathology Prevalence */}
      <div className="progression-grid" style={{ marginBottom: 0 }}>
        <div className="card">
          <div className="card-header" style={{ flexWrap: 'wrap' }}>
            <h3 className="card-title">
              <BarChart3 size={15} color="#22d3ee" /> Confidence vs. Disease Severity (Cohort)
            </h3>
            <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', gap: 10 }}>
              <span>r(conf,sev): <strong style={{ color: '#67e8f9' }}>{confSevR}</strong></span>
              <span>r(ctr,sev): <strong style={{ color: '#fcd34d' }}>{ctrSevR}</strong></span>
            </div>
          </div>
          <div className="card-body" style={{ height: 270 }}>
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  type="number"
                  dataKey="confidence"
                  name="Confidence"
                  unit="%"
                  domain={[40, 100]}
                  stroke="#64748b"
                  fontSize={11}
                />
                <YAxis
                  type="number"
                  dataKey="severityScore"
                  name="Severity"
                  domain={[0, 100]}
                  stroke="#64748b"
                  fontSize={11}
                />
                <ZAxis type="number" dataKey="ctr" range={[70, 260]} name="CTR" />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  contentStyle={{
                    background: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(value: number, name: string) => [
                    name === 'CTR' ? value.toFixed(2) : `${value}`,
                    name,
                  ]}
                />
                <Scatter name="Studies" data={correlation}>
                  {correlation.map((entry, idx) => (
                    <Cell
                      key={`cell-${idx}`}
                      fill={priorityColor(entry.priority)}
                      stroke={entry.studyId === study.id ? '#fff' : 'transparent'}
                      strokeWidth={entry.studyId === study.id ? 2 : 0}
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Pathology Severity & Prevalence</h3>
            <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {studies.length} active studies
            </span>
          </div>
          <div className="card-body" style={{ height: 270 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={aggregates.slice(0, 7)}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} stroke="#64748b" fontSize={11} />
                <YAxis type="category" dataKey="name" width={135} stroke="#94a3b8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    background: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="avgSeverity" name="Severity Score" radius={[0, 5, 5, 0]}>
                  {aggregates.slice(0, 7).map((item, idx) => (
                    <Cell
                      key={idx}
                      fill={
                        item.maxSeverityLabel === 'Critical'
                          ? '#ef4444'
                          : item.maxSeverityLabel === 'High'
                            ? '#f59e0b'
                            : item.maxSeverityLabel === 'Moderate'
                              ? '#3b82f6'
                              : '#10b981'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Calendar, TrendingUp } from 'lucide-react';
import { Study, VisitSnapshot } from '../types/radiology';
import { XrayCanvas } from './XrayCanvas';

interface ProgressionTrackerProps {
  study: Study;
  onCopySummary: (text: string) => void;
}

export const ProgressionTracker: React.FC<ProgressionTrackerProps> = ({
  study,
  onCopySummary,
}) => {
  const visits = study.visits;
  const first = visits[0];
  const latest = visits[visits.length - 1];
  const ctrDelta = latest.ctr - first.ctr;
  const primaryDelta = latest.primaryMetricValue - first.primaryMetricValue;

  const trendBadge = (trend: VisitSnapshot['trend']) => {
    if (trend === 'Improved') {
      return (
        <span className="badge badge-normal">
          <ArrowDownRight size={12} /> Improved
        </span>
      );
    }
    if (trend === 'Worsened') {
      return (
        <span className="badge badge-critical">
          <ArrowUpRight size={12} /> Worsened
        </span>
      );
    }
    if (trend === 'Stable') {
      return (
        <span className="badge badge-routine">
          <ArrowRight size={12} /> Stable
        </span>
      );
    }
    return <span className="badge badge-neutral">Baseline</span>;
  };

  const chartData = visits.map((v) => ({
    date: v.date,
    ctr: Number((v.ctr * 100).toFixed(1)),
    primary: v.primaryMetricValue,
    secondary: v.secondaryMetricValue,
  }));

  const narrative = `Longitudinal comparison (${study.patientName}, ${study.mrn}) across ${visits.length} chest radiographs from ${first.date} to ${latest.date}: CTR changed from ${first.ctr.toFixed(2)} to ${latest.ctr.toFixed(2)} (${ctrDelta >= 0 ? '+' : ''}${ctrDelta.toFixed(2)}). ${latest.primaryMetricLabel} moved from ${first.primaryMetricValue} to ${latest.primaryMetricValue} (${primaryDelta >= 0 ? '+' : ''}${primaryDelta}). Latest impression: ${latest.summary}`;

  return (
    <div>
      {/* Header Summary */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header" style={{ flexWrap: 'wrap' }}>
          <div>
            <h2 className="card-title">
              <TrendingUp size={16} color="#22d3ee" /> Longitudinal Disease Progression — {study.patientName}
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
              Multi-visit trajectory across {visits.length} study date{visits.length === 1 ? '' : 's'} ({first.date} → {latest.date})
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {trendBadge(latest.trend)}
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => onCopySummary(narrative)}
            >
              Copy Longitudinal Summary
            </button>
          </div>
        </div>
        <div className="card-body" style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
          {narrative}
        </div>
      </div>

      {/* Charts */}
      <div className="progression-grid">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">{latest.primaryMetricLabel} Trajectory</h3>
            <span className="mono" style={{ fontSize: 12, color: '#67e8f9' }}>
              {first.primaryMetricValue} → {latest.primaryMetricValue}
            </span>
          </div>
          <div className="card-body" style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    background: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="primary"
                  name={latest.primaryMetricLabel}
                  stroke="#06b6d4"
                  strokeWidth={2.6}
                  dot={{ r: 5, fill: '#22d3ee' }}
                />
                <Line
                  type="monotone"
                  dataKey="secondary"
                  name={latest.secondaryMetricLabel}
                  stroke="#f59e0b"
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  dot={{ r: 4, fill: '#f59e0b' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Cardiothoracic Ratio (CTR %) Trend</h3>
            <span
              className="mono"
              style={{ fontSize: 12, color: latest.ctr > 0.5 ? '#fcd34d' : '#6ee7b7' }}
            >
              Latest: {latest.ctr.toFixed(2)} (threshold 0.50)
            </span>
          </div>
          <div className="card-body" style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                <YAxis domain={[35, 72]} stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    background: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(v: number) => [`${v}% (ratio ${(v / 100).toFixed(2)})`, 'CTR']}
                />
                <ReferenceLine
                  y={50}
                  stroke="#ef4444"
                  strokeDasharray="4 4"
                  label={{ value: 'Cardiomegaly 0.50', fill: '#fca5a5', fontSize: 10, position: 'insideTopRight' }}
                />
                <Line
                  type="monotone"
                  dataKey="ctr"
                  name="CTR %"
                  stroke="#10b981"
                  strokeWidth={2.6}
                  dot={{ r: 5, fill: '#34d399' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Visual Visit Timeline */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">
            <Calendar size={15} color="#22d3ee" /> Serial Radiograph Timeline
          </h3>
        </div>
        <div className="card-body">
          <div className="timeline-grid">
            {visits.map((visit, idx) => (
              <div key={visit.id} className="visit-card">
                <div className="visit-thumb">
                  <XrayCanvas
                    preset={visit.preset}
                    uploadedImageUrl={idx === visits.length - 1 ? study.uploadedImageUrl : undefined}
                    ctr={visit.ctr}
                    heatmap={study.heatmap}
                    showHeatmap={visit.heatmapIntensityScale > 0}
                    heatmapOpacity={0.45}
                    intensityScale={visit.heatmapIntensityScale}
                    compact
                  />
                </div>
                <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="mono" style={{ fontSize: 12, fontWeight: 600 }}>
                      {visit.date}
                    </span>
                    {trendBadge(visit.trend)}
                  </div>
                  <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {visit.accession} · CTR {visit.ctr.toFixed(2)}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45, flex: 1 }}>
                    {visit.summary}
                  </div>
                  <div
                    style={{
                      paddingTop: 8,
                      borderTop: '1px solid var(--border)',
                      fontSize: 11.5,
                      display: 'flex',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span style={{ color: 'var(--text-muted)' }}>{visit.primaryMetricLabel}</span>
                    <strong className="mono" style={{ color: '#67e8f9' }}>
                      {visit.primaryMetricValue}
                    </strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Brain,
  FlaskConical,
  ScanEye,
  Sparkles,
} from 'lucide-react';
import { Study } from '../types/radiology';
import { renderSyntheticXray } from '../utils/xrayRenderer';
import {
  PREPROCESSING_MODES,
  PreprocessingMode,
  PreprocessingResult,
  runPreprocessingPipeline,
} from '../utils/imagePreprocessing';
import {
  extractClinicalEntities,
  getCriticalThinkingBadge,
} from '../utils/medicalNlp';

interface ImageProcessingLabProps {
  study: Study;
}

export const ImageProcessingLab: React.FC<ImageProcessingLabProps> = ({
  study,
}) => {
  const [mode, setMode] = useState<PreprocessingMode>('equalized');
  const [rawResult, setRawResult] = useState<PreprocessingResult | null>(null);
  const [procResult, setProcResult] = useState<PreprocessingResult | null>(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setProcessing(true);

    const buildSource = (): HTMLCanvasElement | string => {
      if (study.uploadedImageUrl) return study.uploadedImageUrl;
      const offscreen = document.createElement('canvas');
      renderSyntheticXray(offscreen, {
        preset: study.preset,
        ctr: study.ctr,
        width: 480,
        height: 510,
      });
      return offscreen;
    };

    const source = buildSource();
    Promise.all([
      runPreprocessingPipeline(source, 'original'),
      runPreprocessingPipeline(source, mode),
    ])
      .then(([raw, processed]) => {
        if (cancelled) return;
        setRawResult(raw);
        setProcResult(processed);
      })
      .finally(() => {
        if (!cancelled) setProcessing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [study.id, study.uploadedImageUrl, study.preset, study.ctr, mode]);

  const entities = useMemo(
    () => extractClinicalEntities(study.indication),
    [study.indication]
  );

  const activeModeMeta =
    PREPROCESSING_MODES.find((m) => m.id === mode) ?? PREPROCESSING_MODES[0];

  const severityBadge = (sev: string) => {
    if (sev === 'Critical') return 'badge badge-critical';
    if (sev === 'High') return 'badge badge-high';
    if (sev === 'Moderate') return 'badge badge-moderate';
    if (sev === 'Low') return 'badge badge-low';
    return 'badge badge-normal';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header */}
      <div className="card">
        <div className="card-header" style={{ flexWrap: 'wrap' }}>
          <div>
            <span className="badge badge-cyan" style={{ marginBottom: 6 }}>
              OBJECTIVE 2 OF 5 · MEDICAL IMAGE PROCESSING & ANALYSIS
            </span>
            <h2 className="card-title" style={{ fontSize: 17 }}>
              <FlaskConical size={18} color="#22d3ee" /> Preprocessing Lab, Pathology Scoring & Prompt Engineering
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: 12.5, color: 'var(--text-secondary)' }}>
              Active Study: <strong>{study.patientName}</strong> ({study.accession} · {study.view}) — real pixel-level preprocessing paired with NLP clinical extraction and grounded LLM prompt design.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {PREPROCESSING_MODES.map((m) => (
              <button
                key={m.id}
                className={`btn btn-sm ${mode === m.id ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setMode(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Side-by-side Preprocessing Comparison */}
      <div className="progression-grid" style={{ marginBottom: 0 }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <ScanEye size={15} color="#94a3b8" /> Raw Input vs. {activeModeMeta.label}
            </h3>
            <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {processing ? 'Processing...' : mode === 'cnn_input' ? '224×224 tensor' : '360px preview'}
            </span>
          </div>
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
              <div style={{ background: '#030508', border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden', position: 'relative' }}>
                <div className="xray-frame-tag">RAW INPUT</div>
                {rawResult && (
                  <img src={rawResult.dataUrl} alt="Raw Chest X-Ray" style={{ width: '100%', display: 'block' }} />
                )}
              </div>
              <div style={{ background: '#030508', border: '1px solid rgba(34,211,238,0.4)', borderRadius: 10, overflow: 'hidden', position: 'relative' }}>
                <div className="xray-frame-tag">{activeModeMeta.label.toUpperCase()}</div>
                {procResult && (
                  <img src={procResult.dataUrl} alt="Preprocessed Chest X-Ray" style={{ width: '100%', display: 'block' }} />
                )}
              </div>
            </div>
            <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)' }}>
              {activeModeMeta.shortDesc}
            </p>
          </div>
        </div>

        {/* Histogram & Quality Caveats */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Intensity Histogram & Critical-Thinking QC</h3>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={{ padding: 10, borderRadius: 8, background: 'var(--bg-root)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>RAW HISTOGRAM (16 BINS)</div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 64 }}>
                  {(rawResult?.histogram ?? []).map((val, i) => {
                    const max = Math.max(...(rawResult?.histogram ?? [1]), 1);
                    return (
                      <div
                        key={i}
                        style={{
                          flex: 1,
                          height: `${Math.max(6, (val / max) * 100)}%`,
                          background: '#64748b',
                          borderRadius: '2px 2px 0 0',
                        }}
                      />
                    );
                  })}
                </div>
              </div>
              <div style={{ padding: 10, borderRadius: 8, background: 'var(--bg-root)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 11, color: '#67e8f9', marginBottom: 6 }}>PROCESSED HISTOGRAM</div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 64 }}>
                  {(procResult?.histogram ?? []).map((val, i) => {
                    const max = Math.max(...(procResult?.histogram ?? [1]), 1);
                    return (
                      <div
                        key={i}
                        style={{
                          flex: 1,
                          height: `${Math.max(6, (val / max) * 100)}%`,
                          background: 'linear-gradient(180deg, #22d3ee, #0284c7)',
                          borderRadius: '2px 2px 0 0',
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            {procResult && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                {[
                  { label: 'Mean Lum', value: procResult.meanLuminance.toFixed(0) },
                  { label: 'Contrast SD', value: procResult.contrastStdDev.toFixed(1) },
                  { label: 'Dyn Range', value: `${procResult.dynamicRangePct.toFixed(0)}%` },
                  { label: 'Asymmetry', value: `${procResult.asymmetryIndex.toFixed(1)}%` },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    style={{ padding: 9, borderRadius: 8, background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                  >
                    <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase' }}>{stat.label}</div>
                    <div className="mono" style={{ fontSize: 14, fontWeight: 700, marginTop: 2 }}>{stat.value}</div>
                  </div>
                ))}
              </div>
            )}

            <div style={{ padding: 11, borderRadius: 9, background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.28)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: '#fcd34d', marginBottom: 6 }}>
                <AlertTriangle size={14} /> Critical-Thinking Image Quality Caveats
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, color: 'var(--text-secondary)', display: 'grid', gap: 4 }}>
                {(procResult?.caveats ?? []).map((c, idx) => (
                  <li key={idx}>{c}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Label Pathology Scoring & Confidence Calibration */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">
            <Sparkles size={15} color="#22d3ee" /> Thoracic Pathology Confidence & Severity Matrix
          </h3>
          <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {study.modelName}
          </span>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Pathology</th>
                <th>Location</th>
                <th>Confidence</th>
                <th>Severity</th>
                <th>Critical-Thinking Interpretation</th>
              </tr>
            </thead>
            <tbody>
              {study.findings.map((f) => {
                const ct = getCriticalThinkingBadge(f.probability);
                return (
                  <tr key={f.id} style={{ cursor: 'default' }}>
                    <td style={{ fontWeight: 600 }}>{f.name}</td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 12.5 }}>{f.location}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 140 }}>
                        <div className="prob-bar-track" style={{ flex: 1, margin: 0 }}>
                          <div
                            className="prob-bar-fill"
                            style={{ width: `${f.probability}%`, background: ct.color }}
                          />
                        </div>
                        <span className="mono" style={{ fontSize: 12, fontWeight: 600 }}>
                          {f.probability.toFixed(1)}%
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className={severityBadge(f.severity)}>{f.severity}</span>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)', maxWidth: 320 }}>
                      <strong style={{ color: ct.color }}>{ct.label}:</strong> {ct.guidance}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* NLP Entity Extraction */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">
            <Brain size={15} color="#22d3ee" /> NLP Clinical Indication Extraction
          </h3>
        </div>
        <div className="card-body">
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 12, lineHeight: 1.5 }}>
            <strong style={{ color: 'var(--text-primary)' }}>Input Indication:</strong> “{study.indication}”
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {entities.length === 0 ? (
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                No structured lexicon terms matched in this indication.
              </span>
            ) : (
              entities.map((e, i) => (
                <span key={i} className="badge badge-cyan" style={{ fontSize: 11.5 }}>
                  {e.term}
                  <span style={{ opacity: 0.65, fontWeight: 400 }}>· {e.category}</span>
                </span>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useRef } from 'react';
import { Finding, HeatmapBlob, PathologyPreset } from '../types/radiology';
import { renderSyntheticXray } from '../utils/xrayRenderer';

interface XrayCanvasProps {
  preset: PathologyPreset;
  uploadedImageUrl?: string;
  ctr?: number;
  heatmap?: HeatmapBlob[];
  findings?: Finding[];
  showHeatmap?: boolean;
  heatmapOpacity?: number;
  showBoxes?: boolean;
  brightness?: number;
  contrast?: number;
  invert?: boolean;
  zoom?: number;
  intensityScale?: number;
  tagLabel?: string;
  canvasLabel?: string;
  compact?: boolean;
}

export const XrayCanvas: React.FC<XrayCanvasProps> = ({
  preset,
  uploadedImageUrl,
  ctr = 0.47,
  heatmap = [],
  findings = [],
  showHeatmap = false,
  heatmapOpacity = 0.55,
  showBoxes = false,
  brightness = 100,
  contrast = 100,
  invert = false,
  zoom = 1,
  intensityScale = 1,
  tagLabel,
  canvasLabel,
  compact = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (uploadedImageUrl) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderSyntheticXray(canvas, {
      preset,
      ctr,
      heatmap,
      showHeatmap,
      heatmapOpacity,
      intensityScale,
      label: canvasLabel,
    });
  }, [preset, uploadedImageUrl, ctr, heatmap, showHeatmap, heatmapOpacity, intensityScale, canvasLabel]);

  const filterStyle = `brightness(${brightness}%) contrast(${contrast}%) invert(${invert ? 1 : 0})`;
  const activeBoxes = findings.filter((f) => f.bbox && f.decision !== 'dismissed');

  const severityColor = (sev: Finding['severity']) => {
    if (sev === 'Critical') return '#ef4444';
    if (sev === 'High') return '#f59e0b';
    if (sev === 'Moderate') return '#3b82f6';
    return '#10b981';
  };

  return (
    <div
      className="xray-frame"
      style={compact ? { maxWidth: '100%', aspectRatio: '640 / 500', borderRadius: 0, border: 'none' } : undefined}
    >
      {tagLabel && <div className="xray-frame-tag">{tagLabel}</div>}

      <div
        style={{
          width: '100%',
          height: '100%',
          position: 'relative',
          transform: `scale(${zoom})`,
          transformOrigin: 'center center',
          transition: 'transform 0.18s ease',
        }}
      >
        {uploadedImageUrl ? (
          <>
            <img
              src={uploadedImageUrl}
              alt="Uploaded Chest X-Ray"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                filter: filterStyle,
                display: 'block',
                background: '#020406',
              }}
            />
            {showHeatmap && heatmap.length > 0 && (
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  opacity: heatmapOpacity,
                  pointerEvents: 'none',
                }}
              >
                <defs>
                  {heatmap.map((b, i) => (
                    <radialGradient key={i} id={`grad-${i}`}>
                      <stop offset="0%" stopColor="#ef4444" stopOpacity={b.intensity} />
                      <stop offset="35%" stopColor="#f97316" stopOpacity={b.intensity * 0.8} />
                      <stop offset="68%" stopColor="#facc15" stopOpacity={b.intensity * 0.45} />
                      <stop offset="100%" stopColor="#22c55e" stopOpacity="0" />
                    </radialGradient>
                  ))}
                </defs>
                {heatmap.map((b, i) => (
                  <circle key={i} cx={b.cx * 100} cy={b.cy * 100} r={b.r * 100} fill={`url(#grad-${i})`} />
                ))}
              </svg>
            )}
          </>
        ) : (
          <canvas
            ref={canvasRef}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: filterStyle,
              display: 'block',
            }}
          />
        )}

        {showBoxes &&
          activeBoxes.map((f) => {
            if (!f.bbox) return null;
            const color = severityColor(f.severity);
            return (
              <div
                key={f.id}
                className="bbox-overlay"
                style={{
                  left: `${f.bbox.x * 100}%`,
                  top: `${f.bbox.y * 100}%`,
                  width: `${f.bbox.w * 100}%`,
                  height: `${f.bbox.h * 100}%`,
                  borderColor: color,
                  boxShadow: `0 0 14px ${color}55`,
                }}
              >
                <span className="bbox-label" style={{ background: color }}>
                  {f.name} · {f.probability.toFixed(0)}%
                </span>
              </div>
            );
          })}
      </div>
    </div>
  );
};

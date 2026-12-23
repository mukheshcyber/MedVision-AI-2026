import { HeatmapBlob, PathologyPreset } from '../types/radiology';

export interface RenderXrayOptions {
  preset: PathologyPreset;
  ctr?: number;
  width?: number;
  height?: number;
  heatmap?: HeatmapBlob[];
  showHeatmap?: boolean;
  heatmapOpacity?: number;
  intensityScale?: number;
  label?: string;
}

/**
 * Generates a realistic synthetic thoracic PA/AP radiograph on an HTML5 Canvas
 * so the demo works completely offline with zero external image dependencies.
 */
export function renderSyntheticXray(canvas: HTMLCanvasElement, options: RenderXrayOptions) {
  const width = options.width ?? 640;
  const height = options.height ?? 680;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const ctr = options.ctr ?? 0.47;
  const scale = options.intensityScale ?? 1;

  // Base darkroom background
  const bgGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.44,
    width * 0.08,
    width * 0.5,
    height * 0.5,
    width * 0.7
  );
  bgGrad.addColorStop(0, '#1e242c');
  bgGrad.addColorStop(0.55, '#0f1318');
  bgGrad.addColorStop(1, '#040608');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Outer thoracic soft tissue silhouette
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(width * 0.36, height * 0.07);
  ctx.quadraticCurveTo(width * 0.22, height * 0.14, width * 0.1, height * 0.25);
  ctx.quadraticCurveTo(width * 0.06, height * 0.55, width * 0.11, height * 0.88);
  ctx.lineTo(width * 0.89, height * 0.88);
  ctx.quadraticCurveTo(width * 0.94, height * 0.55, width * 0.9, height * 0.25);
  ctx.quadraticCurveTo(width * 0.78, height * 0.14, width * 0.64, height * 0.07);
  ctx.closePath();
  const bodyGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.48,
    width * 0.1,
    width * 0.5,
    height * 0.5,
    width * 0.55
  );
  bodyGrad.addColorStop(0, 'rgba(185, 198, 212, 0.34)');
  bodyGrad.addColorStop(0.6, 'rgba(130, 146, 162, 0.24)');
  bodyGrad.addColorStop(1, 'rgba(70, 82, 96, 0.12)');
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.restore();

  // Helper to draw lung field
  const drawLungField = (side: 'left' | 'right') => {
    const dir = side === 'left' ? -1 : 1; // anatomical right is viewer left
    const cx = width * 0.5;
    ctx.beginPath();
    ctx.moveTo(cx + dir * width * 0.055, height * 0.17);
    ctx.bezierCurveTo(
      cx + dir * width * 0.18,
      height * 0.12,
      cx + dir * width * 0.33,
      height * 0.26,
      cx + dir * width * 0.355,
      height * 0.62
    );
    ctx.quadraticCurveTo(
      cx + dir * width * 0.365,
      height * 0.74,
      cx + dir * width * 0.31,
      height * 0.79
    );
    // Diaphragm dome
    const domeHeight = side === 'left' ? 0.69 : 0.71;
    ctx.quadraticCurveTo(
      cx + dir * width * 0.18,
      height * domeHeight,
      cx + dir * width * 0.055,
      height * (domeHeight + 0.03)
    );
    ctx.closePath();
  };

  // Fill dark radiolucent lung fields
  (['left', 'right'] as const).forEach((side) => {
    ctx.save();
    drawLungField(side);
    const lGrad = ctx.createRadialGradient(
      width * (side === 'left' ? 0.31 : 0.69),
      height * 0.44,
      width * 0.03,
      width * (side === 'left' ? 0.31 : 0.69),
      height * 0.48,
      width * 0.26
    );
    lGrad.addColorStop(0, '#0c1015');
    lGrad.addColorStop(0.65, '#19212a');
    lGrad.addColorStop(1, '#2b3540');
    ctx.fillStyle = lGrad;
    ctx.fill();
    ctx.clip();

    // Subtle bronchovascular markings
    const originX = width * (side === 'left' ? 0.42 : 0.58);
    const originY = height * 0.44;
    const dir = side === 'left' ? -1 : 1;
    ctx.strokeStyle = 'rgba(182, 196, 210, 0.16)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 16; i++) {
      const angle = ((i - 7.5) / 8) * 1.1;
      const len = width * (0.14 + (i % 3) * 0.05);
      const ex = originX + dir * Math.cos(angle) * len;
      const ey = originY + Math.sin(angle) * len * 1.25;
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.quadraticCurveTo(
        originX + dir * len * 0.45,
        originY + Math.sin(angle) * len * 0.55 - 8,
        ex,
        ey
      );
      ctx.stroke();
    }

    // Pathology rendering clipped cleanly inside lung fields
    if (options.preset === 'pneumonia' && side === 'left') {
      // Viewer left = anatomical right lower lobe
      const pGrad = ctx.createRadialGradient(
        width * 0.31,
        height * 0.61,
        12,
        width * 0.31,
        height * 0.61,
        width * 0.17
      );
      pGrad.addColorStop(0, `rgba(225, 232, 238, ${0.72 * scale})`);
      pGrad.addColorStop(0.55, `rgba(198, 210, 220, ${0.42 * scale})`);
      pGrad.addColorStop(1, 'rgba(180, 192, 204, 0)');
      ctx.fillStyle = pGrad;
      ctx.fillRect(0, 0, width, height);
      // Air bronchogram hint
      ctx.strokeStyle = `rgba(30, 38, 48, ${0.45 * scale})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(width * 0.34, height * 0.52);
      ctx.lineTo(width * 0.27, height * 0.65);
      ctx.moveTo(width * 0.32, height * 0.57);
      ctx.lineTo(width * 0.36, height * 0.66);
      ctx.stroke();
    }

    if (options.preset === 'pulmonary_edema') {
      const ex = width * (side === 'left' ? 0.34 : 0.66);
      const ey = height * 0.49;
      const eGrad = ctx.createRadialGradient(ex, ey, 16, ex, ey, width * 0.22);
      eGrad.addColorStop(0, `rgba(218, 226, 234, ${0.68 * scale})`);
      eGrad.addColorStop(0.55, `rgba(188, 202, 214, ${0.38 * scale})`);
      eGrad.addColorStop(1, 'rgba(170, 185, 200, 0)');
      ctx.fillStyle = eGrad;
      ctx.fillRect(0, 0, width, height);

      // Bilateral small effusions
      ctx.fillStyle = `rgba(210, 220, 230, ${0.38 * scale})`;
      ctx.fillRect(0, height * 0.72, width, height * 0.14);
    }

    if (options.preset === 'pleural_effusion' && side === 'right') {
      // Anatomical left (viewer right) meniscus sign
      ctx.beginPath();
      ctx.moveTo(width * 0.52, height * (0.76 - 0.12 * scale));
      ctx.quadraticCurveTo(
        width * 0.72,
        height * (0.72 - 0.1 * scale),
        width * 0.87,
        height * (0.52 - 0.04 * scale)
      );
      ctx.lineTo(width * 0.9, height * 0.88);
      ctx.lineTo(width * 0.52, height * 0.88);
      ctx.closePath();
      ctx.fillStyle = `rgba(212, 222, 232, ${0.78 * scale})`;
      ctx.fill();
    }

    if (options.preset === 'pneumothorax' && side === 'left') {
      // Extra radiolucent apex + visible visceral pleural line
      ctx.fillStyle = 'rgba(2, 4, 7, 0.72)';
      ctx.beginPath();
      ctx.moveTo(width * 0.14, height * 0.14);
      ctx.quadraticCurveTo(width * 0.24, height * 0.12, width * 0.31, height * 0.18);
      ctx.quadraticCurveTo(width * 0.27, height * 0.34, width * 0.17, height * 0.52);
      ctx.lineTo(width * 0.12, height * 0.52);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(220, 232, 244, 0.88)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(width * 0.31, height * 0.18);
      ctx.quadraticCurveTo(width * 0.27, height * 0.34, width * 0.17, height * 0.52);
      ctx.stroke();
    }

    if (options.preset === 'nodule' && side === 'left') {
      const nx = width * 0.31;
      const ny = height * 0.35;
      const nGrad = ctx.createRadialGradient(nx, ny, 2, nx, ny, 16);
      nGrad.addColorStop(0, 'rgba(235, 240, 246, 0.94)');
      nGrad.addColorStop(0.65, 'rgba(205, 215, 224, 0.65)');
      nGrad.addColorStop(1, 'rgba(180, 192, 204, 0)');
      ctx.fillStyle = nGrad;
      ctx.beginPath();
      ctx.arc(nx, ny, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  });

  // Vertebral column & mediastinum
  const spineGrad = ctx.createLinearGradient(width * 0.43, 0, width * 0.57, 0);
  spineGrad.addColorStop(0, 'rgba(120, 134, 148, 0.1)');
  spineGrad.addColorStop(0.5, 'rgba(208, 218, 228, 0.48)');
  spineGrad.addColorStop(1, 'rgba(120, 134, 148, 0.1)');
  ctx.fillStyle = spineGrad;
  ctx.fillRect(width * 0.43, height * 0.08, width * 0.14, height * 0.78);

  // Subtle tracheal air column
  ctx.fillStyle = 'rgba(10, 14, 19, 0.62)';
  ctx.fillRect(width * 0.487, height * 0.08, width * 0.026, height * 0.28);

  // Cardiac silhouette scaled dynamically by CTR
  const heartWidthFactor = Math.max(0.16, Math.min(0.28, (ctr - 0.12) * 0.48));
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(
    width * (0.52 + (ctr - 0.46) * 0.08),
    height * 0.61,
    width * heartWidthFactor,
    height * 0.165,
    -0.16,
    0,
    Math.PI * 2
  );
  const hGrad = ctx.createRadialGradient(
    width * 0.52,
    height * 0.58,
    14,
    width * 0.52,
    height * 0.62,
    width * heartWidthFactor * 1.15
  );
  hGrad.addColorStop(0, 'rgba(220, 228, 236, 0.88)');
  hGrad.addColorStop(0.75, 'rgba(178, 192, 206, 0.76)');
  hGrad.addColorStop(1, 'rgba(130, 145, 160, 0.12)');
  ctx.fillStyle = hGrad;
  ctx.fill();
  ctx.restore();

  // Diaphragm domes / subdiaphragmatic abdomen
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(width * 0.09, height * 0.88);
  ctx.lineTo(width * 0.11, height * 0.77);
  ctx.quadraticCurveTo(width * 0.28, height * 0.66, width * 0.5, height * 0.73);
  ctx.quadraticCurveTo(width * 0.72, height * 0.69, width * 0.89, height * 0.79);
  ctx.lineTo(width * 0.91, height * 0.88);
  ctx.closePath();
  const abdGrad = ctx.createLinearGradient(0, height * 0.68, 0, height * 0.9);
  abdGrad.addColorStop(0, 'rgba(204, 214, 224, 0.72)');
  abdGrad.addColorStop(1, 'rgba(154, 166, 178, 0.84)');
  ctx.fillStyle = abdGrad;
  ctx.fill();
  ctx.restore();

  // Anterior & posterior rib cage arches
  ctx.save();
  for (let i = 0; i < 8; i++) {
    const yBase = height * (0.19 + i * 0.068);
    const spread = width * (0.28 + Math.sin((i / 7) * Math.PI * 0.85) * 0.1);
    ctx.strokeStyle = 'rgba(218, 228, 238, 0.22)';
    ctx.lineWidth = 6.5 - i * 0.2;
    ctx.lineCap = 'round';

    // Left viewer ribs
    ctx.beginPath();
    ctx.moveTo(width * 0.45, yBase - 14);
    ctx.quadraticCurveTo(width * 0.5 - spread * 0.65, yBase - 22, width * 0.5 - spread, yBase + 22);
    ctx.stroke();

    // Right viewer ribs
    ctx.beginPath();
    ctx.moveTo(width * 0.55, yBase - 14);
    ctx.quadraticCurveTo(width * 0.5 + spread * 0.65, yBase - 22, width * 0.5 + spread, yBase + 22);
    ctx.stroke();
  }
  ctx.restore();

  // Clavicles
  ctx.save();
  ctx.strokeStyle = 'rgba(232, 238, 246, 0.48)';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(width * 0.46, height * 0.21);
  ctx.quadraticCurveTo(width * 0.31, height * 0.15, width * 0.14, height * 0.18);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(width * 0.54, height * 0.21);
  ctx.quadraticCurveTo(width * 0.69, height * 0.15, width * 0.86, height * 0.18);
  ctx.stroke();
  ctx.restore();

  // Orientation markers (R / L)
  ctx.save();
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
  ctx.fillText('R', 26, 44);
  ctx.fillText('L', width - 40, 44);
  if (options.label) {
    ctx.font = '500 12px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
    ctx.fillText(options.label, 24, height - 18);
  }
  ctx.restore();

  // Optional Grad-CAM Heatmap Overlay
  if (options.showHeatmap && options.heatmap && options.heatmap.length > 0) {
    const opacity = options.heatmapOpacity ?? 0.55;
    ctx.save();
    ctx.globalAlpha = opacity;
    options.heatmap.forEach((blob) => {
      const gx = blob.cx * width;
      const gy = blob.cy * height;
      const gr = blob.r * Math.min(width, height);
      const grad = ctx.createRadialGradient(gx, gy, gr * 0.05, gx, gy, gr);
      const peak = blob.intensity * scale;
      grad.addColorStop(0, `rgba(239, 68, 68, ${Math.min(1, peak)})`);
      grad.addColorStop(0.32, `rgba(249, 115, 22, ${Math.min(0.9, peak * 0.85)})`);
      grad.addColorStop(0.62, `rgba(250, 204, 21, ${Math.min(0.6, peak * 0.55)})`);
      grad.addColorStop(0.84, `rgba(34, 197, 94, ${Math.min(0.28, peak * 0.25)})`);
      grad.addColorStop(1, 'rgba(59, 130, 246, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }
}

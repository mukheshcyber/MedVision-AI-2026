export type PreprocessingMode =
  | 'original'
  | 'grayscale'
  | 'equalized'
  | 'sharpened'
  | 'cnn_input';

export interface PreprocessingResult {
  mode: PreprocessingMode;
  dataUrl: string;
  histogram: number[]; // 16 bins
  meanLuminance: number;
  contrastStdDev: number;
  dynamicRangePct: number;
  leftLungMean: number;
  rightLungMean: number;
  asymmetryIndex: number;
  caveats: string[];
}

export const PREPROCESSING_MODES: Array<{
  id: PreprocessingMode;
  label: string;
  shortDesc: string;
}> = [
  {
    id: 'original',
    label: 'Original',
    shortDesc: 'Unmodified chest radiograph prior to preprocessing.',
  },
  {
    id: 'grayscale',
    label: 'Grayscale Normalized',
    shortDesc: 'Single-channel luminance stretched across 0–255 dynamic range.',
  },
  {
    id: 'equalized',
    label: 'Histogram Equalized',
    shortDesc: 'CLAHE-style global contrast redistribution to reveal subtle parenchymal opacities.',
  },
  {
    id: 'sharpened',
    label: 'Edge-Enhanced',
    shortDesc: '3×3 unsharp convolution kernel accentuating rib borders, pleural lines & air bronchograms.',
  },
  {
    id: 'cnn_input',
    label: '224×224 CNN Tensor',
    shortDesc: 'Canonical TorchXRayVision DenseNet-121 input resolution preview.',
  },
];

/**
 * Applies real pixel-level medical image preprocessing to any canvas/image source.
 */
export async function runPreprocessingPipeline(
  source: HTMLCanvasElement | string,
  mode: PreprocessingMode
): Promise<PreprocessingResult> {
  const imgOrCanvas = await loadSource(source);
  const targetSize = mode === 'cnn_input' ? 224 : 360;
  const aspect =
    imgOrCanvas instanceof HTMLCanvasElement
      ? imgOrCanvas.height / Math.max(1, imgOrCanvas.width)
      : imgOrCanvas.naturalHeight / Math.max(1, imgOrCanvas.naturalWidth);
  const w = targetSize;
  const h = Math.max(160, Math.round(targetSize * (Number.isFinite(aspect) ? aspect : 1.05)));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  ctx.drawImage(imgOrCanvas, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const pixels = imgData.data;
  const pixelCount = w * h;

  // Convert to grayscale luminance buffer
  const gray = new Float32Array(pixelCount);
  let minVal = 255;
  let maxVal = 0;
  for (let i = 0; i < pixelCount; i++) {
    const idx = i * 4;
    const lum = 0.299 * pixels[idx] + 0.587 * pixels[idx + 1] + 0.114 * pixels[idx + 2];
    gray[i] = lum;
    if (lum < minVal) minVal = lum;
    if (lum > maxVal) maxVal = lum;
  }

  const out = new Float32Array(pixelCount);

  if (mode === 'original') {
    out.set(gray);
  } else if (mode === 'grayscale' || mode === 'cnn_input') {
    const span = Math.max(1, maxVal - minVal);
    for (let i = 0; i < pixelCount; i++) {
      out[i] = ((gray[i] - minVal) / span) * 255;
    }
  } else if (mode === 'equalized') {
    // Cumulative Distribution Function (CDF) histogram equalization
    const hist256 = new Int32Array(256);
    for (let i = 0; i < pixelCount; i++) {
      hist256[Math.max(0, Math.min(255, Math.round(gray[i])))]++;
    }
    const cdf = new Float32Array(256);
    let running = 0;
    let cdfMin = -1;
    for (let b = 0; b < 256; b++) {
      running += hist256[b];
      cdf[b] = running;
      if (cdfMin === -1 && running > 0) cdfMin = running;
    }
    const denom = Math.max(1, pixelCount - Math.max(0, cdfMin));
    for (let i = 0; i < pixelCount; i++) {
      const bin = Math.max(0, Math.min(255, Math.round(gray[i])));
      out[i] = ((cdf[bin] - cdfMin) / denom) * 255;
    }
  } else if (mode === 'sharpened') {
    // 3x3 sharpening kernel: [0, -1, 0; -1, 5, -1; 0, -1, 0]
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (y === 0 || y === h - 1 || x === 0 || x === w - 1) {
          out[i] = gray[i];
          continue;
        }
        const val =
          5 * gray[i] -
          gray[i - 1] -
          gray[i + 1] -
          gray[i - w] -
          gray[i + w];
        out[i] = Math.max(0, Math.min(255, val));
      }
    }
  }

  // Write processed pixels back & compute telemetry
  const histogram = new Array(16).fill(0);
  let sum = 0;
  let sumSq = 0;
  let oMin = 255;
  let oMax = 0;
  let rightSum = 0;
  let rightCount = 0;
  let leftSum = 0;
  let leftCount = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const v = Math.max(0, Math.min(255, out[i]));
      if (mode !== 'original') {
        const p = i * 4;
        pixels[p] = v;
        pixels[p + 1] = v;
        pixels[p + 2] = v;
        pixels[p + 3] = 255;
      }
      sum += v;
      sumSq += v * v;
      if (v < oMin) oMin = v;
      if (v > oMax) oMax = v;
      const bin = Math.min(15, Math.floor((v / 256) * 16));
      histogram[bin]++;

      if (y >= h * 0.25 && y <= h * 0.72) {
        if (x >= w * 0.14 && x <= w * 0.44) {
          rightSum += v;
          rightCount++;
        } else if (x >= w * 0.56 && x <= w * 0.86) {
          leftSum += v;
          leftCount++;
        }
      }
    }
  }

  if (mode !== 'original') {
    ctx.putImageData(imgData, 0, 0);
  }

  const meanLuminance = sum / Math.max(1, pixelCount);
  const variance = Math.max(0, sumSq / Math.max(1, pixelCount) - meanLuminance * meanLuminance);
  const contrastStdDev = Math.sqrt(variance);
  const dynamicRangePct = ((oMax - oMin) / 255) * 100;
  const rightLungMean = rightSum / Math.max(1, rightCount);
  const leftLungMean = leftSum / Math.max(1, leftCount);
  const asymmetryIndex = Math.min(
    100,
    (Math.abs(rightLungMean - leftLungMean) / Math.max(1, (rightLungMean + leftLungMean) / 2)) * 100
  );

  // Critical-thinking quality caveats
  const caveats: string[] = [];
  if (meanLuminance < 48) {
    caveats.push('Low mean luminance (possible over-penetration); verify apical lung markings carefully.');
  } else if (meanLuminance > 155) {
    caveats.push('Elevated brightness (possible under-penetration or portable AP technique); false opacity risk.');
  }
  if (contrastStdDev < 34) {
    caveats.push('Narrow contrast spread; try Histogram Equalization to inspect subtle parenchymal findings.');
  }
  if (asymmetryIndex > 12) {
    caveats.push(`Notable bilateral luminance asymmetry (${asymmetryIndex.toFixed(1)}%); rule out patient rotation before attributing solely to pathology.`);
  }
  if (caveats.length === 0) {
    caveats.push('Image exposure, contrast spread, and bilateral symmetry appear suitable for standard review.');
  }

  return {
    mode,
    dataUrl: canvas.toDataURL('image/png'),
    histogram,
    meanLuminance,
    contrastStdDev,
    dynamicRangePct,
    leftLungMean,
    rightLungMean,
    asymmetryIndex,
    caveats,
  };
}

function loadSource(source: HTMLCanvasElement | string): Promise<HTMLCanvasElement | HTMLImageElement> {
  if (source instanceof HTMLCanvasElement) {
    return Promise.resolve(source);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load radiograph source image.'));
    img.src = source;
  });
}

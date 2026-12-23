import { Study } from '../types/radiology';
import { PreprocessingResult } from './imagePreprocessing';

export interface ExtractedEntity {
  term: string;
  category: 'Symptom' | 'Laterality' | 'Acuity' | 'History' | 'Condition';
}

const TERM_LEXICON: Array<{ regex: RegExp; category: ExtractedEntity['category'] }> = [
  { regex: /\b(dyspnea|shortness of breath|orthopnea|cough|fever|pleuritic chest pain|chest pain|edema)\b/gi, category: 'Symptom' },
  { regex: /\b(right|left|bilateral|apical|lower lobe|upper lobe)\b/gi, category: 'Laterality' },
  { regex: /\b(acute|sudden|worsening|follow-up|annual|pre-operative|post-thoracentesis|day \d+)\b/gi, category: 'Acuity' },
  { regex: /\b(smoking|pack-year|hfref|ef \d+%|antibiotics)\b/gi, category: 'History' },
  { regex: /\b(pneumonia|pneumothorax|effusion|nodule|cardiomegaly|pulmonary edema)\b/gi, category: 'Condition' },
];

export function extractClinicalEntities(text: string): ExtractedEntity[] {
  const seen = new Set<string>();
  const entities: ExtractedEntity[] = [];

  for (const rule of TERM_LEXICON) {
    const matches = text.match(rule.regex);
    if (!matches) continue;
    for (const raw of matches) {
      const normalized = raw.toLowerCase();
      if (seen.has(normalized)) continue;
      seen.add(normalized);
      entities.push({ term: raw, category: rule.category });
    }
  }
  return entities;
}

export function getCriticalThinkingBadge(probability: number): {
  label: string;
  color: string;
  guidance: string;
} {
  if (probability >= 85) {
    return {
      label: 'High Confidence',
      color: '#10b981',
      guidance: 'Strong model activation; still verify anatomical margins and exclude artifacts.',
    };
  }
  if (probability >= 60) {
    return {
      label: 'Moderate / Correlate',
      color: '#f59e0b',
      guidance: 'Meaningful signal; correlate with symptoms, prior imaging, and lateral view.',
    };
  }
  return {
    label: 'Low / Borderline',
    color: '#94a3b8',
    guidance: 'Insufficient certainty on its own; treat as incidental prompt rather than diagnosis.',
  };
}

export function buildGroundedAnalysisPrompt(
  study: Study,
  metrics?: PreprocessingResult | null
): { systemPrompt: string; userPrompt: string } {
  const entities = extractClinicalEntities(study.indication);
  const systemPrompt = [
    'You are MedVision AI, a clinical radiology decision-support assistant.',
    'STRICT GROUNDING RULES:',
    '1. Base every claim exclusively on the supplied pathology scores, preprocessing QC metrics, and clinical indication.',
    '2. Never invent findings that are not present in the structured input JSON.',
    '3. Flag image-quality caveats (under-penetration, asymmetry/rotation) before asserting subtle abnormalities.',
    '4. Express uncertainty explicitly for probabilities between 40% and 75%.',
    '5. Output valid JSON with keys: summary, severityRationale, differentialConsiderations[], followUpSteps[], qualityCaveats[].',
  ].join('\n');

  const userPayload = {
    study: {
      accession: study.accession,
      view: study.view,
      patient: `${study.age}${study.sex}`,
      ctr: study.ctr,
      indication: study.indication,
      nlpEntities: entities,
    },
    preprocessingMetrics: metrics
      ? {
          mode: metrics.mode,
          meanLuminance: Number(metrics.meanLuminance.toFixed(1)),
          contrastStdDev: Number(metrics.contrastStdDev.toFixed(1)),
          dynamicRangePct: Number(metrics.dynamicRangePct.toFixed(1)),
          asymmetryIndexPct: Number(metrics.asymmetryIndex.toFixed(1)),
          caveats: metrics.caveats,
        }
      : 'Not computed yet',
    detectedPathologies: study.findings.map((f) => ({
      name: f.name,
      category: f.category,
      confidencePct: f.probability,
      severity: f.severity,
      location: f.location,
      radiologistDecision: f.decision,
    })),
  };

  return {
    systemPrompt,
    userPrompt: JSON.stringify(userPayload, null, 2),
  };
}

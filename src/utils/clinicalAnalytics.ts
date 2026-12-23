import { Finding, FindingSeverity, Study } from '../types/radiology';

export const SEVERITY_SCORE: Record<FindingSeverity, number> = {
  Critical: 95,
  High: 76,
  Moderate: 52,
  Low: 28,
  Normal: 6,
};

export interface PathologyAggregate {
  name: string;
  count: number;
  avgConfidence: number;
  avgSeverity: number;
  maxSeverityLabel: FindingSeverity;
}

export interface SeverityCorrelationPoint {
  studyId: string;
  accession: string;
  patientName: string;
  confidence: number;
  severityScore: number;
  ctr: number;
  age: number;
  priority: Study['priority'];
}

export interface PatientPatternAnalysis {
  severityIndex: number; // 0..100
  patternCluster: string;
  patternSummary: string;
  riskFactors: string[];
  differentials: Array<{ condition: string; likelihood: 'High' | 'Moderate' | 'Low'; rationale: string }>;
  findingSeverityPairs: Array<{ finding: Finding; weight: number }>;
}

export function computeStudySeverityIndex(study: Study): number {
  const active = study.findings.filter((f) => f.decision !== 'dismissed');
  if (active.length === 0) return 8;

  const peak = Math.max(
    ...active.map((f) => SEVERITY_SCORE[f.severity] * (0.55 + (f.probability / 100) * 0.45))
  );
  const ctrBonus = study.ctr > 0.55 ? 8 : study.ctr > 0.5 ? 4 : 0;
  const ageBonus = study.age >= 65 ? 5 : study.age >= 50 ? 2 : 0;
  return Math.min(100, Math.round(peak + ctrBonus + ageBonus));
}

export function aggregatePathologies(studies: Study[]): PathologyAggregate[] {
  const map = new Map<
    string,
    { count: number; confSum: number; sevSum: number; maxSev: number; maxLabel: FindingSeverity }
  >();

  for (const study of studies) {
    for (const f of study.findings) {
      if (f.decision === 'dismissed') continue;
      const sevVal = SEVERITY_SCORE[f.severity];
      const existing = map.get(f.name);
      if (existing) {
        existing.count += 1;
        existing.confSum += f.probability;
        existing.sevSum += sevVal;
        if (sevVal > existing.maxSev) {
          existing.maxSev = sevVal;
          existing.maxLabel = f.severity;
        }
      } else {
        map.set(f.name, {
          count: 1,
          confSum: f.probability,
          sevSum: sevVal,
          maxSev: sevVal,
          maxLabel: f.severity,
        });
      }
    }
  }

  return Array.from(map.entries())
    .map(([name, s]) => ({
      name: name.length > 26 ? `${name.slice(0, 24)}…` : name,
      count: s.count,
      avgConfidence: Number((s.confSum / s.count).toFixed(1)),
      avgSeverity: Math.round(s.sevSum / s.count),
      maxSeverityLabel: s.maxLabel,
    }))
    .sort((a, b) => b.avgSeverity - a.avgSeverity);
}

export function buildCorrelationDataset(studies: Study[]): SeverityCorrelationPoint[] {
  return studies.map((s) => {
    const active = s.findings.filter((f) => f.decision !== 'dismissed');
    const topConf = active.length > 0 ? Math.max(...active.map((f) => f.probability)) : s.aiConfidence;
    return {
      studyId: s.id,
      accession: s.accession,
      patientName: s.patientName,
      confidence: Number(topConf.toFixed(1)),
      severityScore: computeStudySeverityIndex(s),
      ctr: s.ctr,
      age: s.age,
      priority: s.priority,
    };
  });
}

export function pearsonCorrelation(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return 0;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const denom = Math.sqrt(denX * denY);
  if (denom === 0) return 0;
  return Number((num / denom).toFixed(2));
}

export function analyzePatientPattern(study: Study): PatientPatternAnalysis {
  const active = study.findings.filter((f) => f.decision !== 'dismissed');
  const names = active.map((f) => f.name.toLowerCase()).join(' ');
  const severityIndex = computeStudySeverityIndex(study);

  const riskFactors: string[] = [];
  if (study.age >= 60) riskFactors.push(`Elevated age risk (${study.age} yrs)`);
  if (study.ctr > 0.5) riskFactors.push(`Enlarged cardiothoracic ratio (${study.ctr.toFixed(2)} > 0.50)`);
  if (study.view.includes('Portable')) riskFactors.push('Portable AP projection (magnifies cardiac silhouette)');
  if (study.indication.toLowerCase().includes('smoking')) riskFactors.push('Positive smoking exposure history');
  if (study.indication.toLowerCase().includes('acute') || study.indication.toLowerCase().includes('sudden')) {
    riskFactors.push('Acute-onset clinical presentation');
  }
  if (riskFactors.length === 0) riskFactors.push('No major baseline metadata risk modifiers flagged');

  let patternCluster = 'Routine / Unclassified Pattern';
  let patternSummary = 'Single or low-acuity thoracic findings; interpret alongside clinical examination.';
  let differentials: PatientPatternAnalysis['differentials'] = [
    { condition: 'Subtle Parenchymal Artifact', likelihood: 'Moderate', rationale: 'Low/isolated imaging signal requires clinical correlation.' },
  ];

  if (names.includes('pneumothorax')) {
    patternCluster = 'Pleural Air / Collapse Emergency';
    patternSummary =
      'Absent peripheral lung markings with passive collapse suggest acute pleural air accumulation requiring immediate triage.';
    differentials = [
      { condition: 'Primary Spontaneous Pneumothorax', likelihood: 'High', rationale: 'Younger patient profile with acute pleuritic chest pain and apical lucency.' },
      { condition: 'Secondary Pneumothorax (Bullous/Trauma)', likelihood: 'Moderate', rationale: 'Must exclude underlying lung disease or occult rib injury.' },
      { condition: 'Large Apical Bulla / Skin Fold Artifact', likelihood: 'Low', rationale: 'Confirm continuous visceral pleural line edge without distal markings.' },
    ];
  } else if (names.includes('edema') || (names.includes('cardiomegaly') && names.includes('effusion'))) {
    patternCluster = 'Cardiogenic Congestion Pattern';
    patternSummary =
      'Enlarged cardiac silhouette paired with bilateral perihilar opacities and effusions strongly indicates elevated pulmonary venous pressure.';
    differentials = [
      { condition: 'Acute Decompensated Heart Failure (HFrEF)', likelihood: 'High', rationale: `CTR ${study.ctr.toFixed(2)} with bilateral perihilar distribution and orthopnea.` },
      { condition: 'Fluid Overload / Renal Retention', likelihood: 'Moderate', rationale: 'Bilateral dependent effusions can share transudative appearance.' },
      { condition: 'Atypical Bilateral Pneumonia / ARDS', likelihood: 'Low', rationale: 'Normal cardiac size would favor non-cardiogenic edema; here cardiomegaly favors cardiac etiology.' },
    ];
  } else if (names.includes('consolidation') || names.includes('pneumonia')) {
    patternCluster = 'Infectious Consolidation Pattern';
    patternSummary =
      'Focal lobar airspace opacity with air bronchograms and longitudinal trajectory consistent with resolving community-acquired infection.';
    differentials = [
      { condition: 'Bacterial Community-Acquired Pneumonia', likelihood: 'High', rationale: 'Focal lower-lobe consolidation responsive to antimicrobial therapy.' },
      { condition: 'Aspiration Pneumonitis', likelihood: 'Moderate', rationale: 'Posterior basal segment involvement warrants dysphagia screening if recurrent.' },
      { condition: 'Post-Obstructive Atelectasis', likelihood: 'Low', rationale: 'Recommend follow-up CXR in 4–6 weeks to confirm complete clearance.' },
    ];
  } else if (names.includes('effusion')) {
    patternCluster = 'Pleural Fluid Collection Pattern';
    patternSummary =
      'Dependent homogeneous opacity with meniscus sign indicates free-flowing pleural fluid with adjacent basal compression.';
    differentials = [
      { condition: 'Parapneumonic or Malignant Effusion', likelihood: 'High', rationale: 'Unilateral moderate effusion requires fluid chemistry and cytology review.' },
      { condition: 'Post-Thoracentesis Residual Fluid', likelihood: 'Moderate', rationale: 'Aligns with documented drainage history; monitor for re-accumulation.' },
      { condition: 'Hemothorax / Chylothorax', likelihood: 'Low', rationale: 'Consider if acute trauma or thoracic duct injury history emerges.' },
    ];
  } else if (names.includes('nodule')) {
    patternCluster = 'Solitary Pulmonary Nodule Pathway';
    patternSummary =
      'Discrete rounded opacity in a patient with smoking history triggers Fleischner Society high-risk CT follow-up.';
    differentials = [
      { condition: 'Primary Bronchogenic Carcinoma', likelihood: 'Moderate', rationale: 'New >8 mm nodule with smoking history requires CT characterization.' },
      { condition: 'Benign Granuloma / Hamartoma', likelihood: 'Moderate', rationale: 'Assess calcification pattern and growth rate on contrast-enhanced CT.' },
      { condition: 'Nipple Shadow / Vessel End-On', likelihood: 'Low', rationale: 'Confirm with repeat PA with nipple markers or cross-sectional imaging.' },
    ];
  } else if (names.includes('no acute') || names.includes('normal')) {
    patternCluster = 'Normal Cardiopulmonary Baseline';
    patternSummary =
      'Clear symmetrical lung fields, sharp costophrenic angles, and normal cardiothoracic ratio indicate low acute risk.';
    differentials = [
      { condition: 'Normal Chest Radiograph', likelihood: 'High', rationale: 'No active consolidation, effusion, pneumothorax, or cardiomegaly detected.' },
    ];
  }

  return {
    severityIndex,
    patternCluster,
    patternSummary,
    riskFactors,
    differentials,
    findingSeverityPairs: active.map((f) => ({
      finding: f,
      weight: Math.round(SEVERITY_SCORE[f.severity] * (f.probability / 100)),
    })),
  };
}

export function buildVertexAiPayload(study: Study, analysis: PatientPatternAnalysis) {
  return {
    instances: [
      {
        patientContext: {
          age: study.age,
          sex: study.sex,
          view: study.view,
          indication: study.indication,
          cardiothoracicRatio: study.ctr,
          visitCount: study.visits.length,
        },
        pathologyPredictions: study.findings.map((f) => ({
          name: f.name,
          category: f.category,
          probabilityPct: f.probability,
          severity: f.severity,
          location: f.location,
          radiologistDecision: f.decision,
        })),
        localPatternSummary: {
          compositeSeverityIndex: analysis.severityIndex,
          patternCluster: analysis.patternCluster,
          riskFactors: analysis.riskFactors,
        },
      },
    ],
    parameters: {
      temperature: 0.1,
      maxOutputTokens: 768,
      task: 'clinical_pattern_and_severity_reasoning',
    },
  };
}

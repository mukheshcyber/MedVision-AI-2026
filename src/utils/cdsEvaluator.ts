import { Study } from '../types/radiology';
import { analyzePatientPattern } from './clinicalAnalytics';

export interface EvaluationPillar {
  key: 'consistency' | 'relevance' | 'explainability' | 'performance';
  label: string;
  score: number; // 0..100
  status: 'Pass' | 'Review' | 'Action Needed';
  rationale: string;
}

export interface GovernanceCheck {
  id: string;
  title: string;
  category: 'Oversight' | 'Safety' | 'Transparency' | 'Fairness & Quality';
  status: 'Pass' | 'Warning' | 'Pending';
  detail: string;
}

export interface StudyEvaluation {
  overallScore: number;
  pillars: EvaluationPillar[];
  governanceChecks: GovernanceCheck[];
  acceptedCount: number;
  dismissedCount: number;
  pendingCount: number;
  borderlineCount: number;
}

function toStatus(score: number): EvaluationPillar['status'] {
  if (score >= 80) return 'Pass';
  if (score >= 60) return 'Review';
  return 'Action Needed';
}

export function evaluateStudyCDS(study: Study): StudyEvaluation {
  const active = study.findings.filter((f) => f.decision !== 'dismissed');
  const acceptedCount = study.findings.filter((f) => f.decision === 'accepted').length;
  const dismissedCount = study.findings.filter((f) => f.decision === 'dismissed').length;
  const pendingCount = study.findings.filter((f) => f.decision === 'pending').length;
  const borderlineCount = active.filter((f) => f.probability >= 40 && f.probability <= 75).length;

  const reportBlob = [
    study.report.technique,
    study.report.comparison,
    study.report.findings.lungsAndAirways,
    study.report.findings.pleura,
    study.report.findings.heartAndVessels,
    study.report.findings.mediastinumAndHilum,
    study.report.findings.bonesAndSoftTissues,
    study.report.impression,
    study.report.recommendations,
  ]
    .join(' ')
    .toLowerCase();

  // 1. Consistency: active findings reflected in report + triage priority aligned
  const reflectedCount = active.filter((f) => {
    const tokens = f.name.toLowerCase().split(/\s+/).filter((t) => t.length > 4);
    return tokens.some((tok) => reportBlob.includes(tok));
  }).length;
  const findingReflectionRatio = active.length > 0 ? reflectedCount / active.length : 1;
  const hasCriticalFinding = active.some((f) => f.severity === 'Critical');
  const triageAligned = !hasCriticalFinding || study.priority === 'Critical';
  const consistencyScore = Math.round(
    Math.min(100, findingReflectionRatio * 75 + (triageAligned ? 25 : 5))
  );

  // 2. Relevance: comparison cited, recommendations actionable, differentials mapped
  const pattern = analyzePatientPattern(study);
  const hasPriorComparison =
    study.visits.length <= 1 || study.report.comparison.toLowerCase() !== 'none available.';
  const hasActionableRec = study.report.recommendations.trim().length > 20;
  const hasDifferentials = pattern.differentials.length > 0;
  const relevanceScore = Math.round(
    (hasPriorComparison ? 35 : 15) + (hasActionableRec ? 35 : 15) + (hasDifferentials ? 30 : 10)
  );

  // 3. Explainability: Grad-CAM regions, bounding boxes, location + probabilities
  const abnormal = active.filter((f) => f.severity !== 'Normal');
  const boxedRatio =
    abnormal.length > 0 ? abnormal.filter((f) => Boolean(f.bbox)).length / abnormal.length : 1;
  const hasHeatmap = abnormal.length === 0 || study.heatmap.length > 0;
  const explainabilityScore = Math.round(
    Math.min(100, boxedRatio * 45 + (hasHeatmap ? 35 : 10) + 20)
  );

  // 4. System Performance: latency SLA (<600ms target) + confidence/quality
  const latencyScore = study.inferenceTimeMs <= 450 ? 50 : study.inferenceTimeMs <= 700 ? 40 : 28;
  const confScore = Math.round(Math.min(50, (study.aiConfidence / 100) * 50));
  const performanceScore = Math.min(100, latencyScore + confScore);

  const pillars: EvaluationPillar[] = [
    {
      key: 'consistency',
      label: 'Consistency',
      score: consistencyScore,
      status: toStatus(consistencyScore),
      rationale: `${reflectedCount}/${active.length} active findings reflected in report; triage alignment: ${triageAligned ? 'aligned' : 'mismatch'}.`,
    },
    {
      key: 'relevance',
      label: 'Relevance',
      score: relevanceScore,
      status: toStatus(relevanceScore),
      rationale: `Prior comparison ${hasPriorComparison ? 'included' : 'missing'}, actionable follow-up ${hasActionableRec ? 'present' : 'brief'}, ${pattern.differentials.length} differential(s) mapped.`,
    },
    {
      key: 'explainability',
      label: 'Explainability',
      score: explainabilityScore,
      status: toStatus(explainabilityScore),
      rationale: `${abnormal.length === 0 ? 'Normal baseline' : `${Math.round(boxedRatio * 100)}% abnormal findings localized`}; Grad-CAM overlay ${hasHeatmap ? 'available' : 'missing'}.`,
    },
    {
      key: 'performance',
      label: 'System Performance',
      score: performanceScore,
      status: toStatus(performanceScore),
      rationale: `Inference latency ${study.inferenceTimeMs} ms (SLA <600 ms); overall confidence ${study.aiConfidence.toFixed(1)}%.`,
    },
  ];

  const overallScore = Math.round(
    pillars.reduce((acc, p) => acc + p.score, 0) / pillars.length
  );

  const governanceChecks: GovernanceCheck[] = [
    {
      id: 'hitl-review',
      title: 'Human-in-the-Loop Verification',
      category: 'Oversight',
      status: pendingCount === 0 ? 'Pass' : 'Pending',
      detail:
        pendingCount === 0
          ? `All findings reviewed (${acceptedCount} confirmed, ${dismissedCount} dismissed).`
          : `${pendingCount} AI finding(s) still pending radiologist Confirm/Dismiss action.`,
    },
    {
      id: 'final-signoff',
      title: 'Electronic Radiologist Sign-Off',
      category: 'Oversight',
      status: study.status === 'Final Signed' ? 'Pass' : 'Pending',
      detail:
        study.status === 'Final Signed' && study.report.signedBy
          ? `Signed by ${study.report.signedBy} (${study.report.signedAt}).`
          : 'Report remains draft/preliminary until formal radiologist signature.',
    },
    {
      id: 'uncertainty-flag',
      title: 'Borderline Uncertainty Guardrail',
      category: 'Safety',
      status: borderlineCount > 0 ? 'Warning' : 'Pass',
      detail:
        borderlineCount > 0
          ? `${borderlineCount} finding(s) fall inside the 40%–75% borderline zone — require explicit clinical correlation.`
          : 'No active findings inside the borderline uncertainty band (40%–75%).',
    },
    {
      id: 'triage-safety',
      title: 'Critical Alert Escalation Alignment',
      category: 'Safety',
      status: triageAligned ? 'Pass' : 'Warning',
      detail: triageAligned
        ? `Worklist priority (${study.priority}) aligns with highest predicted finding severity.`
        : 'Critical finding detected without Critical worklist priority escalation.',
    },
    {
      id: 'disclosure',
      title: 'Decision-Support Disclosure',
      category: 'Transparency',
      status: 'Pass',
      detail: 'Persistent clinical disclaimer clarifies AI outputs are non-autonomous decision aids.',
    },
    {
      id: 'view-bias',
      title: 'View / Exposure Confounder Check',
      category: 'Fairness & Quality',
      status: study.view.includes('Portable') ? 'Warning' : 'Pass',
      detail: study.view.includes('Portable')
        ? 'AP Portable view magnifies cardiac silhouette — CTR values require manual adjustment.'
        : `Standard ${study.view} projection minimizes geometric magnification bias.`,
    },
  ];

  return {
    overallScore,
    pillars,
    governanceChecks,
    acceptedCount,
    dismissedCount,
    pendingCount,
    borderlineCount,
  };
}

export function evaluateCohortAverage(studies: Study[]) {
  if (studies.length === 0) {
    return { overall: 0, consistency: 0, relevance: 0, explainability: 0, performance: 0 };
  }
  const evals = studies.map((s) => evaluateStudyCDS(s));
  const avg = (fn: (e: StudyEvaluation) => number) =>
    Math.round(evals.reduce((sum, e) => sum + fn(e), 0) / evals.length);
  return {
    overall: avg((e) => e.overallScore),
    consistency: avg((e) => e.pillars[0].score),
    relevance: avg((e) => e.pillars[1].score),
    explainability: avg((e) => e.pillars[2].score),
    performance: avg((e) => e.pillars[3].score),
  };
}

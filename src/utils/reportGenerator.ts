import { StructuredReport, Study } from '../types/radiology';

/**
 * Rebuilds a structured ACR-aligned report draft from the study's accepted/active findings.
 */
export function generateStructuredReportFromFindings(study: Study): StructuredReport {
  const active = study.findings.filter((f) => f.decision !== 'dismissed');

  const byCategory = (category: string, fallback: string) => {
    const matched = active.filter((f) => f.category === category);
    if (matched.length === 0) return fallback;
    return matched.map((f) => `${f.name} (${f.location}): ${f.description}`).join(' ');
  };

  const criticalOrHigh = active.filter((f) => f.severity === 'Critical' || f.severity === 'High');
  const impressionLines =
    active.length === 0
      ? ['No acute cardiopulmonary abnormality identified on radiologist-filtered findings.']
      : active.map((f, idx) => {
          const prefix = f.severity === 'Critical' ? 'CRITICAL: ' : '';
          return `${idx + 1}. ${prefix}${f.name} (${f.probability}% AI confidence, ${f.location}).`;
        });

  const recs = Array.from(
    new Set(
      active
        .map((f) => f.recommendation)
        .filter((r) => r && r !== 'No specific action required.')
    )
  );

  return {
    technique: study.report.technique || `${study.view} chest radiograph.`,
    comparison:
      study.visits.length > 1
        ? `Prior study dated ${study.visits[study.visits.length - 2].date} (${study.visits[study.visits.length - 2].accession}).`
        : 'None available.',
    findings: {
      lungsAndAirways: byCategory(
        'Lungs & Airways',
        'No focal consolidation, mass, or acute airspace disease identified.'
      ),
      pleura: byCategory(
        'Pleura',
        'Costophrenic angles are sharp. No significant pleural effusion or pneumothorax.'
      ),
      heartAndVessels: byCategory(
        'Heart & Great Vessels',
        `Cardiomediastinal silhouette within normal limits (CTR ${study.ctr.toFixed(2)}).`
      ),
      mediastinumAndHilum: byCategory(
        'Mediastinum & Hilum',
        'Trachea is midline. No obvious hilar or mediastinal widening.'
      ),
      bonesAndSoftTissues: byCategory(
        'Bones & Soft Tissues',
        'Osseous structures and visualized soft tissues are unremarkable.'
      ),
    },
    impression: impressionLines.join('\n'),
    recommendations:
      recs.length > 0
        ? recs.join(' ')
        : criticalOrHigh.length > 0
          ? 'Urgent clinical correlation recommended.'
          : 'Routine clinical correlation; no imaging follow-up indicated.',
  };
}

export function formatReportAsText(study: Study): string {
  const r = study.report;
  return [
    'MEDVISION AI — STRUCTURED RADIOLOGY REPORT',
    '============================================================',
    `Patient:     ${study.patientName} (${study.mrn})  |  ${study.age}${study.sex}`,
    `Accession:   ${study.accession}  |  View: ${study.view}`,
    `Exam Date:   ${new Date(study.examDate).toLocaleString()}`,
    `Referring:   ${study.referringPhysician}  (${study.department})`,
    `Priority:    ${study.priority}  |  Status: ${study.status}`,
    `Indication:  ${study.indication}`,
    '',
    'TECHNIQUE',
    r.technique,
    '',
    'COMPARISON',
    r.comparison,
    '',
    'FINDINGS',
    `- Lungs & Airways: ${r.findings.lungsAndAirways}`,
    `- Pleura: ${r.findings.pleura}`,
    `- Heart & Great Vessels: ${r.findings.heartAndVessels}`,
    `- Mediastinum & Hilum: ${r.findings.mediastinumAndHilum}`,
    `- Bones & Soft Tissues: ${r.findings.bonesAndSoftTissues}`,
    '',
    'IMPRESSION',
    r.impression,
    '',
    'RECOMMENDATIONS',
    r.recommendations,
    '',
    r.signedBy ? `Electronically Signed by: ${r.signedBy} on ${r.signedAt}` : 'Status: Pending Final Radiologist Signature',
    '',
    'NOTE: AI-assisted decision support prototype. Final diagnostic authority rests with the signing radiologist.',
  ].join('\n');
}

export function buildFhirBundle(study: Study) {
  return {
    resourceType: 'DiagnosticReport',
    id: study.accession,
    status: study.status === 'Final Signed' ? 'final' : 'preliminary',
    category: [{ text: 'Radiology — Chest X-Ray' }],
    code: {
      coding: [
        {
          system: 'http://loinc.org',
          code: '36643-5',
          display: 'XR Chest 2 Views',
        },
      ],
    },
    subject: {
      display: study.patientName,
      identifier: { value: study.mrn },
    },
    effectiveDateTime: study.examDate,
    issued: new Date().toISOString(),
    performer: study.report.signedBy ? [{ display: study.report.signedBy }] : [],
    conclusion: study.report.impression,
    extension: [
      { url: 'https://medvision.ai/fhir/triage-priority', valueString: study.priority },
      { url: 'https://medvision.ai/fhir/cardiothoracic-ratio', valueDecimal: study.ctr },
      {
        url: 'https://medvision.ai/fhir/ai-findings',
        valueString: JSON.stringify(
          study.findings.map((f) => ({
            name: f.name,
            probability: f.probability,
            severity: f.severity,
            decision: f.decision,
            location: f.location,
          }))
        ),
      },
    ],
  };
}

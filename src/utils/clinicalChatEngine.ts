import { Study } from '../types/radiology';
import { analyzePatientPattern } from './clinicalAnalytics';
import { evaluateStudyCDS } from './cdsEvaluator';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  source?: string;
  supported?: boolean;
  evidence?: string[];
}

export const REPORT_QA_PROMPTS = [
  'What are the key findings?',
  'What is the impression?',
  'What are the limitations?',
  'Is a follow-up recommended?',
];

export function buildReportContext(study: Study) {
  const r = study.report;
  const findingsText = [
    `Lungs & Airways: ${r.findings.lungsAndAirways}`,
    `Pleura: ${r.findings.pleura}`,
    `Heart & Great Vessels: ${r.findings.heartAndVessels}`,
    `Mediastinum & Hilum: ${r.findings.mediastinumAndHilum}`,
    `Bones & Soft Tissues: ${r.findings.bonesAndSoftTissues}`,
  ].join('\n');

  return {
    title: `${study.accession} — ${study.view} Chest Radiograph (${study.patientName})`,
    findings: findingsText,
    impression: r.impression,
    limitations: r.recommendations || 'AI-assisted decision-support report. Final interpretation requires a qualified radiologist.',
  };
}

/**
 * Local fallback mirroring `report_chat()` from backend/app/chat_service.py:
 * answers strictly using exact quotations from the selected report.
 */
export function generateLocalReportChatReply(
  study: Study,
  question: string
): { supported: boolean; answer: string; evidence: string[]; source: string } {
  const q = question.toLowerCase();
  const ctx = buildReportContext(study);
  const unsupported = {
    supported: false,
    answer: 'The selected report does not contain enough information to answer this question.',
    evidence: [] as string[],
    source: `Report Q&A · ${study.accession}`,
  };

  if (q.includes('impression') || q.includes('conclusion') || q.includes('summary')) {
    const quote = ctx.impression.trim();
    if (!quote) return unsupported;
    return {
      supported: true,
      answer: `According to the selected report impression: ${quote}`,
      evidence: [quote],
      source: `Report Q&A · Verified Quote (${study.accession})`,
    };
  }

  if (q.includes('limitation') || q.includes('recommend') || q.includes('follow')) {
    const quote = ctx.limitations.trim();
    if (!quote) return unsupported;
    return {
      supported: true,
      answer: `The report notes the following recommendation / limitation: ${quote}`,
      evidence: [quote],
      source: `Report Q&A · Verified Quote (${study.accession})`,
    };
  }

  if (q.includes('lung') || q.includes('airway')) {
    const quote = study.report.findings.lungsAndAirways.trim();
    if (!quote) return unsupported;
    return {
      supported: true,
      answer: `Lungs & Airways finding from the report: ${quote}`,
      evidence: [quote],
      source: `Report Q&A · Verified Quote (${study.accession})`,
    };
  }

  if (q.includes('pleura') || q.includes('effusion') || q.includes('pneumothorax')) {
    const quote = study.report.findings.pleura.trim();
    if (!quote) return unsupported;
    return {
      supported: true,
      answer: `Pleura finding from the report: ${quote}`,
      evidence: [quote],
      source: `Report Q&A · Verified Quote (${study.accession})`,
    };
  }

  if (q.includes('heart') || q.includes('vessel') || q.includes('ctr') || q.includes('cardio')) {
    const quote = study.report.findings.heartAndVessels.trim();
    if (!quote) return unsupported;
    return {
      supported: true,
      answer: `Heart & Great Vessels finding from the report: ${quote}`,
      evidence: [quote],
      source: `Report Q&A · Verified Quote (${study.accession})`,
    };
  }

  if (q.includes('finding') || q.includes('report') || q.includes('show')) {
    const quotes = [
      study.report.findings.lungsAndAirways.trim(),
      study.report.findings.pleura.trim(),
    ].filter(Boolean);
    if (quotes.length === 0) return unsupported;
    return {
      supported: true,
      answer: `Key findings documented in ${study.accession}:\n• ${quotes.join('\n• ')}`,
      evidence: quotes,
      source: `Report Q&A · Verified Quote (${study.accession})`,
    };
  }

  return unsupported;
}

export const HELP_DESK_PROMPTS = [
  'How do I upload an X-ray?',
  'Which doctor should I see?',
  'What do all the tabs do?',
  'How to read Grad-CAM?',
  'When to seek urgent care?',
  'How to export / print report?',
];

export const PATIENT_QUICK_PROMPT = 'Summarize active X-ray findings';

/**
 * MedVision AI Help Desk & Clinical Guidance Assistant.
 * Works both with NO active study (platform onboarding, login/ID help, how-to guides)
 * and WITH an active study (grounded findings, priors, differentials, and CDS summary).
 */
export function generateHelpDeskReply(
  study: Study | null,
  question: string,
  userName?: string
): {
  content: string;
  source: string;
} {
  const q = question.toLowerCase();

  // STRICT POLICY: Do NOT answer questions about medicines, prescriptions, drugs, or dosages
  const medicineRegex =
    /\b(medicine|medicines|medication|medications|drug|drugs|tablet|tablets|pill|pills|capsule|syrup|dosage|dose|doses|prescribe|prescription|antibiotic|antibiotics|painkiller|painkillers|ibuprofen|paracetamol|acetaminophen|aspirin|amoxicillin|azithromycin|steroid|steroids|inhaler|diuretic|lasix|furosemide|cough syrup|otc|over the counter|side effect|side effects|injection|chemotherapy)\b/i;

  if (medicineRegex.test(q)) {
    return {
      source: 'Help Desk · Policy Notice',
      content: [
        'I cannot provide recommendations, dosages, or advice about medicines or prescriptions.',
        '',
        'For safe medication guidance, please consult a licensed doctor or pharmacist directly—especially if you are experiencing acute symptoms or managing an existing condition.',
        '',
        'I can still help you with general medical terms, which type of doctor/specialist to consult, chest X-ray guidance, or using MedVision AI.',
      ].join('\n'),
    };
  }

  // Greeting
  if (/^(hi|hello|hey|good morning|good afternoon|good evening)\b/.test(q.trim())) {
    return {
      source: 'MedVision AI Help Desk',
      content: `Hi${userName ? ` ${userName}` : ''}! Welcome to the MedVision AI Help Desk. I can help you with:\n• General medical & doctor/specialist questions (no medicine advice)\n• Uploading & analyzing chest X-rays\n• User ID & account isolation\n• Navigating Diagnostic Viewer, Image Lab, Analytics & Evaluation\n• Exporting/printing clinical reports${study ? `\n• Explaining findings for ${study.patientName} (${study.accession})` : ''}\n\nClick any quick topic above or type your question below!`,
    };
  }

  // Emergency / urgent symptoms guidance
  if (q.includes('emergency') || q.includes('urgent care') || q.includes('chest pain') || q.includes('can\'t breathe') || q.includes('trouble breathing') || q.includes('shortness of breath') || q.includes('dyspnea')) {
    return {
      source: 'Help Desk · Urgent Care Guidance',
      content: [
        'When to seek immediate emergency medical care:',
        '• Sudden or severe chest pain or pressure',
        '• Severe shortness of breath, gasping, or bluish lips/face',
        '• Sudden chest pain on one side (can occur with pneumothorax)',
        '• Fainting, severe dizziness, or coughing up blood',
        '',
        'If any of these apply, contact local emergency services or go to the nearest Emergency Department immediately. Do not wait for an AI scan review.',
      ].join('\n'),
    };
  }

  // Which doctor / specialist to consult
  if (q.includes('doctor') || q.includes('specialist') || q.includes('pulmonolog') || q.includes('cardiolog') || q.includes('radiolog') || q.includes('who should i see') || q.includes('appointment')) {
    return {
      source: 'Help Desk · Doctor & Specialist Guide',
      content: [
        'Common specialists for chest X-ray & cardiopulmonary findings:',
        '• Radiologist — Interprets medical imaging (X-rays, CT, MRI) and issues the official diagnostic report.',
        '• Pulmonologist — Lung specialist for pneumonia, pleural effusion, pneumothorax, nodules, or chronic cough.',
        '• Cardiologist — Heart specialist for cardiomegaly (enlarged heart silhouette) or heart failure / pulmonary edema.',
        '• Emergency Physician — First-line urgent care for sudden chest pain or breathing difficulty.',
        '• Primary Care / General Physician — Good starting point to review screening X-rays and coordinate referrals.',
        '',
        'Tip: Print or download your structured PDF report from the "Clinical Report" tab to bring to your doctor visit.',
      ].join('\n'),
    };
  }

  // Specific: What is a disease?
  if (q.includes('disease') && !q.includes('diagnos')) {
    return {
      source: 'Help Desk · Medical Terminology',
      content: [
        'A disease is an abnormal condition that negatively affects the structure or function of part or all of the body and is not immediately caused by external physical injury.',
        '',
        'Common categories include:',
        '• Infectious diseases — caused by bacteria, viruses, fungi, or parasites (e.g., pneumonia, tuberculosis).',
        '• Chronic / non-communicable diseases — develop over time (e.g., heart disease, asthma, COPD, diabetes).',
        '• Genetic / congenital conditions — inherited or present from birth.',
        '• Autoimmune & inflammatory disorders — where the immune system affects healthy tissue.',
        '',
        'A qualified doctor identifies a disease using medical history, exams, imaging, and lab tests.',
      ].join('\n'),
    };
  }

  // Specific: What is a diagnosis? (clean general answer — use Report Q&A for scan details)
  if (q.includes('diagnosis') || q.includes('diagnos')) {
    return {
      source: 'Help Desk · Medical Terminology',
      content: [
        'A diagnosis is a doctor’s formal identification of the cause of a patient’s symptoms or health condition.',
        '',
        'Doctors typically reach a diagnosis by combining:',
        '• Medical history and symptoms',
        '• Physical examination',
        '• Medical imaging (such as a chest X-ray, ultrasound, or CT scan)',
        '• Laboratory or clinical tests when needed',
        '',
        'To check findings documented inside a specific report, switch to the "Report Q&A" tab above.',
      ].join('\n'),
    };
  }

  // Specific: condition / impression / result / abnormal
  if (
    q.includes('impression') ||
    q.includes('result') ||
    q.includes('condition') ||
    q.includes('abnormal')
  ) {
    return {
      source: 'Help Desk · Medical Terminology',
      content: [
        'In a medical or radiology report:',
        '• "Condition" refers to a health state, illness, or physiological variation affecting the body.',
        '• "Abnormal" means a finding differs from the typical healthy appearance and should be reviewed by a doctor.',
        '• "Impression" is the radiologist’s concise summary of the most important imaging conclusions.',
        '',
        'Switch to the "Report Q&A" tab above to ask strictly about your active report.',
      ].join('\n'),
    };
  }

  // General chest X-ray & medical terms Q&A
  if (q.includes('ctr') || q.includes('cardiothoracic') || q.includes('cardiomegaly') || q.includes('pneumothorax') || q.includes('effusion') || q.includes('consolidation') || q.includes('pneumonia') || q.includes('atelectasis') || q.includes('edema') || q.includes('nodule') || q.includes('x-ray') && (q.includes('what is') || q.includes('mean') || q.includes('explain'))) {
    return {
      source: 'Help Desk · Medical Terminology',
      content: [
        'Common Chest X-Ray Terms (Educational Overview):',
        '• CTR (Cardiothoracic Ratio) — Heart width divided by chest width. Above 0.50 on a PA view suggests possible cardiomegaly.',
        '• Consolidation / Pneumonia — Dense white area in the lung where air spaces fill with fluid or inflammation.',
        '• Pleural Effusion — Fluid collecting in the space around the lung, often blunting the bottom corner (costophrenic angle).',
        '• Pneumothorax — Air leaked between the lung and chest wall causing partial lung collapse (medical urgency).',
        '• Atelectasis — Partial collapse or incomplete expansion of a small lung segment.',
        '• Pulmonary Edema — Fluid buildup in lung tissue/airspaces, often related to heart or volume status.',
        '• Nodule — Small rounded spot (<3 cm) that a doctor may evaluate further with CT imaging.',
        '',
        'Always review imaging terms with your radiologist or treating physician for an accurate diagnosis.',
      ].join('\n'),
    };
  }

  // General medical / test / symptom preparation
  if (
    q.includes('medical') ||
    q.includes('symptom') ||
    q.includes('cough') ||
    q.includes('fever') ||
    q.includes('breath') ||
    q.includes('lung') ||
    q.includes('heart') ||
    q.includes('pain') ||
    q.includes('scan') ||
    q.includes('ct scan') ||
    q.includes('test') ||
    q.includes('health') ||
    q.includes('checkup')
  ) {
    return {
      source: 'Help Desk · General Medical Info',
      content: [
        'General medical guidance for chest imaging visits:',
        '• Share symptom duration (fever, cough, chest discomfort, breathing changes) and any smoking or past lung/heart history with your doctor.',
        '• Bring prior chest X-rays or reports so the physician can compare changes over time.',
        '• Doctors may order follow-up imaging (repeat X-ray, chest ultrasound, or CT scan) or lab tests to confirm findings.',
        '',
        'Note: I provide general educational & platform guidance only—not personal medical diagnosis or medicine advice.',
      ].join('\n'),
    };
  }

  // Upload help
  if (q.includes('upload') || q.includes('analyze') || q.includes('add x-ray') || q.includes('new scan') || q.includes('how to start')) {
    return {
      source: 'Help Desk · Uploading Scans',
      content: [
        'To upload and analyze a chest X-ray:',
        '1. Click the cyan "Analyze X-Ray" button in the top-right bar (or "Upload Chest X-Ray" in Worklist).',
        '2. Drop or choose any PNG, JPG, JPEG, or WebP chest X-ray image.',
        '3. Enter Patient Name, Age, Sex, View (PA/AP), and Clinical Indication.',
        '4. Click "Run AI Analysis".',
        '',
        'The study opens directly in the Diagnostic Viewer with Grad-CAM overlays, histograms, and a draft structured report.',
      ].join('\n'),
    };
  }

  // Login / Register / User ID help
  if (q.includes('login') || q.includes('user id') || q.includes('id') || q.includes('register') || q.includes('password') || q.includes('account') || q.includes('sign')) {
    return {
      source: 'Help Desk · Account & User ID',
      content: [
        'How MedVision AI Login & User ID works:',
        '• On the Register tab, enter Full Name, Email, and Password (no role or department needed).',
        '• Clicking "Create Account" generates a unique User ID (MV-XXXXXX) and pre-fills it in the Sign In form.',
        '• Sign in anytime using that User ID + your Password.',
        '• Want to explore sample cases? Use demo ID MV-100101 (password: MedVision@2026).',
      ].join('\n'),
    };
  }

  // Privacy / isolation / data storage
  if (q.includes('private') || q.includes('other') || q.includes('record') || q.includes('data') || q.includes('safe') || q.includes('storage')) {
    return {
      source: 'Help Desk · Privacy & Data Isolation',
      content: [
        'Your records are strictly isolated per User ID:',
        '• Every account saves studies separately under its own User ID.',
        '• Other users’ records never appear in your Worklist.',
        '• Built-in sample hospital cases only appear under demo ID MV-100101.',
        '• Uploaded images are analyzed locally in your browser unless you configure a live backend (VITE_API_BASE_URL).',
      ].join('\n'),
    };
  }

  // Tabs / Navigation guide
  if (q.includes('tab') || q.includes('menu') || q.includes('navigate') || q.includes('feature') || q.includes('what can')) {
    return {
      source: 'Help Desk · Workspace Guide',
      content: [
        'Quick guide to every workspace tab:',
        '• Worklist — Prioritized queue (Critical / Urgent / Routine / Normal) with search & filters.',
        '• Diagnostic Viewer — Darkroom X-ray viewer, Grad-CAM heatmap, bounding boxes, invert, zoom & prior compare.',
        '• Image Lab — Raw vs. Normalized / Histogram Equalized / Edge-Enhanced / 224×224 CNN preprocessing + NLP prompt workbench.',
        '• Analytics — Pattern clusters, Severity Index, cohort correlation charts & Vertex AI bridge.',
        '• Evaluation — 4-pillar CDS scorecard, ethics/oversight checklist, audit JSON & workflow ROI.',
        '• Clinical Report — Editable ACR structured report, sign-off, TXT, FHIR JSON & Print/PDF.',
        '• Progression — Multi-visit CTR & pathology severity trend charts.',
      ].join('\n'),
    };
  }

  // Grad-CAM / heatmap / viewer help
  if (q.includes('grad-cam') || q.includes('heatmap') || q.includes('box') || q.includes('invert') || q.includes('window') || q.includes('brightness')) {
    return {
      source: 'Help Desk · Diagnostic Viewer & XAI',
      content: [
        'Using the Diagnostic Viewer & Grad-CAM:',
        '• Grad-CAM highlights regions of strongest model attention (red/orange = highest activation).',
        '• Drag the Grad-CAM Opacity slider to blend the overlay with the underlying X-ray.',
        '• Toggle "Regions" for bounding boxes, "Invert" for inverted grayscale, and "Compare Prior" for side-by-side comparison.',
        '• Click "Confirm" or "Dismiss" on any finding to sync it with your Clinical Report.',
      ].join('\n'),
    };
  }

  // Report export / print / PDF / FHIR
  if (q.includes('export') || q.includes('print') || q.includes('pdf') || q.includes('download') || q.includes('fhir') || q.includes('report')) {
    return {
      source: 'Help Desk · Reporting & Exports',
      content: [
        'How to finalize & export a clinical report:',
        '1. Open the "Clinical Report" tab.',
        '2. Click "Sync from AI" to pull your confirmed findings into the ACR sections.',
        '3. Edit any field inline if needed.',
        '4. Click "Approve & Sign Final Report" to record your signature.',
        '5. Use "Copy", "TXT", "FHIR JSON", or "Print / PDF" to share or save the report.',
      ].join('\n'),
    };
  }

  // Clinical context fallback if a study is currently selected
  if (study) {
    const active = study.findings.filter((f) => f.decision !== 'dismissed');
    const pattern = analyzePatientPattern(study);
    const evaluation = evaluateStudyCDS(study);

    if (q.includes('prior') || q.includes('compare') || q.includes('progress') || q.includes('trend')) {
      const first = study.visits[0];
      const latest = study.visits[study.visits.length - 1];
      return {
        source: `Active Study · ${study.accession}`,
        content:
          study.visits.length <= 1
            ? `Only 1 visit (${latest.date}) is recorded for ${study.patientName}. Baseline CTR is ${latest.ctr.toFixed(2)}.`
            : `Across ${study.visits.length} visits (${first.date} → ${latest.date}) for ${study.patientName}: Trend is ${latest.trend}, CTR moved ${first.ctr.toFixed(2)} → ${latest.ctr.toFixed(2)}, and ${latest.primaryMetricLabel} moved ${first.primaryMetricValue} → ${latest.primaryMetricValue}.`,
      };
    }

    if (q.includes('cds') || q.includes('eval') || q.includes('score')) {
      return {
        source: `CDS Evaluator · ${study.accession}`,
        content: `Overall CDS Score for ${study.patientName}: ${evaluation.overallScore}/100\n${evaluation.pillars.map((p) => `• ${p.label}: ${p.score}% (${p.status})`).join('\n')}`,
      };
    }

    if (q.includes('finding') || q.includes('summary') || q.includes('active') || q.includes('differential') || q.includes('triage')) {
      return {
        source: `Active Study · ${study.accession}`,
        content: [
          `Active summary for ${study.patientName} (${study.age}${study.sex}, ${study.view}):`,
          `• Priority: ${study.priority} · CTR: ${study.ctr.toFixed(2)} · Severity Index: ${pattern.severityIndex}/100`,
          `• Pattern: ${pattern.patternCluster}`,
          ...active.map((f) => `• ${f.name}: ${f.probability.toFixed(1)}% (${f.severity})`),
        ].join('\n'),
      };
    }
  }

  // General fallback help desk reply
  return {
    source: 'MedVision AI Help Desk',
    content: [
      'I can help you navigate MedVision AI! Try asking about:',
      '• "How do I upload an X-ray?"',
      '• "How does User ID login work?"',
      '• "What do all the tabs do?"',
      '• "How to read Grad-CAM?"',
      '• "How to export / print report?"',
      '• "Are my records private?"',
      study ? `• "Summarize active X-ray findings" (for ${study.patientName})` : '',
    ]
      .filter(Boolean)
      .join('\n'),
  };
}

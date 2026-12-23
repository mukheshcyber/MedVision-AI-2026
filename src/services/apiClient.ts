import {
  Finding,
  HeatmapBlob,
  ImageMetrics,
  StructuredReport,
  TriagePriority,
  XrayView,
} from '../types/radiology';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export interface BackendHealth {
  status: string;
  service: string;
  cvModel: string;
  cnnActive: boolean;
  llmActive: boolean;
}

export interface MultimodalAnalysisResponse {
  modelName: string;
  reportEngine: string;
  inferenceTimeMs: number;
  priority: TriagePriority;
  ctr: number;
  aiConfidence: number;
  imageMetrics: ImageMetrics;
  findings: Finding[];
  heatmap: HeatmapBlob[];
  report: StructuredReport;
  pipelineStages: string[];
  disclaimer: string;
}

export interface ArchitectureLayer {
  id: string;
  title: string;
  technology: string;
  role: string;
  sourceFile: string;
  inputSchema: string;
  outputSchema: string;
}

export interface ArchitectureManifest {
  system: string;
  objective: string;
  cnnBackendActive: boolean;
  llmBackendActive: boolean;
  layers: ArchitectureLayer[];
}

export function isBackendConfigured(): boolean {
  return API_BASE_URL.length > 0;
}

export async function checkBackendHealth(): Promise<BackendHealth> {
  if (!API_BASE_URL) {
    throw new Error('VITE_API_BASE_URL is not configured (running in standalone Vercel browser mode).');
  }
  const res = await fetch(`${API_BASE_URL}/health`, { method: 'GET' });
  if (!res.ok) {
    throw new Error(`Health check failed with HTTP ${res.status}`);
  }
  return res.json();
}

export async function fetchArchitectureManifest(): Promise<ArchitectureManifest> {
  if (!API_BASE_URL) {
    throw new Error('VITE_API_BASE_URL is not configured.');
  }
  const res = await fetch(`${API_BASE_URL}/api/architecture`, { method: 'GET' });
  if (!res.ok) {
    throw new Error(`Architecture fetch failed with HTTP ${res.status}`);
  }
  return res.json();
}

export async function analyzeViaFastAPI(params: {
  file: File;
  patientName: string;
  age: number;
  sex: 'M' | 'F' | 'O';
  view: XrayView;
  indication: string;
}): Promise<MultimodalAnalysisResponse> {
  const form = new FormData();
  form.append('file', params.file);
  form.append('patientName', params.patientName || 'Uploaded Patient');
  form.append('age', String(params.age || 45));
  form.append('sex', params.sex);
  form.append('view', params.view);
  form.append('indication', params.indication || 'Uploaded chest radiograph for AI-assisted review');

  const res = await fetch(`${API_BASE_URL}/api/analyze`, {
    method: 'POST',
    body: form,
  });

  if (!res.ok) {
    throw new Error(`FastAPI /api/analyze returned HTTP ${res.status}`);
  }
  return res.json();
}

export interface ChatAnswer {
  supported: boolean;
  answer: string;
  evidence: string[];
}

export interface ReportContextPayload {
  title: string;
  findings: string;
  impression: string;
  limitations: string;
}

export async function sendChatViaFastAPI(payload: {
  message: string;
  mode: 'help_desk' | 'report';
  report_id?: string;
  report?: ReportContextPayload;
  history: Array<{ role: string; content: string }>;
}): Promise<ChatAnswer> {
  const res = await fetch(`${API_BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`FastAPI /api/chat returned HTTP ${res.status}`);
  }
  return res.json();
}

export async function generateReportViaFastAPI(payload: {
  patientName: string;
  age: number;
  sex: 'M' | 'F' | 'O';
  view: string;
  indication: string;
  comparison: string;
  ctr: number;
  findings: Finding[];
}): Promise<StructuredReport> {
  const res = await fetch(`${API_BASE_URL}/api/report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`FastAPI /api/report returned HTTP ${res.status}`);
  }
  return res.json();
}

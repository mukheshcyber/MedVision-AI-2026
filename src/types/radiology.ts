export type TriagePriority = 'Critical' | 'Urgent' | 'Routine' | 'Normal';

export type StudyStatus = 'Pending Review' | 'In Review' | 'Preliminary' | 'Final Signed';

export type FindingSeverity = 'Critical' | 'High' | 'Moderate' | 'Low' | 'Normal';

export type FindingDecision = 'pending' | 'accepted' | 'dismissed';

export type XrayView = 'PA' | 'AP' | 'AP Portable' | 'PA + Lateral';

export type PathologyPreset =
  | 'normal'
  | 'pneumothorax'
  | 'pulmonary_edema'
  | 'pneumonia'
  | 'pleural_effusion'
  | 'nodule'
  | 'uploaded';

export interface BoundingBox {
  /** Normalized 0..1 coordinates relative to image dimensions */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface HeatmapBlob {
  /** Normalized center 0..1 */
  cx: number;
  cy: number;
  /** Normalized radius 0..1 */
  r: number;
  /** Peak intensity 0..1 */
  intensity: number;
  label: string;
}

export interface Finding {
  id: string;
  name: string;
  category:
    | 'Lungs & Airways'
    | 'Pleura'
    | 'Heart & Great Vessels'
    | 'Mediastinum & Hilum'
    | 'Bones & Soft Tissues';
  probability: number; // 0..100
  severity: FindingSeverity;
  location: string;
  description: string;
  recommendation: string;
  bbox?: BoundingBox;
  decision: FindingDecision;
}

export interface VisitSnapshot {
  id: string;
  date: string;
  accession: string;
  ctr: number; // Cardiothoracic ratio e.g. 0.46
  primaryMetricLabel: string;
  primaryMetricValue: number; // 0..100 severity index
  secondaryMetricLabel: string;
  secondaryMetricValue: number; // 0..100
  summary: string;
  trend: 'Baseline' | 'Improved' | 'Stable' | 'Worsened';
  preset: PathologyPreset;
  heatmapIntensityScale: number;
}

export interface StructuredReport {
  technique: string;
  comparison: string;
  findings: {
    lungsAndAirways: string;
    pleura: string;
    heartAndVessels: string;
    mediastinumAndHilum: string;
    bonesAndSoftTissues: string;
  };
  impression: string;
  recommendations: string;
  signedBy?: string;
  signedAt?: string;
}

export interface ImageMetrics {
  width: number;
  height: number;
  meanLuminance: number; // 0..255
  contrastStdDev: number;
  leftLungMean: number;
  rightLungMean: number;
  asymmetryIndex: number; // 0..100
  qualityScore: number; // 0..100
  histogram: number[]; // 16 bins
}

export interface Study {
  id: string;
  accession: string;
  patientName: string;
  mrn: string;
  age: number;
  sex: 'M' | 'F' | 'O';
  examDate: string;
  view: XrayView;
  indication: string;
  referringPhysician: string;
  department: string;
  priority: TriagePriority;
  status: StudyStatus;
  aiConfidence: number;
  ctr: number;
  modelName: string;
  inferenceTimeMs: number;
  isUploaded?: boolean;
  uploadedImageUrl?: string;
  preset: PathologyPreset;
  imageMetrics?: ImageMetrics;
  findings: Finding[];
  heatmap: HeatmapBlob[];
  visits: VisitSnapshot[];
  report: StructuredReport;
}

export type ActiveTab =
  | 'worklist'
  | 'viewer'
  | 'imagelab'
  | 'analytics'
  | 'evaluation'
  | 'report'
  | 'progression';

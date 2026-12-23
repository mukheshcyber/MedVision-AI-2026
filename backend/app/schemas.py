from __future__ import annotations

from typing import List, Literal, Optional
from pydantic import BaseModel, Field

TriagePriority = Literal["Critical", "Urgent", "Routine", "Normal"]
FindingSeverity = Literal["Critical", "High", "Moderate", "Low", "Normal"]
FindingCategory = Literal[
    "Lungs & Airways",
    "Pleura",
    "Heart & Great Vessels",
    "Mediastinum & Hilum",
    "Bones & Soft Tissues",
]
FindingDecision = Literal["pending", "accepted", "dismissed"]


class BoundingBox(BaseModel):
    x: float = Field(..., ge=0.0, le=1.0)
    y: float = Field(..., ge=0.0, le=1.0)
    w: float = Field(..., ge=0.0, le=1.0)
    h: float = Field(..., ge=0.0, le=1.0)


class HeatmapBlob(BaseModel):
    cx: float = Field(..., ge=0.0, le=1.0)
    cy: float = Field(..., ge=0.0, le=1.0)
    r: float = Field(..., ge=0.0, le=1.0)
    intensity: float = Field(..., ge=0.0, le=1.0)
    label: str


class Finding(BaseModel):
    id: str
    name: str
    category: FindingCategory
    probability: float = Field(..., ge=0.0, le=100.0)
    severity: FindingSeverity
    location: str
    description: str
    recommendation: str
    bbox: Optional[BoundingBox] = None
    decision: FindingDecision = "pending"


class ImageMetrics(BaseModel):
    width: int
    height: int
    meanLuminance: float
    contrastStdDev: float
    leftLungMean: float
    rightLungMean: float
    asymmetryIndex: float
    qualityScore: float
    histogram: List[int]


class StructuredFindings(BaseModel):
    lungsAndAirways: str
    pleura: str
    heartAndVessels: str
    mediastinumAndHilum: str
    bonesAndSoftTissues: str


class StructuredReport(BaseModel):
    technique: str
    comparison: str
    findings: StructuredFindings
    impression: str
    recommendations: str
    signedBy: Optional[str] = None
    signedAt: Optional[str] = None


class ReportRequest(BaseModel):
    patientName: str = "Patient"
    age: int = 45
    sex: Literal["M", "F", "O"] = "M"
    view: str = "PA"
    indication: str = ""
    comparison: str = "None available."
    ctr: float = 0.47
    findings: List[Finding]


class MultimodalAnalysisResponse(BaseModel):
    modelName: str
    reportEngine: str
    inferenceTimeMs: int
    priority: TriagePriority
    ctr: float
    aiConfidence: float
    imageMetrics: ImageMetrics
    findings: List[Finding]
    heatmap: List[HeatmapBlob]
    report: StructuredReport
    pipelineStages: List[str]
    disclaimer: str = (
        "Decision-support prototype. Verify all computer vision and LLM outputs "
        "with a qualified radiologist."
    )


class ArchitectureLayer(BaseModel):
    id: str
    title: str
    technology: str
    role: str
    sourceFile: str
    inputSchema: str
    outputSchema: str


class ArchitectureManifest(BaseModel):
    system: str
    objective: str
    cnnBackendActive: bool
    llmBackendActive: bool
    layers: List[ArchitectureLayer]

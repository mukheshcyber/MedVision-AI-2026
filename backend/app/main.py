from __future__ import annotations

import os
from typing import List

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from .chat_models import ChatAnswer, ChatRequest
from .chat_service import normal_chat, report_chat
from .cv_pipeline import ChestXrayCVPipeline
from .llm_reporter import LLMClinicalReporter
from .schemas import (
    ArchitectureLayer,
    ArchitectureManifest,
    MultimodalAnalysisResponse,
    ReportRequest,
    StructuredReport,
)

app = FastAPI(
    title="MedVision AI — Multimodal Radiology Backend",
    version="1.0.0",
    description=(
        "FastAPI service orchestrating Chest X-Ray computer vision preprocessing, "
        "CNN multi-label classification, Grad-CAM localization, and LLM-based "
        "structured clinical reporting for the MedVision AI React/Vercel frontend."
    ),
)

allowed_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "*").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

cv_pipeline = ChestXrayCVPipeline()
llm_reporter = LLMClinicalReporter()


@app.get("/health")
async def health() -> dict:
    return {
        "status": "ok",
        "service": "medvision-ai-backend",
        "cvModel": cv_pipeline.model_name,
        "cnnActive": cv_pipeline.cnn_active,
        "llmActive": llm_reporter.llm_active,
    }


@app.get("/api/architecture", response_model=ArchitectureManifest)
async def architecture() -> ArchitectureManifest:
    layers: List[ArchitectureLayer] = [
        ArchitectureLayer(
            id="frontend",
            title="React + TypeScript Frontend",
            technology="React 18 · Vite · Vercel CDN",
            role="Presents the worklist, darkroom diagnostic viewer, Grad-CAM overlay, structured report editor, and longitudinal charts.",
            sourceFile="src/services/apiClient.ts",
            inputSchema="User Upload / Radiologist Actions",
            outputSchema="multipart/form-data & JSON REST requests",
        ),
        ArchitectureLayer(
            id="gateway",
            title="FastAPI Multimodal Orchestrator",
            technology="Python · FastAPI · Pydantic",
            role="Validates image uploads, enforces CORS for Vercel preview/production origins, and coordinates CV + LLM stages.",
            sourceFile="backend/app/main.py",
            inputSchema="UploadFile + patient metadata form",
            outputSchema="MultimodalAnalysisResponse",
        ),
        ArchitectureLayer(
            id="cv",
            title="Computer Vision Preprocessing",
            technology="Pillow · NumPy",
            role="Converts radiographs to grayscale, computes 16-bin histogram, quality score, bilateral lung ROI asymmetry, and 224×224 normalization.",
            sourceFile="backend/app/cv_pipeline.py",
            inputSchema="Raw PNG/JPG/WebP bytes",
            outputSchema="float32 [224,224] tensor + ImageMetrics",
        ),
        ArchitectureLayer(
            id="cnn",
            title="CNN Multi-Label Pathology Model",
            technology="PyTorch · TorchXRayVision DenseNet-121",
            role="Scores thoracic pathologies (Pneumothorax, Edema, Consolidation, Effusion, Cardiomegaly, Nodule) with automatic lightweight fallback.",
            sourceFile="backend/app/cv_pipeline.py",
            inputSchema="Normalized [1,1,224,224] tensor",
            outputSchema="Finding[] + HeatmapBlob[] (Grad-CAM)",
        ),
        ArchitectureLayer(
            id="llm",
            title="Generative AI / LLM Reporter",
            technology="OpenAI-compatible LLM + Grounded Template Fallback",
            role="Synthesizes confirmed CV findings and clinical indication into ACR-aligned structured radiology JSON without fabricating diagnoses.",
            sourceFile="backend/app/llm_reporter.py",
            inputSchema="Finding[] + patient context + CTR",
            outputSchema="StructuredReport (JSON)",
        ),
    ]
    return ArchitectureManifest(
        system="MedVision AI",
        objective="Understand Multimodal AI Architecture",
        cnnBackendActive=cv_pipeline.cnn_active,
        llmBackendActive=llm_reporter.llm_active,
        layers=layers,
    )


@app.post("/api/analyze", response_model=MultimodalAnalysisResponse)
async def analyze_xray(
    file: UploadFile = File(...),
    patientName: str = Form("Uploaded Patient"),
    age: int = Form(45),
    sex: str = Form("M"),
    view: str = Form("PA"),
    indication: str = Form("Chest radiograph submitted for AI-assisted review"),
    comparison: str = Form("None available."),
) -> MultimodalAnalysisResponse:
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Only PNG, JPG, JPEG, or WebP images are supported.")

    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Uploaded image file is empty.")

    findings, heatmap, metrics, ctr, priority, elapsed_ms = cv_pipeline.analyze(image_bytes)
    report, report_engine = await llm_reporter.generate(
        patient_name=patientName,
        age=age,
        sex=sex,
        view=view,
        indication=indication,
        comparison=comparison,
        ctr=ctr,
        findings=findings,
    )

    return MultimodalAnalysisResponse(
        modelName=cv_pipeline.model_name,
        reportEngine=report_engine,
        inferenceTimeMs=elapsed_ms,
        priority=priority,
        ctr=ctr,
        aiConfidence=round(max(72.0, min(96.0, metrics.qualityScore)), 1),
        imageMetrics=metrics,
        findings=findings,
        heatmap=heatmap,
        report=report,
        pipelineStages=[
            "1. Image Decode & Grayscale Conversion",
            "2. Bilateral Lung ROI & 16-bin Histogram QC",
            f"3. Vision Inference ({cv_pipeline.model_name})",
            "4. Grad-CAM Localization Mapping",
            f"5. Structured Report Synthesis ({report_engine})",
        ],
    )


@app.post("/api/report", response_model=StructuredReport)
async def generate_report(payload: ReportRequest) -> StructuredReport:
    report, _ = await llm_reporter.generate(
        patient_name=payload.patientName,
        age=payload.age,
        sex=payload.sex,
        view=payload.view,
        indication=payload.indication,
        comparison=payload.comparison,
        ctr=payload.ctr,
        findings=payload.findings,
    )
    return report


@app.post("/api/chat", response_model=ChatAnswer)
async def chat_endpoint(payload: ChatRequest) -> ChatAnswer:
    try:
        if payload.mode == "report":
            if payload.report is None:
                raise HTTPException(
                    status_code=400,
                    detail="Report context is required when mode='report'.",
                )
            result = report_chat(payload.report, payload.message, payload.history)
        else:
            result = normal_chat(payload.message, payload.history)
        return ChatAnswer(**result)
    except HTTPException:
        raise
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

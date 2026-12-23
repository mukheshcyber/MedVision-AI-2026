# MedVision AI: Intelligent Chest X-Ray Analysis & Clinical Reporting System

MedVision AI is an AI-powered radiology intelligence platform deployed for **Vercel**, uniting automated triage, chest X-ray preprocessing & Grad-CAM explainability, ML clinical pattern analytics, CDS evaluation & governance, ACR-aligned structured clinical reporting, longitudinal disease progression tracking, and grounded interactive clinical chat.

> **Clinical Disclaimer:** This application is a clinical decision-support prototype and research demonstration. Built-in cohort cases use synthetic Canvas-rendered radiographs and simulated AI outputs; uploaded images are processed locally in the browser unless connected to a live FastAPI or Vertex AI backend. All findings must be verified by a qualified radiologist before clinical use.

## Completed 5-Phase Implementation

| Phase | Capability | Key Modules |
| --- | --- | --- |
| **Phase 1** | **Multimodal AI Architecture** (React/Vercel ↔ FastAPI ↔ CV/CNN ↔ LLM) | `backend/app/main.py`, `backend/app/cv_pipeline.py`, `backend/app/llm_reporter.py`, `src/services/apiClient.ts` |
| **Phase 2** | **Medical Image Processing, NLP & Prompt Engineering** | `src/utils/imagePreprocessing.ts`, `src/utils/medicalNlp.ts`, `backend/app/prompt_templates.py`, `src/components/ImageProcessingLab.tsx` |
| **Phase 3** | **Clinical Findings Analytics & Vertex AI Bridge** | `src/utils/clinicalAnalytics.ts`, `api/vertex-analyze.ts`, `src/components/ClinicalAnalyticsView.tsx` |
| **Phase 4** | **CDS Evaluation, AI Ethics & Workflow ROI** | `src/utils/cdsEvaluator.ts`, `src/components/CdsEvaluationView.tsx` |
| **Phase 5** | **Integrated Radiology Intelligence Platform + AI Chat** | `src/utils/clinicalChatEngine.ts`, `src/components/ClinicalChatDrawer.tsx`, `src/App.tsx` (persistent `localStorage`) |

## Workspace Navigation

- **Worklist** — AI-prioritized triage queue (`Critical`, `Urgent`, `Routine`, `Normal`) with search & filters.
- **Diagnostic Viewer** — Darkroom radiograph canvas, Grad-CAM opacity slider, bounding boxes, window/leveling, zoom, invert, and side-by-side prior comparison.
- **Image Lab** — Compare `Original`, `Grayscale Normalized`, `Histogram Equalized`, `Edge-Enhanced`, and `224×224 CNN Tensor` outputs with live histograms, NLP entity extraction, and grounded LLM prompt workbench.
- **Analytics** — Patient syndrome/pattern cluster, composite Clinical Severity Index, cohort correlation scatter plot, pathology prevalence bars, and Vercel ↔ Vertex AI payload bridge.
- **Evaluation** — 4-pillar CDS scorecard (`Consistency`, `Relevance`, `Explainability`, `System Performance`), ethics/oversight checklist, audit JSON export, and operational ROI estimator.
- **Clinical Report** — Editable ACR-aligned structured report, AI sync, electronic sign-off, Print/PDF export, `.txt` download, and FHIR-inspired `DiagnosticReport` JSON.
- **Progression** — Multi-visit CTR & severity trend charts plus serial radiograph timeline.
- **AI Chat** — Persistent right-hand grounded clinical assistant drawer aware of the active patient's findings, priors, differentials, and oversight items.

## Running Locally

```powershell
npm.cmd install
npm.cmd run dev
```

*(On Windows PowerShell where `npm.ps1` is restricted, use `npm.cmd`.)*

Production build:

```powershell
npm.cmd run build
```

Optional Python FastAPI multimodal backend:

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

## Deploying to Vercel

Pre-configured via [vercel.json](./vercel.json):
- **Framework Preset:** `Vite`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **SPA Rewrite:** `/((?!api/).*)` → `/index.html` (preserves `/api/vertex-analyze`)
- **Optional Environment Variables:**
  - `VITE_API_BASE_URL` — external FastAPI backend URL
  - `VERTEX_PROJECT_ID`, `VERTEX_LOCATION`, `VERTEX_ENDPOINT_ID`, `VERTEX_ACCESS_TOKEN` — live Vertex AI endpoint for `/api/vertex-analyze`

"""
Prompt Engineering Templates for MedVision AI — Objective 2.

Centralizes grounded system prompts, uncertainty/critical-thinking guardrails,
and NLP context formatting for structured thoracic pathology interpretation.
"""

from __future__ import annotations

import json
from typing import Any, Dict, List

RADIOLOGY_SYSTEM_PROMPT = (
    "You are MedVision AI, a radiology clinical decision-support assistant. "
    "Respond ONLY with valid JSON containing keys: technique, comparison, "
    "findings {lungsAndAirways, pleura, heartAndVessels, mediastinumAndHilum, "
    "bonesAndSoftTissues}, impression, recommendations.\n\n"
    "Critical-Thinking & Safety Rules:\n"
    "1. Ground every statement strictly in the supplied CNN findings and QC metrics.\n"
    "2. Never fabricate diagnoses or claim certainty above the provided probability.\n"
    "3. Call out borderline findings (40%-75% probability) as requiring correlation.\n"
    "4. Highlight critical findings (Pneumothorax, Acute Edema) at the top of Impression."
)


def build_grounded_user_prompt(
    patient: Dict[str, Any],
    view: str,
    indication: str,
    comparison: str,
    ctr: float,
    findings: List[Dict[str, Any]],
    image_quality_note: str = "",
) -> str:
    """Formats structured multimodal input JSON for LLM report generation."""
    payload = {
        "patient": patient,
        "view": view,
        "indication": indication,
        "comparison": comparison,
        "cardiothoracicRatio": round(ctr, 2),
        "imageQualityNote": image_quality_note or "Standard radiographic quality",
        "findings": findings,
    }
    return json.dumps(payload, indent=2)

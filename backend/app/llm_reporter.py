from __future__ import annotations

import json
import os
from typing import List, Tuple

import httpx

from .prompt_templates import RADIOLOGY_SYSTEM_PROMPT, build_grounded_user_prompt
from .schemas import Finding, StructuredFindings, StructuredReport


class LLMClinicalReporter:
    """
    Generative AI / LLM structured radiology reporting module.

    Converts structured computer-vision findings + clinical indication into an
    ACR-aligned report (`Technique`, `Comparison`, `Findings`, `Impression`,
    `Recommendations`). Supports any OpenAI-compatible chat endpoint via:
        - `LLM_API_KEY`
        - `LLM_BASE_URL` (default: https://api.openai.com/v1)
        - `LLM_MODEL`    (default: gpt-4o-mini)

    Falls back to a grounded deterministic template when no LLM key is configured.
    """

    def __init__(self) -> None:
        self.api_key = os.getenv("LLM_API_KEY", "").strip()
        self.base_url = os.getenv("LLM_BASE_URL", "https://api.openai.com/v1").rstrip("/")
        self.model = os.getenv("LLM_MODEL", "gpt-4o-mini")

    @property
    def llm_active(self) -> bool:
        return bool(self.api_key)

    def _template_report(
        self,
        view: str,
        comparison: str,
        ctr: float,
        findings: List[Finding],
    ) -> StructuredReport:
        active = [f for f in findings if f.decision != "dismissed"]

        def by_cat(category: str, fallback: str) -> str:
            matched = [f for f in active if f.category == category]
            if not matched:
                return fallback
            return " ".join(f"{f.name} ({f.location}): {f.description}" for f in matched)

        impression = (
            "No acute cardiopulmonary abnormality identified on active findings."
            if not active
            else "\n".join(
                f"{idx + 1}. {'CRITICAL: ' if f.severity == 'Critical' else ''}"
                f"{f.name} ({f.probability:.0f}% confidence, {f.location})."
                for idx, f in enumerate(active)
            )
        )
        recs = list(dict.fromkeys(f.recommendation for f in active if f.recommendation))
        recommendations = (
            " ".join(recs)
            if recs
            else "Clinical correlation recommended; verify manually before sign-off."
        )

        return StructuredReport(
            technique=f"{view} chest radiograph processed via MedVision multimodal pipeline.",
            comparison=comparison or "None available.",
            findings=StructuredFindings(
                lungsAndAirways=by_cat(
                    "Lungs & Airways",
                    "No focal consolidation, mass, or acute airspace disease identified.",
                ),
                pleura=by_cat(
                    "Pleura",
                    "Costophrenic angles appear clear; verify manually for small effusion or pneumothorax.",
                ),
                heartAndVessels=by_cat(
                    "Heart & Great Vessels",
                    f"Estimated cardiothoracic ratio {ctr:.2f} (requires manual caliper verification).",
                ),
                mediastinumAndHilum=by_cat(
                    "Mediastinum & Hilum",
                    "Trachea midline; confirm hilar and mediastinal contours.",
                ),
                bonesAndSoftTissues=by_cat(
                    "Bones & Soft Tissues",
                    "Inspect clavicles, ribs, and visualized soft tissues.",
                ),
            ),
            impression=impression,
            recommendations=recommendations,
        )

    async def generate(
        self,
        patient_name: str,
        age: int,
        sex: str,
        view: str,
        indication: str,
        comparison: str,
        ctr: float,
        findings: List[Finding],
    ) -> Tuple[StructuredReport, str]:
        if not self.llm_active:
            return (
                self._template_report(view=view, comparison=comparison, ctr=ctr, findings=findings),
                "Grounded Clinical Template (Set LLM_API_KEY for live LLM)",
            )

        active_payload = [
            {
                "name": f.name,
                "category": f.category,
                "probability": f.probability,
                "severity": f.severity,
                "location": f.location,
                "description": f.description,
            }
            for f in findings
            if f.decision != "dismissed"
        ]

        system_prompt = RADIOLOGY_SYSTEM_PROMPT
        user_prompt = build_grounded_user_prompt(
            patient={"name": patient_name, "age": age, "sex": sex},
            view=view,
            indication=indication,
            comparison=comparison,
            ctr=ctr,
            findings=active_payload,
        )

        try:
            async with httpx.AsyncClient(timeout=20.0) as client:
                res = await client.post(
                    f"{self.base_url}/chat/completions",
                    headers={"Authorization": f"Bearer {self.api_key}"},
                    json={
                        "model": self.model,
                        "temperature": 0.1,
                        "response_format": {"type": "json_object"},
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                    },
                )
                res.raise_for_status()
                content = res.json()["choices"][0]["message"]["content"]
                parsed = json.loads(content)
                return StructuredReport(**parsed), f"LLM ({self.model})"
        except Exception:
            return (
                self._template_report(view=view, comparison=comparison, ctr=ctr, findings=findings),
                "Grounded Template Fallback (LLM request failed)",
            )

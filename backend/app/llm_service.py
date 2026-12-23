from __future__ import annotations

import os
from functools import lru_cache


@lru_cache(maxsize=1)
def get_client():
    """
    Lazily initializes and caches the Google GenAI client using GEMINI_API_KEY.
    """
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError(
            "GEMINI_API_KEY is not set. Configure it in your environment to enable live Gemini chat."
        )
    try:
        from google import genai  # type: ignore
    except ImportError as exc:
        raise RuntimeError(
            "google-genai package is not installed. Run: pip install google-genai"
        ) from exc

    return genai.Client(api_key=api_key)

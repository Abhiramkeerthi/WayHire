"""Thin Gemini client built on the public REST API (no SDK dependency)."""
import json
import re
import time

import requests

from app.config.settings import settings

API_URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"


class AIServiceError(Exception):
    """The AI provider is unavailable or returned unusable output."""


class AIConfigError(AIServiceError):
    """The AI provider is not configured (missing API key)."""


def load_prompt(prompt_name: str) -> str:
    path = settings.PROMPT_DIR / prompt_name
    return path.read_text(encoding="utf-8")


def clean_json(text: str) -> str:
    """Strip markdown fences / chatter around a JSON document."""
    text = (text or "").strip()
    text = re.sub(r"^```(?:json)?\s*", "", text)
    text = re.sub(r"\s*```$", "", text).strip()

    starts = [i for i in (text.find("{"), text.find("[")) if i != -1]
    if starts:
        start = min(starts)
        end = max(text.rfind("}"), text.rfind("]"))
        if end > start:
            text = text[start : end + 1]
    return text


def _call_gemini(prompt: str) -> str:
    if not settings.GEMINI_API_KEY:
        raise AIConfigError(
            "GEMINI_API_KEY is not set. Add it to backend/.env and restart the server."
        )

    url = API_URL.format(model=settings.GEMINI_MODEL)
    body = {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": 0.3,
            "responseMimeType": "application/json",
        },
    }
    headers = {"x-goog-api-key": settings.GEMINI_API_KEY, "Content-Type": "application/json"}

    last_error = "unknown error"
    for attempt in range(3):
        try:
            response = requests.post(
                url, json=body, headers=headers, timeout=settings.GEMINI_TIMEOUT
            )
        except requests.RequestException as exc:
            last_error = str(exc)
            time.sleep(1.5 * (attempt + 1))
            continue

        if response.status_code in (429, 500, 502, 503, 504):
            last_error = f"HTTP {response.status_code}"
            time.sleep(2 * (attempt + 1))
            continue

        if response.status_code != 200:
            try:
                message = response.json()["error"]["message"]
            except Exception:
                message = response.text[:200]
            raise AIServiceError(f"Gemini request failed ({response.status_code}): {message}")

        try:
            parts = response.json()["candidates"][0]["content"]["parts"]
            return "".join(part.get("text", "") for part in parts)
        except (KeyError, IndexError, TypeError, ValueError) as exc:
            raise AIServiceError("Gemini returned an empty or blocked response.") from exc

    raise AIServiceError(f"Gemini is unreachable right now ({last_error}). Please retry.")


def ask_gemini(prompt_name: str, data: str):
    """Run a prompt template against `data` and return parsed JSON."""
    prompt = load_prompt(prompt_name) + "\n\n" + data

    for attempt in range(2):
        raw = _call_gemini(prompt)
        try:
            return json.loads(clean_json(raw))
        except json.JSONDecodeError:
            if attempt == 1:
                raise AIServiceError("The AI returned malformed JSON. Please retry.")

import requests

from app.config.settings import settings


def get_json(url, headers=None, params=None):
    """GET a JSON document; returns None on any failure."""
    try:
        merged = {"Accept": "application/json", "User-Agent": "WayHire"}
        if "api.github.com" in url and settings.GITHUB_TOKEN:
            merged["Authorization"] = f"Bearer {settings.GITHUB_TOKEN}"
        merged.update(headers or {})

        response = requests.get(url, headers=merged, params=params, timeout=10)
        if response.status_code == 200:
            return response.json()
        return None
    except Exception:
        return None

"""Regex based extraction of contact details and links from resume text."""
import re
from urllib.parse import urlparse

EMAIL_PATTERN = r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}"
PHONE_PATTERN = r"(\+?\d[\d\s\-()]{8,}\d)"
URL_PATTERN = r"(https?://[^\s<>\"')\]]+|www\.[^\s<>\"')\]]+)"

PLATFORMS = {
    "github.com": "github",
    "linkedin.com": "linkedin",
    "leetcode.com": "leetcode",
    "kaggle.com": "kaggle",
    "behance.net": "behance",
    "medium.com": "medium",
    "dev.to": "devto",
}


def normalize_url(url: str) -> str:
    url = url.strip().rstrip(".,;:!?)]}>")
    if url.lower().startswith("www."):
        url = "https://" + url
    return url


def extract_email(text):
    match = re.search(EMAIL_PATTERN, text or "")
    return match.group() if match else None


def extract_phone(text):
    match = re.search(PHONE_PATTERN, text or "")
    return match.group().strip() if match else None


def extract_links(text, extra_links=None):
    """All unique http(s) links from the text plus any embedded PDF hyperlinks."""
    found = re.findall(URL_PATTERN, text or "")
    found.extend(extra_links or [])

    links, seen = [], set()
    for raw in found:
        url = normalize_url(raw)
        if not url.lower().startswith(("http://", "https://")):
            continue  # skips mailto:, tel:, etc.
        key = url.lower().rstrip("/")
        if key not in seen:
            seen.add(key)
            links.append(url)
    return links


def identify_platform(url):
    hostname = urlparse(url).netloc.lower().removeprefix("www.")
    for domain, name in PLATFORMS.items():
        if hostname == domain or hostname.endswith("." + domain):
            return name
    return "portfolio"


def extract_basic_information(text, extra_links=None):
    links = extract_links(text, extra_links)
    profiles = {}
    for link in links:
        profiles.setdefault(identify_platform(link), link)

    return {
        "email": extract_email(text),
        "phone": extract_phone(text),
        "links": links,
        "profiles": profiles,
    }

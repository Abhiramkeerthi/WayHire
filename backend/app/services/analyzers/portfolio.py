import ipaddress
import socket
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup

from app.schemas.analyzer_result import AnalyzerResult

from .base import BaseAnalyzer

PORTFOLIO_HOST_SUFFIXES = (
    ".github.io",
    ".vercel.app",
    ".netlify.app",
    ".pages.dev",
    ".web.app",
    ".onrender.com",
    ".me",
    ".dev",
    ".portfolio",
)


def is_public_host(hostname: str) -> bool:
    """Blocks requests to private/loopback addresses (SSRF protection)."""
    try:
        infos = socket.getaddrinfo(hostname, None)
    except socket.gaierror:
        return False
    for info in infos:
        address = ipaddress.ip_address(info[4][0])
        if (
            address.is_private
            or address.is_loopback
            or address.is_link_local
            or address.is_reserved
            or address.is_multicast
        ):
            return False
    return True


MAX_REDIRECTS = 3
MAX_BYTES = 2 * 1024 * 1024  # never load more than 2 MB of someone else's page


def _is_safe_url(url: str) -> bool:
    parsed = urlparse(url)
    return parsed.scheme in ("http", "https") and is_public_host(parsed.hostname or "")


def fetch_public_page(url: str) -> requests.Response:
    """GET a page, re-checking every redirect hop so a public URL can't bounce to an
    internal address, and capping the body size."""
    for _ in range(MAX_REDIRECTS + 1):
        if not _is_safe_url(url):
            raise ValueError("unsafe")
        response = requests.get(
            url,
            timeout=10,
            headers={"User-Agent": "WayHire AI"},
            allow_redirects=False,
            stream=True,
        )
        if response.is_redirect or response.is_permanent_redirect:
            target = response.headers.get("Location")
            response.close()
            if not target:
                raise ValueError("bad redirect")
            url = urljoin(url, target)
            continue

        body = response.raw.read(MAX_BYTES + 1, decode_content=True)
        response.close()
        response._content = body[:MAX_BYTES]
        return response
    raise ValueError("too many redirects")


class PortfolioAnalyzer(BaseAnalyzer):

    def supports(self, url):
        host = urlparse(url).netloc.lower().split(":")[0].removeprefix("www.")
        return host.endswith(PORTFOLIO_HOST_SUFFIXES)

    def analyze(self, url):
        host = urlparse(url).hostname or ""

        if not is_public_host(host):
            return self._failed("Portfolio host could not be resolved or is not public.")

        try:
            response = fetch_public_page(url)
        except ValueError:
            return self._failed("Portfolio redirected somewhere that is not a public website.")
        except requests.RequestException as exc:
            return self._failed(f"Portfolio could not be reached: {exc.__class__.__name__}")

        soup = BeautifulSoup(response.text, "html.parser")
        text = soup.get_text(separator=" ", strip=True).lower()

        facts = {
            "url": url,
            "title": soup.title.string.strip() if soup.title and soup.title.string else "",
            "https": url.startswith("https"),
            "status_code": response.status_code,
            "has_about": "about" in text,
            "has_projects": "project" in text,
            "has_contact": "contact" in text,
            "has_resume": "resume" in text,
            "word_count": len(text.split()),
        }

        warnings = []
        if response.status_code >= 400:
            warnings.append(f"Portfolio returned HTTP {response.status_code}.")
        if not facts["has_projects"]:
            warnings.append("Projects section not found.")
        if not facts["has_contact"]:
            warnings.append("Contact section not found.")

        return AnalyzerResult(
            platform="portfolio",
            accessible=response.status_code < 400,
            score=max(100 - len(warnings) * 10, 0),
            confidence=90,
            facts=facts,
            warnings=warnings,
            evidence=[
                key.replace("_", " ").title()
                for key, value in facts.items()
                if value is True
            ],
        )

    @staticmethod
    def _failed(message: str) -> AnalyzerResult:
        return AnalyzerResult(
            platform="portfolio",
            accessible=False,
            score=0,
            confidence=0,
            facts={},
            warnings=[message],
            evidence=[],
        )

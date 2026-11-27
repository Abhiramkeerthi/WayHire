from concurrent.futures import ThreadPoolExecutor

from app.config.settings import settings
from app.schemas.analyzer_result import AnalyzerResult
from app.services.analyzers.github import GitHubAnalyzer
from app.services.analyzers.portfolio import PortfolioAnalyzer

ANALYZERS = [GitHubAnalyzer(), PortfolioAnalyzer()]


def _analyze_one(link: str) -> AnalyzerResult | None:
    for analyzer in ANALYZERS:
        if analyzer.supports(link):
            try:
                return analyzer.analyze(link)
            except Exception as exc:  # one broken link must never fail the analysis
                return AnalyzerResult(
                    platform=analyzer.__class__.__name__.replace("Analyzer", "").lower(),
                    accessible=False,
                    score=0,
                    confidence=0,
                    facts={},
                    warnings=[f"Analysis failed: {exc}"],
                    evidence=[],
                )
    return None


def analyze_links(links: list[str]) -> list[AnalyzerResult]:
    """Analyse supported links concurrently; always returns AnalyzerResult objects."""
    selected, seen_users = [], set()
    for link in links:
        key = link.lower().rstrip("/")
        if key not in seen_users:
            seen_users.add(key)
            selected.append(link)
    selected = selected[: settings.MAX_LINKS]

    if not selected:
        return []

    with ThreadPoolExecutor(max_workers=min(4, len(selected))) as pool:
        results = list(pool.map(_analyze_one, selected))

    return [r for r in results if r is not None]

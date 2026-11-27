from collections import Counter
from urllib.parse import urlparse

from app.schemas.analyzer_result import AnalyzerResult
from app.services.github_repository_service import analyze_repositories
from app.services.http_service import get_json

from .base import BaseAnalyzer

RESERVED = {"orgs", "topics", "features", "marketplace", "sponsors", "settings", "about", "pricing"}


def github_username(url: str) -> str | None:
    """github.com/<user>[/<repo>] -> <user>."""
    parsed = urlparse(url)
    host = parsed.netloc.lower().removeprefix("www.")
    if host != "github.com":
        return None
    parts = [p for p in parsed.path.split("/") if p]
    if not parts or parts[0].lower() in RESERVED:
        return None
    return parts[0]


class GitHubAnalyzer(BaseAnalyzer):

    def supports(self, url):
        return github_username(url) is not None

    def analyze(self, url):
        username = github_username(url)

        profile = get_json(f"https://api.github.com/users/{username}")

        if not profile:
            return AnalyzerResult(
                platform="github",
                accessible=False,
                score=0,
                confidence=0,
                facts={"username": username},
                warnings=["GitHub profile not found or API rate limit reached."],
                evidence=[],
            )

        repos = (
            get_json(
                f"https://api.github.com/users/{username}/repos",
                params={"per_page": 100, "sort": "updated"},
            )
            or []
        )

        language_counter = Counter()
        total_stars = total_forks = 0

        for repo in repos:
            if repo.get("language"):
                language_counter[repo["language"]] += 1
            total_stars += repo.get("stargazers_count", 0) or 0
            total_forks += repo.get("forks_count", 0) or 0

        warnings = []
        if not repos:
            warnings.append("No public repositories found.")

        evidence = []
        if repos:
            evidence.append(f"{len(repos)} public repositories")
        if total_stars:
            evidence.append(f"{total_stars} GitHub stars")
        if language_counter:
            evidence.append("Languages detected")

        return AnalyzerResult(
            platform="github",
            accessible=True,
            score=max(100 - len(warnings) * 10, 0),
            confidence=95,
            facts={
                "username": profile.get("login"),
                "name": profile.get("name"),
                "followers": profile.get("followers"),
                "following": profile.get("following"),
                "public_repos": profile.get("public_repos"),
                "bio": profile.get("bio"),
                "company": profile.get("company"),
                "location": profile.get("location"),
                "created_at": profile.get("created_at"),
                "languages": dict(language_counter),
                "repository_analysis": analyze_repositories(repos),
                "total_stars": total_stars,
                "total_forks": total_forks,
            },
            warnings=warnings,
            evidence=evidence,
        )

"""Derives languages, frameworks and verified skills from a user's public repositories."""
import re
from collections import Counter

FRAMEWORKS = {
    "FastAPI": ["fastapi"],
    "Flask": ["flask"],
    "Django": ["django"],
    "React": ["react", "reactjs"],
    "Next.js": ["nextjs", "next.js"],
    "Angular": ["angular"],
    "Vue": ["vue", "vuejs"],
    "Spring Boot": ["spring", "springboot", "spring-boot"],
    "Node.js": ["nodejs", "node.js", "express", "expressjs"],
    "TensorFlow": ["tensorflow"],
    "PyTorch": ["pytorch", "torch"],
    "Docker": ["docker", "dockerfile"],
    "Kubernetes": ["kubernetes", "k8s"],
    "MongoDB": ["mongodb", "mongo"],
    "PostgreSQL": ["postgresql", "postgres"],
    "MySQL": ["mysql"],
    "Tailwind CSS": ["tailwind", "tailwindcss"],
}

# Whole-word matching so "next" does not match "context" or "react" "reactor".
_PATTERNS = {
    name: re.compile(r"(?<![a-z0-9])(?:" + "|".join(re.escape(k) for k in keys) + r")(?![a-z0-9])")
    for name, keys in FRAMEWORKS.items()
}


def detect_frameworks(repositories):
    detected = Counter()

    for repo in repositories:
        text = " ".join(
            [
                repo.get("name") or "",
                repo.get("description") or "",
                " ".join(repo.get("topics") or []),
            ]
        ).lower()

        for framework, pattern in _PATTERNS.items():
            if pattern.search(text):
                detected[framework] += 1

    return dict(detected)


def analyze_repositories(repositories):
    empty = {
        "total_repositories": 0,
        "frameworks": {},
        "languages": {},
        "detected_skills": [],
        "original_projects": 0,
        "forked_projects": 0,
        "stars": 0,
        "forks": 0,
    }
    if not repositories:
        return empty

    languages = Counter()
    original = forked = stars = forks = 0

    for repo in repositories:
        if repo.get("language"):
            languages[repo["language"]] += 1

        if repo.get("fork"):
            forked += 1
        else:
            original += 1

        stars += repo.get("stargazers_count", 0) or 0
        forks += repo.get("forks_count", 0) or 0

    frameworks = detect_frameworks(repositories)

    return {
        "total_repositories": len(repositories),
        "frameworks": frameworks,
        "languages": dict(languages),
        "detected_skills": sorted(set(languages) | set(frameworks)),
        "original_projects": original,
        "forked_projects": forked,
        "stars": stars,
        "forks": forks,
    }

"""Skill normalisation shared by matching and verification."""
import re

ALIASES = {
    "js": "javascript",
    "ecmascript": "javascript",
    "ts": "typescript",
    "node": "node.js",
    "nodejs": "node.js",
    "node js": "node.js",
    "reactjs": "react",
    "react.js": "react",
    "vuejs": "vue",
    "vue.js": "vue",
    "nextjs": "next.js",
    "expressjs": "express",
    "express.js": "express",
    "py": "python",
    "postgres": "postgresql",
    "mongo": "mongodb",
    "k8s": "kubernetes",
    "ml": "machine learning",
    "dl": "deep learning",
    "nlp": "natural language processing",
    "cpp": "c++",
    "golang": "go",
    "restful apis": "rest apis",
    "rest api": "rest apis",
    "restful api": "rest apis",
    "rest": "rest apis",
    "ci cd": "ci/cd",
    "ci-cd": "ci/cd",
    "amazon web services": "aws",
    "tailwindcss": "tailwind css",
    "tailwind": "tailwind css",
    "github": "git",
}


def normalize_skill(skill) -> str:
    text = re.sub(r"\s+", " ", str(skill or "").strip().lower())
    return ALIASES.get(text, text)


def normalize_many(skills) -> dict[str, str]:
    """Map normalised skill -> original label (first occurrence wins)."""
    result: dict[str, str] = {}
    for skill in skills or []:
        if not isinstance(skill, str) or not skill.strip():
            continue
        result.setdefault(normalize_skill(skill), skill.strip())
    return result

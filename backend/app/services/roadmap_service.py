"""Builds the roadmap payload shown by the frontend from AI output + job match."""
from urllib.parse import quote_plus

from app.schemas.master_analysis import MasterAnalysis

STARS = {"High": 5, "Medium": 4, "Low": 3}

DEFAULT_WEEKS = [
    ("Week 1", "Strengthen Your Foundation", "6-8 hrs", "Easy",
     ["Fix the resume issues highlighted in your report", "Start learning your top priority skill", "Review core concepts for the role"]),
    ("Week 2", "Build Practical Skills", "8-10 hrs", "Medium",
     ["Build a small project using the missing skills", "Push it to GitHub with a clear README", "Update your portfolio"]),
    ("Week 3", "Interview Preparation", "8 hrs", "Medium",
     ["Practise technical questions", "Prepare STAR stories for behavioural questions", "Do a mock interview in WayHire"]),
    ("Week 4", "Application Readiness", "5 hrs", "Easy",
     ["Optimise LinkedIn", "Final resume review", "Start applying"]),
]


def resource_links(skill: str) -> dict:
    q = quote_plus(skill)
    return {
        "videos": f"https://www.youtube.com/results?search_query={q}+tutorial+for+beginners",
        "docs": f"https://www.google.com/search?q={q}+official+documentation",
        "practice": f"https://www.google.com/search?q={q}+practice+exercises+projects",
        "articles": f"https://www.google.com/search?q={q}+best+practices+guide",
    }


def build_roadmap(analysis: MasterAnalysis, missing_skills: list[str]) -> dict:
    priority = [p.model_dump() for p in analysis.priority_skills]

    # Make sure genuinely missing skills always appear, even if the AI skipped them.
    known = {p["skill"].lower() for p in priority}
    for skill in missing_skills:
        if len(priority) >= 5:
            break
        if skill.lower() not in known:
            priority.append(
                {"skill": skill, "priority": "High", "reason": "Required for the target role"}
            )

    for item in priority:
        item["stars"] = STARS.get(item["priority"], 4)

    weekly = [w.model_dump() for w in analysis.weekly_plan]
    if not weekly:
        weekly = [
            {"week": w, "title": t, "hours": h, "difficulty": d, "tasks": tasks}
            for w, t, h, d, tasks in DEFAULT_WEEKS
        ]

    focus = priority[0]["skill"] if priority else "your target skills"
    links = resource_links(focus)
    resources = [
        {"type": "videos", "title": "Video Tutorials",
         "description": f"Curated video tutorials to learn {focus}.", "url": links["videos"]},
        {"type": "docs", "title": "Official Documentation",
         "description": f"Learn {focus} straight from the official docs.", "url": links["docs"]},
        {"type": "practice", "title": "Practice Platforms",
         "description": f"Hands-on exercises and projects for {focus}.", "url": links["practice"]},
        {"type": "articles", "title": "Articles & Blogs",
         "description": f"Best practices and guides for {focus}.", "url": links["articles"]},
    ]

    return {"priority_skills": priority, "weekly_plan": weekly, "resources": resources}

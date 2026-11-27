import json

from app.services.gemini_service import ask_gemini

DEFAULT_QUESTIONS = [
    {"question": "Tell me about yourself.", "category": "HR", "difficulty": "Easy",
     "hint": "Keep it professional, concise and relevant to the role."},
    {"question": "Why do you want this role?", "category": "HR", "difficulty": "Easy",
     "hint": "Connect your goals and skills to the role."},
    {"question": "Describe a project you are proud of and your contribution.", "category": "Technical",
     "difficulty": "Medium", "hint": "Explain the problem, your actions and the result."},
    {"question": "Tell me about a challenge you solved.", "category": "Behavioral",
     "difficulty": "Medium", "hint": "Use the STAR method."},
    {"question": "How do you keep learning new skills?", "category": "Behavioral",
     "difficulty": "Easy", "hint": "Give concrete recent examples."},
    {"question": "Where do you see yourself in five years?", "category": "HR",
     "difficulty": "Easy", "hint": "Show ambition aligned with the company."},
]

CRITERIA = ("communication", "confidence", "technical_accuracy", "structure")


def _score(value) -> int:
    try:
        return max(0, min(100, int(round(float(value)))))
    except (TypeError, ValueError):
        return 0


def evaluate_answer(question: str, answer: str, role: str, company: str) -> dict:
    answer = (answer or "").strip()

    if len(answer.split()) < 3:
        return {
            "communication": 0, "confidence": 0, "technical_accuracy": 0, "structure": 0,
            "overall": 0, "strengths": [],
            "improvements": ["Give a complete answer of at least a few sentences."],
            "feedback": "No meaningful answer was provided for this question.",
        }

    raw = ask_gemini(
        "interview_evaluation_prompt.txt",
        json.dumps(
            {"role": role, "company": company, "question": question, "answer": answer[:4000]}
        ),
    )
    raw = raw if isinstance(raw, dict) else {}

    result = {key: _score(raw.get(key)) for key in CRITERIA}
    result["overall"] = _score(raw.get("overall")) or round(
        sum(result.values()) / len(CRITERIA)
    )
    result["strengths"] = [str(s) for s in raw.get("strengths", []) if s][:3]
    result["improvements"] = [str(s) for s in raw.get("improvements", []) if s][:3]
    result["feedback"] = str(raw.get("feedback", "")).strip()
    return result

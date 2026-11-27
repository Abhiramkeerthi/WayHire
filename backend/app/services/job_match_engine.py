from app.services.skills import normalize_many


class JobMatchEngine:
    """Compares the candidate's skills with the skills the target role requires."""

    def calculate(self, candidate_skills, required_skills):
        candidate = normalize_many(candidate_skills)
        required = normalize_many(required_skills)

        # No requirements known -> the match is *unknown*, not a perfect 100%.
        if not required:
            return {
                "score": 0,
                "has_requirements": False,
                "matched_skills": [],
                "missing_skills": [],
            }

        matched = [label for key, label in required.items() if key in candidate]
        missing = [label for key, label in required.items() if key not in candidate]

        return {
            "score": round(len(matched) / len(required) * 100),
            "has_requirements": True,
            "matched_skills": sorted(matched, key=str.lower),
            "missing_skills": sorted(missing, key=str.lower),
        }

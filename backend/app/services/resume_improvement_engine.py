class ResumeImprovementEngine:

    def generate(self, ats, validation, job_match):
        improvements = []

        for issue in validation.get("warnings", []):
            improvements.append({"category": "Validation", "priority": "High", "issue": issue})

        for issue in ats.get("warnings", []):
            improvements.append({"category": "ATS", "priority": "Medium", "issue": issue})

        for skill in job_match.get("missing_skills", []):
            improvements.append(
                {"category": "Skill Gap", "priority": "High", "issue": f"Learn {skill}"}
            )

        return improvements

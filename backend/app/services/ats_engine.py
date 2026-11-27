class ATSEngine:
    """Deterministic ATS-style scoring of the parsed resume (each category 0-100)."""

    WEIGHTS = {"formatting": 0.20, "content": 0.25, "skills": 0.30, "projects": 0.25}

    def calculate(self, profile, validation):
        resume = profile.resume
        warnings = []

        # Formatting / parseability
        formatting = 100
        formatting -= 40 * len(validation.get("errors", []))
        formatting -= 20 * len(validation.get("warnings", []))
        formatting = max(formatting, 0)

        # Content sections
        content = 0
        if resume.get("experience"):
            content += 45
        else:
            warnings.append("No work experience or internships detected.")
        if resume.get("education"):
            content += 35
        else:
            warnings.append("Education section missing.")
        if resume.get("certifications"):
            content += 20

        # Skills (10+ skills = full marks)
        skills = min(100, len(resume.get("skills", [])) * 10)
        if not resume.get("skills"):
            warnings.append("No skills section detected.")
        elif len(resume["skills"]) < 5:
            warnings.append("Very few skills listed.")

        # Projects (3+ projects = full marks)
        projects = min(100, len(resume.get("projects", [])) * 35)
        if not resume.get("projects"):
            warnings.append("No projects detected.")

        breakdown = {
            "formatting": formatting,
            "content": content,
            "skills": skills,
            "projects": projects,
        }
        overall = round(sum(breakdown[k] * w for k, w in self.WEIGHTS.items()))

        return {"overall_score": overall, "breakdown": breakdown, "warnings": warnings}

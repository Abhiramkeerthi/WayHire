def run_rules(resume, ats):
    """Rule based signal: the deterministic ATS score plus profile-link warnings."""
    warnings = []
    penalties = []

    if not resume.get("github"):
        warnings.append("GitHub profile not found")
    if not resume.get("linkedin"):
        warnings.append("LinkedIn profile not found")

    for issue in ats.get("warnings", []):
        penalties.append(issue)

    return {
        "rule_score": ats["overall_score"],
        "warnings": warnings,
        "penalties": penalties,
    }

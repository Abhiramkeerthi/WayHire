from app.config.weights import ATS_WEIGHTS


def evidence_score(skill_verification: dict, analyzer_results) -> int | None:
    """Share of resume skills confirmed by public evidence; None if nothing was checkable."""
    if not any(r.accessible and r.platform == "github" for r in analyzer_results or []):
        return None
    if not skill_verification:
        return None
    verified = sum(1 for v in skill_verification.values() if v["verified"])
    return round(verified / len(skill_verification) * 100)


def calculate_score(rule_score: int, ai_score: int, evidence: int | None) -> int:
    """Weighted blend. Without evidence its weight is spread over the other two signals."""
    weights = dict(ATS_WEIGHTS)

    if evidence is None:
        extra = weights.pop("evidence")
        weights["rules"] += extra / 2
        weights["ai"] += extra / 2
        evidence = 0

    final = (
        rule_score * weights["rules"]
        + ai_score * weights["ai"]
        + evidence * weights.get("evidence", 0)
    )
    return round(max(0, min(final, 100)))

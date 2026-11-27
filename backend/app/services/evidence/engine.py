from collections import defaultdict

from app.schemas.analyzer_result import AnalyzerResult


class EvidenceEngine:
    """Collects verifiable evidence statements from accessible analyzers."""

    def build(self, analyzer_results: list[AnalyzerResult]) -> dict[str, list[str]]:
        evidence = defaultdict(list)

        for result in analyzer_results:
            if not result.accessible:
                continue
            for item in result.evidence:
                evidence[item].append(result.platform)

        return dict(evidence)

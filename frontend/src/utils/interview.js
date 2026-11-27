const KEYS = ["communication", "confidence", "technical_accuracy", "structure", "overall"];

/** Average the evaluated answers into one interview summary (null if none). */
export function summarizeInterview(answers) {
  const graded = (answers || []).filter((a) => a.evaluation);
  if (graded.length === 0) return null;

  const summary = { answers: graded };
  for (const key of KEYS) {
    const total = graded.reduce((sum, a) => sum + (a.evaluation[key] || 0), 0);
    summary[key] = Math.round(total / graded.length);
  }
  return summary;
}

export function readinessLabel(score) {
  if (score >= 80) return "Excellent Candidate";
  if (score >= 60) return "Promising Candidate";
  return "Needs Improvement";
}

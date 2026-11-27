import {
  CheckCircle2,
  XCircle,
} from "lucide-react";

import { useCareer } from "../context/careerStore";

import "../styles/ats.css";

function KeywordList({ title, items, kind, empty }) {

  const Icon = kind === "success" ? CheckCircle2 : XCircle;

  return (

    <div className="keyword-card">

      <h2>{title}</h2>

      <div className="keyword-list">

        {items.length === 0 && <p className="empty-note">{empty}</p>}

        {items.map((keyword) => (
          <div key={keyword} className={`keyword ${kind}`}>
            <Icon size={18} />
            <span>{keyword}</span>
          </div>
        ))}

      </div>

    </div>

  );

}

function KeywordSection() {

  const { analysis } = useCareer();

  const match = analysis.job_match;

  if (!match.has_requirements) {
    return (
      <div className="keyword-card">
        <h2>Keywords</h2>
        <p className="empty-note">
          We couldn't determine the required skills for this role, so
          keyword matching was skipped.
        </p>
      </div>
    );
  }

  return (

    <div className="keywords-grid">

      <KeywordList
        title="Matched Keywords"
        items={match.matched_skills}
        kind="success"
        empty="None of the required skills were found yet."
      />

      <KeywordList
        title="Missing Keywords"
        items={match.missing_skills}
        kind="danger"
        empty="Great - no required skills are missing."
      />

    </div>

  );

}

export default KeywordSection;

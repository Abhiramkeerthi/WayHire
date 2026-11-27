import {
  Lightbulb,
  ArrowRight,
} from "lucide-react";

import { Link } from "react-router-dom";

import { useCareer } from "../context/careerStore";

import "../styles/ats.css";

function Suggestions() {

  const { analysis } = useCareer();

  const suggestions = analysis.suggestions;

  return (

    <div className="suggestions-card" id="ai-recommendations">

      <h2>
        <Lightbulb size={28} />
        AI Recommendations
      </h2>

      <div className="suggestion-list">

        {suggestions.length === 0 && (
          <p className="empty-note">No recommendations - your resume looks solid.</p>
        )}

        {suggestions.map((item, index) => (
          <div
            className="suggestion"
            key={index}
          >
            <span className="bullet">✓</span>

            <p>{item}</p>
          </div>
        ))}

      </div>

      <Link
        to="/roadmap"
        className="roadmap-btn"
      >
        Generate Career Roadmap

        <ArrowRight size={18} />
      </Link>

    </div>

  );

}

export default Suggestions;

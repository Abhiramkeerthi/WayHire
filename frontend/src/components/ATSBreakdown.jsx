import { useCareer } from "../context/careerStore";

import "../styles/ats.css";

function ATSBreakdown() {

  const { analysis } = useCareer();

  return (

    <div className="breakdown-card">

      <h2>Resume Analysis Breakdown</h2>

      {analysis.scores.breakdown.map((item) => (

        <div
          className="breakdown-row"
          key={item.title}
        >

          <div className="breakdown-top">

            <span>{item.title}</span>

            <span>{item.score}%</span>

          </div>

          <div className="progress-track">

            <div
              className="progress-value"
              style={{
                width: `${item.score}%`,
              }}
            />

          </div>

        </div>

      ))}

    </div>

  );

}

export default ATSBreakdown;

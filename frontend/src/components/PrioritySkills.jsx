import "../styles/roadmap.css";

import { useCareer } from "../context/careerStore";

import {
  Flame,
  Star,
  ArrowUpRight,
} from "lucide-react";

function PrioritySkills() {

  const { analysis } = useCareer();

  const skills = analysis.roadmap.priority_skills;

  return (

    <div className="priority-card">

      <div className="section-heading">

        <Flame size={24} />

        <h2>Top Priority Skills</h2>

      </div>

      <p>

        These are the highest impact skills that can
        improve your profile for the selected opportunity.

      </p>

      <div className="priority-grid">

        {skills.length === 0 && (
          <p className="empty-note">
            No skill gaps found - you already cover the core requirements.
          </p>
        )}

        {

          skills.map((item,index)=>(

            <div
              key={index}
              className="priority-item"
            >

              <div>

                <h3>

                  {item.skill}

                </h3>

                <span>

                  {item.priority} Priority

                </span>

                {item.reason && <small className="priority-reason">{item.reason}</small>}

              </div>

              <div className="priority-right">

                <div className="stars">

                  {

                    [...Array(item.stars)].map((_,i)=>(

                      <Star
                        key={i}
                        size={16}
                        fill="currentColor"
                      />

                    ))

                  }

                </div>

                <ArrowUpRight size={20} />

              </div>

            </div>

          ))

        }

      </div>

    </div>

  );

}

export default PrioritySkills;
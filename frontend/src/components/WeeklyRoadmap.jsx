import { useCareer } from "../context/careerStore";

import "../styles/roadmap.css";

import {
  CalendarDays,
  Clock3,
  Gauge,
  CheckCircle2,
} from "lucide-react";

function WeeklyRoadmap() {

  const { analysis } = useCareer();

  const roadmap = analysis.roadmap.weekly_plan;

  return (

    <div className="roadmap-section">

      <div className="section-heading">

        <CalendarDays size={24}/>

        <h2>30-Day Learning Plan</h2>

      </div>

      <div className="week-grid">

        {

          roadmap.map((week,index)=>(

            <div
              key={index}
              className="week-card"
            >

              <span className="week-tag">

                {week.week}

              </span>

              <h3>

                {week.title}

              </h3>

              <div className="week-info">

                <div>

                  <Clock3 size={16}/>

                  {week.hours}

                </div>

                <div>

                  <Gauge size={16}/>

                  {week.difficulty}

                </div>

              </div>

              <div className="task-list">

                {

                  week.tasks.map((task,i)=>(

                    <div
                      key={i}
                      className="task-item"
                    >

                      <CheckCircle2 size={18}/>

                      <span>

                        {task}

                      </span>

                    </div>

                  ))

                }

              </div>

            </div>

          ))

        }

      </div>

    </div>

  );

}

export default WeeklyRoadmap;
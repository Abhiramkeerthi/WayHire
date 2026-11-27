import { useCareer } from "../context/careerStore";

import "../styles/roadmap.css";

import {
  PlayCircle,
  BookOpen,
  Monitor,
  Globe,
  ExternalLink,
} from "lucide-react";

function RecommendedResources() {

  const { analysis } = useCareer();

  const ICONS = {
    videos: <PlayCircle size={24} />,
    docs: <BookOpen size={24} />,
    practice: <Monitor size={24} />,
    articles: <Globe size={24} />,
  };

  const resources = analysis.roadmap.resources;

  return (

    <div className="resources-section">

      <div className="section-heading">

        <BookOpen size={26} />

        <h2>Recommended Resources</h2>

      </div>

      <p>

        Personalized to your top priority skill. These open
        searches in a new tab.

      </p>

      <div className="resources-grid">

        {

          resources.map((resource,index)=>(

            <div
              key={index}
              className="resource-card"
            >

              <div className="resource-icon">

                {ICONS[resource.type]}

              </div>

              <h3>

                {resource.title}

              </h3>

              <p>

                {resource.description}

              </p>

              <a
                className="resource-btn"
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
              >

                Explore

                <ExternalLink size={18} />

              </a>

            </div>

          ))

        }

      </div>

    </div>

  );

}

export default RecommendedResources;
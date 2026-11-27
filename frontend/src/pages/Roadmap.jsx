import Layout from "../components/Layout";
import ProgressTracker from "../components/ProgressTracker";

import RoadmapHero from "../components/RoadmapHero";
import PrioritySkills from "../components/PrioritySkills";
import WeeklyRoadmap from "../components/WeeklyRoadmap";
import RecommendedResources from "../components/RecommendedResources";

import { Link } from "react-router-dom";

import { useCareer } from "../context/careerStore";
import { ArrowRight, Sparkles } from "lucide-react";

import "../styles/roadmap.css";

function Roadmap() {

  const { analysis } = useCareer();

  const overall = analysis.scores.overall;

  const tips = analysis.recommendations
    .slice(0, 4)
    .map((item) => item.title)
    .filter(Boolean);

  return (

    <Layout>

      <ProgressTracker current={3} />

      <div className="roadmap-page">

        <RoadmapHero />

        <PrioritySkills />

        <WeeklyRoadmap />

        <RecommendedResources />

        <div className="coach-card">

          <div className="coach-title">

            <Sparkles size={24} />

            <h2>AI Career Coach</h2>

          </div>

          <p>

            Based on your resume and target opportunity,
            here are our top recommendations before you apply.

          </p>

          <ul>

            {(tips.length > 0
              ? tips
              : [
                  "Focus on strengthening your missing skills first.",
                  "Complete at least one strong portfolio project.",
                  "Practice mock interviews before applying.",
                ]
            ).map((tip) => (
              <li key={tip}>{tip}</li>
            ))}

          </ul>

          <div className="coach-footer">

            <span>

              Readiness Target

            </span>

            <h3>

              {overall >= 80
                ? `${overall}% - above the 80% bar`
                : `${overall}% → 80%+`}

            </h3>

          </div>

        </div>

        <div className="roadmap-bottom">

          <Link
            to="/interview"
            className="continue-interview"
          >

            Continue to AI Interview

            <ArrowRight size={18} />

          </Link>

        </div>

      </div>

    </Layout>

  );

}

export default Roadmap;
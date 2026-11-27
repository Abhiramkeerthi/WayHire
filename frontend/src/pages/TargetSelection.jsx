import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";

import Layout from "../components/Layout";
import ProgressTracker from "../components/ProgressTracker";

import { useCareer } from "../context/careerStore";

import "../styles/target.css";

import {
  Briefcase,
  Building2,
  FileText,
  ArrowRight
} from "lucide-react";

function TargetSelection() {

  const navigate = useNavigate();

  const { careerData, setCareerData } = useCareer();

  const [role, setRole] = useState(careerData.role);
  const [company, setCompany] = useState(careerData.company);
  const [jobDescription, setJobDescription] = useState(careerData.jobDescription);
  const [error, setError] = useState("");

  // No resume in memory (e.g. page was reloaded) -> start from the upload step.
  if (!careerData.resume) {
    return <Navigate to="/upload" replace />;
  }

  const handleContinue = () => {

    if (!role.trim()) {
      setError("Please enter your target role to continue.");
      return;
    }

    setCareerData({
      ...careerData,
      role: role.trim(),
      company: company.trim(),
      jobDescription
    });

    navigate("/loading");

  };

  return (

    <Layout>

      <ProgressTracker current={1}/>

      <div className="target-page">

        <h1>Personalize Your Analysis</h1>

        <p>

          Tell WayHire what you're preparing for so we can
          tailor every recommendation to your goals.

        </p>

        <div className="target-card">

          <div className="input-group">

            <label>

              <Briefcase size={18}/>

              Target Role *

            </label>

            <input

              type="text"

              value={role}

              onChange={(e)=>{ setRole(e.target.value); setError(""); }}

              placeholder="Software Engineer, SAP Consultant, HR Executive..."

            />

            {error && (
              <small role="alert" style={{ color: "var(--danger)" }}>
                {error}
              </small>
            )}

          </div>

          <div className="input-group">

            <label>

              <Building2 size={18}/>

              Target Company (Optional)

            </label>

            <input

              type="text"

              value={company}

              onChange={(e)=>setCompany(e.target.value)}

              placeholder="Google, SAP, Deloitte..."

            />

          </div>

          <div className="input-group">

            <label>

              <FileText size={18}/>

              Job Description (Optional)

            </label>

            <textarea

              rows="8"

              value={jobDescription}

              onChange={(e)=>setJobDescription(e.target.value)}

              placeholder="Paste the Job Description here..."

            />

          </div>

          <button

            type="button"

            onClick={handleContinue}

            className="analyze-btn"

          >

            Generate Career Analysis

            <ArrowRight size={18}/>

          </button>

        </div>

      </div>

    </Layout>

  );

}

export default TargetSelection;

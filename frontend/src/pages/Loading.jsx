import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import Layout from "../components/Layout";
import ProgressTracker from "../components/ProgressTracker";

import { analyzeResume } from "../api";
import { useCareer } from "../context/careerStore";

import "../styles/loading.css";

import {
  FileText,
  BadgeCheck,
  Route,
  Bot,
  ClipboardList,
  CheckCircle2,
  Loader2,
  Briefcase,
  Building2,
  Sparkles,
  AlertTriangle,
} from "lucide-react";

const STEPS = [
  { icon: <FileText size={22} />, title: "Reading Resume" },
  { icon: <BadgeCheck size={22} />, title: "Understanding Target Role" },
  { icon: <Route size={22} />, title: "Comparing Skills & Requirements" },
  { icon: <Bot size={22} />, title: "Generating Career Analysis" },
  { icon: <ClipboardList size={22} />, title: "Preparing Personalized Roadmap" },
];

function Loading() {

  const navigate = useNavigate();

  const { careerData, setAnalysis, setInterviewAnswers } = useCareer();

  const [current, setCurrent] = useState(0);
  const [messageIndex, setMessageIndex] = useState(0);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  const { resume, role, company, jobDescription } = careerData;

  const aiMessages = [
    "Extracting skills from your resume...",
    `Comparing your profile with ${role || "your selected role"} requirements...`,
    "Checking ATS compatibility...",
    "Identifying missing skills and keywords...",
    "Generating personalized career guidance...",
    "Preparing your learning roadmap...",
  ];

  // Run the real analysis. Aborted on unmount so StrictMode / back-navigation
  // never leaves a stale request that overwrites newer data.
  useEffect(() => {

    if (!resume || !role) return;

    const controller = new AbortController();

    analyzeResume({ file: resume, role, company, jobDescription }, controller.signal)
      .then((result) => {
        setAnalysis(result);
        setInterviewAnswers([]);
        setCurrent(STEPS.length);
        setTimeout(() => navigate("/ats-report", { replace: true }), 600);
      })
      .catch((err) => {
        if (err.name !== "AbortError") setError(err.message);
      });

    return () => controller.abort();

  }, [attempt, resume, role, company, jobDescription, navigate, setAnalysis, setInterviewAnswers]);

  // Purely cosmetic progress: creeps forward but never claims to be finished.
  useEffect(() => {

    if (error) return;

    const stepTimer = setInterval(() => {
      setCurrent((prev) => (prev < STEPS.length - 1 ? prev + 1 : prev));
    }, 3500);

    const messageTimer = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % aiMessages.length);
    }, 2500);

    return () => {
      clearInterval(stepTimer);
      clearInterval(messageTimer);
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error, attempt]);

  const retry = useCallback(() => {
    setError("");
    setCurrent(0);
    setAttempt((n) => n + 1);
  }, []);

  if (!resume || !role) {
    return <Navigate to="/upload" replace />;
  }

  return (

    <Layout>

      <ProgressTracker current={2} />

      <div className="loading-page">

        {error ? (
          <AlertTriangle size={70} style={{ color: "var(--danger)" }} />
        ) : (
          <Loader2 size={70} className="spinner" />
        )}

        <h1>{error ? "Analysis Failed" : "Generating Career Analysis"}</h1>

        {error ? (

          <div className="error-box" role="alert">

            <p>{error}</p>

            <div className="error-actions">

              <button type="button" className="retry-btn" onClick={retry}>
                Try Again
              </button>

              <Link to="/target" className="back-link">
                Edit Target
              </Link>

            </div>

          </div>

        ) : (

          <>

            <p>

              We're analyzing your resume against your selected
              opportunity and preparing personalized ATS insights,
              career guidance and a learning roadmap. This can take up
              to a minute.

            </p>

            <div className="analysis-preview">

              <div>
                <Briefcase size={18} />
                <span><strong>Role:</strong> {role}</span>
              </div>

              <div>
                <Building2 size={18} />
                <span><strong>Company:</strong> {company || "Industry Standards"}</span>
              </div>

              <div>
                <FileText size={18} />
                <span>
                  <strong>Reference:</strong>{" "}
                  {jobDescription.trim() !== "" ? "Job Description" : "Industry Standards"}
                </span>
              </div>

            </div>

            <div className="ai-thinking">
              <Sparkles size={18} />
              <span>{aiMessages[messageIndex]}</span>
            </div>

            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{ width: `${Math.min((current / STEPS.length) * 100, 100)}%` }}
              />
            </div>

            <div className="loading-list">
              {STEPS.map((step, index) => (
                <div
                  key={step.title}
                  className={`loading-item ${index < current ? "done" : ""}`}
                >
                  {index < current ? <CheckCircle2 size={22} /> : step.icon}
                  <span>{step.title}</span>
                </div>
              ))}
            </div>

          </>

        )}

      </div>

    </Layout>

  );

}

export default Loading;

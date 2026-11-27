import "../styles/finalreport.css";

import {
    Trophy,
    FileText,
    MessageSquare,
    BadgeCheck,
    Mic,
} from "lucide-react";

import { useCareer } from "../context/careerStore";
import { readinessLabel, summarizeInterview } from "../utils/interview";

function formatScore(value){

    return value === null || value === undefined ? "—" : `${value}%`;

}

function CareerSummary(){

    const { analysis, interviewAnswers } = useCareer();

    const interview = summarizeInterview(interviewAnswers);

    const resumeScore = analysis.scores.overall;

    // The interview only counts once the candidate actually took it.
    const finalScore = interview
        ? Math.round(resumeScore * 0.7 + interview.overall * 0.3)
        : resumeScore;

    return(

        <>

            <div className="report-hero">

                <div className="hero-icon">

                    <Trophy size={42}/>

                </div>

                <h1>

                    Career Readiness Report

                </h1>

                <p>

                    Here's your complete AI evaluation based on
                    your resume, ATS compatibility
                    {interview ? " and interview performance." : "."}

                </p>

            </div>

            <div className="overall-score">

                <div className="score-circle">

                    <span>

                        {finalScore}%

                    </span>

                </div>

                <h2>

                    {readinessLabel(finalScore)}

                </h2>

                <p>

                    {analysis.summary ||
                        "Continue improving the highlighted skills to maximize your chances."}

                </p>

                {!interview && (
                    <p className="report-note">
                        Complete the mock interview to include interview
                        performance in this score.
                    </p>
                )}

            </div>

            <div className="report-grid">

                <div className="report-card">

                    <FileText size={28}/>

                    <span>Resume Score</span>

                    <h3>{formatScore(analysis.scores.ats)}</h3>

                </div>

                <div className="report-card">

                    <BadgeCheck size={28}/>

                    <span>Job Match</span>

                    <h3>{formatScore(analysis.scores.job_match)}</h3>

                </div>

                <div className="report-card">

                    <MessageSquare size={28}/>

                    <span>Interview</span>

                    <h3>{formatScore(interview?.overall)}</h3>

                </div>

                <div className="report-card">

                    <Mic size={28}/>

                    <span>Communication</span>

                    <h3>{formatScore(interview?.communication)}</h3>

                </div>

            </div>

        </>

    );

}

export default CareerSummary;

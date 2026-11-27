import { useCareer } from "../context/careerStore";

import "../styles/finalreport.css";

import {
    Bot,
    Sparkles,
    Briefcase,
    GraduationCap,
    Rocket,
} from "lucide-react";

function CareerAdvice(){

    const { analysis } = useCareer();

    const advice = analysis.career_advice;

    const overall = analysis.scores.overall;

    const readiness =
        overall >= 80
            ? "You are ready to start applying. Keep practising interviews as you apply."
            : overall >= 60
                ? "You are almost ready. Address the highlighted improvements, then start applying."
                : "Work through your roadmap and strengthen your resume before applying widely.";

    return(

        <div className="career-advice">

            <div className="advice-header">

                <div className="advisor-avatar">

                    <Bot size={36}/>

                </div>

                <div>

                    <h2>

                        AI Career Coach

                    </h2>

                    <span>

                        Personalized Recommendation

                    </span>

                </div>

            </div>

            <div className="advice-message">

                <Sparkles size={22}/>

                <p>

                    {advice.text ||
                        "Strengthen your role-specific knowledge, improve practical experience and keep practising interviews."}

                </p>

            </div>

            <div className="advice-grid">

                <div className="advice-box">

                    <Briefcase size={22}/>

                    <h3>

                        Recommended Roles

                    </h3>

                    <p>

                        {advice.recommended_roles.length > 0
                            ? advice.recommended_roles.join(" • ")
                            : "Entry-Level • Associate • Graduate Programs"}

                    </p>

                </div>

                <div className="advice-box">

                    <GraduationCap size={22}/>

                    <h3>

                        Next Learning Goal

                    </h3>

                    <p>

                        {advice.next_goal ||
                            "Focus on strengthening your missing skills through practical projects."}

                    </p>

                </div>

                <div className="advice-box">

                    <Rocket size={22}/>

                    <h3>

                        Application Readiness

                    </h3>

                    <p>

                        {readiness}

                    </p>

                </div>

            </div>

        </div>

    );

}

export default CareerAdvice;
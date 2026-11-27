import { useCareer } from "../context/careerStore";
import { summarizeInterview } from "../utils/interview";

import "../styles/finalreport.css";

import {
    CheckCircle2,
    AlertTriangle,
    TrendingUp,
    Target,
} from "lucide-react";

function StrengthWeakness(){

    const { analysis, interviewAnswers } = useCareer();

    const interview = summarizeInterview(interviewAnswers);

    const strengths=[
        ...analysis.ats.strengths,
        ...(interview ? interview.answers.flatMap((a)=>a.evaluation.strengths).slice(0,2) : []),
    ];

    const improvements=[
        ...analysis.ats.weaknesses,
        ...(interview ? interview.answers.flatMap((a)=>a.evaluation.improvements).slice(0,2) : []),
    ];

    return(

        <div className="analysis-section">

            <div className="strength-card">

                <div className="analysis-title">

                    <TrendingUp size={24}/>

                    <h2>

                        Key Strengths

                    </h2>

                </div>

                {

                    strengths.length === 0 && (
                        <p className="empty-note">No strengths identified yet.</p>
                    )

                }

                {

                    strengths.map((item,index)=>(

                        <div
                            key={index}
                            className="analysis-item success-item"
                        >

                            <CheckCircle2 size={18}/>

                            <span>

                                {item}

                            </span>

                        </div>

                    ))

                }

            </div>

            <div className="weakness-card">

                <div className="analysis-title">

                    <Target size={24}/>

                    <h2>

                        Areas to Improve

                    </h2>

                </div>

                {

                    improvements.length === 0 && (
                        <p className="empty-note">Nothing major to improve - great work.</p>
                    )

                }

                {

                    improvements.map((item,index)=>(

                        <div
                            key={index}
                            className="analysis-item warning-item"
                        >

                            <AlertTriangle size={18}/>

                            <span>

                                {item}

                            </span>

                        </div>

                    ))

                }

            </div>

        </div>

    );

}

export default StrengthWeakness;
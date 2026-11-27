import { useState } from "react";
import { useNavigate } from "react-router-dom";

import "../styles/finalreport.css";

import {
    Download,
    RotateCcw,
    Share2,
    Save,
    Loader2,
} from "lucide-react";

import { downloadReportPdf } from "../api";
import { useCareer } from "../context/careerStore";
import { summarizeInterview } from "../utils/interview";

function saveBlob(blob, filename){

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

}

function ReportActions(){

    const navigate = useNavigate();

    const { analysis, interviewAnswers, resetAll } = useCareer();

    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");

    const interview = summarizeInterview(interviewAnswers);

    const download = async () => {

        setBusy(true);
        setMessage("");

        try {

            const blob = await downloadReportPdf(analysis, interview);

            saveBlob(blob, "wayhire-career-report.pdf");

        } catch (error) {

            setMessage(error.message);

        } finally {

            setBusy(false);

        }

    };

    const save = () => {

        const data = JSON.stringify({ report: analysis, interview }, null, 2);

        saveBlob(new Blob([data], { type: "application/json" }), "wayhire-report.json");

        setMessage("Report saved as JSON.");

    };

    const share = async () => {

        const text =
            `My WayHire career readiness score for ${analysis.target.role}: ` +
            `${analysis.scores.overall}%.`;

        try {

            if (navigator.share) {

                await navigator.share({ title: "WayHire Career Report", text });

            } else {

                await navigator.clipboard.writeText(text);

                setMessage("Summary copied to clipboard.");

            }

        } catch (error) {

            if (error.name !== "AbortError") {
                setMessage("Sharing isn't available in this browser.");
            }

        }

    };

    const newAnalysis = () => {

        resetAll();

        navigate("/upload");

    };

    return(

        <div className="actions-section">

            <h2>

                Next Steps

            </h2>

            <p>

                Save your report, download it for future reference
                or start a new personalized career analysis.

            </p>

            <div className="actions-grid">

                <button
                    type="button"
                    className="primary-action"
                    onClick={download}
                    disabled={busy}
                >

                    {busy ? <Loader2 size={20} className="spinner"/> : <Download size={20}/>}

                    {busy ? "Preparing PDF..." : "Download Report"}

                </button>

                <button type="button" className="secondary-action" onClick={newAnalysis}>

                    <RotateCcw size={20}/>

                    New Analysis

                </button>

                <button type="button" className="secondary-action" onClick={share}>

                    <Share2 size={20}/>

                    Share Report

                </button>

                <button type="button" className="secondary-action" onClick={save}>

                    <Save size={20}/>

                    Save Report

                </button>

            </div>

            {message && <p className="action-message" role="status">{message}</p>}

        </div>

    );

}

export default ReportActions;

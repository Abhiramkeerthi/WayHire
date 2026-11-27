import { useCallback, useEffect, useRef, useState } from "react";

import "../styles/interview.css";

import {
  Bot,
  PlayCircle,
  Volume2,
  Mic,
  MicOff,
  Loader2,
  Send,
  SkipForward,
  ArrowRight,
  Lightbulb,
} from "lucide-react";

import { evaluateAnswer } from "../api";
import { useCareer } from "../context/careerStore";

const SpeechRecognitionApi =
  typeof window !== "undefined"
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : undefined;

const CRITERIA = [
  ["communication", "Communication"],
  ["confidence", "Confidence"],
  ["technical_accuracy", "Technical Accuracy"],
  ["structure", "Structure"],
];

function speak(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}

function InterviewSession() {

  const { analysis, careerData, interviewAnswers, setInterviewAnswers } = useCareer();

  const questions = analysis.interview_questions;
  const firstName = (analysis.candidate.identity.name || "").split(" ")[0];

  // intro | answering | evaluating | feedback | done
  const [state, setState] = useState(interviewAnswers.length > 0 ? "done" : "intro");
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [listening, setListening] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState("");

  const recognitionRef = useRef(null);
  const baseTextRef = useRef("");

  const question = questions[index];

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setListening(false);
  }, []);

  // Never leave the microphone or speech synthesis running after leaving the page.
  useEffect(() => () => {
    recognitionRef.current?.abort();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }, []);

  const startListening = () => {

    if (!SpeechRecognitionApi) return;

    const recognition = new SpeechRecognitionApi();
    recognition.lang = "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;

    baseTextRef.current = answer ? answer.trim() + " " : "";

    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setAnswer(baseTextRef.current + transcript);
    };

    recognition.onerror = (event) => {
      if (event.error === "not-allowed") {
        setError("Microphone access was blocked. You can type your answer instead.");
      }
      setListening(false);
    };

    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
    setError("");
    setListening(true);
    recognition.start();
  };

  const showQuestion = (i) => {
    setIndex(i);
    setAnswer("");
    setShowHint(false);
    setFeedback(null);
    setError("");
    setState("answering");
    speak(questions[i].question);
  };

  const begin = () => {
    setInterviewAnswers([]);
    showQuestion(0);
  };

  const submit = async () => {

    stopListening();

    if (answer.trim().split(/\s+/).filter(Boolean).length < 3) {
      setError("Please give a fuller answer (at least a few words).");
      return;
    }

    setError("");
    setState("evaluating");

    try {
      const evaluation = await evaluateAnswer({
        question: question.question,
        answer,
        role: careerData.role,
        company: careerData.company,
      });

      setFeedback(evaluation);
      setInterviewAnswers((previous) => [
        ...previous,
        { question: question.question, answer, evaluation },
      ]);
      setState("feedback");

    } catch (err) {
      setError(err.message);
      setState("answering");
    }
  };

  const next = () => {
    if (index + 1 < questions.length) {
      showQuestion(index + 1);
    } else {
      setState("done");
    }
  };

  const skip = () => {
    stopListening();
    next();
  };

  const averageOverall = interviewAnswers.length
    ? Math.round(
        interviewAnswers.reduce((sum, a) => sum + a.evaluation.overall, 0) /
          interviewAnswers.length
      )
    : null;

  return (

    <div className="session-card">

      <div className="session-header">

        <div className="session-avatar">
          <Bot size={40} />
        </div>

        <div>
          <h2>Sarah Williams</h2>
          <span>Senior Talent Acquisition Partner</span>
        </div>

      </div>

      {state === "intro" && (
        <>
          <div className="session-box">
            <p>
              Hello{firstName ? ` ${firstName}` : ""}. Welcome to today's interview.
              I'll ask you {questions.length} questions based on your resume,
              target role and company. Answer naturally just like a real
              interview - you can speak or type.
            </p>
          </div>

          <button type="button" className="session-btn" onClick={begin}>
            <PlayCircle size={20} />
            Begin Interview
          </button>
        </>
      )}

      {(state === "answering" || state === "evaluating" || state === "feedback") && (
        <>
          <div className="status">
            <Volume2 size={22} />
            Question {index + 1} of {questions.length}
          </div>

          <div className="question-box">{question.question}</div>

          <div className="question-actions">

            <button
              type="button"
              className="ghost-btn"
              onClick={() => speak(question.question)}
            >
              <Volume2 size={16} /> Replay question
            </button>

            {question.hint && (
              <button
                type="button"
                className="ghost-btn"
                onClick={() => setShowHint((v) => !v)}
              >
                <Lightbulb size={16} /> {showHint ? "Hide hint" : "Show hint"}
              </button>
            )}

          </div>

          {showHint && question.hint && <div className="hint-box">{question.hint}</div>}
        </>
      )}

      {state === "answering" && (
        <>
          {listening && (
            <div className="voice-wave">
              <div></div><div></div><div></div><div></div><div></div>
            </div>
          )}

          <textarea
            className="answer-box"
            rows={6}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Speak with the microphone or type your answer here..."
          />

          {error && <p className="inline-error" role="alert">{error}</p>}

          <div className="answer-actions">

            {SpeechRecognitionApi ? (
              <button
                type="button"
                className="ghost-btn"
                onClick={listening ? stopListening : startListening}
              >
                {listening ? <MicOff size={18} /> : <Mic size={18} />}
                {listening ? "Stop Recording" : "Start Speaking"}
              </button>
            ) : (
              <span className="speech-note">
                Voice input isn't supported in this browser - please type your answer.
              </span>
            )}

            <button type="button" className="ghost-btn" onClick={skip}>
              <SkipForward size={16} /> Skip
            </button>

          </div>

          <button type="button" className="session-btn" onClick={submit}>
            <Send size={18} />
            Submit Answer
          </button>
        </>
      )}

      {state === "evaluating" && (
        <div className="thinking-box">
          <Loader2 size={22} className="spinner" /> AI is evaluating your answer...
        </div>
      )}

      {state === "feedback" && feedback && (
        <>
          <div className="feedback-card">

            <h3>Your score: {feedback.overall}%</h3>

            <div className="feedback-grid">
              {CRITERIA.map(([key, label]) => (
                <div key={key}>
                  <span>{label}</span>
                  <strong>{feedback[key]}%</strong>
                </div>
              ))}
            </div>

            {feedback.feedback && <p>{feedback.feedback}</p>}

            {feedback.strengths.length > 0 && (
              <ul className="feedback-list good">
                {feedback.strengths.map((s) => <li key={s}>{s}</li>)}
              </ul>
            )}

            {feedback.improvements.length > 0 && (
              <ul className="feedback-list improve">
                {feedback.improvements.map((s) => <li key={s}>{s}</li>)}
              </ul>
            )}

          </div>

          <button type="button" className="session-btn" onClick={next}>
            {index + 1 < questions.length ? "Next Question" : "Finish Interview"}
            <ArrowRight size={18} />
          </button>
        </>
      )}

      {state === "done" && (
        <>
          <div className="session-box">
            {interviewAnswers.length > 0 ? (
              <p>
                Interview complete. You answered {interviewAnswers.length} of{" "}
                {questions.length} questions with an average score of{" "}
                <strong>{averageOverall}%</strong>. Your results will be included
                in your final report.
              </p>
            ) : (
              <p>
                No answers were evaluated. You can retake the interview or
                continue to your final report.
              </p>
            )}
          </div>

          <button type="button" className="session-btn" onClick={begin}>
            <PlayCircle size={20} />
            {interviewAnswers.length > 0 ? "Retake Interview" : "Start Again"}
          </button>
        </>
      )}

    </div>

  );

}

export default InterviewSession;

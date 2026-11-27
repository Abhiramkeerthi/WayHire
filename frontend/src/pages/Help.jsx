import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  CheckCircle2,
  ChevronDown,
  FileUp,
  LifeBuoy,
  Mail,
  MessageSquare,
  Search,
  Send,
  Target,
  Wand2,
} from "lucide-react";

import Layout from "../components/Layout";
import { sendSupportMessage } from "../api";
import { useAuth } from "../context/authStore";

import "../styles/help.css";

const STEPS = [
  { icon: FileUp, title: "1. Upload", text: "Add your resume as a PDF (up to 5 MB)." },
  { icon: Target, title: "2. Set your target", text: "Tell us the role, company and paste a job description if you have one." },
  { icon: Wand2, title: "3. Get your analysis", text: "See your ATS score, missing keywords, a learning roadmap and mock interview questions." },
];

const FAQS = [
  {
    q: "How does WayHire analyse my resume?",
    a: "We read the text of your PDF, run rule-based checks (contact details, sections, skills, projects), look at any GitHub or portfolio links in it as evidence, and ask an AI model to write the personalised feedback. The ATS score combines all of these.",
  },
  {
    q: "Which files can I upload?",
    a: "PDF files up to 5 MB. The PDF must contain real text. Scanned images of a resume cannot be read, so export it as a PDF from Word or Google Docs instead.",
  },
  {
    q: "Is my resume stored?",
    a: "Your resume is processed in memory and is not saved on our server. The text is sent to the AI provider to generate feedback. Your results are kept in your browser tab only and disappear when you close it.",
  },
  {
    q: "Why is my ATS score low?",
    a: "The usual causes are a missing email or phone number, no projects, very few skills, or keywords from the job description that your resume does not mention. The report lists exactly what to fix; add the missing keywords where they are truthful and re-upload.",
  },
  {
    q: "Do I need an account?",
    a: "No. You can run a full analysis without signing in. An account just lets you sign in and links any support messages you send to you.",
  },
  {
    q: "How does the AI interview work?",
    a: "You get questions for your target role. Type your answer, or use the microphone button if your browser supports speech input (Chrome and Edge do). The AI scores your answer and suggests improvements.",
  },
  {
    q: "How do I download my report?",
    a: "Finish the interview step and open the Final Report page, then choose Download PDF.",
  },
  {
    q: "It says it cannot reach the backend, or the AI is not configured.",
    a: "Make sure the backend is running (uvicorn on port 8000) and that backend/.env contains your GEMINI_API_KEY, then restart the backend. Opening http://localhost:8000/health should show ai_configured: true.",
  },
];

const TOPICS = [
  ["question", "Question"],
  ["bug", "Something is broken"],
  ["feedback", "Feedback"],
  ["account", "Account"],
  ["other", "Other"],
];

function Help() {
  const { user, token } = useAuth();
  const location = useLocation();

  const [search, setSearch] = useState("");
  const [name, setName] = useState(null);
  const [email, setEmail] = useState(null);
  const [topic, setTopic] = useState("question");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState({ state: "idle", text: "" });

  // Scroll to #how-it-works / #contact when arriving from another page.
  useEffect(() => {
    if (!location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [location.hash]);

  const needle = search.trim().toLowerCase();
  const visibleFaqs = FAQS.filter(
    (item) => !needle || `${item.q} ${item.a}`.toLowerCase().includes(needle)
  );

  const submit = async (event) => {
    event.preventDefault();
    const finalName = (name ?? user?.name ?? "").trim();
    const finalEmail = (email ?? user?.email ?? "").trim();

    if (finalName.length < 2) return setStatus({ state: "error", text: "Please enter your name." });
    if (!/^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$/.test(finalEmail)) {
      return setStatus({ state: "error", text: "Please enter a valid email address." });
    }
    if (message.trim().length < 10) {
      return setStatus({ state: "error", text: "Please write at least a short sentence." });
    }

    setStatus({ state: "sending", text: "" });
    try {
      const result = await sendSupportMessage(
        { name: finalName, email: finalEmail, topic, message },
        token
      );
      setStatus({
        state: "sent",
        text: `Thanks! Your message was received (ticket #${result.ticket}).`,
      });
      setMessage("");
    } catch (error) {
      setStatus({ state: "error", text: error.message });
    }
  };

  return (
    <Layout>
      <div className="help-page">
        <header className="help-hero">
          <LifeBuoy size={44} />
          <h1>Help &amp; Support</h1>
          <p>Find quick answers, learn how WayHire works, or send us a message.</p>

          <div className="help-search">
            <Search size={18} />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search help, e.g. “PDF”, “score”, “interview”"
              aria-label="Search help articles"
            />
          </div>
        </header>

        <section id="how-it-works" className="help-section">
          <h2>How it works</h2>
          <div className="steps-grid">
            {STEPS.map(({ icon: Icon, title, text }) => (
              <div className="step-card" key={title}>
                <Icon size={30} />
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
          <Link to="/upload" className="help-cta">
            Start an analysis
          </Link>
        </section>

        <section id="faq" className="help-section">
          <h2>Frequently asked questions</h2>

          {visibleFaqs.length === 0 ? (
            <p className="empty-note">
              No answers match “{search}”. Try another word, or send us a message below.
            </p>
          ) : (
            <div className="faq-list">
              {visibleFaqs.map((item) => (
                <details className="faq-item" key={item.q}>
                  <summary>
                    <span>{item.q}</span>
                    <ChevronDown size={20} />
                  </summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          )}
        </section>

        <section id="contact" className="help-section contact-card">
          <div className="contact-intro">
            <MessageSquare size={30} />
            <h2>Still need help?</h2>
            <p>Send us a message and we will get back to you by email.</p>
            <span className="contact-mail">
              <Mail size={16} /> Replies go to the address you enter
            </span>
          </div>

          <form onSubmit={submit} noValidate className="contact-form">
            <div className="form-row">
              <label className="field">
                <span>Name</span>
                <input
                  type="text"
                  value={name ?? user?.name ?? ""}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                />
              </label>
              <label className="field">
                <span>Email</span>
                <input
                  type="email"
                  value={email ?? user?.email ?? ""}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </label>
            </div>

            <label className="field">
              <span>Topic</span>
              <select value={topic} onChange={(e) => setTopic(e.target.value)}>
                {TOPICS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Message</span>
              <textarea
                rows="5"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us what happened or what you need help with..."
                maxLength={4000}
              />
            </label>

            {status.state === "error" && (
              <p className="form-error" role="alert">
                {status.text}
              </p>
            )}
            {status.state === "sent" && (
              <p className="form-success" role="status">
                <CheckCircle2 size={18} /> {status.text}
              </p>
            )}

            <button type="submit" className="auth-submit" disabled={status.state === "sending"}>
              <Send size={18} />
              {status.state === "sending" ? "Sending..." : "Send Message"}
            </button>
          </form>
        </section>
      </div>
    </Layout>
  );
}

export default Help;

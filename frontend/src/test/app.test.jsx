import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

import App from "../App";
import { AuthProvider } from "../context/AuthContext";
import { CareerProvider } from "../context/CareerContext";
import { ThemeProvider } from "../context/ThemeContext";
import sample from "./sampleAnalysis.json";

function seed(extra = {}) {
  sessionStorage.setItem(
    "wayhire-session-v1",
    JSON.stringify({
      target: { role: "Backend Developer", company: "Acme", jobDescription: "" },
      analysis: sample,
      interviewAnswers: [],
      ...extra,
    })
  );
}

function renderAt(path) {
  window.history.pushState({}, "", path);
  return render(
    <ThemeProvider>
      <AuthProvider>
        <CareerProvider>
          <App />
        </CareerProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("routing guards", () => {
  it("sends visitors without an analysis back to upload", () => {
    renderAt("/ats-report");
    expect(screen.getByText("Upload Your Resume")).toBeInTheDocument();
  });

  it("target page without a resume redirects to upload", () => {
    renderAt("/target");
    expect(screen.getByText("Upload Your Resume")).toBeInTheDocument();
  });

  it("unknown routes go home", () => {
    renderAt("/nope");
    expect(screen.getByText(/Way Higher/)).toBeInTheDocument();
  });
});

describe("pages render real analysis data", () => {
  it("ATS report shows matched / missing keywords and suggestions", () => {
    seed();
    renderAt("/ats-report");
    expect(screen.getByText("Matched Keywords")).toBeInTheDocument();
    expect(screen.getAllByText("Docker").length).toBeGreaterThan(0);
    expect(screen.getByText("Python")).toBeInTheDocument();
    expect(screen.getByText(/Learn Docker/)).toBeInTheDocument();
    expect(screen.getByText("Backend Developer")).toBeInTheDocument();
  });

  it("roadmap shows priority skills and a 4-week plan", () => {
    seed();
    renderAt("/roadmap");
    expect(screen.getByText("Top Priority Skills")).toBeInTheDocument();
    expect(screen.getByText("Week 4")).toBeInTheDocument();
    const link = screen.getAllByText("Explore")[0].closest("a");
    expect(link.href).toContain("Docker");
  });

  it("final report without an interview shows dashes, not fake numbers", () => {
    seed();
    renderAt("/final-report");
    expect(screen.getByText("Career Readiness Report")).toBeInTheDocument();
    expect(screen.getAllByText("—").length).toBe(2);
  });

  it("final report includes interview scores once answered", () => {
    seed({
      interviewAnswers: [
        {
          question: "Q",
          answer: "A long enough answer",
          evaluation: { communication: 90, confidence: 80, technical_accuracy: 70, structure: 60, overall: 75, strengths: ["Clear"], improvements: ["Numbers"] },
        },
      ],
    });
    renderAt("/final-report");
    expect(screen.getByText("90%")).toBeInTheDocument();
    expect(screen.getByText("Clear")).toBeInTheDocument();
  });
});

describe("interview flow", () => {
  it("asks AI generated questions, evaluates a typed answer and shows feedback", async () => {
    seed();
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({
        communication: 80, confidence: 70, technical_accuracy: 75, structure: 72, overall: 74,
        strengths: ["Clear"], improvements: ["More numbers"], feedback: "Solid answer.",
      }),
    });

    renderAt("/interview");
    fireEvent.click(screen.getByText("Begin Interview"));
    expect(screen.getByText("Tell me about yourself.")).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/type your answer/i), {
      target: { value: "I am a final year student who builds web apps." },
    });
    fireEvent.click(screen.getByText("Submit Answer"));

    await waitFor(() => expect(screen.getByText("Your score: 74%")).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/interview\/evaluate$/);

    fireEvent.click(screen.getByText("Next Question"));
    expect(screen.getByText("Explain REST.")).toBeInTheDocument();
  });

  it("rejects an empty answer without calling the API", () => {
    seed();
    const fetchMock = vi.spyOn(globalThis, "fetch");
    renderAt("/interview");
    fireEvent.click(screen.getByText("Begin Interview"));
    fireEvent.click(screen.getByText("Submit Answer"));
    expect(screen.getByRole("alert")).toHaveTextContent(/fuller answer/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("upload -> target -> loading flow", () => {
  it("uploads, validates the role, calls the API and lands on the ATS report", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => sample,
    });

    const { container } = renderAt("/upload");

    const file = new File(["%PDF-1.4 test"], "resume.pdf", { type: "application/pdf" });
    fireEvent.change(container.querySelector('input[type="file"]'), { target: { files: [file] } });
    fireEvent.click(screen.getByText("Continue"));

    // role is required
    fireEvent.click(screen.getByText("Generate Career Analysis"));
    expect(screen.getByRole("alert")).toHaveTextContent(/target role/i);
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.change(screen.getByPlaceholderText(/Software Engineer/), { target: { value: "Backend Developer" } });
    fireEvent.click(screen.getByText("Generate Career Analysis"));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce(), { timeout: 3000 });
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/analyze$/);
    expect(options.body.get("target_role")).toBe("Backend Developer");
    expect(options.body.get("file").name).toBe("resume.pdf");

    await waitFor(() => expect(screen.getByText("Resume Match Report")).toBeInTheDocument(), { timeout: 4000 });
  });

  it("shows the backend error with a retry button", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => ({ detail: "GEMINI_API_KEY is not set." }),
    });

    const { container } = renderAt("/upload");
    const file = new File(["%PDF-1.4 test"], "resume.pdf", { type: "application/pdf" });
    fireEvent.change(container.querySelector('input[type="file"]'), { target: { files: [file] } });
    fireEvent.click(screen.getByText("Continue"));
    fireEvent.change(screen.getByPlaceholderText(/Software Engineer/), { target: { value: "Dev" } });
    fireEvent.click(screen.getByText("Generate Career Analysis"));

    await waitFor(() => expect(screen.getByText("Analysis Failed")).toBeInTheDocument());
    expect(screen.getByText("GEMINI_API_KEY is not set.")).toBeInTheDocument();
    expect(screen.getByText("Try Again")).toBeInTheDocument();
  });
});

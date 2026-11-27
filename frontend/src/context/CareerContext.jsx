import { useCallback, useEffect, useMemo, useState } from "react";

import { CareerContext } from "./careerStore";

const STORAGE_KEY = "wayhire-session-v1";

const EMPTY_TARGET = { role: "", company: "", jobDescription: "" };

function loadSaved() {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

export function CareerProvider({ children }) {
  const [saved] = useState(loadSaved);

  // The PDF File object can't be serialised, so it only lives in memory.
  const [careerData, setCareerData] = useState({
    resume: null,
    ...EMPTY_TARGET,
    ...(saved.target || {}),
  });
  const [analysis, setAnalysis] = useState(saved.analysis || null);
  const [interviewAnswers, setInterviewAnswers] = useState(saved.interviewAnswers || []);

  useEffect(() => {
    const { role, company, jobDescription } = careerData;
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          target: { role, company, jobDescription },
          analysis,
          interviewAnswers,
        })
      );
    } catch {
      /* storage full or unavailable - the app still works in memory */
    }
  }, [careerData, analysis, interviewAnswers]);

  const resetAll = useCallback(() => {
    setCareerData({ resume: null, ...EMPTY_TARGET });
    setAnalysis(null);
    setInterviewAnswers([]);
    sessionStorage.removeItem(STORAGE_KEY);
  }, []);

  const value = useMemo(
    () => ({
      careerData,
      setCareerData,
      analysis,
      setAnalysis,
      interviewAnswers,
      setInterviewAnswers,
      resetAll,
    }),
    [careerData, analysis, interviewAnswers, resetAll]
  );

  return <CareerContext.Provider value={value}>{children}</CareerContext.Provider>;
}

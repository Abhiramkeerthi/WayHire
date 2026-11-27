const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");

async function readError(response) {
  try {
    const body = await response.json();
    if (typeof body.detail === "string") return body.detail;
    if (Array.isArray(body.detail)) {
      return body.detail.map((d) => d.msg).join(", ");
    }
  } catch {
    /* response was not JSON */
  }
  return `Request failed (${response.status}).`;
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, options);
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error(
      `Cannot reach the WayHire backend at ${API_URL}. Make sure it is running.`,
      { cause: error }
    );
  }
  if (!response.ok) throw new Error(await readError(response));
  return response;
}

export async function analyzeResume({ file, role, company, jobDescription }, signal) {
  const form = new FormData();
  form.append("file", file);
  form.append("target_role", role);
  form.append("company", company || "");
  form.append("job_description", jobDescription || "");

  const response = await request("/api/analyze", { method: "POST", body: form, signal });
  return response.json();
}

export async function evaluateAnswer({ question, answer, role, company }) {
  const response = await request("/api/interview/evaluate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, answer, role, company }),
  });
  return response.json();
}

export async function downloadReportPdf(report, interview) {
  const response = await request("/api/report/pdf", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ report, interview }),
  });
  return response.blob();
}

function jsonOptions(method, body, token) {
  return {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  };
}

export async function registerUser(name, email, password) {
  const response = await request("/api/auth/register", jsonOptions("POST", { name, email, password }));
  return response.json();
}

export async function loginUser(email, password) {
  const response = await request("/api/auth/login", jsonOptions("POST", { email, password }));
  return response.json();
}

export async function fetchMe(token) {
  const response = await request("/api/auth/me", { headers: { Authorization: `Bearer ${token}` } });
  return response.json();
}

export async function sendSupportMessage({ name, email, topic, message }, token) {
  const response = await request(
    "/api/support",
    jsonOptions("POST", { name, email, topic, message }, token)
  );
  return response.json();
}

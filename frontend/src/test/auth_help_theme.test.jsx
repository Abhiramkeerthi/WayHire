import { render, screen, waitFor, fireEvent, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import App from "../App";
import { AuthProvider } from "../context/AuthContext";
import { CareerProvider } from "../context/CareerContext";
import { ThemeProvider } from "../context/ThemeContext";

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

function mockFetch(routes) {
  const fn = vi.fn(async (url, options = {}) => {
    const path = new URL(url).pathname;
    const handler = routes[`${options.method || "GET"} ${path}`];
    if (!handler) throw new Error(`unexpected request ${options.method || "GET"} ${path}`);
    const { status = 200, body = {} } = handler(options);
    return { ok: status < 400, status, json: async () => body };
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

beforeEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
  delete document.documentElement.dataset.theme;
});

describe("theme", () => {
  it("toggles between light and dark and remembers the choice", async () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: false });
    renderAt("/");
    expect(document.documentElement.dataset.theme).toBe("light");

    await userEvent.click(screen.getByRole("button", { name: /switch to dark mode/i }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("wayhire-theme")).toBe("dark");

    await userEvent.click(screen.getByRole("button", { name: /switch to light mode/i }));
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("starts in dark mode when it was saved", () => {
    localStorage.setItem("wayhire-theme", "dark");
    renderAt("/");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });
});

describe("login", () => {
  it("Sign In in the navbar opens the login page", async () => {
    renderAt("/");
    await userEvent.click(screen.getByRole("link", { name: /sign in/i }));
    expect(screen.getByText("Welcome back")).toBeInTheDocument();
  });

  it("signs in, shows the user, and signs out again", async () => {
    mockFetch({
      "POST /api/auth/login": () => ({
        body: { token: "tok", user: { id: 1, name: "Jane Doe", email: "jane@example.com" } },
      }),
      "GET /api/auth/me": () => ({ body: { user: { id: 1, name: "Jane Doe", email: "jane@example.com" } } }),
    });
    renderAt("/login");

    await userEvent.type(screen.getByPlaceholderText("you@example.com"), "jane@example.com");
    await userEvent.type(screen.getByPlaceholderText("Your password"), "correct-horse");
    await userEvent.click(screen.getByRole("button", { name: "Sign In", hidden: false, exact: true }));

    await waitFor(() => expect(screen.getByText("Upload Your Resume")).toBeInTheDocument());
    expect(screen.getByText("Jane")).toBeInTheDocument();
    expect(localStorage.getItem("wayhire-auth-v1")).toBe("tok");

    await userEvent.click(screen.getByRole("button", { name: /sign out/i }));
    await waitFor(() => expect(screen.getByRole("link", { name: /sign in/i })).toBeInTheDocument());
    expect(localStorage.getItem("wayhire-auth-v1")).toBeNull();
  });

  it("shows the server's error for a wrong password", async () => {
    mockFetch({
      "POST /api/auth/login": () => ({ status: 401, body: { detail: "Incorrect email or password." } }),
    });
    renderAt("/login");
    await userEvent.type(screen.getByPlaceholderText("you@example.com"), "jane@example.com");
    await userEvent.type(screen.getByPlaceholderText("Your password"), "wrong-pass");
    await userEvent.click(screen.getByRole("button", { name: "Sign In", exact: true }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Incorrect email or password.");
  });

  it("validates before calling the server when creating an account", async () => {
    const fetchMock = mockFetch({});
    renderAt("/login");
    await userEvent.click(screen.getByRole("tab", { name: /create account/i }));
    await userEvent.type(screen.getByPlaceholderText("you@example.com"), "jane@example.com");
    await userEvent.type(screen.getByPlaceholderText("At least 8 characters"), "short");
    fireEvent.submit(screen.getByPlaceholderText("At least 8 characters").closest("form"));
    expect(await screen.findByRole("alert")).toHaveTextContent(/name/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("drops an expired saved session", async () => {
    localStorage.setItem("wayhire-auth-v1", "old");
    mockFetch({
      "GET /api/auth/me": () => ({ status: 401, body: { detail: "Your session has expired. Please sign in again." } }),
    });
    renderAt("/");
    await waitFor(() => expect(localStorage.getItem("wayhire-auth-v1")).toBeNull());
  });
});

describe("help & support", () => {
  it("Help link in the navbar works", async () => {
    renderAt("/upload");
    const nav = within(screen.getByRole("navigation", { name: "Main" }));
    await userEvent.click(nav.getByRole("link", { name: /help & support/i }));
    expect(screen.getByRole("heading", { name: /help & support/i, level: 1 })).toBeInTheDocument();
  });

  it("filters FAQs with the search box", async () => {
    renderAt("/help");
    expect(screen.getByText(/Which files can I upload/)).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/search help/i), "microphone");
    expect(screen.queryByText(/Which files can I upload/)).not.toBeInTheDocument();
    expect(screen.getByText(/How does the AI interview work/)).toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText(/search help/i));
    await userEvent.type(screen.getByLabelText(/search help/i), "zzzzqq");
    expect(screen.getByText(/No answers match/)).toBeInTheDocument();
  });

  it("sends a support message and confirms with a ticket number", async () => {
    const fetchMock = mockFetch({ "POST /api/support": () => ({ status: 201, body: { ok: true, ticket: 7 } }) });
    renderAt("/help");
    const form = screen.getByRole("button", { name: /send message/i }).closest("form");
    const [nameInput, emailInput] = form.querySelectorAll("input");
    await userEvent.type(nameInput, "Jane");
    await userEvent.type(emailInput, "jane@example.com");
    await userEvent.type(form.querySelector("textarea"), "My report page is blank, please help.");
    await userEvent.click(screen.getByRole("button", { name: /send message/i }));

    expect(await screen.findByText(/ticket #7/)).toBeInTheDocument();
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body).toMatchObject({ name: "Jane", email: "jane@example.com", topic: "question" });
  });

  it("does not send an empty or too-short message", async () => {
    const fetchMock = mockFetch({});
    renderAt("/help");
    await userEvent.click(screen.getByRole("button", { name: /send message/i }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

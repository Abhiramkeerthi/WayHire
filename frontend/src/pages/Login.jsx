import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, LogIn, Mail, Lock, User, UserPlus } from "lucide-react";

import Layout from "../components/Layout";
import { useAuth } from "../context/authStore";

import "../styles/auth.css";

function Login() {
  const { user, checking, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destination = location.state?.from || "/upload";

  const [mode, setMode] = useState("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={destination} replace />;

  const creating = mode === "signup";

  const switchMode = (next) => {
    setMode(next);
    setError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    if (creating && name.trim().length < 2) return setError("Please enter your name.");
    if (!email.trim()) return setError("Please enter your email address.");
    if (!password) return setError("Please enter your password.");
    if (creating && password.length < 8) {
      return setError("Password must be at least 8 characters.");
    }

    setBusy(true);
    try {
      if (creating) await signUp(name, email, password);
      else await signIn(email, password);
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Layout>
      <div className="auth-page">
        <div className="auth-card">
          <h1>{creating ? "Create your account" : "Welcome back"}</h1>
          <p className="auth-sub">
            {creating
              ? "Join WayHire to get personalised career guidance."
              : "Sign in to continue your career journey."}
          </p>

          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={!creating}
              className={!creating ? "active" : ""}
              onClick={() => switchMode("signin")}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={creating}
              className={creating ? "active" : ""}
              onClick={() => switchMode("signup")}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={submit} noValidate>
            {creating && (
              <label className="field">
                <span>Full name</span>
                <div className="field-box">
                  <User size={18} />
                  <input
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jane Doe"
                  />
                </div>
              </label>
            )}

            <label className="field">
              <span>Email</span>
              <div className="field-box">
                <Mail size={18} />
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>
            </label>

            <label className="field">
              <span>Password</span>
              <div className="field-box">
                <Lock size={18} />
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete={creating ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={creating ? "At least 8 characters" : "Your password"}
                />
                <button
                  type="button"
                  className="eye-btn"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <button type="submit" className="auth-submit" disabled={busy || checking}>
              {creating ? <UserPlus size={18} /> : <LogIn size={18} />}
              {busy ? "Please wait..." : creating ? "Create Account" : "Sign In"}
            </button>
          </form>

          <p className="auth-switch">
            {creating ? "Already have an account?" : "New to WayHire?"}{" "}
            <button type="button" onClick={() => switchMode(creating ? "signin" : "signup")}>
              {creating ? "Sign in" : "Create an account"}
            </button>
          </p>
        </div>
      </div>
    </Layout>
  );
}

export default Login;

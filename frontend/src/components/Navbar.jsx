import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  FilePlus,
  HelpCircle,
  Home,
  LogIn,
  LogOut,
  Menu,
  Rocket,
  X,
} from "lucide-react";

import { useAuth } from "../context/authStore";
import ThemeToggle from "./ThemeToggle";

import "../styles/navbar.css";

function Navbar({ landing = false }) {
  const [open, setOpen] = useState(false);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const close = () => setOpen(false);

  const handleSignOut = () => {
    signOut();
    close();
    navigate("/");
  };

  return (
    <nav className="navbar" aria-label="Main">
      <Link to="/" className="logo logo-link" onClick={close}>
        <h2>WayHire</h2>
        <p>AI Recruitment Platform</p>
      </Link>

      <button
        type="button"
        className="menu-btn"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <X size={24} /> : <Menu size={24} />}
      </button>

      <div className={`nav-panel ${open ? "open" : ""}`}>
        <div className="nav-links">
          {landing ? (
            <a href="#features" onClick={close}>
              Features
            </a>
          ) : (
            <>
              <NavLink to="/" end onClick={close}>
                <Home size={16} />
                Home
              </NavLink>
              <NavLink to="/upload" onClick={close}>
                <FilePlus size={16} />
                New Analysis
              </NavLink>
            </>
          )}
          <NavLink to="/help" onClick={close}>
            <HelpCircle size={16} />
            Help &amp; Support
          </NavLink>
        </div>

        <div className="nav-buttons">
          <ThemeToggle />

          {user ? (
            <>
              <span className="user-chip" title={user.email}>
                <span className="avatar" aria-hidden="true">
                  {user.name.trim().charAt(0).toUpperCase()}
                </span>
                <span className="user-name">{user.name.split(" ")[0]}</span>
              </span>
              <button type="button" className="login-btn" onClick={handleSignOut}>
                <LogOut size={18} />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <Link to="/login" className="login-btn" onClick={close}>
              <LogIn size={18} />
              <span>Sign In</span>
            </Link>
          )}

          {landing && (
            <Link to="/upload" className="start-btn" onClick={close}>
              <Rocket size={18} />
              <span>Start Free</span>
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;

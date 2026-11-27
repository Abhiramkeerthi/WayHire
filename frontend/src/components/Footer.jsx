import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="site-footer">
      <span>© {new Date().getFullYear()} WayHire · AI Recruitment Platform</span>
      <span className="footer-links">
        <Link to="/upload">New Analysis</Link>
        <Link to="/help">Help &amp; Support</Link>
      </span>
    </footer>
  );
}

export default Footer;

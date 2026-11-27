import Footer from "./Footer";
import Navbar from "./Navbar";

import "../styles/layout.css";

function Layout({ children }) {
  return (
    <div className="layout">
      <Navbar />

      <main className="layout-content">{children}</main>

      <Footer />
    </div>
  );
}

export default Layout;

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "./index.css";
import "./styles/additions.css";
import App from "./App.jsx";

import { AuthProvider } from "./context/AuthContext.jsx";
import { CareerProvider } from "./context/CareerContext.jsx";
import { ThemeProvider } from "./context/ThemeContext.jsx";

// Must stay last so the theme overrides win over every page stylesheet.
import "./styles/theme.css";

createRoot(document.getElementById("root")).render(

  <StrictMode>

    <ThemeProvider>

      <AuthProvider>

        <CareerProvider>

          <App />

        </CareerProvider>

      </AuthProvider>

    </ThemeProvider>

  </StrictMode>

);
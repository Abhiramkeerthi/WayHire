import { Navigate } from "react-router-dom";

import { useCareer } from "../context/careerStore";

/** Sends the visitor back to the upload step when there is no analysis yet. */
function RequireAnalysis({ children }) {
  const { analysis } = useCareer();
  return analysis ? children : <Navigate to="/upload" replace />;
}

export default RequireAnalysis;

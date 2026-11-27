import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import RequireAnalysis from "./components/RequireAnalysis";
import ATSReport from "./pages/ATSReport";
import FinalReport from "./pages/FinalReport";
import Help from "./pages/Help";
import Interview from "./pages/Interview";
import Landing from "./pages/Landing";
import Loading from "./pages/Loading";
import Login from "./pages/Login";
import Roadmap from "./pages/Roadmap";
import TargetSelection from "./pages/TargetSelection";
import UploadResume from "./pages/UploadResume";

function guarded(page) {
  return <RequireAnalysis>{page}</RequireAnalysis>;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/help" element={<Help />} />
        <Route path="/upload" element={<UploadResume />} />
        <Route path="/target" element={<TargetSelection />} />
        <Route path="/loading" element={<Loading />} />
        <Route path="/ats-report" element={guarded(<ATSReport />)} />
        <Route path="/roadmap" element={guarded(<Roadmap />)} />
        <Route path="/interview" element={guarded(<Interview />)} />
        <Route path="/final-report" element={guarded(<FinalReport />)} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

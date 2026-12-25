import { lazy, Suspense, useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import AppLayout from "./layouts/AppLayout";
import Auth from "./pages/Auth";
import { useAppStore } from "./store/useAppStore";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Jobs = lazy(() => import("./pages/Jobs"));
const AutoApply = lazy(() => import("./pages/AutoApply"));
const tool = (name) => lazy(() => import("./pages/Tools").then((module) => ({ default: module[name] })));
const Applications = tool("Applications");
const Resumes = tool("Resumes");
const Optimizer = tool("Optimizer");
const CoverLetters = tool("CoverLetters");
const Notifications = tool("Notifications");
const Generic = tool("Generic");

function ProtectedLayout() {
  const token = useAppStore((state) => state.token);
  const location = useLocation();
  return token ? <AppLayout /> : <Navigate to="/login" replace state={{ from: location }} />;
}

export default function App() {
  const logout = useAppStore((state) => state.logout);
  const toast = useAppStore((state) => state.toast);
  useEffect(() => {
    window.addEventListener("jobpilot:auth-expired", logout);
    return () => window.removeEventListener("jobpilot:auth-expired", logout);
  }, [logout]);

  return (
    <>
      <Suspense fallback={<div className="grid min-h-screen place-items-center bg-[#F7F9FC] text-sm font-medium text-slate-400">Loading workspace…</div>}><Routes>
        <Route path="/login" element={<Auth />} />
        <Route path="/register" element={<Auth register />} />
        <Route path="/forgot-password" element={<Auth forgot />} />
        <Route element={<ProtectedLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="auto-apply" element={<AutoApply />} />
          <Route path="jobs" element={<Jobs />} />
          <Route path="applications" element={<Applications />} />
          <Route path="resumes" element={<Resumes />} />
          <Route path="optimizer" element={<Optimizer />} />
          <Route path="cover-letters" element={<CoverLetters />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="profile" element={<Generic type="Profile" />} />
          <Route path="settings" element={<Generic type="Settings" />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes></Suspense>
      {toast && (
        <div className={`fixed bottom-5 right-5 z-[100] max-w-sm rounded-2xl px-4 py-3 text-sm font-semibold text-white shadow-xl ${toast.tone === "error" ? "bg-red-600" : "bg-slate-900"}`}>
          {toast.message}
        </div>
      )}
    </>
  );
}

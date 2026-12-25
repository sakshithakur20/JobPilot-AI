import { Outlet, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import Sidebar from "../components/Sidebar";
import { Bell, Menu, Search, Sparkles, Wifi, WifiOff } from "lucide-react";
import { useAppStore } from "../store/useAppStore";
import { api } from "../services/api";

export default function AppLayout() {
  const navigate = useNavigate();
  const toggle = useAppStore((state) => state.toggleSidebar);
  const user = useAppStore((state) => state.user);
  const { data: health } = useQuery({ queryKey: ["health"], queryFn: () => api.get("/health"), refetchInterval: 60000, retry: false });
  const groqReady = health?.services?.groq === "configured";
  const initials = user?.name?.split(/\s+/).map((word) => word[0]).slice(0, 2).join("").toUpperCase() || "JP";

  function search(event) {
    if (event.key === "Enter" && event.currentTarget.value.trim()) navigate(`/jobs?q=${encodeURIComponent(event.currentTarget.value.trim())}`);
  }

  return (
    <div className="min-h-screen bg-[#F7F9FC]">
      <Sidebar />
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-[72px] items-center gap-4 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-6">
          <button onClick={toggle} aria-label="Open navigation" className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"><Menu size={21} /></button>
          <div className="hidden max-w-md flex-1 items-center gap-2 rounded-xl bg-slate-100/70 px-3 py-2.5 md:flex">
            <Search size={17} className="text-slate-400" />
            <input onKeyDown={search} className="w-full bg-transparent text-sm outline-none" placeholder="Search jobs and press Enter…" />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={() => navigate("/optimizer")} className={`hidden items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold sm:flex ${groqReady ? "bg-blue-50 text-brand" : "bg-amber-50 text-amber-700"}`}>
              {health ? (groqReady ? <Sparkles size={16} /> : <WifiOff size={16} />) : <Wifi size={16} />}
              {health ? (groqReady ? "Groq configured" : "Configure Groq") : "Checking services…"}
            </button>
            <button onClick={() => navigate("/notifications")} aria-label="Notifications" className="relative rounded-xl border bg-white p-2.5 hover:bg-slate-50"><Bell size={19} /></button>
            <button onClick={() => navigate("/profile")} title={user?.name} className="grid h-10 w-10 place-items-center rounded-xl bg-ink text-sm font-bold text-white">{initials}</button>
          </div>
        </header>
        {health?.services?.database === "disconnected" && <div className="border-b border-amber-200 bg-amber-50 px-5 py-2 text-center text-xs font-medium text-amber-800">Database is disconnected. Start MongoDB to use your workspace data.</div>}
        <Outlet />
      </div>
    </div>
  );
}

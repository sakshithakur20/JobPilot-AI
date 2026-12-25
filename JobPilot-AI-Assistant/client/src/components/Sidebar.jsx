import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Bot,
  Search,
  BriefcaseBusiness,
  FileText,
  Sparkles,
  Mail,
  Settings,
  Bell,
  User,
  LogOut,
  X,
} from "lucide-react";
import { APP_NAME } from "../config";
import { useAppStore } from "../store/useAppStore";
const items = [
  ["/", "Dashboard", LayoutDashboard],
  ["/auto-apply", "Auto Apply", Bot],
  ["/jobs", "Job Search", Search],
  ["/applications", "Applications", BriefcaseBusiness],
  ["/resumes", "Resume Manager", FileText],
  ["/optimizer", "AI Resume Optimizer", Sparkles],
  ["/cover-letters", "Cover Letters", Mail],
  ["/notifications", "Notifications", Bell],
  ["/profile", "Profile", User],
  ["/settings", "Settings", Settings],
];
export default function Sidebar() {
  const navigate = useNavigate();
  const open = useAppStore((s) => s.sidebarOpen),
    close = useAppStore((s) => s.closeSidebar),
    logout = useAppStore((s) => s.logout),
    user = useAppStore((s) => s.user);
  function signOut() {
    logout();
    navigate("/login", { replace: true });
  }
  return (
    <>
      <div
        onClick={close}
        className={`fixed inset-0 z-30 bg-slate-950/30 lg:hidden ${open ? "block" : "hidden"}`}
      />
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r bg-white p-4 transition-transform lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="mb-7 flex h-12 items-center gap-3 px-2">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand text-white">
            <Bot />
          </div>
          <div>
            <b>{APP_NAME}</b>
            <p className="text-xs text-slate-400">Career autopilot</p>
          </div>
          <button onClick={close} className="ml-auto lg:hidden">
            <X />
          </button>
        </div>
        <nav className="space-y-1">
          {items.map(([to, label, Icon]) => (
            <NavLink
              onClick={close}
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? "bg-blue-50 text-brand" : "text-slate-600 hover:bg-slate-50 hover:text-ink"}`
              }
            >
              <Icon size={19} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto border-t pt-4">
          <div className="mb-3 px-3"><p className="truncate text-sm font-semibold text-slate-700">{user?.name}</p><p className="truncate text-xs text-slate-400">{user?.email}</p></div>
          <button onClick={signOut} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-500 hover:bg-red-50 hover:text-red-600">
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}

import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Page, Badge, EmptyState } from "../components/ui";
import { Briefcase, CalendarCheck, CheckCircle2, TrendingUp, ArrowRight, Inbox } from "lucide-react";
import { api } from "../services/api";
import { useAppStore } from "../store/useAppStore";

const statMeta = [
  ["today", "Applications today", Briefcase, "bg-blue-50 text-blue-600"],
  ["total", "Total applications", TrendingUp, "bg-violet-50 text-violet-600"],
  ["interviews", "Interviews", CalendarCheck, "bg-amber-50 text-amber-600"],
  ["offers", "Offers", CheckCircle2, "bg-emerald-50 text-emerald-600"],
];

export default function Dashboard() {
  const navigate = useNavigate();
  const user = useAppStore((state) => state.user);
  const { data, isLoading, error } = useQuery({ queryKey: ["dashboard"], queryFn: () => api.get("/dashboard") });
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <Page>
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-sm font-medium text-brand">{new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(new Date())}</p><h1 className="mt-1 text-3xl font-bold tracking-tight">{greeting}, {user?.name?.split(" ")[0] || "there"}</h1><p className="mt-2 text-slate-500">Here’s the latest from your job search.</p></div>
        <button onClick={() => navigate("/jobs")} className="btn-primary"><Briefcase size={17} />Find jobs</button>
      </div>
      {error && <div className="mb-5 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">{error.message}</div>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statMeta.map(([key, label, Icon, colors]) => <div className="card p-5" key={key}><div className={`grid h-11 w-11 place-items-center rounded-xl ${colors}`}><Icon size={21} /></div><p className="mt-5 text-3xl font-bold">{isLoading ? "—" : data?.stats?.[key] || 0}</p><p className="mt-1 text-sm text-slate-500">{label}</p></div>)}
      </div>
      <section className="card mt-5 overflow-hidden">
        <div className="flex items-center justify-between p-5 sm:p-6"><div><h2 className="font-bold">Recent applications</h2><p className="text-sm text-slate-500">Your newest tracked opportunities</p></div><button onClick={() => navigate("/applications")} className="flex items-center gap-1 text-sm font-semibold text-brand">View all <ArrowRight size={15} /></button></div>
        {data?.recent?.length ? <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="border-y bg-slate-50 text-xs uppercase text-slate-400"><tr>{["Company & role", "AI match", "Status", "Added"].map((value) => <th className="px-6 py-3 font-semibold" key={value}>{value}</th>)}</tr></thead><tbody>{data.recent.map((item) => <tr className="border-b last:border-0" key={item._id}><td className="px-6 py-4"><b>{item.company || item.job?.company || "Unknown company"}</b><p className="text-slate-500">{item.role || item.job?.title || "Untitled role"}</p></td><td className="px-6"><b className="text-emerald-600">{item.aiScore ? `${item.aiScore}%` : "—"}</b></td><td className="px-6"><Badge tone={item.status === "failed" || item.status === "rejected" ? "red" : item.status === "interview" ? "amber" : "blue"}>{item.status}</Badge></td><td className="px-6 text-slate-500">{new Date(item.createdAt).toLocaleDateString()}</td></tr>)}</tbody></table></div> : !isLoading && <div className="p-5 pt-0"><EmptyState icon={Inbox} title="No applications yet" text="Search for a role and add it to start tracking your progress." action={<button onClick={() => navigate("/jobs")} className="btn-primary mt-5">Explore jobs</button>} /></div>}
      </section>
    </Page>
  );
}

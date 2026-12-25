import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Page, Badge } from "../components/ui";
import { Bot, ShieldCheck, Save, Check, ServerCog } from "lucide-react";
import { api } from "../services/api";
import { useAppStore } from "../store/useAppStore";

const platforms = ["LinkedIn", "Indeed", "Naukri", "Wellfound", "Glassdoor", "Greenhouse"];

export default function AutoApply() {
  const notify = useAppStore((state) => state.notify);
  const queryClient = useQueryClient();
  const { data: settings, isLoading } = useQuery({ queryKey: ["settings"], queryFn: () => api.get("/settings") });
  const { data: health } = useQuery({ queryKey: ["health"], queryFn: () => api.get("/health") });
  const [form, setForm] = useState({ enabled: false, threshold: 80, remoteOnly: false, freshOnly: true, maxPerDay: 25, platforms: [] });
  useEffect(() => { if (settings?.autoApply) setForm((current) => ({ ...current, ...settings.autoApply, platforms: settings.autoApply.platforms || [] })); }, [settings]);
  const save = useMutation({ mutationFn: () => api.post("/settings", { ...settings, autoApply: form }), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["settings"] }); notify("Automation preferences saved"); }, onError: (e) => notify(e.message, "error") });
  function update(key, value) { setForm((current) => ({ ...current, [key]: value })); }
  function togglePlatform(platform) { update("platforms", form.platforms.includes(platform) ? form.platforms.filter((item) => item !== platform) : [...form.platforms, platform]); }

  return <Page><div className="flex flex-col justify-between gap-4 sm:flex-row"><div><h1 className="text-3xl font-bold">Auto Apply</h1><p className="mt-2 text-slate-500">Set strict rules for application jobs you explicitly queue.</p></div><button disabled={save.isPending || isLoading} onClick={() => save.mutate()} className="btn-primary"><Save size={17} />{save.isPending ? "Saving…" : "Save preferences"}</button></div>
    <div className="mt-7 grid gap-5 xl:grid-cols-[1fr_360px]"><section className="card p-6"><div className="flex items-center justify-between border-b pb-6"><div className="flex gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-brand"><Bot /></div><div><b>Enable queued automation</b><p className="text-sm text-slate-500">Allow jobs you approve to enter the application queue</p></div></div><Toggle on={form.enabled} onClick={() => update("enabled", !form.enabled)} /></div>
      <div className="py-6"><div className="flex justify-between"><div><b>Minimum AI match</b><p className="text-sm text-slate-500">Only queue a job above this score</p></div><span className="text-xl font-bold text-brand">{form.threshold}%</span></div><input className="mt-5 w-full accent-blue-600" type="range" min="50" max="95" step="5" value={form.threshold} onChange={(e) => update("threshold", Number(e.target.value))} /><div className="flex justify-between text-xs text-slate-400"><span>50%</span><span>65%</span><span>80%</span><span>95%</span></div></div>
      <Setting title="Remote only" text="Only consider fully remote positions" on={form.remoteOnly} toggle={() => update("remoteOnly", !form.remoteOnly)} /><Setting title="Fresh jobs only" text="Only consider jobs from the last 24 hours" on={form.freshOnly} toggle={() => update("freshOnly", !form.freshOnly)} />
      <div className="mt-6"><label className="font-semibold">Maximum applications per day<input className="input mt-2" type="number" min="1" max="100" value={form.maxPerDay} onChange={(e) => update("maxPerDay", Number(e.target.value))} /></label></div>
      <div className="mt-6"><b>Approved platforms</b><p className="mt-1 text-sm text-slate-500">Select only platforms where you have reviewed the automation terms.</p><div className="mt-3 flex flex-wrap gap-2">{platforms.map((platform) => { const active = form.platforms.includes(platform); return <button onClick={() => togglePlatform(platform)} className={`rounded-xl border px-3 py-2 text-sm ${active ? "border-blue-200 bg-blue-50 text-brand" : "text-slate-600"}`} key={platform}>{active && <Check className="mr-1 inline" size={14} />}{platform}</button>; })}</div></div>
    </section><aside className="space-y-5"><div className="card p-6"><div className="flex items-center justify-between"><b>Configuration</b><Badge tone={form.enabled ? "green" : "slate"}>{form.enabled ? "Enabled" : "Paused"}</Badge></div><div className="mt-6 space-y-4 text-sm"><p className="flex justify-between"><span className="text-slate-500">Groq</span><b>{health?.services?.groq === "configured" ? "Configured" : "Not configured"}</b></p><p className="flex justify-between"><span className="text-slate-500">Queue</span><b>{health?.services?.queue === "connected" ? "Connected" : health?.services?.queue === "unavailable" ? "Unavailable" : "Not configured"}</b></p><p className="flex justify-between"><span className="text-slate-500">Selected platforms</span><b>{form.platforms.length}</b></p></div></div><div className="rounded-2xl bg-ink p-6 text-white"><ShieldCheck className="text-blue-300" /><b className="mt-4 block">You stay in control</b><p className="mt-2 text-sm leading-6 text-slate-300">Enabling these rules does not apply blindly. Only jobs explicitly added to the queue can be processed.</p></div>{health?.services?.queue !== "connected" && <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-900"><ServerCog /><b className="mt-3 block">Redis is required</b><p className="mt-1 text-sm text-amber-800">Configure REDIS_URL and restart the server before queueing applications.</p></div>}</aside></div>
  </Page>;
}

function Toggle({ on, onClick }) { return <button type="button" aria-pressed={on} onClick={onClick} className={`relative h-7 w-12 rounded-full transition ${on ? "bg-brand" : "bg-slate-200"}`}><i className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${on ? "left-6" : "left-1"}`} /></button>; }
function Setting({ title, text, on, toggle }) { return <div className="flex items-center justify-between border-t py-5"><div><b>{title}</b><p className="text-sm text-slate-500">{text}</p></div><Toggle on={on} onClick={toggle} /></div>; }

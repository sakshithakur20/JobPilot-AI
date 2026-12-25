import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Page, Badge, EmptyState } from "../components/ui";
import { FileText, Upload, Copy, Download, Sparkles, Bell, CheckCircle2, XCircle, Trash2, Inbox, LoaderCircle, ShieldCheck } from "lucide-react";
import { api } from "../services/api";
import { useAppStore } from "../store/useAppStore";

const statusTone = { applied: "green", screening: "blue", interview: "amber", offer: "green", rejected: "red", failed: "red", saved: "slate", queued: "blue" };

export function Applications() {
  const { data: rows = [], isLoading, error } = useQuery({ queryKey: ["applications"], queryFn: () => api.get("/applications") });
  const [filter, setFilter] = useState("");
  const visible = rows.filter((item) => `${item.company} ${item.role} ${item.status}`.toLowerCase().includes(filter.toLowerCase()));
  return <Page><Header title="Applications" text="Track every application from first click to final outcome." /><ErrorNotice error={error} />
    <div className="card overflow-hidden"><div className="flex gap-3 p-5"><input value={filter} onChange={(e) => setFilter(e.target.value)} className="input max-w-sm" placeholder="Search applications…" /></div>
      {visible.length ? <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="border-y bg-slate-50 text-slate-500"><tr>{["Company", "Role", "Added", "Status", "Platform", "AI Score"].map((value) => <th className="px-6 py-3" key={value}>{value}</th>)}</tr></thead><tbody>{visible.map((item) => <tr className="border-b last:border-0" key={item._id}><td className="px-6 py-4 font-semibold">{item.company || item.job?.company || "—"}</td><td className="px-6 py-4">{item.role || item.job?.title || "—"}</td><td className="px-6 py-4 text-slate-500">{new Date(item.createdAt).toLocaleDateString()}</td><td className="px-6 py-4"><Badge tone={statusTone[item.status] || "slate"}>{item.status}</Badge></td><td className="px-6 py-4 text-slate-500">{item.platform || "—"}</td><td className="px-6 py-4"><b className="text-emerald-600">{item.aiScore ? `${item.aiScore}%` : "—"}</b></td></tr>)}</tbody></table></div> : !isLoading && <div className="p-5 pt-0"><EmptyState icon={Inbox} title="No applications found" text="Saved and submitted jobs will appear here." /></div>}
      {isLoading && <Loading />}
    </div>
  </Page>;
}

export function Resumes() {
  const picker = useRef();
  const queryClient = useQueryClient();
  const notify = useAppStore((state) => state.notify);
  const { data: resumes = [], isLoading, error } = useQuery({ queryKey: ["resumes"], queryFn: () => api.get("/resumes") });
  const upload = useMutation({ mutationFn: (file) => { const form = new FormData(); form.append("resume", file); form.append("name", file.name); return api.post("/resume/upload", form); }, onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["resumes"] }); notify("Resume uploaded"); }, onError: (e) => notify(e.message, "error") });
  const remove = useMutation({ mutationFn: (id) => api.delete(`/resumes/${id}`), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["resumes"] }); notify("Resume removed"); }, onError: (e) => notify(e.message, "error") });
  return <Page><Header title="Resume Manager" text="Keep tailored versions ready for every opportunity." action="Upload resume" onAction={() => picker.current?.click()} /><input ref={picker} hidden type="file" accept=".pdf,.docx" onChange={(e) => e.target.files[0] && upload.mutate(e.target.files[0])} /><ErrorNotice error={error} />
    {upload.isPending && <div className="mb-4 rounded-xl bg-blue-50 p-4 text-sm text-blue-700">Uploading resume…</div>}
    {resumes.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{resumes.map((resume) => <div className="card p-5" key={resume._id}><div className="flex justify-between"><div className="grid h-12 w-12 place-items-center rounded-xl bg-red-50 text-red-500"><FileText /></div>{resume.isDefault && <Badge tone="green">Default</Badge>}</div><h3 className="mt-5 truncate font-bold" title={resume.name}>{resume.name}</h3><p className="mt-1 text-sm text-slate-500">{resume.mimeType?.includes("pdf") ? "PDF" : "DOCX"} · {(resume.size / 1024).toFixed(0)} KB · {new Date(resume.createdAt).toLocaleDateString()}</p><button disabled={remove.isPending} onClick={() => remove.mutate(resume._id)} className="btn-secondary mt-5 text-red-600"><Trash2 size={16} />Remove</button></div>)}</div> : !isLoading && <EmptyState icon={FileText} title="No resumes uploaded" text="Upload a PDF or DOCX (up to 10 MB) to organize your application assets." action={<button onClick={() => picker.current?.click()} className="btn-primary mt-5"><Upload size={16} />Upload resume</button>} />}{isLoading && <Loading />}
  </Page>;
}

export function Optimizer() {
  const [resume, setResume] = useState("");
  const [jd, setJd] = useState("");
  const optimize = useMutation({ mutationFn: () => api.post("/resume/optimize", { resume, jd }) });
  return <Page><Header title="AI Resume Optimizer" text="Tailor your resume to a specific role while staying truthful." /><div className="grid gap-5 lg:grid-cols-2"><section className="card p-6"><b>Your resume</b><textarea value={resume} onChange={(e) => setResume(e.target.value)} className="input mt-3 min-h-64 resize-none" placeholder="Paste resume text here…" /></section><section className="card p-6"><b>Job description</b><textarea value={jd} onChange={(e) => setJd(e.target.value)} className="input mt-3 min-h-64 resize-none" placeholder="Paste the target job description…" /></section></div><button disabled={optimize.isPending || !resume.trim() || !jd.trim()} onClick={() => optimize.mutate()} className="btn-primary mt-5"><Sparkles size={17} />{optimize.isPending ? "Groq is optimizing…" : "Optimize with Groq"}</button><ErrorNotice error={optimize.error} />
    {optimize.data && <div className="card mt-5 p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><b>Optimized resume</b><p className="text-sm text-slate-500">Review every suggestion before using it.</p></div><button onClick={() => navigator.clipboard.writeText(optimize.data.optimizedText)} className="btn-secondary"><Copy size={15} />Copy</button></div><pre className="mt-5 whitespace-pre-wrap rounded-xl bg-slate-50 p-5 font-sans text-sm leading-7">{optimize.data.optimizedText}</pre>{optimize.data.changes?.length > 0 && <div className="mt-5"><b className="text-sm">Changes made</b><ul className="mt-2 space-y-1 text-sm text-slate-600">{optimize.data.changes.map((item) => <li key={typeof item === "string" ? item : JSON.stringify(item)}>• {typeof item === "string" ? item : item.description || JSON.stringify(item)}</li>)}</ul></div>}</div>}
  </Page>;
}

export function CoverLetters() {
  const [profile, setProfile] = useState("");
  const [jd, setJd] = useState("");
  const generate = useMutation({ mutationFn: () => api.post("/coverletter", { profile, jd }) });
  function download() { const blob = new Blob([generate.data.content], { type: "text/plain" }); const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = "cover-letter.txt"; link.click(); URL.revokeObjectURL(link.href); }
  return <Page><Header title="AI Cover Letters" text="Generate a relevant, personal draft from facts you provide." /><div className="grid gap-5 lg:grid-cols-[.8fr_1.2fr]"><section className="card p-6"><label className="text-sm font-semibold">Your relevant experience<textarea value={profile} onChange={(e) => setProfile(e.target.value)} className="input mt-2 min-h-36 resize-none" placeholder="Paste a short profile or relevant resume sections…" /></label><label className="mt-4 block text-sm font-semibold">Job description<textarea value={jd} onChange={(e) => setJd(e.target.value)} className="input mt-2 min-h-52 resize-none" placeholder="Paste job description…" /></label><button disabled={generate.isPending || !profile.trim() || !jd.trim()} onClick={() => generate.mutate()} className="btn-primary mt-4 w-full"><Sparkles size={16} />{generate.isPending ? "Groq is writing…" : "Generate letter"}</button><ErrorNotice error={generate.error} /></section><section className="card p-6">{generate.data ? <><div className="flex flex-wrap justify-between gap-3"><b>Draft</b><div className="flex gap-2"><button onClick={() => navigator.clipboard.writeText(generate.data.content)} className="btn-secondary"><Copy size={15} />Copy</button><button onClick={download} className="btn-secondary"><Download size={15} />Download</button></div></div><div className="mt-5 min-h-72 whitespace-pre-wrap rounded-xl border p-5 text-sm leading-7">{generate.data.content}</div></> : <EmptyState icon={FileText} title="Your letter will appear here" text="Add your experience and the job description, then generate a draft." />}</section></div></Page>;
}

export function Notifications() {
  const { data: notes = [], isLoading, error } = useQuery({ queryKey: ["notifications"], queryFn: () => api.get("/notifications") });
  return <Page><Header title="Notifications" text="Updates from your applications and automation queue." /><ErrorNotice error={error} />{notes.map((note) => { const failed = note.type?.includes("failed"); const Icon = failed ? XCircle : note.type?.includes("submitted") ? CheckCircle2 : Bell; return <div className="card mb-3 flex items-start gap-4 p-5" key={note._id}><div className={`rounded-xl p-3 ${failed ? "bg-red-50 text-red-600" : "bg-blue-50 text-blue-600"}`}><Icon /></div><div><b>{note.title}</b><p className="mt-1 text-sm text-slate-500">{note.message}</p><p className="mt-2 text-xs text-slate-400">{new Date(note.createdAt).toLocaleString()}</p></div></div>; })}{!notes.length && !isLoading && <EmptyState icon={Bell} title="You’re all caught up" text="Application and automation updates will appear here." />}{isLoading && <Loading />}</Page>;
}

export function Generic({ type }) {
  const isProfile = type === "Profile";
  return isProfile ? <ProfileForm /> : <SettingsForm />;
}

function ProfileForm() {
  const notify = useAppStore((state) => state.notify);
  const queryClient = useQueryClient();
  const { data: profile, isLoading, error } = useQuery({ queryKey: ["profile"], queryFn: () => api.get("/profile") });
  const save = useMutation({ mutationFn: (values) => api.post("/profile", values), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["profile"] }); notify("Profile saved"); }, onError: (e) => notify(e.message, "error") });
  function submit(event) { event.preventDefault(); const form = Object.fromEntries(new FormData(event.currentTarget)); save.mutate({ ...form, experience: Number(form.experience || 0), skills: form.skills.split(",").map((x) => x.trim()).filter(Boolean), preferredLocations: form.preferredLocations.split(",").map((x) => x.trim()).filter(Boolean) }); }
  return <Page><Header title="Profile" text="Keep your career preferences accurate for better AI matches." /><ErrorNotice error={error} />{isLoading ? <Loading /> : <form onSubmit={submit} className="card max-w-4xl p-6"><div className="grid gap-4 sm:grid-cols-2"><Field name="phone" label="Phone" value={profile?.phone} /><Field name="country" label="Country" value={profile?.country} /><Field name="preferredLocations" label="Preferred locations" value={profile?.preferredLocations?.join(", ")} hint="Comma separated" /><Field name="experience" label="Years of experience" value={profile?.experience} type="number" /><Field name="skills" label="Skills" value={profile?.skills?.join(", ")} hint="Comma separated" /><Field name="expectedSalary" label="Expected salary" value={profile?.expectedSalary} /><Field name="linkedinUrl" label="LinkedIn URL" value={profile?.linkedinUrl} type="url" /><Field name="githubUrl" label="GitHub URL" value={profile?.githubUrl} type="url" /><Field name="portfolioUrl" label="Portfolio URL" value={profile?.portfolioUrl} type="url" /><Field name="noticePeriod" label="Notice period" value={profile?.noticePeriod} /></div><button disabled={save.isPending} className="btn-primary mt-6">{save.isPending ? "Saving…" : "Save profile"}</button></form>}</Page>;
}

function SettingsForm() {
  const notify = useAppStore((state) => state.notify);
  const queryClient = useQueryClient();
  const { data: settings, isLoading, error } = useQuery({ queryKey: ["settings"], queryFn: () => api.get("/settings") });
  const { data: health } = useQuery({ queryKey: ["health"], queryFn: () => api.get("/health") });
  const save = useMutation({ mutationFn: (values) => api.post("/settings", values), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["settings"] }); notify("Settings saved"); }, onError: (e) => notify(e.message, "error") });
  function submit(event) { event.preventDefault(); const data = new FormData(event.currentTarget); save.mutate({ emailNotifications: data.get("emailNotifications") === "on", autoApply: { ...settings?.autoApply, maxPerDay: Number(data.get("maxPerDay") || 25), threshold: Number(data.get("threshold") || 80) } }); }
  const groqConfigured = health?.services?.groq === "configured";
  const statusText = groqConfigured ? "Groq is configured on the server. AI requests are sent to Groq." : "Groq is not configured. Add GROQ_API_KEY to the server environment.";
  return <Page><Header title="Settings" text="Manage notifications, limits, and service configuration." /><ErrorNotice error={error} />{isLoading ? <Loading /> : <form onSubmit={submit} className="max-w-3xl space-y-5"><div className="card p-6"><div className="flex items-start gap-3"><div className={`rounded-xl p-3 ${groqConfigured ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"}`}><ShieldCheck /></div><div><b>Hosted AI (Groq)</b><p className="mt-1 text-sm text-slate-500">{statusText}</p></div></div></div><div className="card p-6"><div className="grid gap-5 sm:grid-cols-2"><Field name="threshold" label="Minimum AI match (%)" value={settings?.autoApply?.threshold ?? 80} type="number" /><Field name="maxPerDay" label="Daily application limit" value={settings?.autoApply?.maxPerDay ?? 25} type="number" /></div><label className="mt-5 flex items-center gap-3 text-sm font-semibold"><input name="emailNotifications" type="checkbox" defaultChecked={settings?.emailNotifications ?? true} className="h-4 w-4 accent-blue-600" />Email notifications</label><button disabled={save.isPending} className="btn-primary mt-6">{save.isPending ? "Saving…" : "Save settings"}</button></div></form>}</Page>;
}

function Field({ name, label, value = "", hint, type = "text" }) { return <label className="text-sm font-semibold">{label}<input key={`${name}-${value}`} name={name} defaultValue={value ?? ""} type={type} className="input mt-2" />{hint && <span className="mt-1 block text-xs font-normal text-slate-400">{hint}</span>}</label>; }
function Header({ title, text, action, onAction }) { return <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><h1 className="text-3xl font-bold">{title}</h1><p className="mt-2 text-slate-500">{text}</p></div>{action && <button onClick={onAction} className="btn-primary"><Upload size={16} />{action}</button>}</div>; }
function ErrorNotice({ error }) { return error ? <div className="my-4 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">{error.message || "Something went wrong"}</div> : null; }
function Loading() { return <div className="grid min-h-40 place-items-center text-slate-400"><LoaderCircle className="animate-spin" /></div>; }

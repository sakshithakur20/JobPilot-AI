import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { Page, Badge, EmptyState } from "../components/ui";
import { Search, MapPin, Bookmark, Briefcase, ExternalLink, Sparkles, Inbox } from "lucide-react";
import { api } from "../services/api";
import { useAppStore } from "../store/useAppStore";

export default function Jobs() {
  const [params, setParams] = useSearchParams();
  const [keyword, setKeyword] = useState(params.get("q") || "");
  const [location, setLocation] = useState(params.get("where") || "");
  const [selected, setSelected] = useState(null);
  const [resume, setResume] = useState("");
  const notify = useAppStore((state) => state.notify);
  const queryClient = useQueryClient();
  const query = params.get("q") || "";
  const queryLocation = params.get("where") || "";
  const { data: jobs = [], isLoading, error } = useQuery({ queryKey: ["jobs", query, queryLocation], queryFn: () => api.get("/jobs/search", { params: { keyword: query, location: queryLocation } }) });
  useEffect(() => {
    setKeyword(query);
    setLocation(queryLocation);
  }, [query, queryLocation]);
  const track = useMutation({ mutationFn: (job) => api.post("/applications", { ...(job._id ? { job: job._id } : {}), company: job.company, role: job.title, platform: job.platform || "Adzuna", status: "saved" }), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["dashboard"] }); notify("Job saved to applications"); }, onError: (e) => notify(e.message, "error") });
  const match = useMutation({ mutationFn: ({ job, text }) => api.post("/jobs/match", { resume: text, jd: job.description }), onError: (e) => notify(e.message, "error") });

  function submit(event) { event.preventDefault(); const next = {}; if (keyword.trim()) next.q = keyword.trim(); if (location.trim()) next.where = location.trim(); setParams(next); }
  return <Page><div className="mb-7"><h1 className="text-3xl font-bold">Find your next opportunity</h1><p className="mt-2 text-slate-500">Search live job listings from Adzuna and use local AI to evaluate the fit.</p></div>
    <form onSubmit={submit} className="card p-4"><div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]"><label className="flex items-center gap-2 rounded-xl border px-3"><Search size={18} className="text-slate-400" /><input value={keyword} onChange={(e) => setKeyword(e.target.value)} className="w-full py-3 outline-none" placeholder="Job title, skill, or company" /></label><label className="flex items-center gap-2 rounded-xl border px-3"><MapPin size={18} className="text-slate-400" /><input value={location} onChange={(e) => setLocation(e.target.value)} className="w-full py-3 outline-none" placeholder="City, region, or postcode" /></label><button className="btn-primary px-7">Search jobs</button></div></form>
    {error && <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error.message}</div>}
    <div className="mt-6 flex items-center justify-between"><p className="text-sm"><b>{jobs.length}</b> {jobs.length === 1 ? "job" : "jobs"} found</p>{isLoading && <span className="text-sm text-slate-400">Searching…</span>}</div>
    {jobs.length ? <div className="mt-4 grid gap-4 xl:grid-cols-2">{jobs.map((job) => <article className="card p-5 transition hover:-translate-y-0.5 hover:border-blue-200" key={job.id || job._id}><div className="flex gap-4"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-slate-100 text-lg font-bold">{job.company?.[0] || "J"}</div><div className="min-w-0 flex-1"><div className="flex justify-between gap-3"><div><h3 className="font-bold">{job.title}</h3><p className="text-sm text-slate-500">{job.company}</p></div><button onClick={() => track.mutate(job)} title="Save job" className="text-slate-400 hover:text-brand"><Bookmark /></button></div><div className="mt-4 flex flex-wrap gap-2">{job.remote && <Badge tone="blue">Remote</Badge>}<Badge tone="slate">{job.platform || "Adzuna"}</Badge>{job.skills?.slice(0, 2).map((skill) => <Badge key={skill} tone="green">{skill}</Badge>)}</div><div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-500">{job.location && <span className="flex gap-1"><MapPin size={16} />{job.location}</span>}{job.salary && <span className="flex gap-1"><Briefcase size={16} />{job.salary}</span>}</div><div className="mt-5 flex gap-2"><button onClick={() => { setSelected(job); match.reset(); }} className="btn-primary flex-1"><Sparkles size={15} />Check match</button>{job.url && <a className="btn-secondary" href={job.url} target="_blank" rel="noreferrer"><ExternalLink size={16} /></a>}</div></div></div></article>)}</div> : !isLoading && <div className="mt-4"><EmptyState icon={Inbox} title="No jobs found" text="Try another keyword or location. Listings are provided by Adzuna for the configured country." /></div>}
    {selected && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4" onMouseDown={(e) => e.target === e.currentTarget && setSelected(null)}><div className="card w-full max-w-2xl p-6 shadow-2xl"><div className="flex justify-between"><div><h2 className="text-xl font-bold">AI match for {selected.title}</h2><p className="text-sm text-slate-500">{selected.company}</p></div><button onClick={() => setSelected(null)} className="text-slate-400">✕</button></div>{match.data ? <div className="mt-6"><div className="flex items-end gap-2"><b className="text-5xl text-brand">{match.data.score}</b><span className="pb-1 text-slate-400">/100</span></div><p className="mt-4 text-sm leading-6">{match.data.recommendation}</p><div className="mt-4 grid gap-4 sm:grid-cols-2"><ResultList title="Strengths" values={match.data.strengths} /><ResultList title="Gaps" values={match.data.gaps} /></div></div> : <><label className="mt-6 block text-sm font-semibold">Paste your resume text<textarea value={resume} onChange={(e) => setResume(e.target.value)} className="input mt-2 min-h-48 resize-none" placeholder="Your resume text…" /></label><button disabled={match.isPending || !resume.trim()} onClick={() => match.mutate({ job: selected, text: resume })} className="btn-primary mt-4 w-full">{match.isPending ? "Groq is reviewing…" : "Analyze match"}</button></>}</div></div>}
  </Page>;
}

function ResultList({ title, values = [] }) { return <div className="rounded-xl bg-slate-50 p-4"><b className="text-sm">{title}</b><ul className="mt-2 space-y-1 text-sm text-slate-600">{values.map((value) => <li key={value}>• {value}</li>)}</ul></div>; }

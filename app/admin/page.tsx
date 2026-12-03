"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { LockKeyhole, LogOut, RefreshCw, Search, Trash2 } from "lucide-react";

type Submission = {
  id: string;
  createdAt: string;
  year: string;
  theme: string;
  answers: Record<string, Record<string, string>>;
  annual: Record<string, string>;
};

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const MONTH_FIELDS = [
  ["highlights","Highlights"],["relationships","People"],["challenges","Plot twists"],
  ["intentions","Intentions"],["achievements","Wins"],["experiences","Experiences"],
  ["lessons","Lessons"],["growth","Growth"],["rating","Month rating"],
] as const;

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [yearFilter, setYearFilter] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/submissions", { cache: "no-store" });
      const data = await response.json();
      if (response.status === 401) { setAuthenticated(false); return; }
      if (!response.ok) throw new Error(data.error || "Could not load submissions.");
      setSubmissions(Array.isArray(data.submissions) ? data.submissions : []);
      setAuthenticated(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load submissions.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const login = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Login failed.");
      setPassword(""); await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Login failed.");
    } finally { setLoading(false); }
  };

  const logout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false); setSubmissions([]); setSelected(null);
  };

  const remove = async (id: string) => {
    if (!window.confirm("Permanently delete this submission?")) return;
    try {
      const response = await fetch("/api/admin/submissions", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Delete failed.");
      setSubmissions((items) => items.filter((item) => item.id !== id));
      if (selected === id) setSelected(null);
    } catch (e) { setError(e instanceof Error ? e.message : "Delete failed."); }
  };

  const years = useMemo(() => Array.from(new Set(submissions.map((item) => item.year))).sort().reverse(), [submissions]);
  const filtered = useMemo(() => submissions.filter((item) =>
    (yearFilter === "all" || item.year === yearFilter) &&
    (item.year.includes(query) || JSON.stringify(item).toLowerCase().includes(query.toLowerCase()))
  ), [submissions, yearFilter, query]);
  const active = submissions.find((item) => item.id === selected);
  const averageRating = useMemo(() => {
    const values = submissions.flatMap((item) => MONTHS.map((month) => Number(item.answers?.[month]?.rating || 0)).filter((n) => n > 0));
    return values.length ? (values.reduce((sum, n) => sum + n, 0) / values.length).toFixed(1) : "—";
  }, [submissions]);
  const yearCounts = useMemo(() => years.map((year) => ({ year, count: submissions.filter((item) => item.year === year).length })), [years, submissions]);
  const maxCount = Math.max(1, ...yearCounts.map((item) => item.count));

  if (!authenticated) return <main className="admin-login-wrap"><form className="admin-login" onSubmit={login}>
    <div className="admin-mark"><LockKeyhole size={20}/></div><div className="eyebrow">YEARBOOK · PRIVATE ACCESS</div>
    <h1>Creator dashboard.</h1><p>Sign in to view research submissions. This area is private.</p>
    <label htmlFor="admin-password">Admin password</label><input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required/>
    {error && <div className="admin-error" role="alert">{error}</div>}
    <button className="button" disabled={loading}>{loading ? "Checking…" : "Unlock dashboard"} <LockKeyhole size={15}/></button>
    <Link href="/" className="admin-back">← Back to Yearbook</Link>
  </form></main>;

  return <main className="admin-shell">
    <header className="admin-header"><div><div className="eyebrow">YEARBOOK · CREATOR VIEW</div><h1>People behind the stories.</h1><p>Private research dashboard. Submitted answers are visible only to the creator.</p></div>
      <div className="admin-head-actions"><button className="button secondary" onClick={() => void load()} disabled={loading}><RefreshCw size={15}/> Refresh</button><button className="button secondary" onClick={logout}><LogOut size={15}/> Sign out</button></div>
    </header>
    {error && <div className="admin-error">{error}</div>}
    <section className="admin-stats">
      <article><span>TOTAL SUBMISSIONS</span><strong>{submissions.length}</strong></article>
      <article><span>YEARS REPRESENTED</span><strong>{years.length}</strong></article>
      <article><span>AVERAGE MONTH RATING</span><strong>{averageRating}<small>{averageRating === "—" ? "" : " / 10"}</small></strong></article>
    </section>
    <section className="admin-grid">
      <div className="admin-list-panel">
        <div className="admin-list-head"><div><div className="eyebrow">RESPONSE ARCHIVE</div><h2>Submissions <span>{filtered.length}</span></h2></div>
          <div className="admin-filters"><label className="admin-search"><Search size={15}/><input placeholder="Search answers…" value={query} onChange={(e) => setQuery(e.target.value)}/></label>
            <select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}><option value="all">All years</option>{years.map((year) => <option key={year}>{year}</option>)}</select></div>
        </div>
        {yearCounts.length > 0 && <div className="admin-year-bars">{yearCounts.map((item) => <div key={item.year}><span>{item.year}</span><div><i style={{ width: (item.count / maxCount * 100) + "%" }}/></div><b>{item.count}</b></div>)}</div>}
        <div className="admin-submission-list">{filtered.map((item) => <button key={item.id} className={"admin-submission " + (selected === item.id ? "active" : "")} onClick={() => setSelected(item.id)}>
          <span className="admin-submission-date">{new Date(item.createdAt).toLocaleString()}</span><strong>{item.year} Yearbook</strong><small>{item.theme || "No theme"} · {MONTHS.filter((month) => Object.values(item.answers?.[month] || {}).some(Boolean)).length} months with entries</small>
        </button>)}{filtered.length === 0 && <p className="admin-empty">{loading ? "Loading submissions…" : "No submissions match this view yet."}</p>}</div>
      </div>
      <aside className="admin-detail">
        {active ? <><div className="admin-detail-head"><div><div className="eyebrow">SUBMISSION DETAILS</div><h2>{active.year} <span>·</span> {active.theme || "Yearbook"}</h2><small>{new Date(active.createdAt).toLocaleString()}</small></div><button className="admin-delete" title="Delete submission" onClick={() => void remove(active.id)}><Trash2 size={16}/></button></div>
          {MONTHS.map((month) => {
            const entry = active.answers?.[month] || {};
            const populated = MONTH_FIELDS.filter(([key]) => Boolean(entry[key]));
            return populated.length ? <section className="admin-month" key={month}><h3>{month}</h3>{populated.map(([key,label]) => <div key={key}><b>{label}</b><p>{entry[key]}</p></div>)}</section> : null;
          })}
          <section className="admin-month"><h3>Annual recap</h3>{[["reflection","One-line recap"],["proud","Biggest flex"],["surprise","Biggest surprise"],["next","Next chapter"],["rating","Year rating"]].map(([key,label]) => active.annual?.[key] ? <div key={key}><b>{label}</b><p>{active.annual[key]}</p></div> : null)}</section>
        </> : <div className="admin-empty admin-detail-empty"><div className="admin-mark">Y</div><h2>Select a submission.</h2><p>Individual answers will appear here. No public access, no mystery spreadsheet.</p></div>}
      </aside>
    </section>
    <footer className="admin-footer">YEARBOOK · PRIVATE CREATOR DASHBOARD</footer>
  </main>;
}

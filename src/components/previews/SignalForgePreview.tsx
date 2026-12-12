"use client";

import { useMemo, useState } from "react";
import { LineChart, Pills, PreviewFrame, Status, walk } from "./kit";

type Cat = "all" | "News" | "Economic" | "Sector" | "Alternative";

const DATA = [
  { id: "d1", n: "Regional freight volumes", c: "Alternative", f: "Monthly", cov: "2016–present", lag: "~14 days", lic: "Licensed · internal research", ok: true, lim: "2 historical revisions; coverage limited to 3 regions", seed: 5 },
  { id: "d2", n: "Port throughput index", c: "Sector", f: "Weekly", cov: "2019–present", lag: "~5 days", lic: "Licensed · internal research", ok: true, lim: "Methodology change in 2021", seed: 17 },
  { id: "d3", n: "Industry news sentiment", c: "News", f: "Daily", cov: "2018–present", lag: "Same day", lic: "Licensed · redistribution restricted", ok: true, lim: "Source mix changed in 2022", seed: 29 },
  { id: "d4", n: "Industrial output (public)", c: "Economic", f: "Monthly", cov: "2005–present", lag: "~30 days", lic: "Public · open terms", ok: true, lim: "Subject to later revision", seed: 41 },
  { id: "d5", n: "Web-traffic panel (candidate)", c: "Alternative", f: "Daily", cov: "2021–present", lag: "~2 days", lic: "Licence under review", ok: false, lim: "Short history; panel composition unknown", seed: 53 },
] as const;

export function SignalForgePreview() {
  const [cat, setCat] = useState<Cat>("all");
  const [id, setId] = useState<string>("d1");
  const rows = DATA.filter((d) => cat === "all" || d.c === cat);
  const cur = DATA.find((d) => d.id === id) ?? DATA[0];
  const series = useMemo(() => walk(cur.seed, 60, 0.004, 0.03), [cur]);

  return (
    <PreviewFrame title="SignalForge · Freight & logistics research (fictional sources)" accent="#6FB59A">
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="num text-[0.6875rem] uppercase tracking-wider text-muted">Source catalogue</p>
          <Pills label="Filter by category" value={cat} onChange={(v) => { setCat(v); const f = DATA.find((d) => v === "all" || d.c === v); if (f) setId(f.id); }} options={[{ id: "all", label: "All" }, { id: "News", label: "News" }, { id: "Economic", label: "Economic" }, { id: "Sector", label: "Sector" }, { id: "Alternative", label: "Alternative" }]} />
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] text-[0.8125rem]">
            <caption className="sr-only">Dataset catalogue with category, frequency, coverage and approval status</caption>
            <thead><tr className="num border-b border-line text-[0.6875rem] uppercase tracking-wider text-muted">
              {["Dataset", "Category", "Freq.", "Coverage", "Approval"].map((h) => <th key={h} scope="col" className="px-3 py-2 text-left font-normal">{h}</th>)}
            </tr></thead>
            <tbody>
              {rows.map((d) => (
                <tr key={d.id} className={`border-b border-line/60 ${cur.id === d.id ? "bg-[rgba(111,181,154,0.07)]" : ""}`}>
                  <th scope="row" className="px-3 py-1 text-left font-normal">
                    <button type="button" aria-pressed={cur.id === d.id} onClick={() => setId(d.id)} className="min-h-9 text-left text-ink hover:text-amber">{d.n}</button>
                  </th>
                  <td className="px-3 py-2 text-ink2">{d.c}</td>
                  <td className="num px-3 py-2 text-ink2">{d.f}</td>
                  <td className="num px-3 py-2 text-ink2">{d.cov}</td>
                  <td className="px-3 py-2"><Status kind={d.ok ? "pos" : "amber"}>{d.ok ? "Approved" : "Pending"}</Status></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-[1.2fr_1fr]" aria-live="polite">
          <div className="border border-line bg-graphite p-4">
            <p className="text-[0.875rem] text-ink">{cur.n} <span className="num text-muted">· sample series, rebased</span></p>
            <LineChart label={`Sample series for ${cur.n}`} height={140} series={[{ name: cur.n, values: series, color: "#6FB59A" }]} fill />
          </div>
          <div className="border border-line bg-graphite p-4">
            <p className="num text-[0.6875rem] uppercase tracking-wider text-[#6FB59A]">Provenance & limitations</p>
            <dl className="mt-3 space-y-2 text-[0.8125rem]">
              {([["Source", "Fictional provider (sample)"], ["Licence", cur.lic], ["Publication lag", cur.lag], ["Known limitations", cur.lim]] as const).map(([k, v]) => (
                <div key={k}><dt className="num text-[0.6875rem] uppercase tracking-wider text-muted">{k}</dt><dd className="text-ink2">{v}</dd></div>
              ))}
            </dl>
            <p className="mt-3 border-t border-line pt-2 text-[0.75rem] text-muted">Observations are research prompts, not investment conclusions.</p>
          </div>
        </div>
      </div>
    </PreviewFrame>
  );
}

"use client";

import { useState } from "react";
import { Pills, PreviewFrame, Status } from "./kit";

type F = "all" | "open" | "confirmed" | "dismissed";

const DOCS = [
  ["Audited_FS_FY24.pdf", "Financial", "184 pp"],
  ["Facility_Schedule.pdf", "Financing", "22 pp"],
  ["Supplier_Agreement_A.pdf", "Contracts", "41 pp"],
  ["Board_Minutes_2024.pdf", "Corporate", "36 pp"],
];

const FINDINGS = [
  { id: "F-014", t: "Borrowings differ between statements and facility schedule", sev: "High", st: "open", a: ["Audited_FS_FY24.pdf · p.41", "“Total borrowings at year end: 118.4m”"], b: ["Facility_Schedule.pdf · p.7", "“Aggregate drawn amount: 121.9m”"] },
  { id: "F-021", t: "Change-of-control clause in supplier agreement", sev: "Medium", st: "confirmed", a: ["Supplier_Agreement_A.pdf · p.17", "“…may terminate upon a change of control of the Customer…”"], b: ["Board_Minutes_2024.pdf · p.9", "“Management noted dependency on Supplier A for 22% of volume.”"] },
  { id: "F-025", t: "Revenue note wording differs from segment table", sev: "Low", st: "dismissed", a: ["Audited_FS_FY24.pdf · p.58", "“Revenue by segment totals 412.0m”"], b: ["Audited_FS_FY24.pdf · p.63", "“Total revenue 412.0m (rounded)”"] },
  { id: "F-030", t: "Lease liabilities not reconciled between notes", sev: "Medium", st: "open", a: ["Audited_FS_FY24.pdf · p.72", "“Lease liabilities: 14.2m”"], b: ["Audited_FS_FY24.pdf · p.80", "“Right-of-use obligations: 16.0m”"] },
] as const;

export function DiligencePreview() {
  const [f, setF] = useState<F>("all");
  const [id, setId] = useState<string>("F-014");
  const list = FINDINGS.filter((x) => f === "all" || x.st === f);
  const cur = FINDINGS.find((x) => x.id === id) ?? FINDINGS[0];
  const kind = (s: string) => (s === "open" ? "amber" : s === "confirmed" ? "pos" : "neu") as "amber" | "pos" | "neu";

  return (
    <PreviewFrame title="DiligenceOS · Project Lantern data room (fictional)" accent="#E3C98F">
      <div className="grid md:grid-cols-[230px_1fr]">
        <div className="border-b border-line p-4 md:border-b-0 md:border-r">
          <p className="num text-[0.6875rem] uppercase tracking-wider text-muted">Document library</p>
          <ul className="mt-3 space-y-2">
            {DOCS.map((d) => (
              <li key={d[0]} className="border border-line bg-graphite p-2.5">
                <p className="truncate text-[0.8125rem] text-ink">{d[0]}</p>
                <p className="num mt-0.5 text-[0.6875rem] text-muted">{d[1]} · {d[2]}</p>
              </li>
            ))}
          </ul>
          <div className="mt-4 border-t border-line pt-3">
            <p className="num text-[0.6875rem] uppercase tracking-wider text-muted">Request list</p>
            <p className="num mt-1 text-[0.8125rem] text-ink2">19 / 24 received · 3 missing</p>
          </div>
        </div>
        <div className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="num text-[0.6875rem] uppercase tracking-wider text-muted">Findings</p>
            <Pills label="Filter findings by status" value={f} onChange={(v) => { setF(v); const first = FINDINGS.find((x) => v === "all" || x.st === v); if (first) setId(first.id); }} options={[{ id: "all", label: "All" }, { id: "open", label: "Open" }, { id: "confirmed", label: "Confirmed" }, { id: "dismissed", label: "Dismissed" }]} />
          </div>
          <ul className="mt-3 space-y-1.5">
            {list.map((x) => (
              <li key={x.id}>
                <button type="button" aria-pressed={cur.id === x.id} onClick={() => setId(x.id)} className={`flex w-full items-center justify-between gap-3 border p-3 text-left ${cur.id === x.id ? "border-amber bg-[rgba(210,166,83,0.06)]" : "border-line hover:border-[#4a4f58]"}`}>
                  <span className="min-w-0"><span className="num mr-2 text-[0.75rem] text-amber">{x.id}</span><span className="text-[0.8125rem] text-ink">{x.t}</span></span>
                  <Status kind={kind(x.st)}>{x.st}</Status>
                </button>
              </li>
            ))}
            {list.length === 0 && <li className="text-[0.8125rem] text-muted">No findings in this view.</li>}
          </ul>

          <div className="mt-4 border border-line bg-graphite p-4" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[0.9375rem] font-medium text-ink">{cur.id} · {cur.t}</p>
              <span className="num text-[0.6875rem] uppercase tracking-wider text-ink2">Severity: {cur.sev}</span>
            </div>
            <p className="num mt-3 text-[0.6875rem] uppercase tracking-wider text-muted">Evidence (2 passages)</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {[cur.a, cur.b].map((e) => (
                <blockquote key={e[0]} className="border-l-2 border-amber bg-surface p-3">
                  <p className="num text-[0.6875rem] text-amber">{e[0]}</p>
                  <p className="mt-1.5 text-[0.8125rem] italic leading-relaxed text-ink2">{e[1]}</p>
                </blockquote>
              ))}
            </div>
            <p className="num mt-3 text-[0.75rem] text-muted">Status: {cur.st} · Reviewer: {cur.st === "open" ? "unassigned" : "sample reviewer"} · Verify against original document</p>
          </div>
        </div>
      </div>
    </PreviewFrame>
  );
}

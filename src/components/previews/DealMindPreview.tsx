"use client";

import { useMemo, useState } from "react";
import { Metric, PreviewFrame, Tabs } from "./kit";

type Tab = "profile" | "comps" | "valuation";

const FIN = [
  ["Revenue", "341.2", "376.5", "412.0", "p.58"],
  ["EBITDA", "56.9", "67.1", "75.8", "p.58"],
  ["EBITDA margin", "16.7%", "17.8%", "18.4%", "calc."],
  ["Net debt", "88.0", "81.4", "74.9", "p.62"],
];

const COMPS = [
  { n: "Harbourline Systems", ev: 11.4, rev: 2.6, m: 22.8 },
  { n: "Calder Logistics Tech", ev: 13.6, rev: 3.4, m: 25.1 },
  { n: "Norvale Freight Data", ev: 9.1, rev: 1.7, m: 18.9 },
  { n: "Tessen Routing", ev: 12.2, rev: 2.9, m: 23.8 },
  { n: "Alder Fleet Software", ev: 10.3, rev: 2.1, m: 20.4 },
  { n: "Quillon Supply Cloud", ev: 11.9, rev: 3.0, m: 25.3 },
];

const RANGES = [
  { id: "comps", label: "Trading comparables (EV/EBITDA)", lo: 680, hi: 900, note: "Peer range 9.1x–13.6x applied to FY24 EBITDA; peer 3 excluded for differing accounting basis." },
  { id: "prec", label: "Precedent transactions", lo: 740, hi: 980, note: "Six hypothetical precedents; control premia embedded. Reviewer to confirm comparability." },
  { id: "dcf", label: "DCF (base case)", lo: 640, hi: 860, note: "Discount rate 9.0–10.0%, terminal growth 1.5–2.5%. All assumptions pending reviewer sign-off." },
  { id: "range", label: "52-week trading range", lo: 590, hi: 730, note: "Sample reference only." },
];

export function DealMindPreview() {
  const [tab, setTab] = useState<Tab>("profile");
  const [sort, setSort] = useState<{ k: "n" | "ev" | "rev" | "m"; dir: 1 | -1 }>({ k: "ev", dir: -1 });
  const [rid, setRid] = useState("comps");

  const rows = useMemo(
    () => [...COMPS].sort((a, b) => (sort.k === "n" ? a.n.localeCompare(b.n) : a[sort.k] - b[sort.k]) * sort.dir),
    [sort],
  );
  const median = (k: "ev" | "rev" | "m") => {
    const v = COMPS.map((c) => c[k]).sort((a, b) => a - b);
    return ((v[2] + v[3]) / 2).toFixed(1);
  };
  const th = (k: "n" | "ev" | "rev" | "m", label: string, right = true) => (
    <th scope="col" aria-sort={sort.k === k ? (sort.dir === 1 ? "ascending" : "descending") : "none"} className={`px-3 py-2 font-normal ${right ? "text-right" : "text-left"}`}>
      <button type="button" className="num uppercase tracking-wider text-muted hover:text-ink" onClick={() => setSort((s) => ({ k, dir: s.k === k ? (s.dir === 1 ? -1 : 1) : -1 }))}>
        {label} {sort.k === k ? (sort.dir === 1 ? "▲" : "▼") : ""}
      </button>
    </th>
  );
  const range = RANGES.find((r) => r.id === rid)!;
  const scale = (v: number) => ((v - 500) / 600) * 100;

  return (
    <PreviewFrame title="DealMind AI · Project Lantern (fictional)" accent="#D2A653">
      <Tabs label="DealMind workspace views" value={tab} onChange={setTab} tabs={[{ id: "profile", label: "Company profile" }, { id: "comps", label: "Comparables" }, { id: "valuation", label: "Valuation" }]} />
      <div className="p-4 sm:p-5">
        {tab === "profile" && (
          <div className="space-y-5">
            <div>
              <p className="text-[1.0625rem] font-medium text-ink">Meridian Freight Systems plc</p>
              <p className="mt-1 text-[0.8125rem] text-ink2">Regional logistics software · fictional company · profile statements linked to source</p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Metric label="Revenue FY24" value="412.0m" />
              <Metric label="EBITDA margin" value="18.4%" />
              <Metric label="Revenue growth" value="+9.4%" tone="pos" />
              <Metric label="Net debt / EBITDA" value="1.0x" />
            </div>
            <div className="overflow-x-auto">
              <table className="num w-full min-w-[460px] text-[0.8125rem]">
                <caption className="sr-only">Financial summary in millions, with source page references</caption>
                <thead><tr className="border-b border-line text-[0.6875rem] uppercase tracking-wider text-muted">
                  <th scope="col" className="px-3 py-2 text-left font-normal">Line item</th>
                  <th scope="col" className="px-3 py-2 text-right font-normal">FY22</th><th scope="col" className="px-3 py-2 text-right font-normal">FY23</th><th scope="col" className="px-3 py-2 text-right font-normal">FY24</th><th scope="col" className="px-3 py-2 text-right font-normal">Source</th></tr></thead>
                <tbody>
                  {FIN.map((r) => (
                    <tr key={r[0]} className="border-b border-line/60 text-ink2">
                      <th scope="row" className="px-3 py-2 text-left font-normal text-ink">{r[0]}</th>
                      <td className="px-3 py-2 text-right">{r[1]}</td><td className="px-3 py-2 text-right">{r[2]}</td><td className="px-3 py-2 text-right text-ink">{r[3]}</td>
                      <td className="px-3 py-2 text-right text-amber">{r[4]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="border-l-2 border-amber pl-3 text-[0.8125rem] text-ink2">Open item: lease liabilities treated differently in notes 14 and 22 — flagged for analyst review.</p>
          </div>
        )}

        {tab === "comps" && (
          <div className="overflow-x-auto">
            <table className="num w-full min-w-[480px] text-[0.8125rem]">
              <caption className="sr-only">Hypothetical comparable companies, sortable by column</caption>
              <thead><tr className="border-b border-line">{th("n", "Company", false)}{th("ev", "EV/EBITDA")}{th("rev", "EV/Rev")}{th("m", "Margin %")}</tr></thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.n} className="border-b border-line/60 text-ink2">
                    <th scope="row" className="px-3 py-2 text-left font-normal text-ink">{c.n}</th>
                    <td className="px-3 py-2 text-right">{c.ev.toFixed(1)}x</td><td className="px-3 py-2 text-right">{c.rev.toFixed(1)}x</td><td className="px-3 py-2 text-right">{c.m.toFixed(1)}</td>
                  </tr>
                ))}
                <tr className="bg-graphite text-ink">
                  <th scope="row" className="px-3 py-2 text-left font-medium">Median</th>
                  <td className="px-3 py-2 text-right">{median("ev")}x</td><td className="px-3 py-2 text-right">{median("rev")}x</td><td className="px-3 py-2 text-right">{median("m")}</td>
                </tr>
              </tbody>
            </table>
            <p className="mt-3 text-[0.75rem] text-muted">Peer selection and metric definitions require analyst review. Click a column heading to sort.</p>
          </div>
        )}

        {tab === "valuation" && (
          <div>
            <p className="num mb-4 text-[0.6875rem] uppercase tracking-wider text-muted">Enterprise value range (m) — select a method</p>
            <ul className="space-y-2">
              {RANGES.map((r) => (
                <li key={r.id}>
                  <button type="button" onClick={() => setRid(r.id)} aria-pressed={rid === r.id} className={`block w-full border p-3 text-left ${rid === r.id ? "border-amber bg-[rgba(210,166,83,0.06)]" : "border-line hover:border-[#4a4f58]"}`}>
                    <span className="flex justify-between text-[0.8125rem] text-ink"><span>{r.label}</span><span className="num text-ink2">{r.lo}–{r.hi}</span></span>
                    <span className="relative mt-2 block h-3 bg-graphite">
                      <span className="absolute inset-y-0 bg-amber" style={{ left: `${scale(r.lo)}%`, width: `${scale(r.hi) - scale(r.lo)}%`, opacity: rid === r.id ? 1 : 0.55 }} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-4 border border-line bg-graphite p-4 text-[0.875rem] text-ink2" aria-live="polite">
              <p className="text-ink">{range.label}</p>
              <p className="mt-1">{range.note}</p>
              <p className="num mt-2 text-[0.75rem] text-amber">Status: assumptions pending professional review</p>
            </div>
          </div>
        )}
      </div>
    </PreviewFrame>
  );
}

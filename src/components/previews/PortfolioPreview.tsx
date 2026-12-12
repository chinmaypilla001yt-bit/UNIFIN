"use client";

import { useMemo, useState } from "react";
import { LineChart, Metric, Pills, PreviewFrame, Tabs, walk } from "./kit";

type Tab = "allocation" | "performance" | "exposure" | "scenarios";

const ALLOC = [
  { n: "Global equities", w: 38, c: "#A89F8D", beta: 1.0 },
  { n: "Credit", w: 26, c: "#D2A653", beta: 0.35 },
  { n: "Real assets", w: 20, c: "#6C6F75", beta: 0.5 },
  { n: "Cash & equivalents", w: 16, c: "#39A982", beta: 0 },
];

const SECTORS = [
  ["Industrials", 24, 18], ["Technology", 19, 22], ["Financials", 15, 16], ["Health care", 12, 13], ["Energy", 9, 6], ["Utilities", 7, 5],
] as const;

const SCEN = [
  { id: "eq", label: "Equities −10%", eq: -0.10, rate: 0 },
  { id: "rate", label: "Rates +100bp", eq: -0.03, rate: -0.035 },
  { id: "combo", label: "Combined shock", eq: -0.10, rate: -0.035 },
];

export function PortfolioPreview() {
  const [tab, setTab] = useState<Tab>("allocation");
  const [sel, setSel] = useState(0);
  const [range, setRange] = useState<"1Y" | "3Y">("3Y");
  const [sortBy, setSortBy] = useState<"w" | "diff">("w");
  const [sc, setSc] = useState("combo");

  const r = 56, c = 2 * Math.PI * r;
  const offsets = ALLOC.map((_, i) => ALLOC.slice(0, i).reduce((s, a) => s + (a.w / 100) * c, 0));
  const port = useMemo(() => walk(7, 756, 0.00036, 0.0045), []);
  const bench = useMemo(() => walk(9, 756, 0.0003, 0.0052), []);
  const n = range === "1Y" ? 252 : 756;
  const rebase = (v: number[]) => v.slice(-n).map((x) => (x / v[v.length - n]) * 100);
  const p = rebase(port), b = rebase(bench);

  const sectors = [...SECTORS].sort((a, z) => (sortBy === "w" ? z[1] - a[1] : Math.abs(z[1] - z[2]) - Math.abs(a[1] - a[2])));
  const scen = SCEN.find((s) => s.id === sc)!;
  const impact = ALLOC.map((a) => ({ n: a.n, v: a.n === "Global equities" ? scen.eq : a.n === "Credit" ? scen.rate * 0.7 + scen.eq * 0.25 : a.n === "Real assets" ? scen.rate * 0.8 + scen.eq * 0.3 : 0 }));
  const total = impact.reduce((s, x, i) => s + x.v * (ALLOC[i].w / 100), 0);
  const fmt = (x: number) => `${(x * 100).toFixed(1)}%`;

  return (
    <PreviewFrame title="PortfolioOS · Sample multi-asset portfolio (hypothetical)" accent="#A89F8D">
      <Tabs label="PortfolioOS views" value={tab} onChange={setTab} tabs={[{ id: "allocation", label: "Allocation" }, { id: "performance", label: "Performance" }, { id: "exposure", label: "Exposure" }, { id: "scenarios", label: "Scenarios" }]} />
      <div className="p-4 sm:p-5">
        {tab === "allocation" && (
          <div className="grid items-center gap-6 sm:grid-cols-[200px_1fr]">
            <svg viewBox="0 0 160 160" className="mx-auto h-auto w-full max-w-[200px]" role="img" aria-label="Allocation donut chart, sample data">
              <g transform="translate(80 80) rotate(-90)">
                {ALLOC.map((a, i) => {
                  const dash = (a.w / 100) * c;
                  return <circle key={a.n} r={r} fill="none" stroke={a.c} strokeWidth={sel === i ? 26 : 20} strokeDasharray={`${dash - 2} ${c}`} strokeDashoffset={-offsets[i]} style={{ transition: "stroke-width .2s" }} />;
                })}
              </g>
              <text x="80" y="78" textAnchor="middle" fill="#F0EFEA" fontSize="18" fontFamily="var(--font-mono)">{ALLOC[sel].w}%</text>
              <text x="80" y="94" textAnchor="middle" fill="#B4B5B7" fontSize="8" fontFamily="var(--font-mono)">{ALLOC[sel].n}</text>
            </svg>
            <ul className="space-y-2">
              {ALLOC.map((a, i) => (
                <li key={a.n}>
                  <button type="button" aria-pressed={sel === i} onClick={() => setSel(i)} className={`flex w-full items-center justify-between gap-3 border p-3 text-left text-[0.8125rem] ${sel === i ? "border-amber bg-[rgba(210,166,83,0.06)]" : "border-line hover:border-[#4a4f58]"}`}>
                    <span className="flex items-center gap-3 text-ink"><span aria-hidden className="h-3 w-3" style={{ background: a.c }} />{a.n}</span>
                    <span className="num text-ink2">{a.w}%</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {tab === "performance" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[0.8125rem] text-ink2">Hypothetical portfolio vs. sample benchmark, rebased to 100</p>
              <Pills label="Time range" value={range} onChange={setRange} options={[{ id: "1Y", label: "1Y" }, { id: "3Y", label: "3Y" }]} />
            </div>
            <LineChart label="Portfolio and benchmark, sample data" series={[{ name: "Portfolio", values: p, color: "#D2A653" }, { name: "Benchmark", values: b, color: "#858990", dashed: true }]} fill />
            <div className="grid grid-cols-3 gap-2">
              <Metric label="Portfolio" value={fmt(p[p.length - 1] / 100 - 1)} tone={p[p.length - 1] >= 100 ? "pos" : "neg"} />
              <Metric label="Benchmark" value={fmt(b[b.length - 1] / 100 - 1)} tone={b[b.length - 1] >= 100 ? "pos" : "neg"} />
              <Metric label="Relative" value={fmt(p[p.length - 1] / 100 - b[b.length - 1] / 100)} tone={p[p.length - 1] >= b[b.length - 1] ? "pos" : "neg"} />
            </div>
            <p className="text-[0.75rem] text-muted">Hypothetical series; not actual performance. Attribution method documented per report.</p>
          </div>
        )}

        {tab === "exposure" && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[0.8125rem] text-ink2">Sector exposure vs. benchmark (% of equities)</p>
              <Pills label="Sort sectors" value={sortBy} onChange={setSortBy} options={[{ id: "w", label: "By weight" }, { id: "diff", label: "By active weight" }]} />
            </div>
            <ul className="mt-4 space-y-3">
              {sectors.map(([n, w, bm]) => {
                const d = w - bm;
                return (
                  <li key={n} className="grid grid-cols-[100px_1fr_70px] items-center gap-3 text-[0.8125rem]">
                    <span className="text-ink">{n}</span>
                    <span className="relative block h-3 bg-graphite">
                      <span className="absolute inset-y-0 left-0 bg-[#A89F8D]" style={{ width: `${w * 3}%` }} />
                      <span className="absolute -inset-y-1 w-0.5 bg-ink" style={{ left: `${bm * 3}%` }} aria-hidden />
                    </span>
                    <span className={`num text-right ${d > 3 ? "text-neg" : "text-ink2"}`}>{d > 0 ? "+" : ""}{d}pp{d > 3 ? " ▲" : ""}</span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 text-[0.75rem] text-muted">Marker line = benchmark weight. ▲ marks active weight above the sample review threshold (3pp).</p>
          </div>
        )}

        {tab === "scenarios" && (
          <div>
            <fieldset>
              <legend className="num mb-2 text-[0.6875rem] uppercase tracking-wider text-muted">Hypothetical scenario</legend>
              <div className="flex flex-wrap gap-2">
                {SCEN.map((s) => (
                  <label key={s.id} className={`flex min-h-10 cursor-pointer items-center gap-2 border px-3 text-[0.8125rem] ${sc === s.id ? "border-amber bg-[rgba(210,166,83,0.1)] text-ink" : "border-line text-ink2"}`}>
                    <input type="radio" name="scenario" className="accent-[#D2A653]" checked={sc === s.id} onChange={() => setSc(s.id)} />
                    {s.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="mt-4 overflow-x-auto" aria-live="polite">
              <table className="num w-full min-w-[360px] text-[0.8125rem]">
                <caption className="sr-only">Hypothetical sensitivity by sleeve</caption>
                <thead><tr className="border-b border-line text-[0.6875rem] uppercase tracking-wider text-muted"><th scope="col" className="px-3 py-2 text-left font-normal">Sleeve</th><th scope="col" className="px-3 py-2 text-right font-normal">Weight</th><th scope="col" className="px-3 py-2 text-right font-normal">Sensitivity</th></tr></thead>
                <tbody>
                  {impact.map((x, i) => (
                    <tr key={x.n} className="border-b border-line/60"><th scope="row" className="px-3 py-2 text-left font-normal text-ink">{x.n}</th><td className="px-3 py-2 text-right text-ink2">{ALLOC[i].w}%</td><td className={`px-3 py-2 text-right ${x.v < 0 ? "text-neg" : "text-ink2"}`}>{fmt(x.v)}</td></tr>
                  ))}
                  <tr className="bg-graphite text-ink"><th scope="row" className="px-3 py-2 text-left font-medium">Portfolio (model-based)</th><td className="px-3 py-2 text-right">100%</td><td className="px-3 py-2 text-right text-neg">{fmt(total)}</td></tr>
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[0.75rem] text-muted">Computed from documented, simplified sensitivities. A hypothetical scenario — not a forecast or a guarantee of future performance.</p>
          </div>
        )}
      </div>
    </PreviewFrame>
  );
}

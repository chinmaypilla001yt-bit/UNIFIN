"use client";

import { useMemo, useState } from "react";
import { LineChart, Metric, Pills, PreviewFrame, Status, Tabs, walk } from "./kit";

type Tab = "backtest" | "robust" | "validation";
type Range = "1Y" | "3Y" | "5Y";

const N = 1260;
const STRAT = walk(11, N, 0.00032, 0.0062);
const BENCH = walk(23, N, 0.00028, 0.0072);

function stats(v: number[]) {
  const rets = v.slice(1).map((x, i) => x / v[i] - 1);
  const mean = rets.reduce((a, b) => a + b, 0) / rets.length;
  const sd = Math.sqrt(rets.reduce((a, b) => a + (b - mean) ** 2, 0) / rets.length);
  let peak = v[0];
  let mdd = 0;
  const dd = v.map((x) => {
    peak = Math.max(peak, x);
    const d = x / peak - 1;
    mdd = Math.min(mdd, d);
    return d;
  });
  return { total: v[v.length - 1] / v[0] - 1, vol: sd * Math.sqrt(252), sharpe: (mean / sd) * Math.sqrt(252), mdd, dd };
}

const LOOK = [40, 60, 80, 100, 120];
const THR = [0.5, 1.0, 1.5, 2.0];
const grid = (l: number, t: number) => {
  const peak = Math.exp(-(((l - 80) / 28) ** 2 + ((t - 1.0) / 0.55) ** 2));
  return 0.1 + peak * 0.95 + Math.sin(l * 0.37 + t * 3.1) * 0.08;
};

export function QuantPilotPreview() {
  const [tab, setTab] = useState<Tab>("backtest");
  const [range, setRange] = useState<Range>("3Y");
  const [cell, setCell] = useState<[number, number]>([80, 1.0]);

  const slice = range === "1Y" ? 252 : range === "3Y" ? 756 : N;
  const s = useMemo(() => STRAT.slice(-slice), [slice]);
  const b = useMemo(() => BENCH.slice(-slice), [slice]);
  const norm = (v: number[]) => v.map((x) => (x / v[0]) * 100);
  const ss = stats(s);
  const bs = stats(b);
  const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

  return (
    <PreviewFrame title="QuantPilot AI · Study QP-0148 (hypothetical)" accent="#C4C7CC">
      <Tabs label="QuantPilot views" value={tab} onChange={setTab} tabs={[{ id: "backtest", label: "Backtest" }, { id: "robust", label: "Robustness" }, { id: "validation", label: "Validation report" }]} />
      <div className="p-4 sm:p-5">
        {tab === "backtest" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[0.8125rem] text-ink2">Hypothetical strategy vs. benchmark · rebased to 100 · computed deterministically from sample series</p>
              <Pills label="Time range" value={range} onChange={setRange} options={[{ id: "1Y", label: "1Y" }, { id: "3Y", label: "3Y" }, { id: "5Y", label: "5Y" }]} />
            </div>
            <LineChart label={`Equity curves, ${range}`} series={[{ name: "Strategy", values: norm(s), color: "#C4C7CC" }, { name: "Benchmark", values: norm(b), color: "#858990", dashed: true }]} fill />
            <div className="num flex gap-4 text-[0.6875rem] text-muted"><span><span className="text-ink2">━</span> Strategy</span><span>╌ Benchmark</span></div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Metric label="Total return" value={pct(ss.total)} tone={ss.total >= 0 ? "pos" : "neg"} />
              <Metric label="Ann. volatility" value={pct(ss.vol)} />
              <Metric label="Sharpe (sample)" value={ss.sharpe.toFixed(2)} />
              <Metric label="Max drawdown" value={pct(ss.mdd)} tone="neg" />
            </div>
            <LineChart label="Drawdown" height={90} series={[{ name: "Drawdown", values: ss.dd.map((d) => d * 100), color: "#D86C68" }]} fill />
            <p className="text-[0.75rem] text-muted">Benchmark: return {pct(bs.total)}, max drawdown {pct(bs.mdd)}. Hypothetical results — not real trading performance. Transaction-cost model v3 assumed.</p>
          </div>
        )}

        {tab === "robust" && (
          <div className="grid gap-5 md:grid-cols-[1.3fr_1fr]">
            <div>
              <p className="mb-3 text-[0.8125rem] text-ink2">Parameter sensitivity — sample risk-adjusted score by lookback (days) and entry threshold (σ). Select a cell.</p>
              <div role="group" aria-label="Sensitivity grid" className="grid gap-1" style={{ gridTemplateColumns: `auto repeat(${LOOK.length}, 1fr)` }}>
                <span />
                {LOOK.map((l) => <span key={l} className="num pb-1 text-center text-[0.6875rem] text-muted">{l}d</span>)}
                {THR.map((t) => (
                  <div key={t} className="contents">
                    <span className="num pr-2 text-right text-[0.6875rem] leading-[2.5rem] text-muted">{t.toFixed(1)}σ</span>
                    {LOOK.map((l) => {
                      const v = grid(l, t);
                      const on = cell[0] === l && cell[1] === t;
                      return (
                        <button key={l} type="button" aria-label={`Lookback ${l} days, threshold ${t} sigma, score ${v.toFixed(2)}`} aria-pressed={on} onClick={() => setCell([l, t])}
                          className={`num h-10 text-[0.75rem] text-ink ${on ? "outline outline-2 outline-ink" : ""}`} style={{ background: `rgba(210,166,83,${Math.max(0.05, Math.min(0.85, v * 0.8))})` }}>
                          {v.toFixed(2)}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
            <div className="border border-line bg-graphite p-4 text-[0.875rem] text-ink2" aria-live="polite">
              <p className="num text-[0.6875rem] uppercase tracking-wider text-muted">Selected</p>
              <p className="mt-1 text-ink">Lookback {cell[0]}d · threshold {cell[1].toFixed(1)}σ</p>
              <p className="num mt-2 text-xl text-ink">{grid(cell[0], cell[1]).toFixed(2)}</p>
              <p className="mt-3">Score drops sharply away from the central cell — a narrow peak is a common sign of possible parameter overfitting. Flagged for researcher review.</p>
              <p className="num mt-3 text-[0.75rem] text-amber">Trials logged: 148</p>
            </div>
          </div>
        )}

        {tab === "validation" && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-[0.8125rem]">
              <caption className="sr-only">Validation checklist with status, sample data</caption>
              <thead><tr className="num border-b border-line text-[0.6875rem] uppercase tracking-wider text-muted"><th scope="col" className="px-3 py-2 text-left font-normal">Check</th><th scope="col" className="px-3 py-2 text-left font-normal">Method</th><th scope="col" className="px-3 py-2 text-left font-normal">Status</th></tr></thead>
              <tbody className="text-ink2">
                {([
                  ["Out-of-sample consistency", "Hold-out 2023–24, deterministic", "neg", "Flag: OOS below IS"],
                  ["Multiple-testing adjustment", "148 trials, adjusted", "pos", "Applied"],
                  ["Survivorship bias", "Delisted names included", "pos", "Passed"],
                  ["Look-ahead bias", "Timestamp vs. availability", "amber", "2 fields to review"],
                  ["Cost sensitivity", "Costs ×2 scenario", "neg", "Edge not distinguishable"],
                  ["Researcher sign-off", "Documented review", "neu", "Pending"],
                ] as const).map((r) => (
                  <tr key={r[0]} className="border-b border-line/60"><th scope="row" className="px-3 py-2.5 text-left font-normal text-ink">{r[0]}</th><td className="px-3 py-2.5">{r[1]}</td><td className="px-3 py-2.5"><Status kind={r[2]}>{r[3]}</Status></td></tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-[0.75rem] text-muted">Every figure above is produced by deterministic code. Language models only assist with explanation and documentation.</p>
          </div>
        )}
      </div>
    </PreviewFrame>
  );
}

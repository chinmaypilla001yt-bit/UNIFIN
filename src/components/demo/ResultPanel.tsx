"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import type { DemoResult, Finding, ResultTable } from "@/lib/demo/models";
import { Charts } from "./charts";

const TONE: Record<Finding["tone"], { border: string; text: string; label: string }> = {
  high: { border: "border-neg/60", text: "text-neg", label: "High" },
  warn: { border: "border-amber/60", text: "text-amber", label: "Attention" },
  pos: { border: "border-pos/60", text: "text-pos", label: "Positive" },
  info: { border: "border-line", text: "text-ink2", label: "Observation" },
};

function Tone({ tone }: { tone: "pos" | "neg" | "amber" | "neu" }) {
  const map = { pos: "text-pos", neg: "text-neg", amber: "text-amber", neu: "text-ink2" } as const;
  const glyph = { pos: "▲", neg: "▼", amber: "●", neu: "○" } as const;
  return <span aria-hidden className={`num text-[0.625rem] ${map[tone]}`}>{glyph[tone]}</span>;
}

function TableBlock({ table }: { table: ResultTable }) {
  return (
    <div className="border border-line bg-graphite">
      {table.title && (
        <p className="num border-b border-line px-4 py-2.5 text-[0.6875rem] uppercase tracking-[0.12em] text-ink2">{table.title}</p>
      )}
      <div className="overflow-x-auto scroll-thin">
        <table className="w-full min-w-[520px] border-collapse text-left">
          <thead>
            <tr className="border-b border-line bg-panel/50">
              {table.columns.map((c, i) => (
                <th
                  key={`${c}-${i}`}
                  scope="col"
                  className={`num px-3 py-2 text-[0.625rem] font-normal uppercase tracking-wider text-muted ${table.align?.[i] === "r" ? "text-right" : ""}`}
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, ri) => (
              <tr key={ri} className={ri % 2 ? "bg-obsidian/25" : ""}>
                {row.map((cell, ci) => (
                  <td
                    key={ci}
                    className={`border-b border-line/60 px-3 py-2 align-top text-[0.8125rem] leading-snug ${ci === 0 ? "text-ink" : "num text-ink2"} ${table.align?.[ci] === "r" ? "text-right" : ""}`}
                  >
                    {cell === "" ? "—" : cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {table.foot && <p className="px-4 py-2 text-[0.6875rem] leading-snug text-muted">{table.foot}</p>}
    </div>
  );
}

function Review({ review }: { review: NonNullable<DemoResult["review"]> }) {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const reviewed = review.rows.filter((r) => checked[r.id]).length;
  const highOpen = review.rows.filter((r) => r.severity === "High" && !checked[r.id]).length;

  return (
    <section className="border border-line bg-graphite p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h3 className="num text-[0.6875rem] uppercase tracking-[0.12em] text-amber">{review.title}</h3>
        <p className="num text-[0.75rem] text-ink2">
          Reviewed {reviewed}/{review.rows.length} · High severity open {highOpen}
        </p>
      </div>
      <p className="mt-2 max-w-3xl text-[0.8125rem] leading-relaxed text-muted">{review.note}</p>
      <ul className="mt-4 divide-y divide-line border-t border-line">
        {review.rows.map((r) => (
          <li key={r.id} className="flex items-start gap-3 py-3">
            <input
              id={`review-${r.id}`}
              type="checkbox"
              checked={Boolean(checked[r.id])}
              onChange={(e) => setChecked((prev) => ({ ...prev, [r.id]: e.target.checked }))}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#d2a653]"
            />
            <label htmlFor={`review-${r.id}`} className="cursor-pointer">
              <span className="flex flex-wrap items-center gap-2">
                <span className="num text-[0.75rem] text-ink">{r.label}</span>
                <span className={`num border px-1.5 py-0.5 text-[0.625rem] uppercase tracking-wider ${r.severity === "High" ? "border-neg/60 text-neg" : "border-amber/60 text-amber"}`}>
                  {r.severity}
                </span>
                {checked[r.id] && (
                  <span className="num flex items-center gap-1 text-[0.625rem] uppercase tracking-wider text-pos">
                    <CheckCircle2 size={12} aria-hidden /> reviewed
                  </span>
                )}
              </span>
              <span className="mt-1 block text-[0.8125rem] leading-snug text-ink2">{r.detail}</span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ResultPanel({ result, accent }: { result: DemoResult; accent: string }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 border border-line bg-surface p-4 sm:p-6 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <p className="num text-[0.6875rem] uppercase tracking-[0.14em]" style={{ color: accent }}>Consolidated result</p>
          <p className="mt-2 text-xl leading-snug text-ink sm:text-2xl">{result.headline}</p>
          <ul className="mt-4 space-y-2">
            {result.summary.map((s) => (
              <li key={s} className="flex gap-3 text-[0.875rem] leading-relaxed text-ink2">
                <span aria-hidden className="mt-[0.6em] h-1 w-3 shrink-0" style={{ background: accent }} />
                {s}
              </li>
            ))}
          </ul>
        </div>
        <div className="grid grid-cols-2 gap-px self-start border border-line bg-line">
          {result.metrics.slice(0, 8).map((m) => (
            <div key={m.label} className="bg-graphite p-3">
              <p className="num text-[0.5625rem] uppercase tracking-wider text-muted">{m.label}</p>
              <p className="num mt-1 flex items-baseline gap-1.5 text-sm text-ink">
                {m.tone && <Tone tone={m.tone} />}
                {m.value}
              </p>
              {m.note && <p className="mt-0.5 text-[0.625rem] leading-snug text-muted">{m.note}</p>}
            </div>
          ))}
        </div>
      </div>

      {result.charts.length > 0 && <Charts charts={result.charts} accent={accent} />}

      <div className="space-y-4">
        {result.tables.map((t, i) => (
          <TableBlock key={`${t.title ?? "table"}-${i}`} table={t} />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {result.findings.map((f) => {
          const tone = TONE[f.tone];
          const Icon = f.tone === "high" ? AlertTriangle : f.tone === "pos" ? CheckCircle2 : Info;
          return (
            <article key={f.title} className={`border-l-2 bg-graphite p-4 ${tone.border}`}>
              <p className={`num flex items-center gap-2 text-[0.625rem] uppercase tracking-wider ${tone.text}`}>
                <Icon size={12} aria-hidden /> {tone.label}
              </p>
              <h3 className="mt-1.5 font-medium text-ink">{f.title}</h3>
              <p className="mt-1 text-[0.875rem] leading-relaxed text-ink2">{f.body}</p>
              {f.refs?.length ? <p className="num mt-2 text-[0.625rem] text-muted">Evidence: {f.refs.join(" · ")}</p> : null}
            </article>
          );
        })}
      </div>

      {result.review && <Review review={result.review} />}

      <div className="grid gap-4 lg:grid-cols-2">
        <details className="border border-line bg-graphite p-4">
          <summary className="num text-[0.6875rem] uppercase tracking-[0.12em] text-ink2 hover:text-ink">
            Assumptions and limitations ({result.assumptions.length})
          </summary>
          <ul className="mt-3 space-y-2">
            {result.assumptions.map((a) => (
              <li key={a} className="flex gap-3 text-[0.8125rem] leading-relaxed text-ink2">
                <span aria-hidden className="mt-[0.6em] h-1 w-1 shrink-0 bg-amber" />
                {a}
              </li>
            ))}
          </ul>
        </details>
        <details className="border border-line bg-graphite p-4">
          <summary className="num text-[0.6875rem] uppercase tracking-[0.12em] text-ink2 hover:text-ink">
            Source references ({result.sources.length})
          </summary>
          <ul className="mt-3 space-y-2">
            {result.sources.map((s) => (
              <li key={s} className="num text-[0.8125rem] leading-relaxed text-ink2">{s}</li>
            ))}
          </ul>
        </details>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ArrowLeft, UserCheck } from "lucide-react";
import { WORKFLOWS } from "@/data/site";
import { PRODUCT_MAP } from "@/data/products";
import { ProductIcon } from "./ProductIcon";

export function WorkflowViz() {
  const [w, setW] = useState(0);
  const [s, setS] = useState(0);
  const wf = WORKFLOWS[w];
  const step = wf.steps[s];
  const prod = PRODUCT_MAP[step.product];

  return (
    <div>
      <div role="tablist" aria-label="Illustrative workflows" className="flex flex-wrap gap-2">
        {WORKFLOWS.map((x, i) => (
          <button
            key={x.id}
            role="tab"
            aria-selected={i === w}
            onClick={() => { setW(i); setS(0); }}
            className={`min-h-11 border px-4 text-[0.875rem] transition-colors ${i === w ? "border-amber bg-[rgba(210,166,83,0.1)] text-ink" : "border-line text-ink2 hover:text-ink"}`}
          >
            <span className="num mr-2 text-amber">{String.fromCharCode(65 + i)}</span>{x.name}
          </button>
        ))}
      </div>

      <div className="mt-8" role="tabpanel">
        <ol className="grid gap-0 md:grid-flow-col md:auto-cols-fr" aria-label={`${wf.name} steps`}>
          {wf.steps.map((st, i) => {
            const p = PRODUCT_MAP[st.product];
            const on = i === s;
            const done = i < s;
            return (
              <li key={st.product + i} className="relative">
                <button
                  onClick={() => setS(i)}
                  aria-current={on ? "step" : undefined}
                  className={`relative flex min-h-16 w-full items-center gap-3 border p-4 text-left transition-all md:min-h-24 md:flex-col md:items-start md:justify-between md:border-r-0 md:last:border-r ${on ? "z-10 border-amber bg-[rgba(210,166,83,0.1)]" : done ? "border-line bg-graphite" : "border-line bg-surface hover:bg-graphite"}`}
                >
                  <span className="num text-[0.75rem] text-amber">{String(i + 1).padStart(2, "0")}</span>
                  <span className="flex items-center gap-2">
                    <span style={{ color: p.accent }}><ProductIcon slug={st.product} size={18} /></span>
                    <span className={`font-medium ${on ? "text-ink" : "text-ink2"}`}>{p.name}</span>
                  </span>
                  {done && <span className="num absolute right-3 top-3 text-[0.6875rem] text-pos">✓ reviewed</span>}
                </button>
              </li>
            );
          })}
        </ol>

        <div className="mt-px grid gap-px border border-line bg-line lg:grid-cols-[1.2fr_1fr_1fr]">
          <div className="bg-graphite p-6">
            <p className="eyebrow">Step {s + 1} · {prod.name}</p>
            <p className="mt-3 text-lg leading-snug text-ink">{step.purpose}</p>
            <Link href={`/products/${prod.slug}`} className="mt-4 inline-flex items-center gap-2 text-sm text-amber hover:underline">About {prod.name} <ArrowRight size={14} aria-hidden /></Link>
          </div>
          <div className="bg-graphite p-6">
            <p className="num text-[0.6875rem] uppercase tracking-wider text-muted">What enters</p>
            <p className="mt-2 text-[0.9rem] leading-relaxed text-ink2">{step.enters}</p>
            <p className="num mt-5 text-[0.6875rem] uppercase tracking-wider text-muted">What leaves</p>
            <p className="mt-2 text-[0.9rem] leading-relaxed text-ink2">{step.leaves}</p>
          </div>
          <div className="bg-surface p-6">
            <p className="flex items-center gap-2 text-[0.75rem] uppercase tracking-wider text-amber"><UserCheck size={16} aria-hidden /> Human review</p>
            <p className="mt-3 text-[0.9rem] leading-relaxed text-ink2">{step.human}</p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[0.8125rem] text-muted">Illustrative workflow. Not every institution uses every module, and not every workflow requires all of them.</p>
          <div className="flex gap-2">
            <button onClick={() => setS(Math.max(0, s - 1))} disabled={s === 0} className="btn btn-ghost !min-h-10 disabled:opacity-40"><ArrowLeft size={14} aria-hidden /> Previous</button>
            <button onClick={() => setS(Math.min(wf.steps.length - 1, s + 1))} disabled={s === wf.steps.length - 1} className="btn btn-ghost !min-h-10 disabled:opacity-40">Next <ArrowRight size={14} aria-hidden /></button>
          </div>
        </div>
      </div>
    </div>
  );
}

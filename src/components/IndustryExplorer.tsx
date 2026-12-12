"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { INDUSTRIES } from "@/data/industries";
import { PRODUCT_MAP } from "@/data/products";
import { ProductIcon } from "./ProductIcon";

export function IndustryExplorer() {
  const [idx, setIdx] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const ind = INDUSTRIES[idx];

  const onKey = (e: React.KeyboardEvent, i: number) => {
    let n = i;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") n = (i + 1) % INDUSTRIES.length;
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") n = (i - 1 + INDUSTRIES.length) % INDUSTRIES.length;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = INDUSTRIES.length - 1;
    else return;
    e.preventDefault();
    setIdx(n);
    refs.current[n]?.focus();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
      <div role="tablist" aria-label="Industries" aria-orientation="vertical" className="flex gap-2 overflow-x-auto pb-2 scroll-thin lg:flex-col lg:gap-0 lg:overflow-visible lg:border-l lg:border-line lg:pb-0">
        {INDUSTRIES.map((i, n) => {
          const on = n === idx;
          return (
            <button
              key={i.slug}
              ref={(el) => { refs.current[n] = el; }}
              role="tab"
              id={`ind-tab-${i.slug}`}
              aria-selected={on}
              aria-controls="ind-panel"
              tabIndex={on ? 0 : -1}
              onClick={() => setIdx(n)}
              onKeyDown={(e) => onKey(e, n)}
              className={`min-h-11 shrink-0 whitespace-nowrap border px-4 py-2.5 text-left text-[0.9375rem] transition-colors lg:-ml-px lg:whitespace-normal lg:border-0 lg:border-l-2 ${on ? "border-amber bg-[rgba(210,166,83,0.08)] text-ink lg:border-amber" : "border-line text-ink2 hover:text-ink lg:border-transparent"}`}
            >
              {i.name}
            </button>
          );
        })}
      </div>

      <div id="ind-panel" role="tabpanel" aria-labelledby={`ind-tab-${ind.slug}`} tabIndex={0} className="panel p-6 sm:p-8">
        <p className="eyebrow">{ind.group}</p>
        <h3 className="h-section mt-3 text-2xl text-ink sm:text-3xl">{ind.headline}</h3>
        <p className="mt-4 max-w-3xl leading-relaxed text-ink2">{ind.description}</p>

        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <div>
            <p className="num mb-3 text-[0.6875rem] uppercase tracking-wider text-muted">Common workflows</p>
            <ul className="flex flex-wrap gap-2">
              {ind.workflows.map((w) => <li key={w} className="border border-line px-2.5 py-1 text-[0.8125rem] text-ink2">{w}</li>)}
            </ul>
          </div>
          <div>
            <p className="num mb-3 text-[0.6875rem] uppercase tracking-wider text-muted">Typical challenges</p>
            <ul className="space-y-2 text-[0.9rem] text-ink2">
              {ind.challenges.map((c) => <li key={c} className="flex gap-3"><span aria-hidden className="mt-[0.65em] h-px w-3 shrink-0 bg-neg" />{c}</li>)}
            </ul>
          </div>
        </div>

        <div className="mt-8">
          <p className="num mb-3 text-[0.6875rem] uppercase tracking-wider text-muted">Relevant UNIFIN products</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {ind.products.map((p) => {
              const prod = PRODUCT_MAP[p.slug];
              return (
                <li key={p.slug}>
                  <Link href={`/products/${p.slug}`} className="hover-lift flex h-full gap-3 border border-line bg-surface p-4">
                    <span style={{ color: prod.accent }} className="mt-0.5 shrink-0"><ProductIcon slug={p.slug} size={18} /></span>
                    <span>
                      <span className="block text-ink">{prod.name}</span>
                      <span className="mt-1 block text-[0.8125rem] leading-snug text-ink2">{p.role}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="border-l-2 border-amber pl-4">
            <p className="num text-[0.6875rem] uppercase tracking-wider text-muted">Used independently</p>
            <p className="mt-1 text-[0.9rem] leading-relaxed text-ink2">{ind.independent}</p>
          </div>
          <div className="border-l-2 border-line pl-4">
            <p className="num text-[0.6875rem] uppercase tracking-wider text-muted">Used together</p>
            <p className="mt-1 text-[0.9rem] leading-relaxed text-ink2">{ind.together}</p>
          </div>
        </div>

        <div className="mt-8 border-t border-line pt-6">
          <p className="num mb-3 text-[0.6875rem] uppercase tracking-wider text-muted">{ind.workflow.name} — illustrative</p>
          <ol className="flex flex-wrap items-center gap-2">
            {ind.workflow.steps.map((s, i) => (
              <li key={s.product + i} className="flex items-center gap-2">
                <span className="border border-line bg-graphite px-3 py-1.5 text-[0.8125rem] text-ink" title={s.text}>
                  <span className="num mr-2 text-amber">{i + 1}</span>{PRODUCT_MAP[s.product].name}
                </span>
                {i < ind.workflow.steps.length - 1 && <ArrowRight size={14} className="text-muted" aria-hidden />}
              </li>
            ))}
          </ol>
          <ul className="mt-4 space-y-1.5 text-[0.875rem] text-ink2">
            {ind.workflow.steps.map((s, i) => <li key={i}><span className="num text-muted">{i + 1}.</span> {s.text}</li>)}
          </ul>
        </div>

        <p className="mt-6 text-[0.8125rem] text-muted">Not every institution requires every product. {ind.caution}</p>
        <Link href={`/solutions/${ind.slug}`} className="btn btn-primary mt-6">
          Explore {ind.name.toLowerCase()} solution <ArrowRight size={16} aria-hidden />
        </Link>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Check, Plus, RotateCcw, X, ArrowRight } from "lucide-react";
import { PRODUCTS, PRODUCT_MAP } from "@/data/products";
import { PAIRS, PRESETS, pairKey } from "@/data/site";
import type { ProductSlug } from "@/data/types";
import { ProductIcon } from "./ProductIcon";

const HEX = PRODUCTS.map((p, i) => {
  const a = ((-90 + i * 60) * Math.PI) / 180;
  return { slug: p.slug, x: 100 + 70 * Math.cos(a), y: 90 + 62 * Math.sin(a) };
});

export function Configurator() {
  const [sel, setSel] = useState<ProductSlug[]>(["dealmind", "diligence"]);

  const toggle = (s: ProductSlug) => setSel((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));

  const ordered = useMemo(() => PRODUCTS.filter((p) => sel.includes(p.slug)), [sel]);
  const groups = useMemo(() => Array.from(new Set(ordered.flatMap((p) => p.capabilityGroups))), [ordered]);
  const users = useMemo(() => Array.from(new Set(ordered.flatMap((p) => p.userGroups))), [ordered]);
  const pairs = useMemo(() => {
    const out: { a: ProductSlug; b: ProductSlug; text: string }[] = [];
    for (let i = 0; i < ordered.length; i++)
      for (let j = i + 1; j < ordered.length; j++) {
        const t = PAIRS[pairKey(ordered[i].slug, ordered[j].slug)];
        if (t) out.push({ a: ordered[i].slug, b: ordered[j].slug, text: t });
      }
    return out;
  }, [ordered]);

  const href = `/contact?products=${sel.join(",")}#enquiry`;
  const count = sel.length;

  const explanation =
    count === 0
      ? "Select one or more engines to see what the configuration can support."
      : count === 1
        ? `${ordered[0].name} can be adopted on its own: ${ordered[0].summary} Add another engine to see how workflows may connect.`
        : count === 6
          ? "All six engines together form the complete UNIFIN architecture: sourced research, evidence review, transaction analysis, quantitative validation, portfolio intelligence and governance on one shared foundation. Most institutions will not need every engine."
          : `${ordered.map((p) => p.name).join(", ").replace(/, ([^,]*)$/, " and $1")} can run independently, and — where workflows benefit — be connected through shared access control, provenance and review.`;

  return (
    <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr]">
      <div>
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <span className="num mr-1 text-[0.75rem] uppercase tracking-wider text-muted">Illustrative starting points:</span>
          {PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => setSel(p.products)}
              className="min-h-10 rounded-sm border border-line px-3 text-[0.8125rem] text-ink2 transition-colors hover:border-amber hover:text-ink"
            >
              {p.name}
            </button>
          ))}
        </div>

        <ul className="grid gap-3 sm:grid-cols-2" aria-label="Select UNIFIN products">
          {PRODUCTS.map((p) => {
            const on = sel.includes(p.slug);
            return (
              <li key={p.slug}>
                <div className={`relative flex h-full flex-col border p-5 transition-colors ${on ? "border-amber bg-[rgba(210,166,83,0.07)]" : "border-line bg-graphite hover:border-[#4a4f58]"}`}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(p.slug)}
                    className="flex w-full items-start gap-3 text-left"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-line bg-obsidian/60" style={{ color: p.accent }}>
                      <ProductIcon slug={p.slug} size={20} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium text-ink">{p.name}</span>
                      <span className="num block text-[0.6875rem] uppercase tracking-wider text-muted">{p.category}</span>
                    </span>
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center border ${on ? "border-amber bg-amber text-black" : "border-line text-ink2"}`}
                      aria-hidden
                    >
                      {on ? <Check size={15} /> : <Plus size={15} />}
                    </span>
                    <span className="sr-only">{on ? "Selected. Press to remove." : "Not selected. Press to add."}</span>
                  </button>
                  <p className="mt-4 text-[0.9rem] leading-relaxed text-ink2">{p.summary}</p>
                  <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Capability categories">
                    {p.capabilityGroups.slice(0, 3).map((g) => (
                      <li key={g} className="num border border-line px-2 py-0.5 text-[0.6875rem] text-ink2">{g}</li>
                    ))}
                  </ul>
                  <p className="mt-3 text-[0.8125rem] text-muted">For: {p.userGroups.slice(0, 2).join(", ")}</p>
                  <Link href={`/products/${p.slug}`} className="mt-4 inline-flex min-h-8 items-center gap-1.5 text-[0.8125rem] text-amber hover:underline">
                    Learn more about {p.name} <ArrowRight size={13} aria-hidden />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-[0.8125rem] leading-relaxed text-muted">
          Starting points are illustrative configurations, not mandatory bundles. Choose any one, two, three or more engines. UNIFIN does not publish prices, licensing terms or savings estimates on this site.
        </p>
      </div>

      <aside className="glass h-fit rounded-sm p-5 sm:p-6 lg:sticky lg:top-24" aria-labelledby="cfg-title">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 id="cfg-title" className="eyebrow">Your configuration</h3>
            <p className="mt-2 flex items-baseline gap-2" aria-live="polite">
              <span className="num text-4xl font-medium text-ink">{count}</span>
              <span className="text-ink2">of 6 engines selected</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSel([])}
            disabled={count === 0}
            className="flex min-h-10 items-center gap-2 border border-line px-3 text-[0.8125rem] text-ink2 hover:border-amber hover:text-ink disabled:opacity-40"
          >
            <RotateCcw size={14} aria-hidden /> Reset
          </button>
        </div>

        <svg viewBox="0 0 200 180" className="mx-auto mt-4 h-auto w-full max-w-[260px]" role="img" aria-label={`Connection map of ${count} selected products`}>
          {HEX.map((a, i) =>
            HEX.slice(i + 1).map((b) => {
              const live = sel.includes(a.slug) && sel.includes(b.slug);
              return <line key={a.slug + b.slug} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={live ? "#D2A653" : "#30343B"} strokeOpacity={live ? 0.9 : 0.35} strokeWidth={live ? 1.2 : 0.6} style={{ transition: "all .3s" }} />;
            }),
          )}
          {HEX.map((n) => {
            const on = sel.includes(n.slug);
            return (
              <g key={n.slug} style={{ transition: "all .3s" }}>
                <circle cx={n.x} cy={n.y} r="9" fill={on ? "#D2A653" : "#181B20"} stroke={on ? "#D2A653" : "#4a4f58"} />
                <text x={n.x} y={n.y + (n.y > 90 ? 22 : -14)} textAnchor="middle" fontSize="8" fill={on ? "#F0EFEA" : "#858990"} fontFamily="var(--font-mono)">
                  {PRODUCT_MAP[n.slug].name.replace(" AI", "")}
                </text>
              </g>
            );
          })}
        </svg>

        {count > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2" aria-label="Selected products">
            {ordered.map((p) => (
              <li key={p.slug}>
                <button
                  type="button"
                  onClick={() => toggle(p.slug)}
                  className="flex min-h-9 items-center gap-2 border border-amber/60 bg-[rgba(210,166,83,0.1)] px-3 text-[0.8125rem] text-ink hover:bg-[rgba(210,166,83,0.2)]"
                  aria-label={`Remove ${p.name}`}
                >
                  {p.name} <X size={13} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-5 text-[0.9375rem] leading-relaxed text-ink2" aria-live="polite">{explanation}</p>

        {count > 0 && (
          <div className="mt-5 grid gap-5 border-t border-line pt-5 text-[0.875rem]">
            <div>
              <p className="num mb-2 text-[0.6875rem] uppercase tracking-wider text-muted">Capability categories</p>
              <p className="leading-relaxed text-ink2">{groups.join(" · ")}</p>
            </div>
            <div>
              <p className="num mb-2 text-[0.6875rem] uppercase tracking-wider text-muted">Typical user groups</p>
              <p className="leading-relaxed text-ink2">{users.join(" · ")}</p>
            </div>
            {pairs.length > 0 && (
              <div>
                <p className="num mb-2 text-[0.6875rem] uppercase tracking-wider text-muted">Possible workflow connections ({pairs.length})</p>
                <ul className="max-h-56 space-y-3 overflow-y-auto pr-1 scroll-thin">
                  {pairs.map((p) => (
                    <li key={p.a + p.b} className="leading-relaxed text-ink2">
                      <span className="num text-[0.75rem] text-amber">{PRODUCT_MAP[p.a].name} ↔ {PRODUCT_MAP[p.b].name}</span>
                      <br />
                      {p.text}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-[0.75rem] text-muted">Proposed workflow connections in the intended platform design; not live integrations.</p>
              </div>
            )}
          </div>
        )}

        <Link
          href={count > 0 ? href : "/contact#enquiry"}
          className="btn btn-primary mt-6 w-full"
        >
          {count > 0 ? "Discuss this configuration" : "Discuss your requirements"} <ArrowRight size={16} aria-hidden />
        </Link>
      </aside>
    </div>
  );
}

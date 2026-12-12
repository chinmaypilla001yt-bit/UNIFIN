"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Eye } from "lucide-react";
import { LAYERS, LAYER_META } from "@/data/site";
import { PRODUCTS, PRODUCT_MAP } from "@/data/products";
import type { ProductSlug } from "@/data/types";
import { ProductIcon } from "./ProductIcon";

function Chip({ text, hi, dim }: { text: string; hi: boolean; dim: boolean }) {
  return (
    <li
      className={`border px-2.5 py-1.5 text-[0.8125rem] leading-snug transition-all duration-300 ${hi ? "border-amber bg-[rgba(210,166,83,0.12)] text-ink" : dim ? "border-line/60 text-muted opacity-60" : "border-line text-ink2"}`}
    >
      {hi && <span className="sr-only">Relevant: </span>}
      {text}
    </li>
  );
}

export function ArchitectureDiagram({ initial = "dealmind" }: { initial?: ProductSlug | null }) {
  const [sel, setSel] = useState<ProductSlug | null>(initial);
  const p = sel ? PRODUCT_MAP[sel] : null;
  const connected = new Set(p?.connections.map((c) => c.slug) ?? []);

  const chips = (key: "inputs" | "evidence" | "services" | "outputs") =>
    LAYERS[key].map((t, i) => <Chip key={t} text={t} hi={!!p && p.arch[key].includes(i)} dim={!!p && !p.arch[key].includes(i)} />);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Select a product to trace through the architecture">
        <span className="num mr-1 text-[0.75rem] uppercase tracking-wider text-muted">Trace a product:</span>
        {PRODUCTS.map((x) => (
          <button
            key={x.slug}
            type="button"
            aria-pressed={sel === x.slug}
            onClick={() => setSel(sel === x.slug ? null : x.slug)}
            className={`min-h-10 border px-3 text-[0.8125rem] transition-colors ${sel === x.slug ? "border-amber bg-[rgba(210,166,83,0.12)] text-ink" : "border-line text-ink2 hover:text-ink"}`}
          >
            {x.name}
          </button>
        ))}
      </div>

      <div className="relative mt-6 border border-line bg-surface">
        {LAYER_META.map((l, i) => (
          <div key={l.key} className={`grid gap-4 p-4 sm:p-6 md:grid-cols-[220px_1fr] ${i > 0 ? "border-t border-line" : ""} ${l.key === "engines" ? "bg-graphite" : ""}`}>
            <div>
              <p className="num text-amber">{l.n}</p>
              <h3 className="mt-1 text-[0.95rem] font-medium text-ink">{l.title}</h3>
              <p className="mt-1.5 hidden text-[0.8125rem] leading-snug text-muted md:block">{l.text}</p>
            </div>
            {l.key === "engines" ? (
              <ul className="grid grid-cols-2 gap-2 lg:grid-cols-3">
                {PRODUCTS.map((x) => {
                  const isSel = sel === x.slug;
                  const isCon = connected.has(x.slug);
                  return (
                    <li key={x.slug}>
                      <button
                        type="button"
                        onClick={() => setSel(isSel ? null : x.slug)}
                        aria-pressed={isSel}
                        className={`flex min-h-14 w-full items-center gap-2.5 border px-3 py-2.5 text-left transition-all duration-300 ${isSel ? "border-amber bg-[rgba(210,166,83,0.16)]" : isCon ? "border-amber/60 border-dashed bg-[rgba(210,166,83,0.05)]" : p ? "border-line/60 opacity-60" : "border-line"}`}
                      >
                        <span style={{ color: x.accent }} className="shrink-0"><ProductIcon slug={x.slug} size={18} /></span>
                        <span className="min-w-0">
                          <span className="block text-[0.875rem] font-medium text-ink">{x.name}</span>
                          {isCon && <span className="num block text-[0.625rem] uppercase tracking-wider text-amber">proposed connection</span>}
                          {isSel && <span className="num block text-[0.625rem] uppercase tracking-wider text-amber">selected</span>}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <ul className="flex flex-wrap content-start gap-2">{chips(l.key as "inputs" | "evidence" | "services" | "outputs")}</ul>
            )}
          </div>
        ))}
        <div className="flex items-center gap-3 border-t border-dashed border-amber/50 bg-[rgba(210,166,83,0.05)] px-4 py-3 text-[0.8125rem] text-ink2 sm:px-6">
          <Eye size={16} className="shrink-0 text-amber" aria-hidden />
          <span>Outputs return to human professionals for review, challenge and decision — every layer is designed around that loop.</span>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1fr]" aria-live="polite">
        {p ? (
          <>
            <div className="panel p-6">
              <p className="eyebrow">{p.name} in the architecture</p>
              <dl className="mt-4 space-y-4 text-[0.9rem]">
                <div><dt className="num text-[0.6875rem] uppercase tracking-wider text-muted">Relevant inputs</dt><dd className="mt-1 text-ink2">{p.arch.inputs.map((i) => LAYERS.inputs[i]).join(" · ")}</dd></div>
                <div><dt className="num text-[0.6875rem] uppercase tracking-wider text-muted">Shared services it may use</dt><dd className="mt-1 text-ink2">{p.arch.services.map((i) => LAYERS.services[i]).join(" · ")}</dd></div>
                <div><dt className="num text-[0.6875rem] uppercase tracking-wider text-muted">Outputs</dt><dd className="mt-1 text-ink2">{p.arch.outputs.map((i) => LAYERS.outputs[i]).join(" · ")}</dd></div>
              </dl>
              <Link href={`/products/${p.slug}`} className="mt-5 inline-flex items-center gap-2 text-sm text-amber hover:underline">Read the {p.name} page <ArrowRight size={14} aria-hidden /></Link>
            </div>
            <div className="panel p-6">
              <p className="eyebrow">Potential connections</p>
              <ul className="mt-4 space-y-3 text-[0.9rem]">
                {p.connections.map((c) => (
                  <li key={c.slug} className="text-ink2"><span className="text-ink">{PRODUCT_MAP[c.slug].name}</span> — {c.why}</li>
                ))}
              </ul>
            </div>
          </>
        ) : (
          <p className="panel p-6 text-ink2 lg:col-span-2">Select a product to highlight its relevant inputs, shared services, outputs and potential connections.</p>
        )}
      </div>
      <p className="mt-4 text-[0.8125rem] leading-relaxed text-muted">
        This diagram shows the intended platform design. Connections and integrations are proposed workflow relationships; none are presented as live or implemented unless stated.
      </p>
    </div>
  );
}

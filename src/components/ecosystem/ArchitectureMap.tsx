"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowDown } from "lucide-react";
import type { ProductSlug } from "@/data/types";
import { PRODUCT_MAP } from "@/data/products";
import { ProductIcon } from "@/components/ProductIcon";
import { ECO_NODES, ECO_NODE_MAP } from "@/lib/ecosystem/products";

const POS: Record<ProductSlug, { x: number; y: number }> = {
  signalforge: { x: 55, y: 34 },
  quantpilot: { x: 365, y: 34 },
  audittrail: { x: 675, y: 34 },
  diligence: { x: 55, y: 220 },
  dealmind: { x: 365, y: 220 },
  portfolio: { x: 675, y: 220 },
};

const NODE_W = 190;
const NODE_H = 92;

const EDGES: { from: ProductSlug; to: ProductSlug; d: string }[] = [
  { from: "signalforge", to: "diligence", d: "M150 126 V220" },
  { from: "signalforge", to: "quantpilot", d: "M245 80 H365" },
  { from: "diligence", to: "dealmind", d: "M245 266 H365" },
  { from: "dealmind", to: "portfolio", d: "M555 266 H675" },
  { from: "quantpilot", to: "portfolio", d: "M470 126 V178 H770 V220" },
  { from: "quantpilot", to: "audittrail", d: "M450 126 V164 H705 V126" },
  { from: "portfolio", to: "audittrail", d: "M865 266 H890 V80 H865" },
];

function NodeShape({ slug, selected, dimmed, onSelect }: { slug: ProductSlug; selected: boolean; dimmed: boolean; onSelect: () => void }) {
  const p = PRODUCT_MAP[slug];
  const pos = POS[slug];
  return (
    <g
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={`${p.name} — ${p.category}`}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className="cursor-pointer outline-none"
      opacity={dimmed ? 0.55 : 1}
    >
      <rect x={pos.x} y={pos.y} width={NODE_W} height={NODE_H} fill={selected ? "#1b1d23" : "#14161a"} stroke={selected ? p.accent : "#2a2d34"} strokeWidth={selected ? 1.6 : 1} />
      <rect x={pos.x} y={pos.y} width={3} height={NODE_H} fill={p.accent} />
      <text x={pos.x + 16} y={pos.y + 27} fill="#eceef2" fontSize="14" fontWeight="600">
        {p.name}
      </text>
      <text x={pos.x + 16} y={pos.y + 45} fill={p.accent} fontSize="8.5" letterSpacing="1.2">
        {p.category.toUpperCase()}
      </text>
      <text x={pos.x + 16} y={pos.y + 66} fill="#a7adb8" fontSize="9.5">
        {ECO_NODE_MAP[slug].role.length > 34 ? `${ECO_NODE_MAP[slug].role.slice(0, 34)}…` : ECO_NODE_MAP[slug].role}
      </text>
      <text x={pos.x + 16} y={pos.y + 81} fill="#6f7683" fontSize="8">
        {ECO_NODE_MAP[slug].connections.length} outgoing · {ECO_NODES.filter((n) => n.connections.some((c) => c.to === slug)).length} incoming
      </text>
    </g>
  );
}

export function ArchitectureMap() {
  const [selected, setSelected] = useState<ProductSlug>("signalforge");
  const node = ECO_NODE_MAP[selected];
  const p = PRODUCT_MAP[selected];
  const incoming = ECO_NODES.filter((n) => n.connections.some((c) => c.to === selected));

  return (
    <div>
      {/* Desktop diagram */}
      <div className="hidden border border-line bg-graphite p-3 md:block">
        <svg viewBox="0 0 920 330" className="h-auto w-full" role="img" aria-label="UNIFIN integrated ecosystem architecture. Six product nodes connected by functional data handoffs.">
          <defs>
            <marker id="eco-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0 L8 4 L0 8 z" fill="#5b626d" />
            </marker>
            <marker id="eco-arrow-on" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0 L8 4 L0 8 z" fill="#d2a653" />
            </marker>
          </defs>
          {EDGES.map((e) => {
            const on = e.from === selected || e.to === selected;
            return (
              <path
                key={`${e.from}-${e.to}`}
                d={e.d}
                fill="none"
                stroke={on ? "#d2a653" : "#3a3e46"}
                strokeWidth={on ? 1.5 : 1}
                strokeDasharray={on ? undefined : "3 3"}
                markerEnd={on ? "url(#eco-arrow-on)" : "url(#eco-arrow)"}
              />
            );
          })}
          {ECO_NODES.map((n) => (
            <NodeShape key={n.slug} slug={n.slug} selected={selected === n.slug} dimmed={selected !== n.slug && !EDGES.some((e) => (e.from === selected && e.to === n.slug) || (e.to === selected && e.from === n.slug))} onSelect={() => setSelected(n.slug)} />
          ))}
          <text x="55" y="20" fill="#6f7683" fontSize="9" letterSpacing="1.2">MARKET INTELLIGENCE</text>
          <text x="675" y="20" fill="#6f7683" fontSize="9" letterSpacing="1.2">GOVERNANCE LAYER</text>
          <text x="55" y="332" fill="#6f7683" fontSize="9" letterSpacing="1.2">EVIDENCE &amp; FINANCIAL ANALYSIS</text>
        </svg>
        <p className="num mt-2 text-center text-[0.625rem] uppercase tracking-[0.12em] text-muted">
          Select a node to inspect its role, inputs, outputs and connections
        </p>
      </div>

      {/* Mobile list */}
      <ul className="space-y-2 md:hidden">
        {ECO_NODES.map((n) => (
          <li key={n.slug}>
            <button
              type="button"
              onClick={() => setSelected(n.slug)}
              aria-pressed={selected === n.slug}
              className={`flex w-full items-center gap-3 border p-3 text-left ${selected === n.slug ? "border-amber bg-panel/60" : "border-line bg-graphite"}`}
            >
              <span style={{ color: PRODUCT_MAP[n.slug].accent }}><ProductIcon slug={n.slug} size={18} /></span>
              <span className="min-w-0">
                <span className="block text-[0.9375rem] text-ink">{PRODUCT_MAP[n.slug].name}</span>
                <span className="num block text-[0.625rem] uppercase tracking-wider text-muted">{n.role}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {/* Selected node detail */}
      <div className="mt-4 border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="num text-[0.625rem] uppercase tracking-[0.14em]" style={{ color: p.accent }}>{node.role}</p>
            <h3 className="mt-1 text-xl text-ink">{p.name}</h3>
          </div>
          <Link href={`/products/${p.slug}`} className="btn btn-ghost !min-h-9 !px-3 !text-[0.8125rem]">
            Product page <ArrowRight size={14} aria-hidden />
          </Link>
        </div>
        <p className="mt-3 max-w-3xl text-[0.9375rem] leading-relaxed text-ink2">{node.description}</p>

        <div className="mt-5 grid gap-px border border-line bg-line sm:grid-cols-2">
          <div className="bg-graphite p-4">
            <p className="num text-[0.625rem] uppercase tracking-wider text-muted">Inputs it receives</p>
            <ul className="mt-2 space-y-1.5 text-[0.875rem] text-ink2">
              {node.inputs.map((x) => <li key={x} className="flex gap-2"><span aria-hidden className="mt-[0.6em] h-1 w-1 shrink-0 bg-amber" />{x}</li>)}
            </ul>
          </div>
          <div className="bg-graphite p-4">
            <p className="num text-[0.625rem] uppercase tracking-wider text-muted">Outputs it generates</p>
            <ul className="mt-2 space-y-1.5 text-[0.875rem] text-ink2">
              {node.outputs.map((x) => <li key={x} className="flex gap-2"><span aria-hidden className="mt-[0.6em] h-1 w-1 shrink-0" style={{ background: p.accent }} />{x}</li>)}
            </ul>
          </div>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div>
            <p className="num text-[0.625rem] uppercase tracking-wider text-muted">Sends structured output to</p>
            {node.connections.length ? (
              <ul className="mt-2 space-y-1.5">
                {node.connections.map((c) => (
                  <li key={c.to}>
                    <button type="button" onClick={() => setSelected(c.to)} className="flex w-full items-start gap-2 border border-line bg-graphite px-3 py-2 text-left transition-colors hover:border-amber">
                      <ArrowRight size={13} className="mt-1 shrink-0 text-amber" aria-hidden />
                      <span>
                        <span className="block text-[0.875rem] text-ink">{PRODUCT_MAP[c.to].name}</span>
                        <span className="block text-[0.75rem] leading-snug text-muted">{c.carries}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 border border-line bg-graphite px-3 py-2 text-[0.875rem] text-muted">This platform is a governance consumer; it records activity rather than feeding analysis.</p>
            )}
          </div>
          <div>
            <p className="num text-[0.625rem] uppercase tracking-wider text-muted">Receives structured output from</p>
            {incoming.length ? (
              <ul className="mt-2 space-y-1">
                {incoming.map((n) => (
                  <li key={n.slug}>
                    <button type="button" onClick={() => setSelected(n.slug)} className="flex w-full items-center gap-2 border border-line bg-graphite px-3 py-2 text-left text-[0.875rem] text-ink2 transition-colors hover:border-amber hover:text-ink">
                      <ArrowDown size={13} className="shrink-0 text-muted" aria-hidden />
                      {PRODUCT_MAP[n.slug].name}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 border border-line bg-graphite px-3 py-2 text-[0.875rem] text-muted">Market data enters here from the supplied industry datasets.</p>
            )}
            <p className="mt-3 text-[0.75rem] leading-relaxed text-muted">
              Connections shown are functional data handoffs performed by the integrated demonstrations. They are not live production connectors, and not every product talks to every other product.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

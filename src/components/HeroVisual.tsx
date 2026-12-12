"use client";

import Link from "next/link";
import { useRef } from "react";
import { PRODUCTS } from "@/data/products";
import { ProductIcon } from "./ProductIcon";

const CX = 320;
const CY = 300;
const RX = 232;
const RY = 205;

const nodes = PRODUCTS.map((p, i) => {
  const a = ((-90 + i * 60) * Math.PI) / 180;
  return { p, x: CX + RX * Math.cos(a), y: CY + RY * Math.sin(a), i };
});

export function HeroVisual() {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--rx", `${(-py * 4).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${(px * 5).toFixed(2)}deg`);
  };
  const onLeave = () => {
    ref.current?.style.setProperty("--rx", "0deg");
    ref.current?.style.setProperty("--ry", "0deg");
  };

  return (
    <div onPointerMove={onMove} onPointerLeave={onLeave} className="relative mx-auto w-full max-w-[640px]" style={{ perspective: 1100 }}>
      <div
        ref={ref}
        className="relative aspect-[640/600] w-full"
        style={{
          transform: "rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg))",
          transition: "transform 0.5s ease-out",
          transformStyle: "preserve-3d",
        }}
      >
        <svg viewBox="0 0 640 600" className="absolute inset-0 h-full w-full" role="img" aria-label="Diagram: UNIFIN platform at the centre, connected to six specialist engines">
          <defs>
            <radialGradient id="hv-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#D2A653" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#D2A653" stopOpacity="0" />
            </radialGradient>
            <pattern id="hv-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M32 0H0V32" fill="none" stroke="#F0EFEA" strokeOpacity="0.05" />
            </pattern>
            <clipPath id="hv-clip"><rect x="0" y="0" width="640" height="600" /></clipPath>
          </defs>
          <rect width="640" height="600" fill="url(#hv-grid)" clipPath="url(#hv-clip)" />
          <circle cx={CX} cy={CY} r="250" fill="url(#hv-glow)" />
          {/* concentric reference rings */}
          <ellipse cx={CX} cy={CY} rx={RX} ry={RY} fill="none" stroke="#30343B" strokeDasharray="2 6" />
          <ellipse cx={CX} cy={CY} rx={RX * 0.55} ry={RY * 0.55} fill="none" stroke="#30343B" />
          {/* neighbour connections (possible, not all live) */}
          {nodes.map((n, i) => {
            const m = nodes[(i + 1) % 6];
            return <line key={`n${i}`} x1={n.x} y1={n.y} x2={m.x} y2={m.y} stroke="#858990" strokeOpacity="0.28" strokeWidth="1" strokeDasharray="3 5" />;
          })}
          {/* spokes */}
          {nodes.map((n) => (
            <g key={n.p.slug}>
              <line x1={CX} y1={CY} x2={n.x} y2={n.y} stroke="#D2A653" strokeOpacity="0.55" strokeWidth="1.2" className="hv-line" style={{ animationDelay: `${0.3 + n.i * 0.12}s` }} />
              <line x1={CX} y1={CY} x2={n.x} y2={n.y} stroke="#D2A653" strokeOpacity="0.5" strokeWidth="1.2" className="hv-flow" style={{ animationDelay: `${n.i * 0.4}s` }} />
            </g>
          ))}
          {/* data ticks */}
          <g className="hidden sm:inline" fill="#858990" fontFamily="var(--font-mono)" fontSize="10" letterSpacing="1.5">
            <text x="14" y="26">INPUTS ▸ FILINGS · DATASETS · CONTRACTS</text>
            <text x="14" y="586">◂ REVIEWED OUTPUTS → HUMAN DECISION</text>
            <text x="626" y="26" textAnchor="end">ILLUSTRATIVE ARCHITECTURE</text>
          </g>
          {/* core platform */}
          <g className="hv-node" style={{ animationDelay: "0.1s" }}>
            <polygon points={hex(CX, CY, 78)} fill="#111317" stroke="#D2A653" strokeWidth="1.4" />
            <polygon points={hex(CX, CY, 64)} fill="none" stroke="#F0EFEA" strokeOpacity="0.18" />
            <text x={CX} y={CY - 2} textAnchor="middle" fill="#F0EFEA" fontSize="22" fontWeight="600" letterSpacing="5">UNIFIN</text>
            <text x={CX} y={CY + 22} textAnchor="middle" fill="#B4B5B7" fontFamily="var(--font-mono)" fontSize="9.5" letterSpacing="1.5">SHARED FOUNDATION</text>
          </g>
        </svg>

        {nodes.map((n) => (
          <Link
            key={n.p.slug}
            href={`/products/${n.p.slug}`}
            aria-label={`${n.p.name} — ${n.p.category}`}
            className="hv-node group absolute -translate-x-1/2 -translate-y-1/2 border border-line bg-graphite/95 px-2 py-2 shadow-[0_12px_30px_-12px_rgba(0,0,0,0.9)] transition-colors hover:border-amber focus-visible:border-amber sm:px-3 sm:py-2.5"
            style={{ left: `${(n.x / 640) * 100}%`, top: `${(n.y / 600) * 100}%`, animationDelay: `${0.5 + n.i * 0.12}s` }}
          >
            <span className="flex items-center gap-2">
              <span style={{ color: n.p.accent }} className="shrink-0">
                <ProductIcon slug={n.p.slug} size={16} />
              </span>
              <span className="whitespace-nowrap text-[0.6875rem] font-medium text-ink group-hover:text-amber sm:text-[0.8125rem]">{n.p.name}</span>
              <span aria-hidden className="hv-pulse ml-0.5 hidden h-1.5 w-1.5 rounded-full bg-amber sm:block" style={{ animationDelay: `${n.i * 0.7}s` }} />
            </span>
            <span className="num mt-1 hidden text-[0.625rem] uppercase tracking-wider text-muted sm:block">{n.p.capabilityGroups[0]}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

function hex(cx: number, cy: number, r: number) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = ((-90 + i * 60) * Math.PI) / 180;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
}

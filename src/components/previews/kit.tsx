"use client";

import { useId, useRef, type ReactNode } from "react";
import { ILLUSTRATIVE_NOTE } from "@/data/site";

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic random-walk series (sample data only). */
export function walk(seed: number, n: number, drift: number, vol: number, start = 100) {
  const r = rng(seed);
  const out = [start];
  for (let i = 1; i < n; i++) {
    const shock = (r() + r() + r() - 1.5) * vol;
    out.push(out[i - 1] * (1 + drift + shock));
  }
  return out;
}

export function PreviewFrame({
  title,
  badge,
  children,
  accent = "#D2A653",
}: {
  title: string;
  badge?: string;
  children: ReactNode;
  accent?: string;
}) {
  return (
    <figure className="overflow-hidden border border-line bg-surface shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-graphite px-4 py-2.5">
        <div className="flex items-center gap-3">
          <span aria-hidden className="h-2 w-2" style={{ background: accent }} />
          <span className="num text-[0.75rem] uppercase tracking-[0.12em] text-ink2">{title}</span>
        </div>
        <span className="num text-[0.6875rem] uppercase tracking-[0.1em] text-amber">{badge ?? "Illustrative interface · Sample data"}</span>
      </div>
      <div className="bg-surface">{children}</div>
      <figcaption className="border-t border-line bg-graphite px-4 py-2 text-[0.75rem] leading-snug text-muted">{ILLUSTRATIVE_NOTE}</figcaption>
    </figure>
  );
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
}: {
  tabs: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  const uid = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: React.KeyboardEvent, i: number) => {
    let n = i;
    if (e.key === "ArrowRight") n = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") n = (i - 1 + tabs.length) % tabs.length;
    else return;
    e.preventDefault();
    onChange(tabs[n].id);
    refs.current[n]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} className="flex gap-0 overflow-x-auto border-b border-line scroll-thin">
      {tabs.map((t, i) => (
        <button
          key={t.id}
          ref={(el) => { refs.current[i] = el; }}
          role="tab"
          id={`${uid}-${t.id}`}
          aria-selected={value === t.id}
          tabIndex={value === t.id ? 0 : -1}
          onClick={() => onChange(t.id)}
          onKeyDown={(e) => onKey(e, i)}
          className={`min-h-11 shrink-0 whitespace-nowrap border-b-2 px-4 text-[0.8125rem] transition-colors ${value === t.id ? "border-amber text-ink" : "border-transparent text-ink2 hover:text-ink"}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Pills<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={`num min-h-9 border px-3 text-[0.75rem] transition-colors ${value === o.id ? "border-amber bg-[rgba(210,166,83,0.12)] text-ink" : "border-line text-ink2 hover:text-ink"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function LineChart({
  series,
  height = 180,
  label,
  fill,
}: {
  series: { name: string; values: number[]; color: string; dashed?: boolean }[];
  height?: number;
  label: string;
  fill?: boolean;
}) {
  const W = 600;
  const all = series.flatMap((s) => s.values);
  const min = Math.min(...all);
  const max = Math.max(...all);
  const pad = (max - min) * 0.08 || 1;
  const y = (v: number) => height - 18 - ((v - (min - pad)) / (max - min + pad * 2)) * (height - 30);
  const path = (v: number[]) => v.map((p, i) => `${i === 0 ? "M" : "L"}${((i / (v.length - 1)) * (W - 50) + 44).toFixed(1)},${y(p).toFixed(1)}`).join(" ");
  const ticks = [min, (min + max) / 2, max];
  return (
    <svg viewBox={`0 0 ${W} ${height}`} className="h-auto w-full" role="img" aria-label={label}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1="44" x2={W - 6} y1={y(t)} y2={y(t)} stroke="#30343B" strokeDasharray="2 4" />
          <text x="0" y={y(t) + 3} fill="#858990" fontSize="10" fontFamily="var(--font-mono)">{t.toFixed(0)}</text>
        </g>
      ))}
      {series.map((s, i) => (
        <g key={s.name}>
          {fill && i === 0 && <path d={`${path(s.values)} L${W - 6},${height - 18} L44,${height - 18} Z`} fill={s.color} fillOpacity="0.08" />}
          <path d={path(s.values)} fill="none" stroke={s.color} strokeWidth="1.6" strokeDasharray={s.dashed ? "4 3" : undefined} />
        </g>
      ))}
    </svg>
  );
}

export function Metric({ label, value, tone = "ink" }: { label: string; value: string; tone?: "ink" | "pos" | "neg" }) {
  const c = tone === "pos" ? "text-pos" : tone === "neg" ? "text-neg" : "text-ink";
  return (
    <div className="border border-line bg-graphite p-3">
      <p className="num text-[0.625rem] uppercase tracking-wider text-muted">{label}</p>
      <p className={`num mt-1 text-lg ${c}`}>{value}</p>
    </div>
  );
}

export function Status({ kind, children }: { kind: "pos" | "neg" | "amber" | "neu"; children: ReactNode }) {
  const m = {
    pos: "border-pos/60 text-pos",
    neg: "border-neg/60 text-neg",
    amber: "border-amber/60 text-amber",
    neu: "border-line text-ink2",
  }[kind];
  const glyph = { pos: "✓", neg: "▲", amber: "●", neu: "○" }[kind];
  return (
    <span className={`num inline-flex items-center gap-1.5 border px-1.5 py-0.5 text-[0.6875rem] uppercase tracking-wider ${m}`}>
      <span aria-hidden>{glyph}</span>
      {children}
    </span>
  );
}

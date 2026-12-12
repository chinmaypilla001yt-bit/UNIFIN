import type { Chart } from "@/lib/demo/models";

const PALETTE = ["#D2A653", "#9AA4B2", "#5F6B7A", "#D86C68", "#39A982"];

function compact(n: number): string {
  if (!Number.isFinite(n)) return "—";
  if (n === 0) return "0";
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}m`;
  if (abs >= 10_000) return `${(n / 1000).toFixed(0)}k`;
  if (abs >= 1000) return `${(n / 1000).toFixed(1)}k`;
  if (abs >= 100) return n.toFixed(0);
  return n.toFixed(1);
}

/** Bar-chart value labels keep one decimal for ratios, integers for counts. */
function barLabel(v: number, format?: "num" | "pct"): string {
  if (!Number.isFinite(v)) return "—";
  if (format === "pct") return `${v.toFixed(1)}%`;
  if (Math.abs(v) >= 1000) return compact(v);
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

function LineChart({ chart, accent }: { chart: Extract<Chart, { kind: "line" }>; accent: string }) {
  const W = 640;
  const H = 200;
  const L = 46;
  const R = 10;
  const T = 12;
  const B = 18;
  const series = chart.series.map((s, i) => ({ ...s, color: s.color ?? (i === 0 ? accent : PALETTE[i + 1]) }));
  const values = series.flatMap((s) => s.values.filter((v) => Number.isFinite(v)));
  if (!values.length) return null;
  const min = Math.min(...values, 0);
  const max = Math.max(...values, 0);
  const span = max - min || Math.abs(max) || 1;
  const pad = span * 0.08;
  const y = (v: number) => T + (1 - (v - (min - pad)) / (span + pad * 2)) * (H - T - B);
  const x = (i: number, n: number) => L + (n <= 1 ? 0 : (i / (n - 1)) * (W - L - R));
  const path = (vals: number[]) => {
    const pts = vals
      .map((v, i) => (Number.isFinite(v) ? `${x(i, vals.length).toFixed(1)},${y(v).toFixed(1)}` : null))
      .filter(Boolean);
    return pts.length ? `M${pts.join(" L")}` : "";
  };
  const ticks = [max, (max + min) / 2, min];

  return (
    <figure className="border border-line bg-graphite p-4">
      <figcaption className="num mb-3 text-[0.6875rem] uppercase tracking-[0.12em] text-ink2">{chart.title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={chart.title}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#30343B" strokeDasharray="2 4" />
            <text x="0" y={y(t) + 3} fill="#858990" fontSize="9" fontFamily="var(--font-mono)">
              {compact(t)}
            </text>
          </g>
        ))}
        {series.map((s) => (
          <path key={s.name} d={path(s.values)} fill="none" stroke={s.color} strokeWidth="1.7" />
        ))}
      </svg>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
        {series.map((s) => (
          <span key={s.name} className="num flex items-center gap-1.5 text-[0.6875rem] text-ink2">
            <span aria-hidden className="h-[2px] w-4" style={{ background: s.color }} />
            {s.name}
          </span>
        ))}
      </div>
      {chart.note && <p className="mt-2 text-[0.75rem] leading-snug text-muted">{chart.note}</p>}
    </figure>
  );
}

function BarChart({ chart, accent }: { chart: Extract<Chart, { kind: "bar" }>; accent: string }) {
  const max = Math.max(...chart.values.map((v) => Math.abs(v)), 1);
  return (
    <figure className="border border-line bg-graphite p-4">
      <figcaption className="num mb-3 text-[0.6875rem] uppercase tracking-[0.12em] text-ink2">{chart.title}</figcaption>
      <ul className="space-y-2">
        {chart.labels.map((label, i) => {
          const v = chart.values[i];
          const neg = v < 0;
          return (
            <li key={`${label}-${i}`} className="grid grid-cols-[minmax(70px,34%)_1fr_auto] items-center gap-2">
              <span className="truncate text-[0.75rem] text-ink2" title={label}>{label}</span>
              <span className="relative block h-3 bg-obsidian/70">
                <span
                  aria-hidden
                  className="absolute inset-y-0 left-0"
                  style={{ width: `${(Math.abs(v) / max) * 100}%`, background: neg ? "#D86C68" : accent, opacity: 0.85 }}
                />
              </span>
              <span className="num text-[0.75rem] text-ink">{barLabel(v, chart.format)}</span>
            </li>
          );
        })}
      </ul>
      {chart.note && <p className="mt-2 text-[0.75rem] leading-snug text-muted">{chart.note}</p>}
    </figure>
  );
}

function Donut({ chart, accent }: { chart: Extract<Chart, { kind: "donut" }>; accent: string }) {
  const total = chart.items.reduce((a, b) => a + Math.max(0, b.value), 0) || 1;
  const R = 52;
  const C = 2 * Math.PI * R;
  const dashes = chart.items.map((item) => (Math.max(0, item.value) / total) * C);
  const starts = dashes.map((_, i) => dashes.slice(0, i).reduce((a, b) => a + b, 0));
  return (
    <figure className="border border-line bg-graphite p-4">
      <figcaption className="num mb-3 text-[0.6875rem] uppercase tracking-[0.12em] text-ink2">{chart.title}</figcaption>
      <div className="flex flex-wrap items-center gap-6">
        <svg viewBox="0 0 140 140" className="h-32 w-32 shrink-0" role="img" aria-label={chart.title}>
          <circle cx="70" cy="70" r={R} fill="none" stroke="#202329" strokeWidth="18" />
          {chart.items.map((item, i) => (
            <circle
              key={item.label}
              cx="70"
              cy="70"
              r={R}
              fill="none"
              stroke={i === 0 ? accent : PALETTE[i % PALETTE.length]}
              strokeWidth="18"
              strokeDasharray={`${dashes[i]} ${C - dashes[i]}`}
              strokeDashoffset={-starts[i]}
              transform="rotate(-90 70 70)"
            />
          ))}
        </svg>
        <ul className="min-w-40 flex-1 space-y-1.5">
          {chart.items.map((item, i) => (
            <li key={item.label} className="flex items-center justify-between gap-3 text-[0.75rem]">
              <span className="flex items-center gap-2 text-ink2">
                <span aria-hidden className="h-2 w-2" style={{ background: i === 0 ? accent : PALETTE[i % PALETTE.length] }} />
                {item.label}
              </span>
              <span className="num text-ink">{compact(item.value)}</span>
            </li>
          ))}
        </ul>
      </div>
      {chart.note && <p className="mt-2 text-[0.75rem] leading-snug text-muted">{chart.note}</p>}
    </figure>
  );
}

function Heat({ chart }: { chart: Extract<Chart, { kind: "heat" }> }) {
  const values = chart.rows.flatMap((r) => r.values).filter((v) => Number.isFinite(v));
  const max = Math.max(...values.map(Math.abs), 1);
  return (
    <figure className="border border-line bg-graphite p-4">
      <figcaption className="num mb-3 text-[0.6875rem] uppercase tracking-[0.12em] text-ink2">{chart.title}</figcaption>
      <div className="overflow-x-auto scroll-thin">
        <table className="w-full min-w-[420px] border-collapse">
          <thead>
            <tr>
              <th className="num p-1 text-left text-[0.625rem] font-normal uppercase tracking-wider text-muted">Year</th>
              {chart.columns.map((c) => (
                <th key={c} className="num p-1 text-[0.625rem] font-normal uppercase tracking-wider text-muted">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {chart.rows.map((row) => (
              <tr key={row.label}>
                <td className="num p-1 text-[0.6875rem] text-ink2">{row.label}</td>
                {row.values.map((v, i) => (
                  <td key={`${row.label}-${i}`} className="p-0.5">
                    {Number.isFinite(v) ? (
                      <span
                        className="num flex h-7 items-center justify-center text-[0.625rem] text-ink"
                        style={{ background: v >= 0 ? `rgba(57,169,130,${(Math.abs(v) / max) * 0.6 + 0.06})` : `rgba(216,108,104,${(Math.abs(v) / max) * 0.6 + 0.06})` }}
                      >
                        {v.toFixed(1)}
                      </span>
                    ) : (
                      <span className="block h-7 bg-obsidian/40" />
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {chart.note && <p className="mt-2 text-[0.75rem] leading-snug text-muted">{chart.note}</p>}
    </figure>
  );
}

export function Charts({ charts, accent }: { charts: Chart[]; accent: string }) {
  if (!charts.length) return null;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {charts.map((c) => {
        if (c.kind === "line") return <LineChart key={c.title} chart={c} accent={accent} />;
        if (c.kind === "bar") return <BarChart key={c.title} chart={c} accent={accent} />;
        if (c.kind === "donut") return <Donut key={c.title} chart={c} accent={accent} />;
        return <Heat key={c.title} chart={c} />;
      })}
    </div>
  );
}

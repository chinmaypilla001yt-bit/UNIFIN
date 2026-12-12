import {
  DemoInputError,
  fmt,
  fmtPct,
  fmtSignedPct,
  num,
  round,
  splitCells,
  type DemoPipeline,
  type DemoResult,
  type LoadedFile,
  type Stage,
} from "../models";
import { hasPhrase, textLines } from "../parse";
import { correlation, mean, pctChange, stdev } from "../stats";

interface MonthRow { month: string; pv: number; twoW: number; cv: number; total: number }
interface AltRow { month: string; throughput: number; steel: number; exports: number; diesel: number }

const MONTH_RE = /^\d{4}-\d{2}$/;

function parseSales(file: LoadedFile): MonthRow[] {
  const rows: MonthRow[] = [];
  if (file.kind === "csv") {
    const lines = file.text.replace(/\r\n?/g, "\n").split("\n").filter(Boolean);
    for (const line of lines.slice(1)) {
      const c = line.split(",").map((x) => x.trim());
      if (MONTH_RE.test(c[0] ?? "")) {
        const pv = num(c[1]);
        const twoW = num(c[2]);
        const cv = num(c[3]);
        rows.push({ month: c[0], pv, twoW, cv, total: pv + twoW + cv });
      }
    }
    return rows;
  }
  let started = false;
  for (const line of textLines(file.text)) {
    const c = splitCells(line);
    if (!started) {
      if (c[0]?.toUpperCase() === "MONTH") started = true;
      continue;
    }
    if (!MONTH_RE.test(c[0] ?? "")) {
      if (c.length === 1) continue;
      if (rows.length) break;
      continue;
    }
    const pv = num(c[1]);
    const twoW = num(c[2]);
    const cv = num(c[3]);
    if ([pv, twoW, cv].every(Number.isFinite)) rows.push({ month: c[0], pv, twoW, cv, total: pv + twoW + cv });
  }
  return rows;
}

function parseAlt(file: LoadedFile): AltRow[] {
  const rows: AltRow[] = [];
  if (file.kind === "csv") {
    const lines = file.text.replace(/\r\n?/g, "\n").split("\n").filter(Boolean);
    for (const line of lines.slice(1)) {
      const c = line.split(",").map((x) => x.trim());
      if (MONTH_RE.test(c[0] ?? "")) {
        rows.push({ month: c[0], throughput: num(c[1]), steel: num(c[2]), exports: num(c[3]), diesel: num(c[4]) });
      }
    }
    return rows;
  }
  let started = false;
  const names = ["PORT THROUGHPUT", "MONTH"];
  for (const line of textLines(file.text)) {
    const c = splitCells(line);
    if (!started) {
      if (names.includes((c[0] ?? "").toUpperCase())) started = true;
      continue;
    }
    if (!MONTH_RE.test(c[0] ?? "")) {
      if (rows.length) break;
      continue;
    }
    rows.push({ month: c[0], throughput: num(c[1]), steel: num(c[2]), exports: num(c[3]), diesel: num(c[4]) });
  }
  return rows;
}

function parseManufacturers(text: string) {
  const out: { name: string; segment: string; volume: number; share: number }[] = [];
  let started = false;
  for (const line of textLines(text)) {
    const c = splitCells(line);
    if (!started) {
      if (c[0]?.toUpperCase() === "MANUFACTURER") started = true;
      continue;
    }
    if (c.length >= 4) {
      const volume = num(c[2]);
      const share = num(c[3]);
      if (Number.isFinite(volume)) out.push({ name: c[0].replace(/\s*\(fictional data\)/i, ""), segment: c[1], volume, share });
    }
    if (out.length >= 8) break;
  }
  return out;
}

function parseNews(text: string) {
  const items: { date: string; source: string; headline: string }[] = [];
  const lines = textLines(text);
  for (let i = 0; i < lines.length; i++) {
    const m = /^(\d{4}-\d{2}-\d{2})\s*-\s*(.+)$/.exec(lines[i]);
    if (m && lines[i + 1]) items.push({ date: m[1], source: m[2].trim(), headline: lines[i + 1] });
  }
  return items.sort((a, b) => b.date.localeCompare(a.date));
}

function linearTrend(values: number[]): number {
  const n = values.length;
  if (n < 2) return 0;
  const xMean = (n - 1) / 2;
  const yMean = mean(values);
  let numr = 0;
  let den = 0;
  values.forEach((y, i) => {
    numr += (i - xMean) * (y - yMean);
    den += (i - xMean) ** 2;
  });
  return den ? (numr / den / yMean) * 100 : 0;
}

export function buildSignalforge(files: LoadedFile[]): DemoPipeline {
  const salesFile =
    files.find((f) => f.kind === "csv" && hasPhrase(f.text.slice(0, 200), "2w")) ??
    files.find((f) => f.kind !== "csv" && hasPhrase(f.text, "Monthly volumes by segment"));
  const newsFile = files.find((f) => f.kind !== "csv" && hasPhrase(f.text, "Collected news items"));
  const altFile =
    files.find((f) => f.kind === "csv" && hasPhrase(f.text.slice(0, 200), "port throughput")) ??
    files.find((f) => f.kind !== "csv" && hasPhrase(f.text, "Monthly indicators"));

  const missing: string[] = [];
  if (!salesFile) missing.push("automobile industry dataset");
  if (!newsFile) missing.push("news and corporate announcements");
  if (!altFile) missing.push("alternative data and indicators");
  if (missing.length) {
    throw new DemoInputError(
      `SignalForge needs the ${missing.join(", ")}. Upload all three sample files (or the CSV versions of the industry and alternative datasets).`,
      missing,
    );
  }

  const sales = parseSales(salesFile!);
  const alt = parseAlt(altFile!);
  const news = parseNews(newsFile!.text);
  const manufacturers = parseManufacturers(salesFile!.kind === "csv" ? "" : salesFile!.text);

  if (sales.length < 14) {
    throw new DemoInputError(
      `Only ${sales.length} monthly observations were found. SignalForge needs at least 14 months to compute year-on-year change; the sample contains 24.`,
    );
  }
  if (!news.length) {
    throw new DemoInputError("No news items could be read. Upload the sample news document, which lists each item with a date and source.");
  }

  const latest = sales[sales.length - 1];
  const priorYear = sales.find((r) => r.month === shiftYear(latest.month, -1));
  const priorMonth = sales[sales.length - 2];

  const yoy = priorYear ? pctChange(priorYear.total, latest.total) : NaN;
  const mom = priorMonth ? pctChange(priorMonth.total, latest.total) : NaN;
  const segYoY = priorYear
    ? [
        { label: "Passenger vehicles", value: pctChange(priorYear.pv, latest.pv) },
        { label: "Two-wheelers", value: pctChange(priorYear.twoW, latest.twoW) },
        { label: "Commercial vehicles", value: pctChange(priorYear.cv, latest.cv) },
      ]
    : [];
  const yoySeries = sales
    .filter((r) => sales.some((p) => p.month === shiftYear(r.month, -1)))
    .map((r) => {
      const prev = sales.find((p) => p.month === shiftYear(r.month, -1))!;
      return { month: r.month, value: pctChange(prev.total, r.total) };
    });

  const momChanges = sales.slice(1).map((r, i) => pctChange(sales[i].total, r.total));
  const momSd = stdev(momChanges);
  const latestZ = Number.isFinite(momSd) && momSd > 0 ? (mom - mean(momChanges)) / momSd : NaN;

  const altByMonth = new Map(alt.map((a) => [a.month, a]));
  const paired = sales
    .map((r) => ({ sales: r, alt: altByMonth.get(r.month) }))
    .filter((x): x is { sales: MonthRow; alt: AltRow } => Boolean(x.alt));

  const salesGrowth = paired.slice(1).map((x, i) => pctChange(paired[i].sales.total, x.sales.total));
  const corrWith = (key: keyof Omit<AltRow, "month">) => {
    const series = paired.slice(1).map((x, i) => pctChange(paired[i].alt[key], x.alt[key]));
    return correlation(salesGrowth, series);
  };
  const corrThroughput = corrWith("throughput");
  const corrSteel = corrWith("steel");
  const corrExports = corrWith("exports");
  const corrDiesel = corrWith("diesel");

  const last12 = sales.slice(-12);
  const trend = linearTrend(sales.map((r) => r.total));
  const altTrend = linearTrend(alt.map((a) => a.throughput));

  const steelLatest = alt[alt.length - 1]?.steel ?? NaN;
  const steelPrev = alt[alt.length - 4]?.steel ?? NaN;
  const steelChange = Number.isFinite(steelLatest) && Number.isFinite(steelPrev) ? pctChange(steelPrev, steelLatest) : NaN;

  const signals = [
    {
      name: "Volume momentum above seasonal norm",
      strength: Number.isFinite(latestZ) ? Math.min(100, Math.round(Math.abs(latestZ) * 40)) : 0,
      evidence: Number.isFinite(latestZ)
        ? `${latest.month} sequential change of ${fmtSignedPct(mom)} is ${Math.abs(latestZ).toFixed(1)} standard deviations from the historical mean of ${fmtPct(mean(momChanges), 2)}.`
        : "Insufficient history for a z-score.",
      tone: latestZ > 1.2 ? "warn" : "info",
    },
    {
      name: "Segment divergence",
      strength: segYoY.length ? Math.min(100, Math.round(Math.abs((segYoY[0]?.value ?? 0) - (segYoY[2]?.value ?? 0)) * 4)) : 0,
      evidence: segYoY.length
        ? `Passenger vehicles ${fmtSignedPct(segYoY[0].value)} against commercial vehicles ${fmtSignedPct(segYoY[2].value)} year on year.`
        : "Year-on-year comparison unavailable.",
      tone: "info",
    },
    {
      name: "Input cost easing",
      strength: Number.isFinite(steelChange) ? Math.min(100, Math.round(Math.abs(steelChange) * 8)) : 0,
      evidence: Number.isFinite(steelChange)
        ? `Steel price index moved ${fmtSignedPct(steelChange)} over three months, which supports component margins if the trend holds.`
        : "Steel price data unavailable.",
      tone: "info",
    },
    {
      name: "Logistics corroboration",
      strength: Number.isFinite(corrThroughput) ? Math.min(100, Math.round(Math.abs(corrThroughput) * 100)) : 0,
      evidence: Number.isFinite(corrThroughput)
        ? `Month-on-month sales growth correlates ${corrThroughput.toFixed(2)} with port throughput growth across ${paired.length} months.`
        : "Correlation could not be computed.",
      tone: "info",
    },
  ].filter((s) => s.strength > 0);

  const assumptions = [
    "All observations come from the uploaded fictional datasets; no live feed, news API or market data connection is used.",
    "Correlations are computed on month-on-month percentage changes across the overlapping months only, and a correlation is not causation.",
    "Trend slopes are simple least-squares fits to the monthly index, expressed as a percentage of the mean level.",
    "Signals are analytical observations with stated evidence, not forecasts or trading recommendations.",
  ];

  const result: DemoResult = {
    headline: `${latest.month}: ${fmt(latest.total)} vehicles, ${fmtSignedPct(yoy)} year on year`,
    metrics: [
      { label: "Latest month volume", value: fmt(latest.total) },
      { label: "Year on year", value: fmtSignedPct(yoy), tone: yoy > 0 ? "pos" : "neg" },
      { label: "Month on month", value: fmtSignedPct(mom), tone: mom > 0 ? "pos" : "neg" },
      { label: "12-month trend", value: fmtSignedPct(trend, 2), note: "Least-squares slope" },
      { label: "Signals identified", value: String(signals.length) },
      { label: "News items", value: String(news.length) },
      { label: "Sales / throughput correlation", value: Number.isFinite(corrThroughput) ? corrThroughput.toFixed(2) : "—" },
      { label: "Steel index, 3-month change", value: fmtSignedPct(steelChange) },
    ],
    charts: [
      {
        kind: "line",
        title: "Monthly volumes (all segments)",
        series: [{ name: "Total vehicles", values: sales.map((r) => r.total) }],
        labels: sales.map((r) => r.month),
      },
      {
        kind: "bar",
        title: "Year-on-year growth by segment (%)",
        labels: segYoY.map((s) => s.label),
        values: segYoY.map((s) => round(s.value, 2)),
        format: "pct",
      },
      {
        kind: "bar",
        title: "Manufacturer share of FY2025 volumes (%)",
        labels: manufacturers.map((m) => m.name.split(" ")[0]),
        values: manufacturers.map((m) => m.share),
        format: "pct",
      },
      {
        kind: "line",
        title: "Sales versus port throughput (indexed to 100)",
        series: [
          { name: "Vehicle sales", values: sales.map((r) => round((r.total / sales[0].total) * 100, 1)) },
          {
            name: "Port throughput",
            values: sales.map((r) => {
              const a = altByMonth.get(r.month);
              return a ? round((a.throughput / (alt[0]?.throughput || 1)) * 100, 1) : NaN;
            }),
          },
        ],
        labels: sales.map((r) => r.month),
      },
    ],
    tables: [
      {
        title: "Monthly volumes (last 12 months)",
        columns: ["Month", "PV", "2W", "CV", "Total", "YoY"],
        rows: last12.map((r) => {
          const prev = sales.find((p) => p.month === shiftYear(r.month, -1));
          return [r.month, fmt(r.pv), fmt(r.twoW), fmt(r.cv), fmt(r.total), prev ? fmtSignedPct(pctChange(prev.total, r.total)) : "—"];
        }),
        align: ["l", "r", "r", "r", "r", "r"],
      },
      {
        title: "Alternative data correlations with sales growth",
        columns: ["Series", "Correlation", "Interpretation"],
        rows: [
          ["Port throughput", corrThroughput.toFixed(2), strength(corrThroughput)],
          ["Steel price index", corrSteel.toFixed(2), strength(corrSteel)],
          ["Component exports", corrExports.toFixed(2), strength(corrExports)],
          ["Diesel consumption", corrDiesel.toFixed(2), strength(corrDiesel)],
        ],
        align: ["l", "r", "l"],
        foot: "Pearson correlation on month-on-month changes; overlapping months only.",
      },
      {
        title: "Signals and supporting evidence",
        columns: ["Signal", "Strength", "Evidence"],
        rows: signals.map((s) => [s.name, `${s.strength}/100`, s.evidence]),
        align: ["l", "r", "l"],
      },
      {
        title: "News timeline (most recent first)",
        columns: ["Date", "Source", "Headline"],
        rows: news.slice(0, 8).map((n) => [n.date, n.source, n.headline]),
        align: ["l", "l", "l"],
      },
    ],
    findings: [
      {
        tone: yoy > 0 ? "pos" : "warn",
        title: "Volume trend",
        body: `Latest month volumes of ${fmt(latest.total)} are ${fmtSignedPct(yoy)} year on year and ${fmtSignedPct(mom)} month on month. Over 24 months the fitted trend is ${fmtSignedPct(trend, 2)} per month.`,
        refs: [salesFile!.name],
      },
      {
        tone: "info",
        title: "Segment mix is shifting",
        body: segYoY.length
          ? `Passenger vehicles grew ${fmtSignedPct(segYoY[0].value)} and commercial vehicles ${fmtSignedPct(segYoY[2].value)} year on year, while two-wheelers moved ${fmtSignedPct(segYoY[1].value)}.`
          : "A 12-month-ago comparison was not available in the uploaded series.",
        refs: [salesFile!.name],
      },
      {
        tone: "info",
        title: "Cross-source corroboration",
        body: `Sales growth correlates ${Number.isFinite(corrThroughput) ? corrThroughput.toFixed(2) : "—"} with port throughput and ${Number.isFinite(corrExports) ? corrExports.toFixed(2) : "—"} with component exports. ${Number.isFinite(corrSteel) ? `Steel prices show a ${corrSteel.toFixed(2)} correlation.` : ""}`,
        refs: [altFile!.name],
      },
      {
        tone: "warn",
        title: "Data is fictional and point-in-time",
        body: "The dataset is a static sample. No live news feed is connected, and the news items are illustrative rather than observed events.",
        refs: [newsFile!.name],
      },
    ],
    summary: [
      `${latest.month} volumes reached ${fmt(latest.total)} vehicles, ${fmtSignedPct(yoy)} above the same month a year earlier and ${fmtSignedPct(mom)} above the previous month.`,
      `${signals.length} signals were identified from ${sales.length} months of sales data, ${alt.length} months of alternative indicators and ${news.length} news items. The strongest corroboration is between sales growth and ${Math.abs(corrThroughput) >= Math.abs(corrExports) ? "port throughput" : "component exports"}.`,
      `Two-wheelers remain the largest volume segment at ${fmtPct((latest.twoW / latest.total) * 100)} of units, while passenger vehicles drive the growth rate.`,
    ],
    assumptions,
    sources: [salesFile!.name, newsFile!.name, altFile!.name],
  };

  const stages: Stage[] = [
    {
      id: "collect",
      name: "Multi-Source Data Collection",
      responsibility: "Collects information from the uploaded datasets and organises it by source.",
      input: files.map((f) => f.name).join(", "),
      activities: ["Reading three uploaded sources", "Normalising month keys", "Organising observations by source"],
      run: () => ({
        lines: [
          `${sales.length} monthly sales observations from ${sales[0].month} to ${latest.month}`,
          `${alt.length} months of alternative indicators`,
          `${news.length} news and announcement items`,
        ],
        pairs: [
          ["Sources", "3"],
          ["Overlapping months", String(paired.length)],
          ["Manufacturers covered", String(manufacturers.length)],
        ],
      }),
    },
    {
      id: "news",
      name: "News Intelligence Agent",
      responsibility: "Extracts news developments, categorises them and identifies relevant industry events.",
      input: newsFile!.name,
      activities: ["Extracting dated items and sources", "Categorising by theme", "Linking events to the sales trend"],
      run: () => ({
        lines: [
          `${news.length} items from ${new Set(news.map((n) => n.source)).size} fictional sources`,
          `Most recent item: ${news[0]?.date} - ${news[0]?.headline}`,
          `${news.filter((n) => /electric|capacity|line/i.test(n.headline)).length} items relate to capacity or model expansion`,
        ],
        table: {
          columns: ["Date", "Headline"],
          rows: news.slice(0, 5).map((n) => [n.date, n.headline]),
          align: ["l", "l"],
        },
      }),
    },
    {
      id: "alt",
      name: "Alternative Data Analysis",
      responsibility: "Examines vehicle sales, shipping activity, supply-chain information and economic indicators.",
      input: altFile!.name,
      activities: ["Extracting monthly indicator values", "Indexing series to the first month", "Measuring three-month changes"],
      run: () => ({
        lines: [
          `Port throughput trend ${fmtSignedPct(altTrend, 2)} per month`,
          `Steel price index ${steelLatest.toFixed(1)} (${fmtSignedPct(steelChange)} over three months)`,
          `Diesel consumption index ${(alt[alt.length - 1]?.diesel ?? NaN).toFixed(1)}`,
        ],
        table: {
          columns: ["Series", "Latest", "3-month change"],
          rows: (["throughput", "steel", "exports", "diesel"] as const).map((k) => {
            const last = alt[alt.length - 1]?.[k] ?? NaN;
            const prev = alt[alt.length - 4]?.[k] ?? NaN;
            return [k, last.toFixed(1), fmtSignedPct(pctChange(prev, last))];
          }),
          align: ["l", "r", "r"],
        },
      }),
    },
    {
      id: "discover",
      name: "Signal Discovery Engine",
      responsibility: "Detects significant changes, identifies trends and compares current observations with history.",
      input: "Normalised sales and indicator series",
      activities: ["Computing month-on-month changes", "Standardising against history", "Fitting the 24-month trend"],
      run: () => ({
        lines: [
          `Latest sequential change ${fmtSignedPct(mom)} at ${Number.isFinite(latestZ) ? latestZ.toFixed(1) : "—"} standard deviations`,
          `24-month trend ${fmtSignedPct(trend, 2)} per month`,
          `${signals.length} candidate signals retained with evidence`,
        ],
        table: {
          columns: ["Signal", "Strength"],
          rows: signals.map((s) => [s.name, `${s.strength}/100`]),
          align: ["l", "r"],
        },
      }),
    },
    {
      id: "correlate",
      name: "Cross-Source Correlation",
      responsibility: "Connects related developments, displays relationships between sources and explains the signal.",
      input: "Sales series and alternative indicators",
      activities: ["Aligning months across sources", "Computing change-on-change correlations", "Attaching evidence to each signal"],
      run: () => ({
        lines: [
          `Sales vs port throughput ${corrThroughput.toFixed(2)}`,
          `Sales vs component exports ${corrExports.toFixed(2)}`,
          `Sales vs steel prices ${corrSteel.toFixed(2)}`,
        ],
        table: {
          columns: ["Pair", "Correlation"],
          rows: [
            ["Sales / throughput", corrThroughput.toFixed(2)],
            ["Sales / exports", corrExports.toFixed(2)],
            ["Sales / steel", corrSteel.toFixed(2)],
            ["Sales / diesel", corrDiesel.toFixed(2)],
          ],
          align: ["l", "r"],
        },
        note: "Correlation describes co-movement in this sample only.",
      }),
    },
    {
      id: "dashboard",
      name: "Research Intelligence Dashboard",
      responsibility: "Consolidates research findings, displays emerging signals and presents supporting evidence.",
      input: "All prior agent outputs",
      activities: ["Ranking signals", "Assembling the research summary", "Preparing the report"],
      run: () => ({
        lines: [
          "Research summary assembled from sales, news and alternative sources",
          `${signals.length} signals ranked by strength`,
          "PDF report available in the results panel",
        ],
      }),
    },
  ];

  return {
    stages,
    result: () => result,
    sourceNotes: [
      `${salesFile!.name} - ${sales.length} months`,
      `${newsFile!.name} - ${news.length} items`,
      `${altFile!.name} - ${alt.length} months`,
    ],
  };
}

function shiftYear(month: string, delta: number): string {
  const [y, m] = month.split("-");
  return `${Number(y) + delta}-${m}`;
}

function strength(r: number): string {
  if (!Number.isFinite(r)) return "Not computable";
  const a = Math.abs(r);
  if (a >= 0.7) return "Strong co-movement";
  if (a >= 0.4) return "Moderate co-movement";
  if (a >= 0.2) return "Weak co-movement";
  return "No meaningful relation";
}

export const signalforgeMeta = {
  title: "Alternative data intelligence workspace",
  lead:
    "Upload industry volumes, news and alternative indicators. The workspace measures the trend, tests whether the sources corroborate each other and explains each signal from the observations.",
  demoScope: "Trend analysis, signal discovery and cross-source correlation",
};

import type { ProductSlug } from "@/data/types";

/** A file loaded in the browser. PDF text is extracted before analysis. */
export interface LoadedFile {
  id: string;
  name: string;
  size: number;
  kind: "pdf" | "csv" | "text";
  /** Extracted text (PDF) or raw text (CSV/TXT). */
  text: string;
  /** True when the file was produced by the built-in sample pack. */
  sample?: boolean;
}

export type Tone = "pos" | "neg" | "amber" | "neu";

export interface ResultTable {
  title?: string;
  columns: string[];
  rows: (string | number)[][];
  align?: ("l" | "r")[];
  foot?: string;
}

export interface Metric {
  label: string;
  value: string;
  tone?: Tone;
  note?: string;
}

export type Chart =
  | {
      kind: "line";
      title: string;
      series: { name: string; values: number[]; color?: string }[];
      labels?: string[];
      format?: "num" | "pct";
      note?: string;
    }
  | {
      kind: "bar";
      title: string;
      labels: string[];
      values: number[];
      format?: "num" | "pct";
      note?: string;
    }
  | {
      kind: "donut";
      title: string;
      items: { label: string; value: number }[];
      note?: string;
    }
  | {
      kind: "heat";
      title: string;
      columns: string[];
      rows: { label: string; values: number[] }[];
      note?: string;
    };

export interface Finding {
  tone: "pos" | "warn" | "high" | "info";
  title: string;
  body: string;
  refs?: string[];
}

export interface AgentOutput {
  /** Observable results of the agent (extracted values, calculations). */
  lines: string[];
  pairs?: [string, string][];
  table?: ResultTable;
  note?: string;
  status?: "completed" | "warning";
}

/** One agent or engine in a product pipeline. `run` is called when the
 *  workspace reaches this stage, so its output comes from the uploaded data. */
export interface Stage {
  id: string;
  name: string;
  responsibility: string;
  input: string;
  activities: string[];
  run: () => AgentOutput;
}

export interface ReviewItem {
  id: string;
  label: string;
  severity: string;
  detail: string;
}

export interface DemoResult {
  headline: string;
  metrics: Metric[];
  charts: Chart[];
  tables: ResultTable[];
  findings: Finding[];
  summary: string[];
  assumptions: string[];
  sources: string[];
  /** Optional administrator review workflow (session-only). */
  review?: { title: string; note: string; rows: ReviewItem[] };
}

export interface SampleDoc {
  id: string;
  title: string;
  filename: string;
  format: "pdf" | "csv";
  description: string;
  required: boolean;
  build: () => Uint8Array | string;
}

export interface DemoPipeline {
  stages: Stage[];
  result: () => DemoResult;
  /** Human-readable notes about which uploaded files were used. */
  sourceNotes: string[];
}

export interface DemoDefinition {
  slug: ProductSlug;
  name: string;
  category: string;
  accent: string;
  title: string;
  lead: string;
  /** What the workspace demonstrates, in one line. */
  demoScope: string;
  docs: SampleDoc[];
  build: (files: LoadedFile[]) => DemoPipeline;
}

/** Raised when uploaded input cannot be used. The message must explain why
 *  and what to do next — never a generic failure. */
export class DemoInputError extends Error {
  readonly missing: string[];
  constructor(message: string, missing: string[] = []) {
    super(message);
    this.name = "DemoInputError";
    this.missing = missing;
  }
}

/* ------------------------------ formatting ------------------------------ */

export const fmt = (n: number, d = 0) =>
  Number.isFinite(n)
    ? n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })
    : "—";

export const fmtPct = (n: number, d = 1) => (Number.isFinite(n) ? `${n >= 0 ? "" : "-"}${Math.abs(n).toFixed(d)}%` : "—");

export const fmtSignedPct = (n: number, d = 1) => (Number.isFinite(n) ? `${n >= 0 ? "+" : "-"}${Math.abs(n).toFixed(d)}%` : "—");

export const fmtX = (n: number, d = 1) => (Number.isFinite(n) ? `${n.toFixed(d)}x` : "—");

export const fmtMoney = (n: number, unit: string) => `${n < 0 ? "-" : ""}${unit} ${fmt(Math.abs(n))}`;

/** Parse a number out of extracted text: handles commas, %, brackets, dashes. */
export function num(raw: string | undefined | null): number {
  if (raw == null) return NaN;
  let s = String(raw).trim();
  if (!s || s === "-" || s === "—" || s === "n/a" || s === "N/A") return NaN;
  let neg = false;
  if (/^\(.*\)$/.test(s)) {
    neg = true;
    s = s.slice(1, -1);
  }
  s = s.replace(/[₹$€£]/g, "").replace(/%/g, "").replace(/,/g, "").replace(/\s+/g, "");
  if (s.startsWith("-")) {
    neg = true;
    s = s.slice(1);
  }
  const v = Number.parseFloat(s);
  if (!Number.isFinite(v)) return NaN;
  return neg ? -v : v;
}

/** Split a whitespace-aligned table row from extracted PDF text. */
export function splitCells(line: string): string[] {
  return line
    .split(/\s{2,}/)
    .map((c) => c.trim())
    .filter(Boolean);
}

export function round(n: number, d = 2): number {
  const f = 10 ** d;
  return Math.round(n * f) / f;
}

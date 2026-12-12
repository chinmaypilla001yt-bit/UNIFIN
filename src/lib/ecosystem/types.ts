import type { ProductSlug } from "@/data/types";
import type { Finding, LoadedFile, ResultTable, SampleDoc } from "@/lib/demo/models";

export type EcoSlug =
  | "investment-banking"
  | "private-equity"
  | "hedge-fund"
  | "institutional-portfolio"
  | "corporate-banking"
  | "ai-governance";

export interface Peer {
  name: string;
  revenue: number;
  ebitda: number;
  margin: number;
  growth: number;
  evEbitda: number;
  evRev: number;
}

export interface Holding {
  symbol: string;
  name: string;
  cls: "Equity" | "Corporate bond" | "Sovereign";
  sector: string;
  qty: number;
  cost: number;
  price: number;
}

export interface AuditSystem {
  id: string;
  name: string;
  owner: string;
  model: string;
  risk: "High" | "Medium" | "Low";
  status: string;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  user: string;
  role: string;
  system: string;
  records: number;
  dataClass: string;
  outcome: string;
  approval: string;
}

export interface Company {
  name: string;
  short: string;
  cin: string;
  founded: string;
  hq: string;
  plants: string;
  employees: number;
  segments: { label: string; share: number }[];
  exportShare: number;
  top5: number;
  auditor: string;
  description: string;
  development: string[];
}

export interface LegalTerms {
  supplier: string;
  customer: string;
  contractValue: number;
  representedRevenue: number;
  covenant: number;
  termination: string;
  changeOfControl: string;
  exclusivity: string;
  lender: string;
  facility: string;
}

export interface VdrRow {
  document: string;
  category: string;
  period: string;
  status: "Available" | "Not provided" | "Incomplete";
}

export interface NewsItem {
  date: string;
  source: string;
  headline: string;
  body: string;
}

export interface ModelPerf {
  period: string;
  accuracy: number;
  drift: number;
  latency: number;
}

export interface IndustryDataset {
  slug: EcoSlug;
  industry: string;
  currency: string;
  company: Company;
  years: string[];
  pl: [string, number, number, number][];
  bs: [string, number, number, number][];
  cf: [string, number, number, number][];
  peers: Peer[];
  monthly: { month: string; a: number; b: number; c: number }[];
  monthlyLabels: string[];
  indicators: { month: string; freight: number; input: number; exports: number; power: number }[];
  indicatorLabels: string[];
  news: NewsItem[];
  legal: LegalTerms;
  vdr: VdrRow[];
  holdings: Holding[];
  returns: number[][];
  benchmark: number[];
  quarters: string[];
  risk: { riskFree: number; equityShock: number; creditBps: number; sectorShock: number };
  systems: AuditSystem[];
  events: AuditEvent[];
  policy: { title: string; bulkLimit: number; startHour: number; endHour: number };
  prices: { date: string; close: number }[];
  hypothesis: string;
  backtest: { capital: number; commission: number; slippage: number; fast: number; slow: number; benchmark: string };
  modelPerf: ModelPerf[];
  notes: string[];
}

export interface StepPayloadRow {
  field: string;
  value: string;
}

export interface StepOutput {
  /** One-line outcome used in the pipeline and consolidated report. */
  headline: string;
  lines: string[];
  payload: StepPayloadRow[];
  metrics: [string, string][];
  table?: ResultTable;
  findings: Finding[];
  status: "completed" | "warning";
}

export interface EcoContext {
  ds: IndustryDataset;
  files: LoadedFile[];
  upstream: Record<string, StepOutput>;
  /** Structured records of earlier workflow activity, for the governance stage. */
  activity: { step: string; product: string; action: string; records: number }[];
}

export interface EcoStep {
  id: string;
  product: ProductSlug;
  title: string;
  responsibility: string;
  receives: string[];
  agents: string[];
  activities: string[];
  produces: string[];
  /** Step id that consumes this output. */
  downstream?: string;
  /** Handoff fields passed on, shown in the interface. */
  handoff?: string[];
  run: (ctx: EcoContext) => StepOutput;
}

export interface EcoDemo {
  slug: EcoSlug;
  title: string;
  navTitle: string;
  industry: string;
  scenario: string;
  problem: string;
  outcome: string;
  products: ProductSlug[];
  steps: EcoStep[];
  docs: SampleDoc[];
  reportTitle: string;
  summary: string[];
  limitations: string[];
}

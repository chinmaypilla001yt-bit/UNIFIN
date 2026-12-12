import type { SampleDoc } from "../models";
import { createPdf, type Block } from "../pdfwrite";

/** Shared fictional entities and figures used across the sample pack. */
export const NPC = {
  name: "Northbridge Precision Components Ltd",
  short: "Northbridge Precision",
  cin: "U74999PN2004PLC014871 (fictional)",
  founded: "2004",
  hq: "Pune, Maharashtra, India",
  plants: "Pune (Chakan) and Chennai (Oragadam)",
  employees: 1840,
  segments: [
    ["Precision machined components", 58.0, 27960],
    ["Sub-assemblies", 26.8, 12900],
    ["Aftermarket and spares", 15.2, 7350],
  ] as [string, number, number][],
  exportShare: 34,
  top5CustomerShare: 47,
  auditors: "Deshmukh & Rao LLP (fictional)",
};

export const YEARS = ["FY2025", "FY2024", "FY2023"];

export const P_AND_L: [string, number, number, number][] = [
  ["Revenue from operations", 48210, 41890, 36540],
  ["Cost of materials consumed", 31150, 27640, 24470],
  ["Gross profit", 17060, 14250, 12070],
  ["Employee benefit expense", 5180, 4640, 4120],
  ["Other operating expenses", 3240, 2880, 2610],
  ["EBITDA", 8640, 6730, 5340],
  ["Depreciation and amortisation", 1460, 1320, 1180],
  ["EBIT", 7180, 5410, 4160],
  ["Finance costs", 610, 640, 620],
  ["Profit before tax", 6570, 4770, 3540],
  ["Tax expense", 1660, 1210, 900],
  ["Profit after tax", 4910, 3560, 2640],
];

export const BALANCE_SHEET: [string, number, number, number][] = [
  ["Cash and cash equivalents", 7530, 5900, 3240],
  ["Trade receivables", 7780, 6940, 6180],
  ["Inventories", 6640, 5980, 5410],
  ["Property, plant and equipment", 14110, 13240, 12480],
  ["Total assets", 36060, 32060, 27310],
  ["Borrowings", 5600, 6000, 6200],
  ["Trade payables", 9700, 8920, 6910],
  ["Shareholders' equity", 20760, 17140, 14200],
];

export const CASH_FLOW: [string, number, number, number][] = [
  ["Cash flow from operations", 6780, 5320, 4210],
  ["Capital expenditure", 1780, 1620, 1480],
  ["Free cash flow", 5000, 3700, 2730],
  ["Dividends paid", 980, 840, 720],
  ["Debt repaid", 600, 200, 100],
  ["Net change in cash", 3420, 2660, 1910],
];

export const COMPETITORS: [string, number, number, number, number, number, number][] = [
  // name, revenue, ebitda, margin %, growth %, EV/EBITDA, EV/Revenue
  ["Apex Auto Components Ltd", 62400, 10900, 17.5, 14.2, 11.8, 2.1],
  ["Varun Precision Industries Ltd", 38900, 6200, 15.9, 9.6, 10.4, 1.7],
  ["Meridian Engineering Works Ltd", 51700, 8100, 15.7, 11.4, 12.6, 2.0],
  ["Kalyani Forge Systems Ltd", 29300, 4050, 13.8, 7.2, 9.1, 1.3],
  ["Trident Mobility Systems Ltd", 74600, 13420, 18.0, 16.8, 13.9, 2.5],
];

/* ---------------------------------- quant --------------------------------- */

export const QUANT_SYMBOL = "NIFTY MIDCAP 100 (fictional proxy)";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Deterministic 32-bit generator (mulberry32). Avoids the precision loss of
 *  naive LCG arithmetic above 2^53, which silently biased the sample series. */
export function seededRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 260 business sessions starting 2025-01-01, deterministic OHLCV. */
export function priceSeries(): { date: string; open: number; high: number; low: number; close: number; volume: number }[] {
  const rand = seededRandom(20250101);
  const rows: { date: string; open: number; high: number; low: number; close: number; volume: number }[] = [];
  let close = 4210;
  let n = 0;
  const d = new Date(Date.UTC(2025, 0, 1));
  while (rows.length < 260) {
    const day = d.getUTCDay();
    if (day !== 0 && day !== 6) {
      const drift = 0.00045;
      const cycle = Math.sin(n / 19) * 0.0019;
      const shock = (rand() + rand() + rand() - 1.5) * 0.0145;
      const open = close * (1 + (rand() - 0.5) * 0.004);
      close = Math.max(50, close * (1 + drift + cycle + shock));
      const high = Math.max(open, close) * (1 + rand() * 0.005);
      const low = Math.min(open, close) * (1 - rand() * 0.005);
      const volume = Math.round(1_800_000 + rand() * 2_400_000);
      rows.push({
        date: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`,
        open: Math.round(open * 100) / 100,
        high: Math.round(high * 100) / 100,
        low: Math.round(low * 100) / 100,
        close: Math.round(close * 100) / 100,
        volume,
      });
      n++;
    }
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return rows;
}

export const QUANT_CONFIG: [string, string][] = [
  ["Initial capital", "10000000"],
  ["Currency", "INR"],
  ["Commission", "0.05"],
  ["Slippage", "0.05"],
  ["Risk free rate", "6.50"],
  ["Position sizing", "100"],
  ["Benchmark", "NIFTY MIDCAP 100 (fictional proxy)"],
  ["In sample period", "2025-01-01 to 2025-09-30"],
  ["Out of sample period", "2025-10-01 to 2026-01-06"],
  ["Rebalance frequency", "Daily close"],
];

/* ------------------------------- diligence -------------------------------- */

export const VDR_INDEX: [string, string, string, string][] = [
  // document, category, period, status
  ["Audited financial statements", "Financial", "FY2023-FY2025", "Available"],
  ["Statutory auditor report", "Financial", "FY2025", "Not provided"],
  ["Management accounts", "Financial", "H1 FY2026", "Available"],
  ["Segment revenue workings", "Financial", "FY2025", "Available"],
  ["Supplier agreement - Sundaram Steels", "Legal", "2019 onwards", "Available"],
  ["Customer agreement - Bharat Motors", "Legal", "2022 onwards", "Available"],
  ["Loan agreement - HDFC Bank (fictional)", "Legal", "2021 onwards", "Available"],
  ["Litigation register", "Legal", "Current", "Not provided"],
  ["Related party ledger", "Financial", "FY2025", "Not provided"],
  ["Property title documents - Chakan", "Operational", "Current", "Available"],
  ["Employee benefit obligations", "Operational", "FY2025", "Incomplete"],
  ["Insurance schedule", "Operational", "FY2025", "Available"],
  ["Tax assessment orders", "Financial", "FY2022-FY2024", "Incomplete"],
  ["Board minutes", "Governance", "FY2025", "Available"],
];

export const LEGAL_FACTS = {
  supplier: {
    party: "Sundaram Steels and Alloys Ltd (fictional)",
    term: "1 April 2019, automatically renewing for successive 24-month terms",
    exclusivity: "Supplier is the exclusive provider of case-hardened steel for the Chakan plant",
    notice: "Either party may terminate on 180 days written notice",
    pricing: "Price revisions require 60 days notice and are capped at the wholesale steel index change plus 2%",
  },
  customer: {
    party: "Bharat Motors Ltd (fictional)",
    term: "1 July 2022, five years, renewable by mutual agreement",
    revenue: "Annual contract value stated as INR 17,500 mn for FY2025",
    termination: "Customer may terminate for convenience on 30 days notice",
    changeOfControl: "Contract assignment requires the customer's prior written consent",
  },
  loan: {
    party: "HDFC Bank Ltd (fictional)",
    facility: "INR 6,000 mn term loan and INR 2,000 mn working capital facility",
    covenant: "Tangible net worth of not less than INR 2,500 mn at each financial year end",
    changeOfControl: "Lender consent required within 30 days of any change of control",
    security: "First charge on the Chennai plant and current assets",
    representation: "Facility application represents FY2025 revenue of INR 48,120 mn",
  },
};

/* ------------------------------- signalforge ------------------------------ */

export const AUTO_MONTHS = [
  "2024-04", "2024-05", "2024-06", "2024-07", "2024-08", "2024-09",
  "2024-10", "2024-11", "2024-12", "2025-01", "2025-02", "2025-03",
  "2025-04", "2025-05", "2025-06", "2025-07", "2025-08", "2025-09",
  "2025-10", "2025-11", "2025-12", "2026-01", "2026-02", "2026-03",
];

export const AUTO_SALES: { month: string; pv: number; twoW: number; cv: number }[] = [
  { month: "2024-04", pv: 335000, twoW: 1490000, cv: 72000 },
  { month: "2024-05", pv: 342000, twoW: 1530000, cv: 74000 },
  { month: "2024-06", pv: 330000, twoW: 1450000, cv: 69000 },
  { month: "2024-07", pv: 352000, twoW: 1560000, cv: 71000 },
  { month: "2024-08", pv: 358000, twoW: 1610000, cv: 73000 },
  { month: "2024-09", pv: 361000, twoW: 1650000, cv: 76000 },
  { month: "2024-10", pv: 401000, twoW: 1890000, cv: 81000 },
  { month: "2024-11", pv: 388000, twoW: 1780000, cv: 79000 },
  { month: "2024-12", pv: 372000, twoW: 1660000, cv: 74000 },
  { month: "2025-01", pv: 383000, twoW: 1700000, cv: 78000 },
  { month: "2025-02", pv: 386000, twoW: 1720000, cv: 80000 },
  { month: "2025-03", pv: 379000, twoW: 1690000, cv: 77000 },
  { month: "2025-04", pv: 348000, twoW: 1520000, cv: 70000 },
  { month: "2025-05", pv: 355000, twoW: 1560000, cv: 72500 },
  { month: "2025-06", pv: 349000, twoW: 1505000, cv: 70500 },
  { month: "2025-07", pv: 367000, twoW: 1600000, cv: 74000 },
  { month: "2025-08", pv: 376000, twoW: 1655000, cv: 76500 },
  { month: "2025-09", pv: 381000, twoW: 1690000, cv: 79000 },
  { month: "2025-10", pv: 424000, twoW: 1930000, cv: 84500 },
  { month: "2025-11", pv: 405000, twoW: 1815000, cv: 82000 },
  { month: "2025-12", pv: 392000, twoW: 1710000, cv: 77500 },
  { month: "2026-01", pv: 398000, twoW: 1740000, cv: 80500 },
  { month: "2026-02", pv: 401000, twoW: 1765000, cv: 81500 },
  { month: "2026-03", pv: 395000, twoW: 1720000, cv: 80000 },
];

export const AUTO_MANUFACTURERS: [string, string, number, number][] = [
  ["Maruti Suzuki (fictional data)", "Passenger vehicles", 1760000, 41.2],
  ["Hyundai Motor India (fictional data)", "Passenger vehicles", 612000, 14.3],
  ["Tata Motors (fictional data)", "Passenger vehicles and CV", 588000, 13.8],
  ["Mahindra and Mahindra (fictional data)", "Utility vehicles", 542000, 12.7],
  ["Bajaj Auto (fictional data)", "Two-wheelers", 2140000, 33.9],
  ["Hero MotoCorp (fictional data)", "Two-wheelers", 1870000, 29.6],
];

export const ALT_DATA: { month: string; throughput: number; steel: number; exports: number; diesel: number }[] = AUTO_MONTHS.map((month, i) => {
  const seasonal = [1.02, 1.0, 0.97, 1.01, 1.04, 1.02, 1.06, 1.09, 1.11, 1.05, 1.0, 0.98][i % 12];
  return {
    month,
    throughput: Math.round((118 + i * 0.55) * seasonal * 10) / 10,
    steel: Math.round((132 - i * 0.28 + Math.sin(i / 2) * 2.4) * 10) / 10,
    exports: Math.round((21400 + i * 210 + Math.sin(i) * 620) / 10) * 10,
    diesel: Math.round((100 + i * 0.32 + Math.cos(i / 3) * 1.6) * 10) / 10,
  };
});

export const NEWS_ITEMS: { date: string; source: string; headline: string; body: string }[] = [
  { date: "2026-03-18", source: "Industry Wire (fictional)", headline: "Passenger vehicle dispatches rise 8.4% year on year in March", body: "Domestic passenger vehicle dispatches reached 395,000 units in March, 8.4% above the same month last year. Two-wheeler volumes grew 1.8% and commercial vehicles 3.9%." },
  { date: "2026-03-11", source: "Corporate Announcements (fictional)", headline: "Bharat Motors commissions second assembly line at Chennai", body: "The company said the new line adds 120,000 units of annual capacity and will reach full utilisation in the September quarter." },
  { date: "2026-02-27", source: "Industry Wire (fictional)", headline: "Steel prices ease 3.1% on improved domestic supply", body: "Benchmark hot-rolled coil prices declined for a third consecutive month, easing input costs for component manufacturers with quarterly pass-through clauses." },
  { date: "2026-02-14", source: "Regulatory Filing (fictional)", headline: "Auto component exports up 9.7% for the April-February period", body: "Cumulative exports of auto components rose 9.7% year on year, led by driveline and precision machined parts shipped to European and North American customers." },
  { date: "2026-01-22", source: "Corporate Announcements (fictional)", headline: "Two-wheeler maker announces electric scooter capacity expansion", body: "A fictional two-wheeler manufacturer announced a 300,000 unit per year electric scooter line, targetting metropolitan markets from the December quarter." },
  { date: "2025-12-09", source: "Industry Wire (fictional)", headline: "Container throughput at west coast ports up 5.2% in November", body: "Container volumes increased 5.2% month on month, consistent with stronger export dispatches from the automotive and engineering sectors." },
  { date: "2025-11-20", source: "Regulatory Filing (fictional)", headline: "Commercial vehicle demand improves on infrastructure spending", body: "Medium and heavy commercial vehicle registrations rose 6.8% year on year, attributed to higher infrastructure execution and fleet replacement demand." },
  { date: "2025-10-30", source: "Industry Wire (fictional)", headline: "Festive quarter lifts two-wheeler retail volumes", body: "Retail volumes rose 14.2% in the festive month, with entry-level motorcycles contributing the largest increment." },
];

/* ------------------------------- audittrail ------------------------------- */

export const AI_SYSTEMS: [string, string, string, string, string, string][] = [
  // id, name, owner, model, risk class, status
  ["SYS-001", "DealMind AI", "Corporate development", "dealmind-extract-v2", "High", "Registered"],
  ["SYS-002", "QuantPilot AI", "Quantitative research", "quantpilot-backtest-v3", "High", "Registered"],
  ["SYS-003", "DiligenceOS", "Transaction services", "diligence-classifier-v1", "High", "Registered"],
  ["SYS-004", "SignalForge", "Market research", "signalforge-signal-v2", "Medium", "Registered"],
  ["SYS-005", "PortfolioOS", "Investment management", "portfolio-risk-v1", "High", "Registered"],
  ["SYS-006", "Internal knowledge assistant", "Operations", "assist-rag-v1", "Medium", "Under review"],
];

export const AI_LOG_COUNT = 42;

export const GOVERNANCE_POLICY: [string, string][] = [
  ["Access window", "06:00 to 21:00 local time; out-of-window access requires approval"],
  ["Contractor access", "No access to systems classified High risk without a recorded approval"],
  ["Restricted data", "Personal identifiers (PAN, Aadhaar, account numbers) must not be sent to any AI system"],
  ["Bulk extraction", "More than 5,000 records requires a logged approval reference"],
  ["Unregistered systems", "Only systems in the AI System Registry may process institutional data"],
  ["Escalation", "High-severity events escalate to the AI Governance Committee within one business day"],
  ["Review", "Flagged events require an administrator review note and status change"],
];

/* ------------------------------- portfolio -------------------------------- */

export const HOLDINGS: [string, string, string, string, number, number, number][] = [
  // symbol, name, class, sector, quantity, avg cost, current price
  ["BHAMOTOR", "Bharat Motors Ltd (fictional)", "Equity", "Automotive", 4200, 812.5, 946.2],
  ["NPCIND", "Northbridge Precision Components Ltd (fictional)", "Equity", "Auto components", 9600, 402.1, 468.9],
  ["SUNSTEEL", "Sundaram Steels and Alloys Ltd (fictional)", "Equity", "Materials", 3100, 1180.4, 1062.7],
  ["APEXAUTO", "Apex Auto Components Ltd (fictional)", "Equity", "Auto components", 2400, 1642.0, 1815.5],
  ["MERENG", "Meridian Engineering Works Ltd (fictional)", "Equity", "Capital goods", 1800, 2260.0, 2148.4],
  ["TRIMOB", "Trident Mobility Systems Ltd (fictional)", "Equity", "Automotive", 1200, 3420.5, 3865.0],
  ["KALFORGE", "Kalyani Forge Systems Ltd (fictional)", "Equity", "Auto components", 5200, 512.8, 574.6],
  ["VARPREC", "Varun Precision Industries Ltd (fictional)", "Equity", "Capital goods", 3300, 741.2, 706.4],
  ["HDFCBANK", "HDFC Bank Ltd (fictional data)", "Equity", "Financials", 2100, 1582.0, 1712.8],
  ["INFOTECH", "Infotech Services Ltd (fictional)", "Equity", "Information technology", 1500, 2890.0, 3124.5],
  ["RELENERGY", "Reliable Energy Ltd (fictional)", "Equity", "Energy", 6800, 268.4, 291.7],
  ["PHARMAONE", "PharmaOne Laboratories Ltd (fictional)", "Equity", "Healthcare", 2600, 1104.0, 988.2],
  ["METROBANK", "Metro Bank Ltd (fictional)", "Equity", "Financials", 8400, 124.6, 138.9],
  ["AGRIINPUT", "AgriInput Chemicals Ltd (fictional)", "Equity", "Materials", 3900, 486.2, 512.4],
  ["GOV10Y", "Government of India 10-year bond (fictional)", "Bond", "Sovereign", 5000, 100.0, 101.8],
  ["CORPAAA", "AAA Corporate bond 2030 (fictional)", "Bond", "Corporate credit", 3000, 100.0, 98.6],
  ["CORPAA", "AA Corporate bond 2029 (fictional)", "Bond", "Corporate credit", 2500, 100.0, 97.2],
  ["STATEDEV", "State development bond 2032 (fictional)", "Bond", "Sovereign", 2000, 100.0, 102.4],
  ["TBILL91", "91-day treasury bill (fictional)", "Bond", "Sovereign", 6000, 100.0, 100.6],
  ["NCDNBFC", "NBFC non-convertible debenture (fictional)", "Bond", "Corporate credit", 1800, 100.0, 96.8],
];

export const QUARTERS = ["2024Q1", "2024Q2", "2024Q3", "2024Q4", "2025Q1", "2025Q2", "2025Q3", "2025Q4"];

export const BENCHMARK_RETURNS = [2.4, 4.1, 1.8, 3.2, -5.6, 6.4, -1.8, 4.1];

/** Deterministic quarterly returns for each holding (%): a common benchmark
 *  factor plus a beta, an idiosyncratic shock and a slow cycle, so the series
 *  behaves like real market data (including negative quarters). */
export function holdingReturns(): number[][] {
  const rand = seededRandom(77123);
  return HOLDINGS.map((h, i) => {
    const isBond = h[2] === "Bond";
    const beta = isBond ? 0.08 + rand() * 0.12 : 0.82 + rand() * 0.4;
    const alpha = isBond ? 0.9 : 0.6;
    const idio = isBond ? 0.9 : 4.2;
    return QUARTERS.map((_, q) => {
      const market = BENCHMARK_RETURNS[q];
      const shock = (rand() + rand() - 1) * idio;
      const cycle = Math.sin((q + i) / 2.2) * (isBond ? 0.25 : 1.1);
      return Math.round((alpha + beta * market + shock + cycle) * 10) / 10;
    });
  });
}

export const PORTFOLIO_CONFIG: [string, string][] = [
  ["Risk free rate", "6.50"],
  ["Benchmark", "NIFTY 100 TRI (fictional)"],
  ["Reporting currency", "INR"],
  ["Return frequency", "Quarterly"],
  ["Equity shock", "-15"],
  ["Credit spread shock", "150"],
  ["Sector shock", "-22"],
  ["Max single position", "15"],
  ["Max sector exposure", "30"],
  ["Liquidity floor", "3"],
];

/* -------------------------------- helpers --------------------------------- */

export function pdfSample(o: {
  id: string;
  title: string;
  filename: string;
  description: string;
  required?: boolean;
  subtitle: string;
  meta?: [string, string][];
  blocks: () => Block[];
}): SampleDoc {
  return {
    id: o.id,
    title: o.title,
    filename: o.filename,
    format: "pdf",
    description: o.description,
    required: o.required ?? true,
    build: () => createPdf({ title: o.title, subtitle: o.subtitle, meta: o.meta, blocks: o.blocks() }),
  };
}

export function csvSample(o: {
  id: string;
  title: string;
  filename: string;
  description: string;
  required?: boolean;
  build: () => string;
}): SampleDoc {
  return {
    id: o.id,
    title: o.title,
    filename: o.filename,
    format: "csv",
    description: o.description,
    required: o.required ?? false,
    build: o.build,
  };
}

export const DISCLAIMER_META: [string, string][] = [
  ["Entity", "Northbridge Precision Components Ltd (fictional)"],
  ["Prepared for", "UNIFIN product demonstration"],
  ["Data classification", "Fictional sample data - not a real company"],
  ["Unit", "INR million unless stated"],
];

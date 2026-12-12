import { seededRandom } from "@/lib/demo/samples/data";
import type {
  AuditEvent,
  AuditSystem,
  Company,
  EcoSlug,
  Holding,
  IndustryDataset,
  LegalTerms,
  ModelPerf,
  NewsItem,
  Peer,
  VdrRow,
} from "./types";

/* -------------------------------------------------------------------------- */
/*  Generation                                                                */
/* -------------------------------------------------------------------------- */

interface Spec {
  slug: EcoSlug;
  industry: string;
  company: Omit<Company, "segments"> & { segments: [string, number][] };
  revenue: [number, number, number];
  ebitdaMargin: [number, number, number];
  borrowings: number;
  cash: number;
  peers: [string, number, number, number, number, number][];
  monthlyBase: [number, number, number];
  monthlyGrowth: number;
  monthlyLabels: [string, string, string];
  indicatorBase: [number, number, number, number];
  indicatorLabels: [string, string, string, string];
  news: NewsItem[];
  legal: LegalTerms;
  vdr: VdrRow[];
  holdings: [string, string, Holding["cls"], string, number][];
  systems: [string, string, string, string, AuditSystem["risk"], string][];
  hypothesis: string;
  backtest: { capital: number; commission: number; slippage: number; fast: number; slow: number; benchmark: string };
  modelPerf: ModelPerf[];
  policy?: { bulkLimit?: number; startHour?: number; endHour?: number };
  seed: number;
  startPrice: number;
  drift: number;
  notes?: string[];
}

const round = (n: number) => Math.round(n);

const QUARTERS = ["2024Q1", "2024Q2", "2024Q3", "2024Q4", "2025Q1", "2025Q2", "2025Q3", "2025Q4"];

function money3(a: number, b: number, c: number) {
  return [round(a), round(b), round(c)] as [number, number, number];
}

function plRows(revenue: [number, number, number], margin: [number, number, number], borrowings: number): [string, number, number, number][] {
  const cols = revenue.map((r, i) => {
    const ebitda = (margin[i] / 100) * r;
    const materials = r * 0.63;
    const employee = r * 0.112;
    const other = r - materials - employee - ebitda;
    const dep = r * 0.031;
    const ebit = ebitda - dep;
    const finance = borrowings * 0.085;
    const pbt = ebit - finance;
    const tax = pbt * 0.2517;
    return { r, materials, employee, other, ebitda, dep, ebit, finance, pbt, tax, pat: pbt - tax };
  });
  const row = (label: string, pick: (c: (typeof cols)[number]) => number) => [label, ...money3(pick(cols[0]), pick(cols[1]), pick(cols[2]))] as [string, number, number, number];
  return [
    row("Revenue from operations", (c) => c.r),
    row("Cost of materials consumed", (c) => c.materials),
    row("Gross profit", (c) => c.r - c.materials),
    row("Employee benefit expense", (c) => c.employee),
    row("Other operating expenses", (c) => c.other),
    row("EBITDA", (c) => c.ebitda),
    row("Depreciation and amortisation", (c) => c.dep),
    row("EBIT", (c) => c.ebit),
    row("Finance costs", (c) => c.finance),
    row("Profit before tax", (c) => c.pbt),
    row("Tax expense", (c) => c.tax),
    row("Profit after tax", (c) => c.pat),
  ];
}

function bsRows(revenue: [number, number, number], borrowings: number, cash: number): [string, number, number, number][] {
  return [
    ["Cash and cash equivalents", ...money3(cash, cash * 0.72, cash * 0.54)],
    ["Trade receivables", ...money3(revenue[0] * 0.17, revenue[1] * 0.17, revenue[2] * 0.17)],
    ["Inventories", ...money3(revenue[0] * 0.14, revenue[1] * 0.14, revenue[2] * 0.14)],
    ["Property, plant and equipment", ...money3(revenue[0] * 0.31, revenue[1] * 0.33, revenue[2] * 0.35)],
    ["Total assets", ...money3(
      cash + revenue[0] * 0.62 + borrowings * 0.35,
      cash * 0.72 + revenue[1] * 0.64 + borrowings * 0.38,
      cash * 0.54 + revenue[2] * 0.66 + borrowings * 0.4,
    )],
    ["Borrowings", ...money3(borrowings, borrowings * 1.05, borrowings * 1.1)],
    ["Trade payables", ...money3(revenue[0] * 0.19, revenue[1] * 0.19, revenue[2] * 0.19)],
    ["Shareholders' equity", ...money3(
      cash + revenue[0] * 0.62 + borrowings * 0.35 - borrowings - revenue[0] * 0.19,
      cash * 0.72 + revenue[1] * 0.64 + borrowings * 0.38 - borrowings * 1.05 - revenue[1] * 0.19,
      cash * 0.54 + revenue[2] * 0.66 + borrowings * 0.4 - borrowings * 1.1 - revenue[2] * 0.19,
    )],
  ];
}

const MONTH_NAMES = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"];

function months(count = 24): { month: string; index: number }[] {
  const out: { month: string; index: number }[] = [];
  let year = 2024;
  let m = 4;
  for (let i = 0; i < count; i++) {
    out.push({ month: `${year}-${MONTH_NAMES[m - 1]}`, index: i });
    m += 1;
    if (m > 12) {
      m = 1;
      year += 1;
    }
  }
  return out;
}

function monthlySeries(spec: Spec) {
  const rand = seededRandom(spec.seed + 11);
  return months().map(({ month, index }) => {
    const growth = (1 + spec.monthlyGrowth / 100) ** (index / 12);
    const season = 1 + Math.sin((index / 12) * Math.PI * 2) * 0.045;
    const noise = 1 + (rand() - 0.5) * 0.03;
    const f = growth * season * noise;
    return {
      month,
      a: round(spec.monthlyBase[0] * f),
      b: round(spec.monthlyBase[1] * f * (1 + index * 0.0022)),
      c: round(spec.monthlyBase[2] * f * (1 - index * 0.0009)),
    };
  });
}

function indicatorSeries(spec: Spec) {
  const rand = seededRandom(spec.seed + 23);
  return months().map(({ month, index }) => {
    const growth = 1 + index * (spec.monthlyGrowth / 100 / 12) * 0.8;
    return {
      month,
      freight: Number((spec.indicatorBase[0] * growth * (1 + (rand() - 0.5) * 0.045)).toFixed(1)),
      input: Number((spec.indicatorBase[1] * (1 + index * 0.0045) * (1 + (rand() - 0.5) * 0.03)).toFixed(1)),
      exports: round(spec.indicatorBase[2] * growth * (1 + (rand() - 0.5) * 0.06)),
      power: Number((spec.indicatorBase[3] * (1 + index * 0.002) * (1 + (rand() - 0.5) * 0.04)).toFixed(1)),
    };
  });
}

function holdingsFor(spec: Spec): Holding[] {
  const rand = seededRandom(spec.seed + 37);
  return spec.holdings.map(([symbol, name, cls, sector, weight]) => {
    const cost = round(80 + rand() * 2800);
    const ret = (rand() - 0.32) * (cls === "Equity" ? 0.42 : 0.13);
    const price = Number((cost * (1 + ret)).toFixed(2));
    const qty = Math.max(10, round((weight / 100) * 1_000_000_000 / price));
    return { symbol, name, cls, sector, qty, cost, price };
  });
}

function returnsFor(spec: Spec): { returns: number[][]; benchmark: number[] } {
  const rand = seededRandom(spec.seed + 51);
  // A shared market factor plus security-specific noise, so the portfolio shows
  // realistic co-movement, volatility and drawdowns instead of near-flat returns.
  const common = QUARTERS.map(() => (rand() - 0.45) * 6.2);
  const benchmark = QUARTERS.map((_, q) => Number((1.8 + common[q] * 0.9 + (rand() - 0.5) * 1.6).toFixed(1)));
  const returns = spec.holdings.map(([, , cls]) =>
    QUARTERS.map((_, q) => {
      const base = cls === "Equity" ? 1.9 : 1.4;
      const vol = cls === "Equity" ? 7.6 : 1.5;
      const beta = cls === "Equity" ? 1 : 0.22;
      return Number((base + common[q] * beta + (rand() - 0.5) * vol).toFixed(1));
    }),
  );
  return { returns, benchmark };
}

function pricesFor(spec: Spec) {
  const rand = seededRandom(spec.seed + 67);
  const rows: { date: string; close: number }[] = [];
  let close = spec.startPrice;
  const d = new Date(Date.UTC(2025, 0, 1));
  while (rows.length < 260) {
    const day = d.getUTCDay();
    if (day !== 0 && day !== 6) {
      const shock = (rand() + rand() + rand() - 1.5) * 0.014;
      close = Math.max(20, close * (1 + spec.drift + Math.sin(rows.length / 23) * 0.0016 + shock));
      rows.push({
        date: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`,
        close: Number(close.toFixed(2)),
      });
    }
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return rows;
}

function eventsFor(spec: Spec, limit: number, startHour: number, endHour: number): AuditEvent[] {
  const rand = seededRandom(spec.seed + 83);
  const users: [string, string][] = [
    ["a.mehra", "Analyst"],
    ["s.iyer", "Associate"],
    ["r.kulkarni", "Reviewer"],
    ["n.das", "Administrator"],
    ["external.vendor", "Service account"],
  ];
  const classes = ["Confidential", "Internal", "Restricted"];
  const systems = spec.systems.map((s) => s[0]);
  const events: AuditEvent[] = [];
  let n = 1;
  const push = (e: Omit<AuditEvent, "id">) => {
    events.push({ id: `REQ-${String(n).padStart(4, "0")}`, ...e });
    n += 1;
  };

  for (let i = 0; i < 28; i++) {
    const [user, role] = users[Math.floor(rand() * users.length)];
    const system = systems[Math.floor(rand() * systems.length)];
    const hour = startHour + 1 + Math.floor(rand() * (endHour - startHour - 2));
    const minute = Math.floor(rand() * 60);
    push({
      timestamp: `2026-05-${String(4 + Math.floor(i / 4)).padStart(2, "0")} ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
      user,
      role,
      system,
      records: 40 + Math.floor(rand() * 2400),
      dataClass: classes[Math.floor(rand() * classes.length)],
      outcome: rand() > 0.94 ? "Denied - insufficient role" : "Allowed",
      approval: rand() > 0.7 ? "granted" : "none",
    });
  }

  // Deliberate, documented sample anomalies so the governance rules have
  // something real to detect.
  push({ timestamp: "2026-05-09 11:12", user: "a.mehra", role: "Analyst", system: systems[0], records: limit + 2600, dataClass: "Restricted", outcome: "Allowed", approval: "none" });
  push({ timestamp: "2026-05-10 16:48", user: "external.vendor", role: "Service account", system: systems[0], records: limit + 5100, dataClass: "Confidential", outcome: "Allowed", approval: "granted" });
  push({ timestamp: "2026-05-11 22:41", user: "s.iyer", role: "Associate", system: systems[1] ?? systems[0], records: 640, dataClass: "Confidential", outcome: "Allowed", approval: "none" });
  push({ timestamp: "2026-05-12 02:17", user: "n.das", role: "Administrator", system: systems[2] ?? systems[0], records: 310, dataClass: "Restricted", outcome: "Allowed", approval: "granted" });
  push({ timestamp: "2026-05-12 14:03", user: "s.iyer", role: "Associate", system: systems[3] ?? systems[0], records: 1200, dataClass: "Internal", outcome: "Denied - insufficient role", approval: "none" });
  push({ timestamp: "2026-05-13 10:22", user: "s.iyer", role: "Associate", system: systems[3] ?? systems[0], records: 40, dataClass: "Internal", outcome: "Denied - insufficient role", approval: "none" });
  const highRisk = spec.systems.find((s) => s[4] === "High");
  if (highRisk) push({ timestamp: "2026-05-13 15:35", user: "a.mehra", role: "Analyst", system: highRisk[0], records: 820, dataClass: "Restricted", outcome: "Allowed", approval: "none" });
  push({ timestamp: "2026-05-14 09:05", user: "r.kulkarni", role: "Reviewer", system: "SYS-EXT-07", records: 210, dataClass: "Internal", outcome: "Allowed", approval: "none" });

  return events.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
}

function build(spec: Spec): IndustryDataset {
  const years = ["FY2026", "FY2025", "FY2024"];
  const monthly = monthlySeries(spec);
  const indicators = indicatorSeries(spec);
  const { returns, benchmark } = returnsFor(spec);
  const bulkLimit = spec.policy?.bulkLimit ?? 5000;
  const startHour = spec.policy?.startHour ?? 6;
  const endHour = spec.policy?.endHour ?? 21;
  return {
    slug: spec.slug,
    industry: spec.industry,
    currency: "INR",
    company: {
      ...spec.company,
      segments: spec.company.segments.map(([label, share]) => ({ label, share })),
    },
    years,
    pl: plRows(spec.revenue, spec.ebitdaMargin, spec.borrowings),
    bs: bsRows(spec.revenue, spec.borrowings, spec.cash),
    cf: [
      ["Cash flow from operations", ...money3(spec.revenue[0] * 0.128, spec.revenue[1] * 0.112, spec.revenue[2] * 0.098)],
      ["Capital expenditure", ...money3(spec.revenue[0] * 0.037, spec.revenue[1] * 0.036, spec.revenue[2] * 0.035)],
      ["Free cash flow", ...money3(spec.revenue[0] * 0.091, spec.revenue[1] * 0.076, spec.revenue[2] * 0.063)],
      ["Dividends paid", ...money3(spec.revenue[0] * 0.024, spec.revenue[1] * 0.019, spec.revenue[2] * 0.015)],
      ["Debt repaid", ...money3(spec.borrowings * 0.08, spec.borrowings * 0.05, spec.borrowings * 0.04)],
      ["Net change in cash", ...money3(spec.revenue[0] * 0.049, spec.revenue[1] * 0.041, spec.revenue[2] * 0.033)],
    ],
    peers: spec.peers.map(([name, revenue, margin, growth, evEbitda, evRev]) => ({
      name,
      revenue,
      ebitda: round((revenue * margin) / 100),
      margin,
      growth,
      evEbitda,
      evRev,
    })),
    monthly,
    monthlyLabels: spec.monthlyLabels,
    indicators,
    indicatorLabels: spec.indicatorLabels,
    news: spec.news,
    legal: spec.legal,
    vdr: spec.vdr,
    holdings: holdingsFor(spec),
    returns,
    benchmark,
    quarters: QUARTERS,
    risk: { riskFree: 6.8, equityShock: 18, creditBps: 120, sectorShock: 12 },
    systems: spec.systems.map(([id, name, owner, model, risk, status]) => ({ id, name, owner, model, risk, status })),
    events: eventsFor(spec, bulkLimit, startHour, endHour),
    policy: {
      title: `${spec.company.short} - AI use and data access policy (demonstration version)`,
      bulkLimit,
      startHour,
      endHour,
    },
    prices: pricesFor(spec),
    hypothesis: spec.hypothesis,
    backtest: spec.backtest,
    modelPerf: spec.modelPerf,
    notes: spec.notes ?? [],
  };
}

const DISCLAIMER = "All entities, documents and figures in this package are fictional and generated for demonstration. They are not filings, market data or advice.";

function newsFor(company: string, industry: string, items: [string, string, string][]): NewsItem[] {
  return items.map(([date, headline, body]) => ({
    date,
    source: `${industry} wire (fictional)`,
    headline: headline.replace("{company}", company),
    body,
  }));
}

function vdrStandard(missing: string[], incomplete: string[]): VdrRow[] {
  const base: [string, string, string][] = [
    ["Audited financial statements FY2026", "Financial", "FY2024-FY2026"],
    ["Audited financial statements FY2025", "Financial", "FY2025"],
    ["Management accounts - March 2026", "Financial", "FY2026"],
    ["Statutory auditor report", "Financial", "FY2026"],
    ["Customer supply agreement", "Commercial", "2024-2028"],
    ["Top ten customer list and volumes", "Commercial", "FY2026"],
    ["Supplier agreements - key vendors", "Commercial", "FY2025-FY2027"],
    ["Term loan facility agreement", "Legal", "2023-2028"],
    ["Property title and lease documents", "Legal", "Current"],
    ["Employee benefit and gratuity valuation", "People", "FY2026"],
    ["Related-party transaction register", "Governance", "FY2026"],
    ["Tax assessment orders", "Tax", "FY2023-FY2026"],
    ["Insurance schedule", "Operations", "FY2026"],
    ["Intellectual property schedule", "Legal", "Current"],
    ["Board minutes - last 24 months", "Governance", "FY2025-FY2026"],
    ["Environmental consent renewals", "Regulatory", "FY2026"],
  ];
  return base.map(([document, category, period]) => ({
    document,
    category,
    period,
    status: missing.includes(document) ? "Not provided" : incomplete.includes(document) ? "Incomplete" : "Available",
  }));
}

/* -------------------------------------------------------------------------- */
/*  Datasets                                                                  */
/* -------------------------------------------------------------------------- */

const investmentBanking = build({
  slug: "investment-banking",
  industry: "Industrial manufacturing",
  company: {
    name: "Asterion Industrial Systems Private Limited",
    short: "Asterion Industrial",
    cin: "U29299PN2007PTC021884 (fictional)",
    founded: "2007",
    hq: "Pune, Maharashtra, India",
    plants: "Pune (Chakan), Aurangabad and Hosur",
    employees: 2360,
    segments: [
      ["Process equipment", 46],
      ["Precision components", 38],
      ["Aftermarket and spares", 16],
    ],
    exportShare: 29,
    top5: 51,
    auditor: "Deshmukh & Rao LLP (fictional)",
    description:
      "Asterion designs and manufactures process equipment and precision components for pharmaceutical, food-processing and specialty chemical customers, with a growing export programme into the Gulf and Southeast Asia.",
    development: [
      "Commissioned a fourth fabrication bay at Chakan in FY2026, lifting capacity by 14%.",
      "Won two multi-year export programmes in the Gulf region during FY2026.",
      "Repaid INR 1,120 mn of term debt in FY2026 and refinanced the remainder at a lower spread.",
      "A 9% wage settlement across three plants took effect from October FY2026.",
    ],
  },
  revenue: [52840, 45610, 39120],
  ebitdaMargin: [18.6, 17.2, 15.9],
  borrowings: 12400,
  cash: 5120,
  peers: [
    ["Sundaram Process Engineering Ltd", 61400, 17.9, 14.1, 11.6, 2.1],
    ["Meridian Engineering Works Ltd", 51700, 15.7, 11.4, 12.6, 2.0],
    ["Apex Industrial Systems Ltd", 38900, 16.4, 9.6, 10.4, 1.7],
    ["Trident Mobility Systems Ltd", 74600, 18.0, 16.8, 13.9, 2.5],
    ["Kalyani Systems Ltd", 29300, 13.8, 7.2, 9.1, 1.3],
  ],
  monthlyBase: [4200, 3100, 1450],
  monthlyGrowth: 11.5,
  monthlyLabels: ["Process equipment", "Precision components", "Aftermarket and spares"],
  indicatorBase: [102, 100, 8600, 100],
  indicatorLabels: ["Industrial freight index", "Steel and alloy price index", "Component exports (INR mn)", "Power cost index"],
  news: newsFor("Asterion Industrial", "Industrial manufacturing", [
    ["2026-03-18", "{company} announces capacity expansion at Chakan", "The company said the fourth fabrication bay would be commissioned in two phases, with the first phase operational from June 2026."],
    ["2026-02-27", "Gulf process-equipment orders rise for Indian manufacturers", "Industry participants reported stronger enquiry levels from Gulf pharmaceutical and food-processing projects during the quarter."],
    ["2026-02-04", "Steel and alloy prices extend gains for a third quarter", "Input-cost indices rose again, with specialty alloy grades increasing faster than commodity steel."],
    ["2026-01-15", "Domestic pharma capex pipeline improves", "Two large domestic pharmaceutical expansions were announced, both requiring process equipment imports or domestic fabrication."],
    ["2025-12-09", "Export incentive review creates uncertainty", "A scheduled review of an export incentive scheme left the timing of benefits unclear for engineering exporters."],
    ["2025-11-21", "Precision component suppliers face wage inflation", "Wage settlements across the Pune industrial belt were reported at 8-10% for the year."],
  ]),
  legal: {
    supplier: "Sterling Alloys & Castings Private Limited",
    customer: "Gulf Pharma Projects FZE",
    contractValue: 9860,
    representedRevenue: 51980,
    covenant: 20000,
    termination: "Either party may terminate on 90 days written notice; the customer may terminate for convenience on 30 days notice.",
    changeOfControl: "Consent required from the lender and from the two largest customers.",
    exclusivity: "Exclusive supply commitment for two customer programmes until March 2028.",
    lender: "Sahyadri Commercial Bank",
    facility: "Term loan and working capital facility dated 14 June 2023",
  },
  vdr: vdrStandard(
    ["Tax assessment orders", "Environmental consent renewals"],
    ["Management accounts - March 2026", "Board minutes - last 24 months"],
  ),
  holdings: [
    ["ASTIND", "Asterion Industrial Systems", "Equity", "Industrials", 9],
    ["SUNPROC", "Sundaram Process Engineering", "Equity", "Industrials", 7],
    ["TRIMOB", "Trident Mobility Systems", "Equity", "Auto components", 6],
    ["HDFCBANK", "HDFC Bank", "Equity", "Financials", 11],
    ["INFOTECH", "Infotech Services", "Equity", "Information technology", 10],
    ["RELENERGY", "Reliable Energy", "Equity", "Energy", 7],
    ["PHARMAONE", "PharmaOne Labs", "Equity", "Healthcare", 8],
    ["METROBANK", "Metro Bank", "Equity", "Financials", 6],
    ["AGRIINPUT", "AgriInput Chemicals", "Equity", "Materials", 5],
    ["GOV10Y", "GoI 10Y Bond", "Sovereign", "Sovereign", 14],
    ["CORPAAA", "AAA Corporate 2030", "Corporate bond", "Corporate credit", 10],
    ["TBILL91", "91-Day T-Bill", "Sovereign", "Sovereign", 7],
  ],
  systems: [
    ["SYS-101", "Deal research copilot", "Investment banking", "LLM-4 class (fictional)", "High", "Production"],
    ["SYS-102", "Document extraction service", "Operations", "Extraction v2 (fictional)", "Medium", "Production"],
    ["SYS-103", "Portfolio analytics assistant", "Asset management", "Analytics v3 (fictional)", "Medium", "Production"],
    ["SYS-104", "Client email drafting", "Coverage", "LLM-4 class (fictional)", "Low", "Pilot"],
    ["SYS-105", "Screening and monitoring", "Compliance", "Rules + ML (fictional)", "High", "Production"],
    ["SYS-106", "Internal knowledge search", "Technology", "Embedding search (fictional)", "Low", "Production"],
  ],
  hypothesis:
    "Indian industrial capital-goods volumes lead reported revenue growth by one to two quarters, so a 20/60-day moving-average crossover on the sector proxy should capture the up-cycle while avoiding drawdowns during input-cost shocks.",
  backtest: { capital: 10_000_000, commission: 0.05, slippage: 0.04, fast: 20, slow: 60, benchmark: "Sector proxy buy-and-hold (fictional)" },
  modelPerf: [],
  seed: 1201,
  startPrice: 1840,
  drift: 0.00042,
  notes: [DISCLAIMER],
});

const privateEquity = build({
  slug: "private-equity",
  industry: "Consumer goods",
  company: {
    name: "Kaveri Consumer Brands Limited",
    short: "Kaveri Consumer",
    cin: "U15100MH2012PLC031207 (fictional)",
    founded: "2012",
    hq: "Mumbai, Maharashtra, India",
    plants: "Nashik, Indore and a co-packer in Kolkata",
    employees: 1480,
    segments: [
      ["Packaged foods", 52],
      ["Personal care", 31],
      ["Home care", 17],
    ],
    exportShare: 8,
    top5: 38,
    auditor: "Nair Menon & Associates LLP (fictional)",
    description:
      "Kaveri Consumer Brands sells packaged foods, personal care and home-care products through general trade, modern trade and quick-commerce channels, primarily in western and central India.",
    development: [
      "Quick-commerce now contributes 11% of revenue, up from 6% a year earlier.",
      "Two regional brands were acquired in FY2026 for a combined INR 640 mn.",
      "Gross margin improved 140 bps on packaging renegotiation and a richer product mix.",
      "A distributor-management system replacement is planned for FY2027.",
    ],
  },
  revenue: [18640, 15980, 13720],
  ebitdaMargin: [14.2, 12.8, 11.5],
  borrowings: 2450,
  cash: 2180,
  peers: [
    ["Sundara Foods Ltd", 41200, 13.1, 18.4, 22.4, 2.9],
    ["Veda Personal Care Ltd", 22800, 16.8, 15.2, 25.6, 4.1],
    ["Nirmal Home Products Ltd", 15700, 11.9, 9.8, 18.2, 2.2],
    ["Aarohi Nutrition Ltd", 9800, 12.6, 21.6, 26.8, 3.4],
    ["Meera Beauty Ltd", 31500, 18.9, 12.7, 28.1, 5.2],
  ],
  monthlyBase: [9800, 5400, 2650],
  monthlyGrowth: 16.5,
  monthlyLabels: ["Packaged foods", "Personal care", "Home care"],
  indicatorBase: [101, 100, 1420, 100],
  indicatorLabels: ["Distribution freight index", "Packaging cost index", "Modern-trade offtake (INR mn)", "Quick-commerce index"],
  news: newsFor("Kaveri Consumer", "Consumer goods", [
    ["2026-03-22", "{company} extends quick-commerce distribution to three more cities", "The company said quick-commerce now reaches 14 cities and contributes about 11% of revenue."],
    ["2026-03-05", "Packaging costs ease for the second consecutive quarter", "Laminated film and carton prices declined, supporting gross-margin recovery across consumer-packaged goods."],
    ["2026-02-11", "Modern-trade offtake grows faster than general trade", "Organised retail and quick-commerce reported double-digit volume growth while general trade was broadly flat."],
    ["2026-01-19", "Regional consumer brands attract strategic interest", "Several mid-market brands in packaged foods were reported to be in early discussions with private equity investors."],
    ["2025-12-02", "Rural demand shows cautious improvement", "Trade channels reported modest recovery in rural volume growth after a weak first half."],
    ["2025-10-28", "FMCG advertising spend rises ahead of the festive quarter", "Brands increased media spend, with digital and quick-commerce platforms taking a larger share."],
  ]),
  legal: {
    supplier: "PrimePack Packaging Solutions Ltd",
    customer: "Metro Mart Retail Limited",
    contractValue: 3120,
    representedRevenue: 18240,
    covenant: 6200,
    termination: "The customer may terminate for convenience with 60 days notice; the supplier on 45 days notice.",
    changeOfControl: "Change of control requires prior written consent of the two largest modern-trade customers.",
    exclusivity: "Supplier exclusivity for two packaging formats for 24 months, renewable automatically.",
    lender: "Peninsula Capital (private credit)",
    facility: "Unitranche facility dated 8 February 2024",
  },
  vdr: vdrStandard(
    ["Intellectual property schedule", "Tax assessment orders"],
    ["Management accounts - March 2026", "Employee benefit and gratuity valuation", "Related-party transaction register"],
  ),
  holdings: [
    ["KAVCON", "Kaveri Consumer Brands", "Equity", "Consumer staples", 10],
    ["SUNFOOD", "Sundara Foods", "Equity", "Consumer staples", 8],
    ["VEDAPC", "Veda Personal Care", "Equity", "Consumer discretionary", 6],
    ["HDFCBANK", "HDFC Bank", "Equity", "Financials", 10],
    ["INFOTECH", "Infotech Services", "Equity", "Information technology", 9],
    ["METROBANK", "Metro Bank", "Equity", "Financials", 5],
    ["RELENERGY", "Reliable Energy", "Equity", "Energy", 6],
    ["PHARMAONE", "PharmaOne Labs", "Equity", "Healthcare", 7],
    ["AGRIINPUT", "AgriInput Chemicals", "Equity", "Materials", 4],
    ["GOV10Y", "GoI 10Y Bond", "Sovereign", "Sovereign", 15],
    ["CORPAAA", "AAA Corporate 2030", "Corporate bond", "Corporate credit", 12],
    ["CORPAA", "AA Corporate 2029", "Corporate bond", "Corporate credit", 8],
  ],
  systems: [
    ["SYS-201", "Deal sourcing assistant", "Private equity", "LLM-4 class (fictional)", "High", "Production"],
    ["SYS-202", "Diligence document summariser", "Deal team", "Extraction v2 (fictional)", "Medium", "Production"],
    ["SYS-203", "Portfolio monitoring agent", "Portfolio operations", "Analytics v3 (fictional)", "Medium", "Production"],
    ["SYS-204", "Market signal screening", "Investment team", "Signal model (fictional)", "High", "Pilot"],
    ["SYS-205", "Investor reporting writer", "Fund operations", "LLM-4 class (fictional)", "Low", "Production"],
  ],
  hypothesis:
    "Consumer staples revenue growth follows modern-trade and quick-commerce offtake with a one-quarter lag; a trend-following allocation should outperform a static equal-weight basket during demand recoveries.",
  backtest: { capital: 8_000_000, commission: 0.06, slippage: 0.05, fast: 15, slow: 50, benchmark: "Equal-weight consumer basket (fictional)" },
  modelPerf: [],
  seed: 2402,
  startPrice: 960,
  drift: 0.00038,
  notes: [DISCLAIMER],
});

const hedgeFund = build({
  slug: "hedge-fund",
  industry: "Metals and commodities",
  company: {
    name: "Ashwin Metals Limited",
    short: "Ashwin Metals",
    cin: "U27100GJ2009PLC052116 (fictional)",
    founded: "2009",
    hq: "Ahmedabad, Gujarat, India",
    plants: "Rajkot and Jamnagar",
    employees: 1920,
    segments: [
      ["Flat and long products", 61],
      ["Alloy and specialty grades", 26],
      ["Scrap and by-products", 13],
    ],
    exportShare: 22,
    top5: 44,
    auditor: "Trivedi Shah & Co LLP (fictional)",
    description:
      "Ashwin Metals produces flat and long steel products and specialty alloy grades for construction, infrastructure and engineering customers, with a scrap-processing operation and modest exports.",
    development: [
      "Commissioned a reheating furnace upgrade expected to lower energy intensity by 7%.",
      "Secured a three-year rail-supply qualification for two product grades.",
      "Input costs rose through FY2026 while realisations lagged, compressing spreads.",
      "Export volumes were affected by safeguard measures in two destination markets.",
    ],
  },
  revenue: [41900, 38600, 34200],
  ebitdaMargin: [13.4, 15.1, 16.2],
  borrowings: 15400,
  cash: 3260,
  peers: [
    ["Deccan Steel Corporation Ltd", 128400, 12.8, 7.4, 8.6, 1.1],
    ["Sundaram Alloys Ltd", 62400, 14.2, 11.2, 9.4, 1.3],
    ["Kalinga Iron & Steel Ltd", 48300, 11.6, 6.1, 7.8, 0.9],
    ["Peninsula Metals Ltd", 31700, 15.4, 13.6, 10.2, 1.5],
    ["Vindhya Resources Ltd", 89600, 10.9, 4.2, 7.1, 0.8],
  ],
  monthlyBase: [8200, 3400, 1750],
  monthlyGrowth: 3.2,
  monthlyLabels: ["Flat and long products", "Alloy and specialty grades", "Scrap and by-products"],
  indicatorBase: [100, 100, 4600, 100],
  indicatorLabels: ["Freight and logistics index", "Iron ore cost index", "Export volume index", "Power cost index"],
  news: newsFor("Ashwin Metals", "Metals and commodities", [
    ["2026-03-27", "{company} commissions reheating furnace upgrade", "The company expects the upgrade to reduce energy consumption per tonne by about 7% from the next quarter."],
    ["2026-03-10", "Safeguard measures affect steel export volumes", "Two destination markets introduced provisional safeguards, slowing export shipments from Indian producers."],
    ["2026-02-20", "Iron ore prices firm on supply constraints", "Input costs rose for a third month, with premiums widening for higher-grade ore."],
    ["2026-02-02", "Rail-supply qualification awarded to {company}", "The qualification covers two product grades over three years and supports volume visibility."],
    ["2026-01-12", "Domestic steel spreads compress", "Realisation increases lagged input-cost inflation, reducing spreads across flat and long products."],
    ["2025-12-16", "Infrastructure order pipeline improves", "Public infrastructure awards rose in the quarter, supporting construction-steel demand expectations."],
  ]),
  legal: {
    supplier: "Vindhya Mining Resources Ltd",
    customer: "National Rail Infrastructure Corporation",
    contractValue: 7440,
    representedRevenue: 41900,
    covenant: 12000,
    termination: "Supply agreements are terminable on 60 days notice; the rail contract runs for three years.",
    changeOfControl: "Lender consent is required; no customer consent is triggered.",
    exclusivity: "No exclusivity granted to any customer or supplier.",
    lender: "Western Infrastructure Finance Ltd",
    facility: "Project and working capital facility dated 21 March 2022",
  },
  vdr: vdrStandard(
    ["Environmental consent renewals", "Insurance schedule"],
    ["Management accounts - March 2026", "Tax assessment orders", "Board minutes - last 24 months"],
  ),
  holdings: [
    ["ASHMET", "Ashwin Metals", "Equity", "Materials", 4],
    ["DECSTEEL", "Deccan Steel Corporation", "Equity", "Materials", 4],
    ["SUNALLOY", "Sundaram Alloys", "Equity", "Materials", 3],
    ["KALIRON", "Kalinga Iron & Steel", "Equity", "Materials", 3],
    ["PENMET", "Peninsula Metals", "Equity", "Materials", 2],
    ["HDFCBANK", "HDFC Bank", "Equity", "Financials", 8],
    ["INFOTECH", "Infotech Services", "Equity", "Information technology", 7],
    ["RELENERGY", "Reliable Energy", "Equity", "Energy", 9],
    ["PHARMAONE", "PharmaOne Labs", "Equity", "Healthcare", 6],
    ["GOV10Y", "GoI 10Y Bond", "Sovereign", "Sovereign", 22],
    ["TBILL91", "91-Day T-Bill", "Sovereign", "Sovereign", 12],
    ["CORPAAA", "AAA Corporate 2030", "Corporate bond", "Corporate credit", 14],
  ],
  systems: [
    ["SYS-301", "Research signal generator", "Quantitative research", "Signal model v4 (fictional)", "High", "Production"],
    ["SYS-302", "Backtesting service", "Quantitative research", "Backtest v2 (fictional)", "Medium", "Production"],
    ["SYS-303", "Market data summariser", "Trading", "LLM-4 class (fictional)", "Medium", "Production"],
    ["SYS-304", "Risk exposure monitor", "Risk", "Analytics v3 (fictional)", "High", "Production"],
    ["SYS-305", "Research note drafting", "Research", "LLM-4 class (fictional)", "Low", "Pilot"],
  ],
  hypothesis:
    "Metals sector returns mean-revert after input-cost shocks: when the iron-ore cost index rises faster than steel realisations for two consecutive months, a short-horizon reversal trade outperforms momentum.",
  backtest: { capital: 25_000_000, commission: 0.03, slippage: 0.06, fast: 10, slow: 40, benchmark: "Metals index buy-and-hold (fictional)" },
  modelPerf: [],
  seed: 3603,
  startPrice: 620,
  drift: 0.00021,
  notes: [DISCLAIMER],
});

const institutionalPortfolio = build({
  slug: "institutional-portfolio",
  industry: "Diversified Indian equity and credit",
  company: {
    name: "Arjun Asset Management Limited",
    short: "Arjun Asset Management",
    cin: "U65990MH2010PLC204418 (fictional)",
    founded: "2010",
    hq: "Mumbai, Maharashtra, India",
    plants: "Single office; operations outsourced to a third-party administrator (fictional)",
    employees: 260,
    segments: [
      ["Institutional mandates", 58],
      ["Advisory portfolios", 27],
      ["Pooled funds", 15],
    ],
    exportShare: 0,
    top5: 62,
    auditor: "Bhattacharya Rao & Co LLP (fictional)",
    description:
      "Arjun Asset Management manages institutional mandates and advisory portfolios across Indian equities and credit, with a stated focus on drawdown control and documented investment governance.",
    development: [
      "Two new institutional mandates were funded in FY2026, adding INR 4.2 bn of assets.",
      "The investment committee formalised a sector-concentration limit of 32%.",
      "Quarterly attribution reporting was extended to advisory portfolios.",
      "A third-party model-risk review is scheduled for FY2027.",
    ],
  },
  revenue: [2460, 2120, 1840],
  ebitdaMargin: [28.4, 26.1, 23.8],
  borrowings: 180,
  cash: 940,
  peers: [
    ["Sundara Asset Managers Ltd", 4180, 30.2, 15.1, 12.8, 3.4],
    ["Veda Investment Advisors Ltd", 2260, 25.6, 12.4, 10.6, 2.8],
    ["Nirmal Capital Ltd", 1540, 22.8, 9.1, 9.2, 2.1],
    ["Aarohi Wealth Ltd", 980, 19.4, 18.2, 11.4, 2.6],
    ["Meera Institutional Partners Ltd", 3140, 27.9, 11.3, 13.2, 3.1],
  ],
  monthlyBase: [24600, 11800, 4300],
  monthlyGrowth: 9.4,
  monthlyLabels: ["Large-cap net flows", "Mid-cap net flows", "Small-cap net flows"],
  indicatorBase: [100, 100, 7200, 100],
  indicatorLabels: ["Market turnover index", "Volatility index", "Primary issuance (INR mn)", "Credit spread index"],
  news: newsFor("Arjun Asset Management", "Asset management", [
    ["2026-03-25", "{company} reports institutional inflows for the quarter", "The firm reported net inflows into two mid-cap mandates, with redemption pressure easing in small-cap strategies."],
    ["2026-03-12", "Domestic institutions absorb foreign selling", "Flows from domestic institutions offset foreign portfolio outflows for the third consecutive month."],
    ["2026-02-26", "Volatility index falls to a six-month low", "Implied volatility declined as the earnings season progressed without major negative surprises."],
    ["2026-02-06", "Credit spreads tighten for AA issuers", "Corporate credit spreads narrowed, supporting mark-to-market gains in short-duration portfolios."],
    ["2026-01-20", "Primary market issuance picks up", "Several large initial offerings were announced, with institutional participation expected to be concentrated."],
    ["2025-12-11", "Sector concentration draws regulatory attention", "A consultation paper discussed concentration thresholds for actively managed equity schemes."],
  ]),
  legal: {
    supplier: "Custody and fund administration agreement",
    customer: "Institutional investment management agreement",
    contractValue: 420,
    representedRevenue: 2460,
    covenant: 1200,
    termination: "Mandates are terminable on 90 days notice; custody arrangements on 180 days notice.",
    changeOfControl: "Client consent is required for a change of control of the manager.",
    exclusivity: "No exclusivity; clients may appoint multiple managers.",
    lender: "Not applicable",
    facility: "No debt facility; the balance sheet is funded from retained earnings",
  },
  vdr: vdrStandard(
    ["Tax assessment orders"],
    ["Board minutes - last 24 months", "Related-party transaction register"],
  ),
  holdings: [
    ["HDFCBANK", "HDFC Bank", "Equity", "Financials", 11],
    ["ICICIBANK", "ICICI Bank", "Equity", "Financials", 9],
    ["INFOTECH", "Infotech Services", "Equity", "Information technology", 8],
    ["TATACONS", "Tata Consumer", "Equity", "Consumer staples", 7],
    ["RELIANCE", "Reliance Industries", "Equity", "Energy", 8],
    ["SUNPHARMA", "Sun Pharma", "Equity", "Healthcare", 6],
    ["LARSENT", "Larsen & Toubro", "Equity", "Industrials", 7],
    ["MARUTI", "Maruti Suzuki", "Equity", "Auto", 5],
    ["ULTRACEM", "UltraTech Cement", "Equity", "Materials", 5],
    ["GOV10Y", "GoI 10Y Bond", "Sovereign", "Sovereign", 14],
    ["CORPAAA", "AAA Corporate 2030", "Corporate bond", "Corporate credit", 9],
    ["CORPAA", "AA Corporate 2029", "Corporate bond", "Corporate credit", 6],
    ["TBILL91", "91-Day T-Bill", "Sovereign", "Sovereign", 5],
  ],
  systems: [
    ["SYS-401", "Portfolio commentary assistant", "Investment communications", "LLM-4 class (fictional)", "Medium", "Production"],
    ["SYS-402", "Attribution explanation service", "Performance", "Analytics v3 (fictional)", "Medium", "Production"],
    ["SYS-403", "Compliance pre-clearance agent", "Compliance", "Rules + ML (fictional)", "High", "Production"],
    ["SYS-404", "Research summariser", "Investments", "LLM-4 class (fictional)", "Low", "Production"],
    ["SYS-405", "Client reporting generator", "Client service", "LLM-4 class (fictional)", "Low", "Pilot"],
    ["SYS-406", "Trade surveillance model", "Risk", "Anomaly model (fictional)", "High", "Production"],
  ],
  hypothesis:
    "A volatility-scaled 50/200-day trend overlay on the equity sleeve reduces drawdowns without permanently sacrificing participation in up-trends, compared with a static allocation.",
  backtest: { capital: 50_000_000, commission: 0.04, slippage: 0.03, fast: 50, slow: 200, benchmark: "Static 70/30 allocation (fictional)" },
  modelPerf: [],
  seed: 4804,
  startPrice: 24200,
  drift: 0.00035,
  notes: [DISCLAIMER],
});

const corporateBanking = build({
  slug: "corporate-banking",
  industry: "Agro-processing and packaged staples",
  company: {
    name: "Deccan Agro Processing Limited",
    short: "Deccan Agro",
    cin: "U15311TG2011PLC076302 (fictional)",
    founded: "2011",
    hq: "Hyderabad, Telangana, India",
    plants: "Nizamabad and Guntur",
    employees: 1120,
    segments: [
      ["Edible oils", 57],
      ["Pulses and grams", 28],
      ["Packaged staples", 15],
    ],
    exportShare: 12,
    top5: 46,
    auditor: "Raghava Reddy & Co LLP (fictional)",
    description:
      "Deccan Agro Processing procures, processes and packages edible oils and pulses for wholesale, retail and institutional customers across southern and central India.",
    development: [
      "Added a second packaging line at Guntur, funded by a working-capital term loan.",
      "Inventory days increased as commodity prices rose during FY2026.",
      "Two large institutional supply contracts were renewed for three years.",
      "Monsoon variability affected procurement volumes and raw-material pricing.",
    ],
  },
  revenue: [12480, 10940, 9680],
  ebitdaMargin: [15.8, 14.1, 12.9],
  borrowings: 4920,
  cash: 1120,
  peers: [
    ["Sundara Agro Ltd", 22400, 13.2, 12.1, 9.8, 1.4],
    ["Veda Foods Ltd", 13800, 12.4, 9.8, 8.9, 1.1],
    ["Nirmal Oils Ltd", 8600, 10.8, 6.4, 7.6, 0.8],
    ["Aarohi Agri Ltd", 6100, 14.6, 14.8, 10.4, 1.5],
    ["Meera Staples Ltd", 17900, 16.2, 11.2, 11.8, 1.9],
  ],
  monthlyBase: [6800, 3200, 1900],
  monthlyGrowth: 13.8,
  monthlyLabels: ["Edible oils", "Pulses and grams", "Packaged staples"],
  indicatorBase: [100, 100, 2800, 100],
  indicatorLabels: ["Agri freight index", "Edible-oil input price index", "Institutional offtake (INR mn)", "Rainfall deficit index"],
  news: newsFor("Deccan Agro", "Agro-processing", [
    ["2026-03-20", "{company} renews institutional supply contracts", "The company renewed two supply contracts covering packaged staples for three years."],
    ["2026-03-02", "Edible-oil input prices rise on import duty changes", "Duty revisions and global prices increased landed costs for domestic processors."],
    ["2026-02-15", "Monsoon outlook points to uneven distribution", "Forecasts suggested below-normal rainfall in parts of central India, affecting procurement planning."],
    ["2026-01-28", "Institutional offtake grows in packaged staples", "Hotels, hospitals and government programmes increased packaged-staple offtake year on year."],
    ["2025-12-19", "Working-capital costs remain elevated", "Short-term borrowing rates stayed high, increasing interest costs for inventory-heavy businesses."],
    ["2025-11-08", "Food-processing capacity utilisation improves", "Industry utilisation improved on stronger rural demand and higher institutional volumes."],
  ]),
  legal: {
    supplier: "Godavari Oilseeds Traders",
    customer: "Sunrise Hospitality Group",
    contractValue: 5480,
    representedRevenue: 12690,
    covenant: 4800,
    termination: "The customer may terminate on 45 days notice; supplier arrangements are seasonal and renegotiated annually.",
    changeOfControl: "The lender requires 30 days prior notice and may review the facility on a change of control.",
    exclusivity: "The supplier grants first-refusal rights on two procurement regions.",
    lender: "Deccan State Bank",
    facility: "Cash credit and term loan facility dated 12 September 2024",
  },
  vdr: vdrStandard(
    ["Insurance schedule", "Intellectual property schedule"],
    ["Management accounts - March 2026", "Tax assessment orders", "Related-party transaction register", "Environmental consent renewals"],
  ),
  holdings: [
    ["DECAGRO", "Deccan Agro Processing", "Equity", "Consumer staples", 8],
    ["SUNFOOD", "Sundara Foods", "Equity", "Consumer staples", 7],
    ["VEDAPC", "Veda Personal Care", "Equity", "Consumer discretionary", 5],
    ["HDFCBANK", "HDFC Bank", "Equity", "Financials", 10],
    ["METROBANK", "Metro Bank", "Equity", "Financials", 6],
    ["INFOTECH", "Infotech Services", "Equity", "Information technology", 8],
    ["RELENERGY", "Reliable Energy", "Equity", "Energy", 6],
    ["PHARMAONE", "PharmaOne Labs", "Equity", "Healthcare", 5],
    ["AGRIINPUT", "AgriInput Chemicals", "Equity", "Materials", 4],
    ["GOV10Y", "GoI 10Y Bond", "Sovereign", "Sovereign", 16],
    ["CORPAA", "AA Corporate 2029", "Corporate bond", "Corporate credit", 14],
    ["TBILL91", "91-Day T-Bill", "Sovereign", "Sovereign", 11],
  ],
  systems: [
    ["SYS-501", "Credit memo drafting assistant", "Wholesale credit", "LLM-4 class (fictional)", "High", "Production"],
    ["SYS-502", "Financial spreading service", "Credit operations", "Extraction v2 (fictional)", "Medium", "Production"],
    ["SYS-503", "Borrower monitoring alerts", "Risk", "Rules + ML (fictional)", "High", "Production"],
    ["SYS-504", "KYC document summariser", "Compliance", "LLM-4 class (fictional)", "Medium", "Production"],
    ["SYS-505", "Relationship email drafting", "Coverage", "LLM-4 class (fictional)", "Low", "Pilot"],
  ],
  hypothesis:
    "Credit-spread widening in agri-processing leads borrower revenue revisions by one quarter; a quality-screen overlay should reduce exposure before downgrades.",
  backtest: { capital: 15_000_000, commission: 0.05, slippage: 0.04, fast: 20, slow: 80, benchmark: "Corporate credit index (fictional)" },
  modelPerf: [],
  seed: 6005,
  startPrice: 1180,
  drift: 0.00018,
  notes: [DISCLAIMER],
});

const aiGovernance = build({
  slug: "ai-governance",
  industry: "Financial services and AI infrastructure",
  company: {
    name: "Northstar Financial Group",
    short: "Northstar Group",
    cin: "U65999MH2005PLC148820 (fictional)",
    founded: "2005",
    hq: "Mumbai, Maharashtra, India",
    plants: "Operating through four regulated subsidiaries (fictional)",
    employees: 6400,
    segments: [
      ["Lending and credit", 44],
      ["Wealth and asset management", 33],
      ["Insurance distribution", 23],
    ],
    exportShare: 0,
    top5: 28,
    auditor: "Varma Associates LLP (fictional)",
    description:
      "Northstar Financial Group operates lending, wealth-management and distribution businesses. It runs several internal AI systems and is assessing an investment in an AI-infrastructure provider.",
    development: [
      "Group AI governance committee established, with a model inventory requirement for all production systems.",
      "Two internal models moved from pilot to production without completed documentation reviews.",
      "A proposed investment in a data-centre operator is under evaluation.",
      "Model-performance monitoring is being standardised across subsidiaries.",
    ],
  },
  revenue: [64200, 57400, 50100],
  ebitdaMargin: [24.1, 22.8, 21.4],
  borrowings: 42800,
  cash: 12600,
  peers: [
    ["Sundara Financial Holdings Ltd", 88200, 23.4, 11.2, 9.8, 2.2],
    ["Veda Capital Group Ltd", 51400, 21.8, 9.4, 8.6, 1.8],
    ["Nirmal Insurance Holdings Ltd", 37600, 19.2, 7.1, 7.4, 1.4],
    ["Aarohi Financial Services Ltd", 29800, 25.6, 14.2, 10.6, 2.6],
    ["Meera Wealth Group Ltd", 46200, 26.9, 12.8, 11.4, 3.1],
  ],
  monthlyBase: [46000, 31000, 18500],
  monthlyGrowth: 10.2,
  monthlyLabels: ["Lending balances", "Managed assets", "Insurance premiums"],
  indicatorBase: [100, 100, 9400, 100],
  indicatorLabels: ["Digital transaction index", "Model inference volume index", "Third-party AI spend (INR mn)", "Cloud cost index"],
  news: newsFor("Northstar Group", "Financial services", [
    ["2026-03-28", "{company} completes AI system inventory for group entities", "The inventory records 18 systems across four subsidiaries, with model owners and risk classifications."],
    ["2026-03-14", "Regulator issues guidance on AI model documentation", "Draft guidance emphasised model inventories, performance monitoring and human oversight for credit decisions."],
    ["2026-02-24", "AI infrastructure investment interest grows", "Financial institutions and sovereign funds were reported to be evaluating data-centre and compute investments."],
    ["2026-02-03", "Model drift incidents reported across the industry", "Several institutions reported degraded model performance after input-distribution changes."],
    ["2026-01-16", "Cloud and compute costs continue to rise", "AI inference costs increased for the fourth consecutive quarter, prompting workload reviews."],
    ["2025-12-05", "AI governance committees become standard", "More than half of surveyed institutions reported a formal AI governance committee."],
  ]),
  legal: {
    supplier: "Helios AI Infrastructure Limited - master services agreement",
    customer: "Group entities - intra-group AI services agreement",
    contractValue: 18400,
    representedRevenue: 64200,
    covenant: 38000,
    termination: "The infrastructure agreement runs for five years with renewal options; the services agreement is terminable on 90 days notice.",
    changeOfControl: "Counterparty consent required for a change of control; the investment agreement is not affected.",
    exclusivity: "Non-exclusive; the group may use multiple infrastructure providers.",
    lender: "Group banking consortium",
    facility: "Group revolving credit facility dated 30 January 2024",
  },
  vdr: vdrStandard(
    ["Tax assessment orders", "Insurance schedule"],
    ["Board minutes - last 24 months", "Related-party transaction register"],
  ),
  holdings: [
    ["NORTHGRP", "Northstar Financial Group", "Equity", "Financials", 9],
    ["HELIOSAI", "Helios AI Infrastructure", "Equity", "AI infrastructure", 7],
    ["HDFCBANK", "HDFC Bank", "Equity", "Financials", 9],
    ["INFOTECH", "Infotech Services", "Equity", "Information technology", 10],
    ["RELENERGY", "Reliable Energy", "Equity", "Energy", 6],
    ["PHARMAONE", "PharmaOne Labs", "Equity", "Healthcare", 5],
    ["METROBANK", "Metro Bank", "Equity", "Financials", 6],
    ["AGRIINPUT", "AgriInput Chemicals", "Equity", "Materials", 4],
    ["GOV10Y", "GoI 10Y Bond", "Sovereign", "Sovereign", 15],
    ["CORPAAA", "AAA Corporate 2030", "Corporate bond", "Corporate credit", 12],
    ["CORPAA", "AA Corporate 2029", "Corporate bond", "Corporate credit", 9],
    ["TBILL91", "91-Day T-Bill", "Sovereign", "Sovereign", 8],
  ],
  systems: [
    ["SYS-601", "Credit underwriting assistant", "Lending", "LLM-4 class (fictional)", "High", "Production"],
    ["SYS-602", "Customer service copilot", "Operations", "LLM-4 class (fictional)", "Medium", "Production"],
    ["SYS-603", "Fraud anomaly model", "Risk", "Anomaly model (fictional)", "High", "Production"],
    ["SYS-604", "Investment research summariser", "Treasury", "LLM-4 class (fictional)", "Medium", "Pilot"],
    ["SYS-605", "Model monitoring service", "Technology", "Monitoring v2 (fictional)", "High", "Production"],
    ["SYS-606", "HR screening assistant", "People", "LLM-4 class (fictional)", "Medium", "Pilot"],
    ["SYS-607", "Marketing content generator", "Marketing", "LLM-4 class (fictional)", "Low", "Production"],
  ],
  hypothesis:
    "Model accuracy degrades two reporting periods after input-distribution drift exceeds 1.5 standard deviations; a drift-triggered review threshold should catch degradation earlier than periodic review.",
  backtest: { capital: 20_000_000, commission: 0.02, slippage: 0.02, fast: 30, slow: 120, benchmark: "Periodic review baseline (fictional)" },
  modelPerf: [
    { period: "2025-Q1", accuracy: 91.8, drift: 0.12, latency: 182 },
    { period: "2025-Q2", accuracy: 91.2, drift: 0.18, latency: 188 },
    { period: "2025-Q3", accuracy: 90.4, drift: 0.31, latency: 194 },
    { period: "2025-Q4", accuracy: 88.6, drift: 0.74, latency: 205 },
    { period: "2026-Q1", accuracy: 86.9, drift: 1.18, latency: 219 },
    { period: "2026-Q2", accuracy: 86.1, drift: 1.41, latency: 228 },
    { period: "2026-Q3", accuracy: 82.4, drift: 2.06, latency: 246 },
    { period: "2026-Q4", accuracy: 80.8, drift: 2.38, latency: 262 },
  ],
  seed: 7206,
  startPrice: 1480,
  drift: 0.00032,
  notes: [DISCLAIMER],
});

/** The AI infrastructure target analysed by DealMind in the governance demo. */
const helios: Company = {
  name: "Helios AI Infrastructure Limited",
  short: "Helios AI Infrastructure",
  cin: "U72900KA2021PLC149320 (fictional)",
  founded: "2021",
  hq: "Bengaluru, Karnataka, India",
  plants: "Two data-centre campuses in Navi Mumbai and Hyderabad (fictional)",
  employees: 540,
  segments: [
    { label: "Colocation capacity", share: 62 },
    { label: "Managed AI compute", share: 26 },
    { label: "Connectivity and services", share: 12 },
  ],
  exportShare: 0,
  top5: 58,
  auditor: "Kumar Iyer & Co LLP (fictional)",
  description:
    "Helios AI Infrastructure operates two data-centre campuses providing colocation and managed AI compute to enterprises and AI-native companies, with contracted capacity growth and substantial capital expenditure commitments.",
  development: [
    "Phase two of the Navi Mumbai campus reached 68% contracted capacity.",
    "Two anchor customers signed five-year contracts with take-or-pay provisions.",
    "Power procurement costs rose, with a pass-through mechanism partially offsetting the increase.",
    "A planned third campus requires additional equity or debt funding in FY2027.",
  ],
};

/** Reusable finance view so the AI-infrastructure target can share the same
 *  document builders without duplicating a whole industry dataset. */
export interface FinanceView {
  company: Company;
  years: string[];
  pl: [string, number, number, number][];
  bs: [string, number, number, number][];
  cf: [string, number, number, number][];
  peers: Peer[];
}

export function financeView(
  company: Company,
  revenue: [number, number, number],
  margin: [number, number, number],
  borrowings: number,
  cash: number,
  peers: [string, number, number, number, number, number][],
): FinanceView {
  return {
    company,
    years: ["FY2026", "FY2025", "FY2024"],
    pl: plRows(revenue, margin, borrowings),
    bs: bsRows(revenue, borrowings, cash),
    cf: [
      ["Cash flow from operations", ...money3(revenue[0] * 0.128, revenue[1] * 0.112, revenue[2] * 0.098)],
      ["Capital expenditure", ...money3(revenue[0] * 0.21, revenue[1] * 0.19, revenue[2] * 0.17)],
      ["Free cash flow", ...money3(revenue[0] * -0.082, revenue[1] * -0.078, revenue[2] * -0.072)],
      ["Dividends paid", ...money3(0, 0, 0)],
      ["Debt repaid", ...money3(revenue[0] * 0.02, revenue[1] * 0.015, revenue[2] * 0.01)],
      ["Net change in cash", ...money3(revenue[0] * -0.102, revenue[1] * -0.093, revenue[2] * -0.082)],
    ],
    peers: peers.map(([name, rev, m, growth, evEbitda, evRev]) => ({
      name,
      revenue: rev,
      ebitda: round((rev * m) / 100),
      margin: m,
      growth,
      evEbitda,
      evRev,
    })),
  };
}

/** Internally defined obligations used by both the governance documentation
 *  pack and the analysis step, so the document and the result cannot diverge. */
export const GOVERNANCE_REQUIREMENTS: { requirement: string; obligation: string; status: "Met" | "Partially met" | "Not met" }[] = [
  { requirement: "Model inventory", obligation: "Every production model must be registered with an owner and risk class.", status: "Partially met" },
  { requirement: "Model documentation", obligation: "Model purpose, limitations and validation evidence must be documented before production use.", status: "Partially met" },
  { requirement: "Performance monitoring", obligation: "Accuracy and drift must be monitored at least quarterly with a named reviewer.", status: "Met" },
  { requirement: "Human oversight", obligation: "High-risk decisions require human review before execution.", status: "Partially met" },
  { requirement: "Third-party risk", obligation: "Material third-party models require diligence and contractual audit rights.", status: "Not met" },
  { requirement: "Incident reporting", obligation: "Model incidents must be logged and reported to the governance committee.", status: "Met" },
  { requirement: "Data lineage", obligation: "Training and input data sources must be documented and versioned.", status: "Partially met" },
  { requirement: "Change control", obligation: "Model changes require approval and regression testing.", status: "Met" },
];

export const DATASETS: Record<EcoSlug, IndustryDataset> = {
  "investment-banking": investmentBanking,
  "private-equity": privateEquity,
  "hedge-fund": hedgeFund,
  "institutional-portfolio": institutionalPortfolio,
  "corporate-banking": corporateBanking,
  "ai-governance": aiGovernance,
};

export const HELIOS = helios;

/** Financial profile used for the AI-infrastructure investment in demo 6. */
export const HELIOS_FINANCE = {
  revenue: [9860, 7240, 5120] as [number, number, number],
  ebitdaMargin: [32.4, 27.8, 22.1] as [number, number, number],
  borrowings: 12600,
  cash: 3420,
  peers: [
    ["Sundara Data Centres Ltd", 14200, 30.2, 24.1, 18.6, 6.4],
    ["Veda Cloud Infrastructure Ltd", 8600, 26.4, 31.2, 21.4, 7.2],
    ["Nirmal Compute Ltd", 5100, 22.8, 19.6, 16.2, 5.1],
    ["Aarohi Edge Ltd", 3400, 24.6, 28.4, 19.8, 5.8],
    ["Meera Networks Ltd", 11800, 28.9, 16.8, 17.4, 4.9],
  ] as [string, number, number, number, number, number][],
};

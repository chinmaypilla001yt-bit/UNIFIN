import type { Block } from "@/lib/demo/pdfwrite";
import { toCsv } from "@/lib/demo/files";
import { csvSample, pdfSample } from "@/lib/demo/samples/data";
import type { SampleDoc } from "@/lib/demo/models";
import { GOVERNANCE_REQUIREMENTS, type FinanceView } from "./datasets";
import type { IndustryDataset } from "./types";

const n = (v: number) => v.toLocaleString("en-US");
const t = (v: number) => v.toFixed(1);

const META = (ds: { company: { name: string } }): [string, string][] => [
  ["Entity", `${ds.company.name} (fictional)`],
  ["Prepared for", "UNIFIN integrated ecosystem demonstration"],
  ["Data classification", "Fictional sample data - not a real company"],
  ["Unit", "INR million unless stated"],
];

/* ------------------------------- finance -------------------------------- */

function tableRows(rows: [string, number, number, number][]) {
  return rows.map(([label, a, b, c]) => [label, n(a), n(b), n(c)]);
}

export function financialsDoc(f: FinanceView, id = "eco-fin", filename = "financial-statements.pdf"): SampleDoc {
  return pdfSample({
    id,
    title: "Financial Statements (three years)",
    filename,
    description: "Profit and loss, balance sheet and cash-flow summary for the target company.",
    subtitle: "Integrated demo document - financial statements",
    meta: META(f),
    blocks: () => [
      { t: "p", text: `${f.company.name} is a fictional company created for this integrated demonstration. The same figures appear in the company profile, diligence documents and valuation so cross-document checks behave realistically.` },
      { t: "h2", text: "Statement of profit and loss" },
      { t: "table", head: ["Particulars", ...f.years], rows: tableRows(f.pl), align: ["l", "r", "r", "r"], weights: [2.6, 1, 1, 1] },
      { t: "h2", text: "Balance sheet (year end)" },
      { t: "table", head: ["Particulars", ...f.years], rows: tableRows(f.bs), align: ["l", "r", "r", "r"], weights: [2.6, 1, 1, 1] },
      { t: "h2", text: "Cash flow statement (summary)" },
      { t: "table", head: ["Particulars", ...f.years], rows: tableRows(f.cf), align: ["l", "r", "r", "r"], weights: [2.6, 1, 1, 1] },
      { t: "h2", text: "Basis and auditor" },
      { t: "kv", rows: [["Auditor", f.company.auditor], ["Basis", "Ind AS style presentation, restated for comparability"], ["Fiscal year", "1 April to 31 March"]] },
      { t: "note", text: "Fictional statements prepared for demonstration only. Not an audited filing and no assurance is expressed." },
    ],
  });
}

export function profileDoc(f: FinanceView): SampleDoc {
  return pdfSample({
    id: "eco-profile",
    title: "Company Profile and Business Overview",
    filename: "company-profile.pdf",
    description: "Background, business model, revenue segments, locations and recent developments.",
    subtitle: "Integrated demo document - company profile",
    meta: META(f),
    blocks: () => [
      { t: "p", text: f.company.description },
      { t: "h2", text: "Company background" },
      { t: "kv", rows: [
        ["Legal name", f.company.name],
        ["Incorporated", f.company.founded],
        ["Registration", f.company.cin],
        ["Headquarters", f.company.hq],
        ["Operating footprint", f.company.plants],
        ["Employees", n(f.company.employees)],
        ["Auditor", f.company.auditor],
      ] },
      { t: "h2", text: "Revenue segments" },
      { t: "table", head: ["Segment", "Share (%)"], rows: f.company.segments.map((s) => [s.label, t(s.share)]), align: ["l", "r"], weights: [3.4, 1] },
      { t: "h2", text: "Markets and concentration" },
      { t: "kv", rows: [
        ["Export share of revenue", `${t(f.company.exportShare)}%`],
        ["Top five customer share", `${t(f.company.top5)}%`],
        ["Segments", f.company.segments.map((s) => s.label).join(", ")],
      ] },
      { t: "h2", text: "Recent developments" },
      { t: "bullets", items: f.company.development },
      { t: "note", text: "Fictional company profile. No statement has been verified against a real entity." },
    ],
  });
}

function peerRows(f: FinanceView) {
  return f.peers.map((p) => [p.name, n(p.revenue), n(p.ebitda), t(p.margin), t(p.growth), t(p.evEbitda), t(p.evRev)]);
}

export function compsDoc(f: FinanceView, id = "eco-comps", filename = "competitor-benchmarking.pdf"): SampleDoc {
  return pdfSample({
    id,
    title: "Competitor Benchmarking Dataset",
    filename,
    description: "Five fictional peers with revenue, EBITDA, margins, growth and trading multiples.",
    subtitle: "Integrated demo dataset - competitor benchmarking",
    meta: [["Peers", String(f.peers.length)], ["Period", "FY2026 (latest reported year)"], ["Unit", "INR million; multiples in x"]],
    blocks: () => [
      { t: "p", text: "Five fictional listed peers selected for comparability of product mix and customer base. Multiples are market-derived in this sample and are applied without control premium or minority discount." },
      { t: "h2", text: "Peer comparison" },
      { t: "table", head: ["Company", "Revenue", "EBITDA", "Margin (%)", "Growth (%)", "EV/EBITDA", "EV/Revenue"], rows: peerRows(f), align: ["l", "r", "r", "r", "r", "r", "r"], weights: [2.7, 1, 1, 0.95, 0.95, 1.05, 1.05] },
      { t: "note", text: "Fictional peer set prepared for this demonstration. Figures are not real issuer data." },
    ],
  });
}

export function compsCsv(f: FinanceView): SampleDoc {
  return csvSample({
    id: "eco-comps-csv",
    title: "Competitor benchmarking dataset (CSV)",
    filename: "competitor-benchmarking.csv",
    description: "The same five peers in CSV form.",
    build: () =>
      toCsv([
        ["Company", "Revenue (INR mn)", "EBITDA (INR mn)", "EBITDA margin (%)", "Revenue growth (%)", "EV/EBITDA (x)", "EV/Revenue (x)"],
        ...f.peers.map((p) => [p.name, p.revenue, p.ebitda, p.margin, p.growth, p.evEbitda, p.evRev]),
      ]),
  });
}

/* ------------------------------- diligence ------------------------------- */

export function legalDoc(f: FinancialView): SampleDoc {
  const ds = f;
  return pdfSample({
    id: "eco-legal",
    title: "Contractual and Facility Documents (extracts)",
    filename: "contracts-and-facility-extracts.pdf",
    description: "Supplier agreement, customer agreement, loan facility and change-of-control terms.",
    subtitle: "Integrated demo document - contractual extracts",
    meta: META(ds),
    blocks: () => [
      { t: "p", text: "Extracts from fictional contractual documents provided in the data room. Figures are stated in INR million and align with the financial statements unless noted." },
      { t: "h2", text: "Supplier agreement" },
      { t: "kv", rows: [
        ["Supplier", ds.legal.supplier],
        ["Contract value", `INR ${n(ds.legal.contractValue)} mn per annum`],
        ["Termination", ds.legal.termination],
        ["Exclusivity", ds.legal.exclusivity],
      ] },
      { t: "h2", text: "Customer agreement" },
      { t: "kv", rows: [
        ["Customer", ds.legal.customer],
        ["Revenue representation", `INR ${n(ds.legal.representedRevenue)} mn for FY2026`],
        ["Change of control", ds.legal.changeOfControl],
      ] },
      { t: "h2", text: "Loan agreement" },
      { t: "kv", rows: [
        ["Lender", ds.legal.lender],
        ["Facility", ds.legal.facility],
        ["Financial covenant", `Net worth not below INR ${n(ds.legal.covenant)} mn`],
        ["Termination", "Acceleration on payment default or breach of financial covenant."],
      ] },
      { t: "note", text: "Fictional contractual extracts. Not legal advice; a qualified adviser must review executed documents." },
    ],
  });
}

export type FinancialView = Pick<IndustryDataset, "company" | "legal">;

export function vdrDoc(ds: IndustryDataset): SampleDoc {
  return pdfSample({
    id: "eco-vdr",
    title: "Virtual Data Room - Document Register",
    filename: "data-room-index.pdf",
    description: "Document register listing category, period and availability status.",
    subtitle: "Integrated demo document - data room index",
    meta: META(ds),
    blocks: () => [
      { t: "p", text: "Document register maintained by the vendor for a fictional transaction process. Availability is stated as at the date of this package; no document has been independently verified." },
      { t: "h2", text: "Document register" },
      { t: "table", head: ["Document", "Category", "Period", "Status"], rows: ds.vdr.map((r) => [r.document, r.category, r.period, r.status]), align: ["l", "l", "l", "r"], weights: [3.2, 1.2, 1.4, 1.1] },
      { t: "note", text: "Fictional register. Documents listed as not provided or incomplete are gaps the diligence stage is expected to flag." },
    ],
  });
}

/* -------------------------------- market -------------------------------- */

export function marketDoc(ds: IndustryDataset): SampleDoc {
  return pdfSample({
    id: "eco-market",
    title: "Industry Volume and Market Dataset",
    filename: "industry-market-dataset.pdf",
    description: "24 months of segment volumes and a competitor volume comparison.",
    subtitle: "Integrated demo dataset - industry volumes",
    meta: [["Market", `${ds.industry} (fictional data)`], ["Period", `${ds.monthly[0].month} to ${ds.monthly[ds.monthly.length - 1].month}`], ["Frequency", "Monthly"]],
    blocks: () => [
      { t: "p", text: `Monthly volumes for the fictional ${ds.industry.toLowerCase()} market used in this demonstration. Columns are ${ds.monthlyLabels.join(", ")}.` },
      { t: "h2", text: "Monthly volumes" },
      { t: "table", head: ["Month", ...ds.monthlyLabels, "Total"], rows: ds.monthly.map((r) => [r.month, n(r.a), n(r.b), n(r.c), n(r.a + r.b + r.c)]), align: ["l", "r", "r", "r", "r"], weights: [1.2, 1, 1, 1, 1.1] },
      { t: "h2", text: "Competitor comparison" },
      { t: "table", head: ["Company", "Revenue (INR mn)", "EBITDA margin (%)", "Growth (%)"], rows: ds.peers.map((p) => [p.name, n(p.revenue), t(p.margin), t(p.growth)]), align: ["l", "r", "r", "r"], weights: [3, 1.2, 1.2, 1] },
      { t: "note", text: "Fictional dataset compiled for demonstration. It does not represent actual industry statistics." },
    ],
  });
}

export function marketCsv(ds: IndustryDataset): SampleDoc {
  return csvSample({
    id: "eco-market-csv",
    title: "Industry volumes (CSV)",
    filename: "industry-monthly-volumes.csv",
    description: "Monthly segment volumes in CSV form.",
    build: () => toCsv([["Month", ...ds.monthlyLabels], ...ds.monthly.map((r) => [r.month, r.a, r.b, r.c])]),
  });
}

export function indicatorsDoc(ds: IndustryDataset): SampleDoc {
  return pdfSample({
    id: "eco-indicators",
    title: "Alternative Data and Economic Indicators",
    filename: "alternative-data-indicators.pdf",
    description: "Monthly freight, input-cost, export and cost indices used to corroborate volumes.",
    subtitle: "Integrated demo dataset - alternative data",
    meta: [["Period", `${ds.indicators[0].month} to ${ds.indicators[ds.indicators.length - 1].month}`], ["Frequency", "Monthly"], ["Basis", "Indices rebased to 100 unless stated"]],
    blocks: () => [
      { t: "p", text: "Monthly alternative indicators used to corroborate the volume series. Export and offtake columns are in INR million; the others are indices." },
      { t: "h2", text: "Monthly indicators" },
      { t: "table", head: ["Month", ...ds.indicatorLabels], rows: ds.indicators.map((r) => [r.month, t(r.freight), t(r.input), n(r.exports), t(r.power)]), align: ["l", "r", "r", "r", "r"], weights: [1.1, 1.2, 1.3, 1.3, 1.1] },
      { t: "note", text: "Fictional indicators created for this demonstration. No live data feed is connected." },
    ],
  });
}

export function newsDoc(ds: IndustryDataset): SampleDoc {
  return pdfSample({
    id: "eco-news",
    title: "Industry News and Corporate Announcements",
    filename: "industry-news-announcements.pdf",
    description: "Fictional news items and announcements with dates and sources.",
    subtitle: "Integrated demo dataset - news",
    meta: [["Items", String(ds.news.length)], ["Period", `${ds.news[ds.news.length - 1].date} to ${ds.news[0].date}`]],
    blocks: () => [
      { t: "p", text: "Collected news items for this fictional industry. Each item records its date and source so observed text can be separated from analytical interpretation." },
      ...ds.news.flatMap((item): Block[] => [
        { t: "h2", text: `${item.date} - ${item.source}` },
        { t: "h3", text: item.headline },
        { t: "p", text: item.body },
      ]),
      { t: "note", text: "Fictional news. No live news feed is connected to this demonstration." },
    ],
  });
}

/* ------------------------------- portfolio ------------------------------- */

export function holdingsDoc(ds: IndustryDataset): SampleDoc {
  return pdfSample({
    id: "eco-holdings",
    title: "Sample Institutional Portfolio",
    filename: "portfolio-holdings.pdf",
    description: "Positions with quantity, average cost and current price.",
    subtitle: "Integrated demo document - portfolio holdings",
    meta: [["Positions", String(ds.holdings.length)], ["Currency", "INR"], ["Average cost and current price are per unit", "Yes"]],
    blocks: () => [
      { t: "p", text: "Fictional institutional portfolio used in this demonstration. Average cost and current price are per unit; market value, allocation and risk are calculated by the workflow from these figures." },
      { t: "h2", text: "Holdings" },
      { t: "table", head: ["Symbol", "Name", "Class", "Sector", "Qty", "Avg cost", "Price"], rows: ds.holdings.map((h) => [h.symbol, h.name, h.cls, h.sector, n(h.qty), h.cost.toFixed(2), h.price.toFixed(2)]), align: ["l", "l", "l", "l", "r", "r", "r"], weights: [1.05, 2.3, 0.9, 1.15, 0.85, 0.95, 0.9] },
      { t: "note", text: "Fictional holdings. No broker, custodian or market data connection is used." },
    ],
  });
}

export function holdingsCsv(ds: IndustryDataset): SampleDoc {
  return csvSample({
    id: "eco-holdings-csv",
    title: "Portfolio holdings (CSV)",
    filename: "portfolio-holdings.csv",
    description: "The same positions in CSV form.",
    required: true,
    build: () => toCsv([["Symbol", "Name", "Class", "Sector", "Quantity", "Avg cost", "Current price"], ...ds.holdings.map((h) => [h.symbol, h.name, h.cls, h.sector, h.qty, h.cost, h.price])]),
  });
}

export function returnsDoc(ds: IndustryDataset): SampleDoc {
  return pdfSample({
    id: "eco-returns",
    title: "Historical Performance Dataset",
    filename: "portfolio-historical-performance.pdf",
    description: "Eight quarters of total returns for each holding and the benchmark.",
    subtitle: "Integrated demo dataset - quarterly total returns",
    meta: [["Frequency", "Quarterly total return (%)"], ["Period", `${ds.quarters[0]} to ${ds.quarters[ds.quarters.length - 1]}`], ["Benchmark", "Fictional composite index"]],
    blocks: () => [
      { t: "p", text: "Quarterly total returns in percent for each holding and for the benchmark. The workflow uses these observations for performance, volatility, drawdown and risk metrics." },
      { t: "h2", text: "Quarterly total returns (%)" },
      { t: "table", head: ["Security", ...ds.quarters], rows: [...ds.holdings.map((h, i) => [h.symbol, ...ds.returns[i].map((r) => r.toFixed(1))]), ["BENCHMARK", ...ds.benchmark.map((r) => r.toFixed(1))]], align: ["l", ...ds.quarters.map(() => "r" as const)], weights: [1.7, ...ds.quarters.map(() => 0.85)] },
      { t: "note", text: "Fictional returns generated deterministically for demonstration. Past performance does not indicate future results." },
    ],
  });
}

export function returnsCsv(ds: IndustryDataset): SampleDoc {
  return csvSample({
    id: "eco-returns-csv",
    title: "Historical returns (CSV)",
    filename: "portfolio-historical-returns.csv",
    description: "Quarterly total returns for each holding and the benchmark.",
    build: () => toCsv([["Security", ...ds.quarters], ...ds.holdings.map((h, i) => [h.symbol, ...ds.returns[i]]), ["BENCHMARK", ...ds.benchmark]]),
  });
}

export function riskConfigDoc(ds: IndustryDataset): SampleDoc {
  return pdfSample({
    id: "eco-risk",
    title: "Portfolio Risk and Scenario Configuration",
    filename: "portfolio-risk-configuration.pdf",
    description: "Risk-free rate, concentration limits and stress-scenario definitions.",
    subtitle: "Integrated demo document - risk configuration",
    meta: [["Currency", "INR"], ["Frequency", "Quarterly"]],
    blocks: () => [
      { t: "p", text: "Configuration read by the workflow before risk and scenario analysis. Stress scenarios are hypothetical shocks, not forecasts." },
      { t: "h2", text: "Configuration" },
      { t: "kv", rows: [
        ["Risk free rate (%)", t(ds.risk.riskFree)],
        ["Equity shock (%)", t(ds.risk.equityShock)],
        ["Credit spread shock (bps)", String(ds.risk.creditBps)],
        ["Sector shock (%)", t(ds.risk.sectorShock)],
        ["Single position limit (%)", "15"],
        ["Sector limit (%)", "32"],
      ] },
      { t: "h2", text: "Scenario definitions" },
      { t: "bullets", items: [
        "Equity shock: equities fall by the configured percentage; sovereign bonds unchanged.",
        "Credit shock: corporate bonds fall by 0.04% per basis point of spread widening.",
        "Sector shock: the largest equity sector falls by the configured percentage.",
        "Combined stress: equity and credit shocks applied together.",
      ] },
      { t: "note", text: "Fictional configuration. Scenario outputs are illustrative and depend entirely on these assumptions." },
    ],
  });
}

/* -------------------------------- audit --------------------------------- */

export function registryCsv(ds: IndustryDataset): SampleDoc {
  return csvSample({
    id: "eco-registry",
    title: "AI System Registry (CSV)",
    filename: "ai-system-registry.csv",
    description: "Registered AI systems with owner, model family, risk class and status.",
    required: true,
    build: () => toCsv([["System ID", "Name", "Owner", "Model family", "Risk class", "Status"], ...ds.systems.map((s) => [s.id, s.name, s.owner, s.model, s.risk, s.status])]),
  });
}

export function eventsCsv(ds: IndustryDataset): SampleDoc {
  return csvSample({
    id: "eco-events",
    title: "AI Activity Log (CSV)",
    filename: "ai-activity-log.csv",
    description: "Request-level activity log with user, role, system, records, data class and approval.",
    required: true,
    build: () => toCsv([["request", "timestamp", "user", "role", "system", "records", "data_class", "outcome", "approval"], ...ds.events.map((e) => [e.id, e.timestamp, e.user, e.role, e.system, e.records, e.dataClass, e.outcome, e.approval])]),
  });
}

export function policyDoc(ds: IndustryDataset): SampleDoc {
  return pdfSample({
    id: "eco-policy",
    title: "AI Governance Policy (demonstration version)",
    filename: "ai-governance-policy.pdf",
    description: "Access, approval, bulk-extraction and monitoring rules used to evaluate activity.",
    subtitle: "Integrated demo document - governance policy",
    meta: [["Entity", `${ds.company.short} (fictional)`], ["Scope", "All production and pilot AI systems"], ["Version", "Demonstration 1.0"]],
    blocks: () => [
      { t: "p", text: "This fictional policy defines the rules the demonstration evaluates. Each rule is applied mechanically to the activity log; the result is not a legal or regulatory certification." },
      { t: "h2", text: "Policy rules" },
      { t: "table", head: ["Rule", "Requirement", "Evaluation method"], rows: [
        ["Bulk extraction", `${n(ds.policy.bulkLimit)} records requires a documented business justification and reviewer approval.`, "Flag requests above the threshold"],
        ["Access window", `Processing is permitted between ${String(ds.policy.startHour).padStart(2, "0")}:00 to ${String(ds.policy.endHour).padStart(2, "0")}:00 local time.`, "Flag requests outside the window"],
        ["Restricted data", "Restricted data requires an approval reference before execution.", "Flag restricted requests with no approval"],
        ["Denied access", "Repeated denied attempts must be reviewed by the system owner.", "Flag users with two or more denials"],
        ["High-risk systems", "High-risk systems require documented approval for every request.", "Flag unapproved requests on high-risk systems"],
        ["Registry coverage", "Every system writing to the log must appear in the registry.", "Flag events from unregistered systems"],
      ], align: ["l", "l", "l"], weights: [1.3, 2.9, 2.1] },
      { t: "h2", text: "Human oversight" },
      { t: "bullets", items: [
        "Policy outcomes are advisory and require review by a named owner.",
        "No automated restriction is applied by this demonstration.",
        "The policy does not represent legal or regulatory advice.",
      ] },
      { t: "note", text: "Fictional policy. Not a certification, audit opinion or regulatory approval." },
    ],
  });
}

export function modelPerfCsv(ds: IndustryDataset): SampleDoc {
  return csvSample({
    id: "eco-model-perf",
    title: "Model performance observations (CSV)",
    filename: "model-performance-observations.csv",
    description: "Quarterly accuracy, drift and latency observations for the monitored model.",
    required: true,
    build: () => toCsv([["period", "accuracy", "drift_sd", "latency_ms"], ...ds.modelPerf.map((m) => [m.period, m.accuracy, m.drift, m.latency])]),
  });
}

/* --------------------------------- quant -------------------------------- */

export function pricesCsv(ds: IndustryDataset): SampleDoc {
  return csvSample({
    id: "eco-prices",
    title: "Historical Price Dataset (CSV)",
    filename: "historical-prices.csv",
    description: "260 daily closing observations for the research universe.",
    required: true,
    build: () => toCsv([["Date", "Open", "High", "Low", "Close", "Volume"], ...ds.prices.map((p, i) => [p.date, (p.close * 0.996).toFixed(2), (p.close * 1.008).toFixed(2), (p.close * 0.991).toFixed(2), p.close.toFixed(2), 800000 + ((i * 7919) % 2200000)])]),
  });
}

export function hypothesisDoc(ds: IndustryDataset): SampleDoc {
  return pdfSample({
    id: "eco-hypothesis",
    title: "Quantitative Strategy Specification",
    filename: "strategy-specification.pdf",
    description: "Investment hypothesis, rule set and validation requirements.",
    subtitle: "Integrated demo document - strategy specification",
    meta: [["Universe", `${ds.company.short} and sector proxy (fictional)`], ["Frequency", "Daily"], ["Data", "Closing prices, 260 sessions"]],
    blocks: () => [
      { t: "p", text: "Strategy specification provided to QuantPilot AI for historical validation. The rules below are applied mechanically by the demonstration." },
      { t: "h2", text: "Investment hypothesis" },
      { t: "p", text: ds.hypothesis },
      { t: "h2", text: "Rule set" },
      { t: "table", head: ["Rule", "Parameter", "Value"], rows: [
        ["Entry", "Fast moving average", `${ds.backtest.fast} sessions`],
        ["Entry", "Slow moving average", `${ds.backtest.slow} sessions`],
        ["Exit", "Fast average crosses below slow", "Next session close"],
        ["Position sizing", "Long only, fully invested", "100%"],
        ["Costs", "Commission", `${ds.backtest.commission}%`],
        ["Costs", "Slippage", `${ds.backtest.slippage}%`],
      ], align: ["l", "l", "r"], weights: [1.2, 2.4, 1.8] },
      { t: "h2", text: "Validation requirements" },
      { t: "bullets", items: [
        "Report in-sample and out-of-sample behaviour separately.",
        "Apply commission and slippage on every position change.",
        "Compare against a buy-and-hold benchmark.",
        "State clearly that results are historical simulation, not live trading.",
      ] },
      { t: "note", text: "Fictional specification. Historical simulation is not a forecast and no live trading is performed." },
    ],
  });
}

export function quantConfigDoc(ds: IndustryDataset): SampleDoc {
  return pdfSample({
    id: "eco-quant-config",
    title: "Backtesting Configuration",
    filename: "backtesting-configuration.pdf",
    description: "Capital, costs, benchmark and sample split used by the backtest.",
    subtitle: "Integrated demo document - backtesting configuration",
    meta: [["Currency", "INR"], ["Sessions", String(ds.prices.length)]],
    blocks: () => [
      { t: "p", text: "Configuration parameters read by the workflow before the historical simulation." },
      { t: "h2", text: "Configuration parameters" },
      { t: "kv", rows: [
        ["Initial capital", `INR ${n(ds.backtest.capital)}`],
        ["Commission", `${ds.backtest.commission}% per trade`],
        ["Slippage", `${ds.backtest.slippage}% per trade`],
        ["Risk free rate", "6.8%"],
        ["Position sizing", "Long only, fully invested"],
        ["Benchmark", ds.backtest.benchmark],
        ["In sample period", `${ds.prices[0].date} to ${ds.prices[155].date}`],
        ["Out of sample period", `${ds.prices[156].date} to ${ds.prices[ds.prices.length - 1].date}`],
        ["Rebalance frequency", "Daily signal, next-close execution"],
      ] },
      { t: "note", text: "Fictional configuration. Results are computed in the browser from the supplied price file." },
    ],
  });
}

/* --------------------------- governance pack ---------------------------- */

export function governancePackDoc(ds: IndustryDataset): SampleDoc {
  const clauses: [string, string, string][] = GOVERNANCE_REQUIREMENTS.map((r) => [r.requirement, r.obligation, r.status]);
  return pdfSample({
    id: "eco-governance-pack",
    title: "AI Governance Documentation Pack",
    filename: "ai-governance-documentation.pdf",
    description: "Policy obligations, documentation status and evidence references for internal AI systems.",
    subtitle: "Integrated demo document - governance documentation",
    meta: [["Entity", `${ds.company.short} (fictional)`], ["Systems covered", String(ds.systems.length)], ["Requirements assessed", String(clauses.length)]],
    blocks: () => [
      { t: "p", text: "Internal documentation pack for a fictional financial institution operating several AI systems. Obligations are internally defined; this pack is not a legal or regulatory assessment." },
      { t: "h2", text: "Governance requirements and documentation status" },
      { t: "table", head: ["Requirement", "Obligation", "Evidence status"], rows: clauses, align: ["l", "l", "r"], weights: [1.6, 4.2, 1.4] },
      { t: "h2", text: "Documented systems" },
      { t: "table", head: ["System", "Owner", "Risk", "Status"], rows: ds.systems.map((s) => [s.name, s.owner, s.risk, s.status === "Production" ? "Documentation incomplete" : "Documentation in progress"]), align: ["l", "l", "r", "l"], weights: [2.4, 1.8, 0.9, 2.2] },
      { t: "note", text: "Fictional governance documentation. Not a certification, audit opinion or regulatory approval." },
    ],
  });
}

/** Build the sample package for one integrated demonstration. */
export function buildDocs(kind: "market" | "finance" | "diligence" | "portfolio" | "audit" | "quant" | "governance", ds: IndustryDataset, finance?: FinanceView): SampleDoc[] {
  switch (kind) {
    case "finance":
      return finance
        ? [financialsDoc(finance), profileDoc(finance), compsDoc(finance), compsCsv(finance)]
        : [];
    case "market":
      return [marketDoc(ds), newsDoc(ds), indicatorsDoc(ds), marketCsv(ds)];
    case "diligence":
      return [financialsDoc(finance ?? ds), legalDoc(ds), vdrDoc(ds)];
    case "portfolio":
      return [holdingsCsv(ds), returnsCsv(ds), riskConfigDoc(ds), holdingsDoc(ds)];
    case "audit":
      return [registryCsv(ds), eventsCsv(ds), policyDoc(ds)];
    case "quant":
      return [pricesCsv(ds), hypothesisDoc(ds), quantConfigDoc(ds)];
    case "governance":
      return [governancePackDoc(ds), modelPerfCsv(ds)];
    default:
      return [];
  }
}


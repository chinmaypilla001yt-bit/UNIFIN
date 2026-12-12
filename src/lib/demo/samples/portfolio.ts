import type { SampleDoc } from "../models";
import { toCsv } from "../files";
import {
  BENCHMARK_RETURNS,
  HOLDINGS,
  PORTFOLIO_CONFIG,
  QUARTERS,
  csvSample,
  holdingReturns,
  pdfSample,
} from "./data";

const n = (v: number) => v.toLocaleString("en-US");

const SHORT_NAMES: Record<string, string> = {
  BHAMOTOR: "Bharat Motors",
  NPCIND: "Northbridge Precision",
  SUNSTEEL: "Sundaram Steels",
  APEXAUTO: "Apex Auto Components",
  MERENG: "Meridian Engineering",
  TRIMOB: "Trident Mobility",
  KALFORGE: "Kalyani Forge",
  VARPREC: "Varun Precision",
  HDFCBANK: "HDFC Bank",
  INFOTECH: "Infotech Services",
  RELENERGY: "Reliable Energy",
  PHARMAONE: "PharmaOne Labs",
  METROBANK: "Metro Bank",
  AGRIINPUT: "AgriInput Chemicals",
  GOV10Y: "GoI 10Y Bond",
  CORPAAA: "AAA Corporate 2030",
  CORPAA: "AA Corporate 2029",
  STATEDEV: "State Dev Bond 2032",
  TBILL91: "91-Day T-Bill",
  NCDNBFC: "NBFC Debenture",
};

const SHORT_SECTORS: Record<string, string> = {
  Automotive: "Auto",
  "Auto components": "AutoComp",
  Materials: "Materials",
  "Capital goods": "CapGoods",
  Financials: "Financials",
  "Information technology": "IT",
  Energy: "Energy",
  Healthcare: "Healthcare",
  Sovereign: "Sovereign",
  "Corporate credit": "Credit",
};

function holdings(): SampleDoc {
  return pdfSample({
    id: "pf-holdings",
    title: "Sample Investment Portfolio",
    filename: "portfolio-holdings.pdf",
    description: "20 equity and fixed income positions with quantity, cost and current price.",
    subtitle: "Demo document - portfolio holdings",
    meta: [
      ["Positions", String(HOLDINGS.length)],
      ["As at", "31 March 2026"],
      ["Currency", "INR"],
      ["Classes", "Equity and bonds"],
    ],
    blocks: () => [
      { t: "p", text: "Fictional institutional portfolio used in this demonstration. Average cost and current price are per unit; market value, allocation and performance are calculated by the workspace from these figures." },
      { t: "h2", text: "Holdings" },
      {
        t: "table",
        head: ["Symbol", "Name", "Class", "Sector", "Qty", "Avg cost", "Price"],
        rows: HOLDINGS.map(([sym, , cls, sector, qty, cost, price]) => [
          sym,
          SHORT_NAMES[sym] ?? sym,
          cls,
          SHORT_SECTORS[sector] ?? sector,
          n(qty),
          cost.toFixed(2),
          price.toFixed(2),
        ]),
        align: ["l", "l", "l", "l", "r", "r", "r"],
        weights: [1.05, 2.3, 0.85, 1.15, 0.85, 0.95, 0.9],
      },
      { t: "note", text: "Fictional holdings. No broker, custodian or market data connection is used." },
    ],
  });
}

function performance(): SampleDoc {
  const returns = holdingReturns();
  return pdfSample({
    id: "pf-performance",
    title: "Historical Market Performance Dataset",
    filename: "portfolio-historical-performance.pdf",
    description: "Eight quarters of total returns for each holding and for the benchmark.",
    subtitle: "Demo dataset - historical performance",
    meta: [
      ["Frequency", "Quarterly total return (%)"],
      ["Period", "2024Q1 to 2025Q4"],
      ["Benchmark", "NIFTY 100 TRI (fictional)"],
    ],
    blocks: () => [
      { t: "p", text: "Quarterly total returns in percent for each holding, and for the benchmark index. The workspace uses these observations for portfolio performance, volatility, drawdown and risk metrics." },
      { t: "h2", text: "Quarterly total returns (%)" },
      {
        t: "table",
        head: ["Security", ...QUARTERS.map((q) => q.replace("20", ""))],
        rows: [
          ...HOLDINGS.map(([sym], i) => [sym, ...returns[i].map((r) => r.toFixed(1))]),
          ["BENCHMARK", ...BENCHMARK_RETURNS.map((r) => r.toFixed(1))],
        ],
        align: ["l", ...QUARTERS.map(() => "r" as const)],
        weights: [1.7, ...QUARTERS.map(() => 0.85)],
      },
      { t: "note", text: "Fictional returns generated deterministically for demonstration. Past performance does not indicate future results." },
    ],
  });
}

function riskConfig(): SampleDoc {
  return pdfSample({
    id: "pf-config",
    title: "Portfolio Risk and Scenario Configuration",
    filename: "portfolio-risk-configuration.pdf",
    description: "Risk-free rate, benchmark, stress scenarios and investment constraints.",
    subtitle: "Demo document - risk configuration",
    meta: [["Currency", "INR"], ["Frequency", "Quarterly"]],
    blocks: () => [
      { t: "p", text: "Configuration read by the workspace before risk and scenario analysis. Stress scenarios are hypothetical shocks, not forecasts." },
      { t: "h2", text: "Configuration" },
      { t: "kv", rows: PORTFOLIO_CONFIG.map(([k, v]) => [k.charAt(0).toUpperCase() + k.slice(1), v]) },
      { t: "h2", text: "Scenario definitions" },
      { t: "bullets", items: [
        "Equity shock: equities fall by the configured percentage; bonds are assumed unchanged.",
        "Credit spread shock: corporate bonds fall by 0.04% per basis point of spread widening; sovereigns unchanged.",
        "Sector shock: the largest equity sector falls by the configured percentage.",
        "Combined stress: equity and credit shocks applied together.",
      ] },
      { t: "note", text: "Fictional configuration. Scenario outputs are illustrative and depend entirely on the disclosed assumptions." },
    ],
  });
}

export const PORTFOLIO_DOCS: SampleDoc[] = [
  holdings(),
  performance(),
  riskConfig(),
  csvSample({
    id: "pf-holdings-csv",
    title: "Portfolio holdings (CSV)",
    filename: "portfolio-holdings.csv",
    description: "The 20 positions in CSV form.",
    build: () =>
      toCsv([
        ["Symbol", "Name", "Class", "Sector", "Quantity", "Avg cost", "Current price"],
        ...HOLDINGS.map(([sym, , cls, sector, qty, cost, price]) => [sym, SHORT_NAMES[sym] ?? sym, cls, SHORT_SECTORS[sector] ?? sector, qty, cost, price]),
      ]),
  }),
  csvSample({
    id: "pf-performance-csv",
    title: "Historical returns (CSV)",
    filename: "portfolio-historical-returns.csv",
    description: "Quarterly total returns for each holding and the benchmark.",
    build: () =>
      toCsv([
        ["Security", ...QUARTERS],
        ...HOLDINGS.map(([sym], i) => [sym, ...holdingReturns()[i]]),
        ["BENCHMARK", ...BENCHMARK_RETURNS],
      ]),
  }),
];

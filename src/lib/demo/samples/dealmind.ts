import type { SampleDoc } from "../models";
import { toCsv } from "../files";
import {
  BALANCE_SHEET,
  CASH_FLOW,
  COMPETITORS,
  DISCLAIMER_META,
  NPC,
  P_AND_L,
  YEARS,
  csvSample,
  pdfSample,
} from "./data";

const finRows = (rows: [string, number, number, number][]) =>
  rows.map(([label, a, b, c]) => [label, a.toLocaleString("en-US"), b.toLocaleString("en-US"), c.toLocaleString("en-US")]);

function financialStatements(): SampleDoc {
  return pdfSample({
    id: "dm-financials",
    title: "Sample Company Financial Statements",
    filename: "northbridge-financial-statements.pdf",
    description: "Three years of profit and loss, balance sheet and cash flow (INR million).",
    subtitle: "Demo document set - financial statements",
    meta: DISCLAIMER_META,
    blocks: () => [
      { t: "p", text: `${NPC.name}, incorporated ${NPC.founded}, is a fictional auto-components manufacturer used throughout this demonstration. Figures are consistently presented across every sample document in this product so cross-document checks behave realistically.` },
      { t: "h2", text: "Statement of profit and loss" },
      { t: "table", head: ["Particulars", ...YEARS], rows: finRows(P_AND_L), align: ["l", "r", "r", "r"], weights: [2.6, 1, 1, 1] },
      { t: "h2", text: "Balance sheet (year end)" },
      { t: "table", head: ["Particulars", ...YEARS], rows: finRows(BALANCE_SHEET), align: ["l", "r", "r", "r"], weights: [2.6, 1, 1, 1] },
      { t: "h2", text: "Cash flow statement (summary)" },
      { t: "table", head: ["Particulars", ...YEARS], rows: finRows(CASH_FLOW), align: ["l", "r", "r", "r"], weights: [2.6, 1, 1, 1] },
      { t: "h2", text: "Auditor and basis of preparation" },
      { t: "kv", rows: [
        ["Auditor", NPC.auditors],
        ["Basis", "Ind AS style presentation, restated for comparability"],
        ["Unit", "INR million"],
        ["Fiscal year", "1 April to 31 March"],
      ] },
      { t: "note", text: "Fictional sample statement prepared to demonstrate extraction and analysis. It is not an audited filing and no assurance is expressed." },
    ],
  });
}

function companyProfile(): SampleDoc {
  return pdfSample({
    id: "dm-profile",
    title: "Sample Company Profile and Business Overview",
    filename: "northbridge-company-profile.pdf",
    description: "Background, business model, revenue segments, locations and market positioning.",
    subtitle: "Demo document set - company profile",
    meta: DISCLAIMER_META,
    blocks: () => [
      { t: "p", text: `${NPC.name} manufactures precision machined components and sub-assemblies for passenger vehicle, commercial vehicle and industrial customers. The company operates ${NPC.plants} plants and employs ${NPC.employees.toLocaleString("en-US")} people.` },
      { t: "h2", text: "Company background" },
      { t: "kv", rows: [
        ["Legal name", NPC.name],
        ["Incorporated", NPC.founded],
        ["Registration", NPC.cin],
        ["Headquarters", NPC.hq],
        ["Manufacturing", NPC.plants],
        ["Employees", `${NPC.employees.toLocaleString("en-US")}`],
        ["Promoter holding", "61.4%"],
      ] },
      { t: "h2", text: "Business model" },
      { t: "p", text: "The company supplies machined housings, shafts, gears and sub-assemblies on annual contracts with quarterly price revisions indexed to steel. Revenue is recognised on dispatch. A smaller aftermarket line sells replacement parts through authorised distributors." },
      { t: "h2", text: "Revenue segments (FY2025)" },
      { t: "table", head: ["Segment", "Share (%)", "Revenue (INR mn)"], rows: NPC.segments.map(([name, share, rev]) => [name, share.toFixed(1), rev.toLocaleString("en-US")]), align: ["l", "r", "r"], weights: [3, 1, 1.3] },
      { t: "h2", text: "Customers and market position" },
      { t: "kv", rows: [
        ["Top five customer share", "47%"],
        ["Export share of revenue", "34%"],
        ["Principal export markets", "Germany, United Kingdom, Mexico"],
        ["Market position", "Tier-2 supplier; estimated 4.2% of domestic machined parts"],
        ["Key competitors", "Apex Auto, Meridian Engineering, Varun Precision"],
      ] },
      { t: "h2", text: "Recent developments" },
      { t: "bullets", items: [
        "Chakan plant added a fourth machining cell in FY2025, lifting capacity by 11%.",
        "Two new export programmes started in FY2025 with European vehicle manufacturers.",
        "The company repaid INR 600 mn of term debt during FY2025.",
        "A 12% wage settlement at the Chennai plant took effect from October FY2025.",
      ] },
      { t: "note", text: "Fictional company profile. No statement in this document has been verified against a real entity." },
    ],
  });
}

function competitorBenchmarkPdf(): SampleDoc {
  return pdfSample({
    id: "dm-comps",
    title: "Sample Competitor Benchmarking Dataset",
    filename: "competitor-benchmarking.pdf",
    description: "Five fictional peers with revenue, EBITDA, margins, growth and trading multiples.",
    subtitle: "Demo dataset - competitor benchmarking",
    meta: [
      ["Peers", String(COMPETITORS.length)],
      ["Period", "FY2025 (latest reported year)"],
      ["Unit", "Revenue and EBITDA in INR million; multiples in x"],
    ],
    blocks: () => [
      { t: "p", text: "Five fictional listed peers comparable to Northbridge Precision Components on product mix and customer base. Multiples are market-derived in this sample and are applied without control premium or minority discount." },
      { t: "h2", text: "Peer comparison" },
      {
        t: "table",
        head: ["Company", "Revenue", "EBITDA", "Margin (%)", "Growth (%)", "EV/EBITDA", "EV/Revenue"],
        rows: COMPETITORS.map((c) => [
          c[0],
          c[1].toLocaleString("en-US"),
          c[2].toLocaleString("en-US"),
          c[3].toFixed(1),
          c[4].toFixed(1),
          c[5].toFixed(1),
          c[6].toFixed(1),
        ]),
        align: ["l", "r", "r", "r", "r", "r", "r"],
        weights: [2.7, 1, 1, 0.95, 0.95, 1.05, 1.05],
      },
      { t: "note", text: "Fictional peer set prepared for this demonstration. Figures are not real issuer data." },
    ],
  });
}

function competitorBenchmarkCsv(): SampleDoc {
  return csvSample({
    id: "dm-comps-csv",
    title: "Competitor benchmarking dataset (CSV)",
    filename: "competitor-benchmarking.csv",
    description: "The same five peers in CSV form, for spreadsheet checks or faster upload.",
    build: () =>
      toCsv([
        ["Company", "Revenue (INR mn)", "EBITDA (INR mn)", "EBITDA margin (%)", "Revenue growth (%)", "EV/EBITDA (x)", "EV/Revenue (x)"],
        ...COMPETITORS.map((c) => [c[0], c[1], c[2], c[3], c[4], c[5], c[6]]),
      ]),
  });
}

export const DEALMIND_DOCS: SampleDoc[] = [financialStatements(), companyProfile(), competitorBenchmarkPdf(), competitorBenchmarkCsv()];

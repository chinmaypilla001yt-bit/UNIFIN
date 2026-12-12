import {
  DemoInputError,
  fmt,
  fmtPct,
  fmtSignedPct,
  fmtX,
  num,
  splitCells,
  type DemoPipeline,
  type DemoResult,
  type LoadedFile,
  type Stage,
} from "../models";
import { findDoc, hasPhrase, rowNumbers, textLines, valueAfter } from "../parse";
import { cagr, median, pctChange } from "../stats";

const REQUIRED = "financial statements, company profile and competitor benchmarking dataset";

function str(v: string | null, fallback: string) {
  return v && v.length < 160 ? v : fallback;
}

export function buildDealmind(files: LoadedFile[]): DemoPipeline {
  const fin = findDoc(files, "Statement of profit and loss");
  const profile = findDoc(files, "Company background");
  const compsCsv = files.find((f) => f.kind === "csv" && hasPhrase(f.text.slice(0, 300), "EV/EBITDA"));
  const compsPdf = files.find((f) => f.kind !== "csv" && hasPhrase(f.text, "Peer comparison"));
  const compsFile = compsCsv ?? compsPdf;

  const missing: string[] = [];
  if (!fin) missing.push("financial statements");
  if (!profile) missing.push("company profile");
  if (!compsFile) missing.push("competitor benchmarking dataset");
  if (missing.length) {
    throw new DemoInputError(
      `DealMind AI needs ${missing.join(", ")}. Upload the three sample documents (${REQUIRED}); the workspace matches them by their content, so the original filenames are not required.`,
      missing,
    );
  }

  const finText = fin!.text;
  const years = Array.from(new Set(finText.match(/FY20\d{2}/g) ?? [])).slice(0, 3);
  if (years.length < 3) {
    throw new DemoInputError("The financial statements do not contain three fiscal years. Upload the sample statements, which include FY2025, FY2024 and FY2023.");
  }

  const revenue = rowNumbers(finText, "Revenue from operations");
  const ebitda = rowNumbers(finText, "EBITDA");
  const ebit = rowNumbers(finText, "EBIT");
  const pat = rowNumbers(finText, "Profit after tax");
  const cfo = rowNumbers(finText, "Cash flow from operations");
  const fcf = rowNumbers(finText, "Free cash flow");
  const cash = rowNumbers(finText, "Cash and cash equivalents");
  const borrowings = rowNumbers(finText, "Borrowings");
  const equity = rowNumbers(finText, "Shareholders' equity");
  const receivables = rowNumbers(finText, "Trade receivables");
  const financeCosts = rowNumbers(finText, "Finance costs");

  if (!revenue || !ebitda || !ebit || !pat || !cash || !borrowings || !equity) {
    throw new DemoInputError(
      "The financial statements were uploaded, but the required line items (revenue, EBITDA, EBIT, profit after tax, cash, borrowings, equity) could not all be extracted. This can happen with a differently formatted file — use the sample statements to see the expected layout.",
    );
  }

  const profileText = profile!.text;
  const employees = num(valueAfter(profileText, "Employees") ?? "");
  const exportShare = num(valueAfter(profileText, "Export share of revenue") ?? "");
  const top5 = num(valueAfter(profileText, "Top five customer share") ?? "");
  const incorporated = str(valueAfter(profileText, "Incorporated"), "Not stated");
  const plants = str(valueAfter(profileText, "Manufacturing"), "Not stated");
  const hq = str(valueAfter(profileText, "Headquarters"), "Not stated");

  // Segment table: "Precision machined components 58.0 27,960"
  const segmentLines = profileText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^[A-Za-z][A-Za-z ,&/-]+\s{2,}\d+(\.\d+)?\s{2,}[\d,]+$/.test(l));
  const segments = segmentLines
    .map((l) => {
      const parts = l.split(/\s{2,}/);
      return { name: parts[0], share: num(parts[1]), revenue: num(parts[2]) };
    })
    .filter((s) => Number.isFinite(s.share));

  // Competitor rows: CSV if supplied, otherwise the benchmarking PDF table.
  let comps: { name: string; revenue: number; ebitda: number; margin: number; growth: number; evEbitda: number; evRevenue: number }[];
  if (compsCsv) {
    comps = compsCsv.text
      .replace(/\r\n?/g, "\n")
      .split("\n")
      .map((l) => l.split(",").map((c) => c.trim().replace(/^"|"$/g, "")))
      .filter((r) => r.length >= 7 && /^[A-Za-z]/.test(r[0]) && !/company|median/i.test(r[0]))
      .map((r) => ({
        name: r[0],
        revenue: num(r[1]),
        ebitda: num(r[2]),
        margin: num(r[3]),
        growth: num(r[4]),
        evEbitda: num(r[5]),
        evRevenue: num(r[6]),
      }))
      .filter((c) => Number.isFinite(c.revenue) && Number.isFinite(c.evEbitda));
  } else {
    const rows: string[][] = [];
    let started = false;
    for (const line of textLines(compsPdf!.text)) {
      const cells = splitCells(line);
      if (!started) {
        if (cells[0]?.toUpperCase() === "COMPANY") started = true;
        continue;
      }
      if (cells.length >= 6 && /^[A-Za-z]/.test(cells[0])) rows.push(cells);
      if (rows.length >= 10) break;
    }
    comps = rows
      .map((c) => ({
        name: c[0],
        revenue: num(c[1]),
        ebitda: num(c[2]),
        margin: num(c[3]),
        growth: num(c[4]),
        evEbitda: num(c[5]),
        evRevenue: num(c[6]),
      }))
      .filter((c) => Number.isFinite(c.revenue) && Number.isFinite(c.evEbitda));
  }

  if (comps.length < 3) {
    throw new DemoInputError(
      "The competitor file was read, but fewer than three peer rows with EV/EBITDA multiples were found. Upload the sample competitor benchmarking CSV.",
    );
  }

  /* ------------------------------- calculations ------------------------------ */

  const rev = revenue!.slice(0, 3);
  const ebitdaN = ebitda!.slice(0, 3);
  const ebitN = ebit!.slice(0, 3);
  const patN = pat!.slice(0, 3);
  const cashN = cash!.slice(0, 3);
  const debtN = borrowings!.slice(0, 3);
  const eqN = equity!.slice(0, 3);

  const growthYoY = [NaN, pctChange(rev[2], rev[1]), pctChange(rev[1], rev[0])];
  const margins = ebitdaN.map((e, i) => (rev[i] ? (e / rev[i]) * 100 : NaN));
  const revenueCagr = cagr(rev[2], rev[0], 2);
  const netDebt = debtN[0] - cashN[0];
  const roe = eqN[0] ? (patN[0] / eqN[0]) * 100 : NaN;
  const fcfMargin = fcf && rev[0] ? (fcf[0] / rev[0]) * 100 : NaN;
  const cashConversion = ebitdaN[0] ? ((cfo?.[0] ?? fcf?.[0] ?? 0) / ebitdaN[0]) * 100 : NaN;

  const ebitMargin = ebitN[0] / rev[0];
  const interest = financeCosts?.[0] ?? ebitN[0] * 0.08;
  const taxRate = 1 - patN[0] / Math.max(1, ebitN[0] - interest);
  const growthPath = [0.12, 0.105, 0.09, 0.075, 0.065];
  const wacc = 0.115;
  const terminalGrowth = 0.04;
  const daPct = 0.0303;
  const capexPct = 0.04;
  const wcPct = 0.02;

  const dcf = (discount: number) => {
    let prev = rev[0];
    let pvSum = 0;
    let lastFcff = 0;
    const rows: { year: string; revenue: number; ebit: number; fcff: number; pv: number }[] = [];
    growthPath.forEach((g, i) => {
      const r = prev * (1 + g);
      const e = r * ebitMargin;
      const d = r * daPct;
      const capex = r * capexPct;
      const wc = (r - prev) * wcPct;
      const fcff = e * (1 - taxRate) + d - capex - wc;
      const df = 1 / (1 + discount) ** (i + 1);
      pvSum += fcff * df;
      lastFcff = fcff;
      rows.push({ year: `FY${2026 + i}`, revenue: r, ebit: e, fcff, pv: fcff * df });
      prev = r;
    });
    const tv = (lastFcff * (1 + terminalGrowth)) / (discount - terminalGrowth);
    const pvTv = tv / (1 + discount) ** growthPath.length;
    return { rows, ev: pvSum + pvTv, tv, pvTv, pvSum };
  };

  const base = dcf(wacc);
  const low = dcf(wacc + 0.01);
  const high = dcf(wacc - 0.01);
  const equityValue = base.ev - netDebt;

  const evEbitdaMultiples = comps.map((c) => c.evEbitda).sort((a, b) => a - b);
  const evRevMultiples = comps.map((c) => c.evRevenue).sort((a, b) => a - b);
  const medEvEbitda = median(evEbitdaMultiples);
  const medEvRevenue = median(evRevMultiples);
  const p25 = evEbitdaMultiples[Math.floor(evEbitdaMultiples.length * 0.25)];
  const p75 = evEbitdaMultiples[Math.min(evEbitdaMultiples.length - 1, Math.floor(evEbitdaMultiples.length * 0.75))];
  const compsEv = medEvEbitda * ebitdaN[0];
  const compsEvLow = p25 * ebitdaN[0];
  const compsEvHigh = p75 * ebitdaN[0];
  const compsRevEv = medEvRevenue * rev[0];

  const valuationLow = Math.min(low.ev, compsEvLow);
  const valuationHigh = Math.max(high.ev, compsEvHigh);

  const peerMedianMargin = median(comps.map((c) => c.margin));
  const peerMedianGrowth = median(comps.map((c) => c.growth));

  const yearsLabel = years;
  const m = (v: number) => fmt(Math.round(v));

  /* --------------------------------- outputs -------------------------------- */

  const assumptions = [
    `Projection: five years of revenue growth (${growthPath.map((g) => `${(g * 100).toFixed(1)}%`).join(", ")}) starting from FY2025 revenue of INR ${m(rev[0])} mn.`,
    `Margins held at the FY2025 EBIT margin of ${(ebitMargin * 100).toFixed(1)}%; effective tax rate ${(taxRate * 100).toFixed(1)}% derived from the statements.`,
    "Depreciation at 3.0% of revenue, capital expenditure at 4.0% of revenue, working-capital investment at 2.0% of the revenue change.",
    `Discount rate ${(wacc * 100).toFixed(1)}%; terminal growth ${(terminalGrowth * 100).toFixed(1)}%. Sensitivity of plus or minus 100 basis points on the discount rate.`,
    "Comparable multiples are applied without control premium, minority discount or adjustment for peer accounting differences.",
  ];

  const findings: DemoResult["findings"] = [
    {
      tone: top5 > 40 ? "warn" : "info",
      title: "Customer concentration",
      body: `The top five customers represent ${fmtPct(top5, 0)} of revenue. A single contract renegotiation can move the valuation base materially.`,
      refs: ["Company profile - customers and market position"],
    },
    {
      tone: netDebt <= 0 ? "pos" : "info",
      title: netDebt <= 0 ? "Net cash position" : "Leverage position",
      body:
        netDebt <= 0
          ? `Cash of INR ${m(cashN[0])} mn exceeds borrowings of INR ${m(debtN[0])} mn, so the equity value is above enterprise value by INR ${m(-netDebt)} mn.`
          : `Net debt of INR ${m(netDebt)} mn reduces equity value relative to enterprise value.`,
      refs: ["Financial statements - balance sheet"],
    },
    {
      tone: margins[0] > peerMedianMargin ? "pos" : "warn",
      title: "Margin versus peers",
      body: `FY2025 EBITDA margin of ${fmtPct(margins[0])} against a peer median of ${fmtPct(peerMedianMargin)}. Revenue growth of ${fmtPct(growthYoY[0])} against a peer median of ${fmtPct(peerMedianGrowth)}.`,
      refs: ["Financial statements", "Competitor benchmarking dataset"],
    },
    {
      tone: "info",
      title: "Valuation spread depends on the discount rate",
      body: `A 100 basis point change in the discount rate moves the DCF enterprise value from INR ${m(low.ev)} mn to INR ${m(high.ev)} mn. The range is an assumption set, not a market valuation.`,
      refs: ["DCF schedule (calculated)"],
    },
  ];

  const financialTable = {
    title: "Financial summary (INR million)",
    columns: ["Line item", ...yearsLabel],
    rows: [
      ["Revenue from operations", ...rev.map(m)],
      ["EBITDA", ...ebitdaN.map(m)],
      ["EBITDA margin", ...margins.map((x) => fmtPct(x))],
      ["EBIT", ...ebitN.map(m)],
      ["Profit after tax", ...patN.map(m)],
      ["Cash flow from operations", ...(cfo ?? [0, 0, 0]).slice(0, 3).map(m)],
      ["Free cash flow", ...(fcf ?? [0, 0, 0]).slice(0, 3).map(m)],
    ],
    align: ["l", "r", "r", "r"] as ("l" | "r")[],
  };

  const valuationTable = {
    title: "Valuation summary (INR million)",
    columns: ["Method", "Low", "Base", "High"],
    rows: [
      ["DCF at 10.5% / 11.5% / 12.5% discount rate", m(low.ev), m(base.ev), m(high.ev)],
      [`Trading comparables, EV/EBITDA ${p25.toFixed(1)}x - ${p75.toFixed(1)}x`, m(compsEvLow), m(compsEv), m(compsEvHigh)],
      ["Trading comparables, EV/Revenue median", "", m(compsRevEv), ""],
      ["Equity value after net debt adjustment", m(low.ev - netDebt), m(equityValue), m(high.ev - netDebt)],
    ],
    align: ["l", "r", "r", "r"] as ("l" | "r")[],
    foot: "All figures derive from the uploaded statements, the peer file and the disclosures above.",
  };

  const compsTable = {
    title: "Competitor benchmarking",
    columns: ["Company", "Revenue", "EBITDA", "Margin", "Growth", "EV/EBITDA"],
    rows: [
      ...comps.map((c) => [c.name, m(c.revenue), m(c.ebitda), fmtPct(c.margin), fmtSignedPct(c.growth), fmtX(c.evEbitda)]),
      ["Peer median", "", "", fmtPct(peerMedianMargin), fmtSignedPct(peerMedianGrowth), fmtX(medEvEbitda)],
      ["Target (uploaded)", m(rev[0]), m(ebitdaN[0]), fmtPct(margins[0]), fmtSignedPct(growthYoY[0]), ""],
    ],
    align: ["l", "r", "r", "r", "r", "r"] as ("l" | "r")[],
  };

  const dcfTable = {
    title: "DCF schedule (INR million)",
    columns: ["Year", "Revenue", "EBIT", "FCFF", "Present value"],
    rows: [
      ...base.rows.map((r) => [r.year, m(r.revenue), m(r.ebit), m(r.fcff), m(r.pv)]),
      ["Terminal value (present value)", "", "", "", m(base.pvTv)],
      ["Enterprise value", "", "", "", m(base.ev)],
    ],
    align: ["l", "r", "r", "r", "r"] as ("l" | "r")[],
  };

  const result: DemoResult = {
    headline: `FY2025 revenue INR ${m(rev[0])} mn, EBITDA margin ${fmtPct(margins[0])}`,
    metrics: [
      { label: "Revenue FY2025", value: `INR ${m(rev[0])} mn`, note: `Growth ${fmtPct(growthYoY[0])}` },
      { label: "Revenue CAGR FY23-25", value: fmtPct(revenueCagr), tone: "pos" },
      { label: "EBITDA margin", value: fmtPct(margins[0]), tone: margins[0] > peerMedianMargin ? "pos" : "amber", note: `Peer median ${fmtPct(peerMedianMargin)}` },
      { label: "Return on equity", value: fmtPct(roe) },
      { label: "Free cash flow margin", value: fmtPct(fcfMargin) },
      { label: "DCF enterprise value", value: `INR ${m(base.ev)} mn`, tone: "amber" },
      { label: "Comps implied EV", value: `INR ${m(compsEv)} mn`, note: `${medEvEbitda.toFixed(1)}x EBITDA` },
      { label: "Net debt", value: netDebt <= 0 ? `Net cash ${m(-netDebt)}` : `INR ${m(netDebt)} mm`, tone: netDebt <= 0 ? "pos" : "amber" },
    ],
    charts: [
      {
        kind: "line",
        title: "Revenue and EBITDA trend (INR million)",
        series: [
          { name: "Revenue", values: [...rev].reverse() },
          { name: "EBITDA", values: [...ebitdaN].reverse() },
        ],
        labels: [...yearsLabel].reverse(),
        note: "Extracted from the uploaded statements.",
      },
      {
        kind: "bar",
        title: "EBITDA margin versus peers (%)",
        labels: ["Target", ...comps.map((c) => c.name.split(" ")[0])],
        values: [margins[0], ...comps.map((c) => c.margin)],
        format: "pct",
      },
      {
        kind: "bar",
        title: "EV/EBITDA multiples (x)",
        labels: comps.map((c) => c.name.split(" ")[0]),
        values: comps.map((c) => c.evEbitda),
        format: "num",
      },
    ],
    tables: [financialTable, compsTable, valuationTable, dcfTable],
    findings,
    summary: [
      `${str(valueAfter(profileText, "Legal name"), "The target company")} reported revenue of INR ${m(rev[0])} mn in ${yearsLabel[0]}, ${fmtPct(growthYoY[0])} above the prior year, with EBITDA of INR ${m(ebitdaN[0])} mn (${fmtPct(margins[0])} margin).`,
      `The discounted cash flow analysis implies an enterprise value of INR ${m(base.ev)} mn on the disclosed assumptions, within a range of INR ${m(valuationLow)} mn to INR ${m(valuationHigh)} mn across DCF sensitivity and peer multiples.`,
      `Cash of INR ${m(cashN[0])} mn exceeds borrowings of INR ${m(debtN[0])} mn. Comparable companies trade at a median of ${fmtX(medEvEbitda)} EV/EBITDA.`,
    ],
    assumptions: [...assumptions, "All inputs are fictional sample documents; no market data, filings or broker estimates were used."],
    sources: [fin!.name, profile!.name, compsFile!.name],
  };

  const stages: Stage[] = [
    {
      id: "company",
      name: "Company Intelligence Agent",
      responsibility: "Extracts company information, identifies business segments and organises the company profile.",
      input: profile!.name,
      activities: [
        "Reading the company profile document",
        "Extracting legal identity and operating footprint",
        "Identifying revenue segments and their contribution",
        "Validating that segment revenues reconcile to reported revenue",
      ],
      run: () => {
        const segmentTotal = segments.reduce((a, s) => a + s.revenue, 0);
        const reconciles = Math.abs(segmentTotal - rev[0]) / rev[0] < 0.02;
        return {
          status: reconciles ? "completed" : "warning",
          lines: [
            `Extracted ${segments.length} revenue segments from the profile`,
            `Segment revenue total INR ${m(segmentTotal)} mn against reported revenue of INR ${m(rev[0])} mn`,
          ],
          pairs: [
            ["Legal name", str(valueAfter(profileText, "Legal name"), "Not stated")],
            ["Incorporated", incorporated],
            ["Headquarters", hq],
            ["Manufacturing", plants],
            ["Employees", Number.isFinite(employees) ? fmt(employees) : "Not stated"],
            ["Export share", Number.isFinite(exportShare) ? `${exportShare}%` : "Not stated"],
          ],
          table: {
            title: "Revenue segments (FY2025)",
            columns: ["Segment", "Share", "Revenue (INR mn)"],
            rows: segments.map((s) => [s.name, `${s.share}%`, m(s.revenue)]),
            align: ["l", "r", "r"],
          },
          note: reconciles ? "Segment revenue reconciles to the audited revenue line." : "Segment revenue does not reconcile to reported revenue; flagged for review.",
        };
      },
    },
    {
      id: "financials",
      name: "Financial Analysis Agent",
      responsibility: "Extracts the financial statements, calculates growth, EBITDA and margin, and analyses profitability and cash flow.",
      input: fin!.name,
      activities: [
        "Extracting three years of income statement, balance sheet and cash flow",
        "Calculating revenue growth for each year",
        "Calculating EBITDA and EBITDA margin",
        "Calculating return on equity, cash conversion and free cash flow margin",
      ],
      run: () => ({
        lines: [
          `Revenue FY2025 INR ${m(rev[0])} mn (${fmtPct(growthYoY[0])} year on year)`,
          `EBITDA INR ${m(ebitdaN[0])} mn at a ${fmtPct(margins[0])} margin`,
          `Profit after tax INR ${m(patN[0])} mn; return on equity ${fmtPct(roe)}`,
          `Cash conversion (operating cash flow / EBITDA) ${fmtPct(cashConversion)}`,
        ],
        table: {
          columns: ["Metric", yearsLabel[2], yearsLabel[1], yearsLabel[0]],
          rows: [
            ["Revenue (INR mn)", ...rev.map(m).reverse()],
            ["Revenue growth", fmtPct(growthYoY[2]), fmtPct(growthYoY[1]), fmtPct(growthYoY[0])],
            ["EBITDA margin", ...margins.map((x) => fmtPct(x)).reverse()],
            ["Profit after tax (INR mn)", ...patN.map(m).reverse()],
          ],
          align: ["l", "r", "r", "r"],
        },
      }),
    },
    {
      id: "valuation",
      name: "Valuation Agent",
      responsibility: "Runs a simplified DCF on disclosed assumptions, calculates comparable-company multiples and presents valuation scenarios.",
      input: `${fin!.name}; ${compsFile!.name}`,
      activities: [
        "Building a five-year free cash flow projection from FY2025 actuals",
        "Discounting at the disclosed WACC and applying terminal growth",
        "Calculating peer EV/EBITDA and EV/Revenue multiples",
        "Producing a low, base and high valuation range",
      ],
      run: () => ({
        status: "completed",
        lines: [
          `DCF enterprise value INR ${m(base.ev)} mn at a ${(wacc * 100).toFixed(1)}% discount rate`,
          `Sensitivity: INR ${m(low.ev)} mn at 12.5% and INR ${m(high.ev)} mn at 10.5%`,
          `Peer median EV/EBITDA of ${fmtX(medEvEbitda)} implies INR ${m(compsEv)} mn`,
          `Equity value after net debt adjustment: INR ${m(equityValue)} mn`,
        ],
        table: {
          columns: ["Scenario", "Enterprise value", "Equity value"],
          rows: [
            ["Low (WACC +100bp)", m(low.ev), m(low.ev - netDebt)],
            ["Base", m(base.ev), m(equityValue)],
            ["High (WACC -100bp)", m(high.ev), m(high.ev - netDebt)],
            ["Comps (25th-75th pct)", `${m(compsEvLow)} - ${m(compsEvHigh)}`, `${m(compsEvLow - netDebt)} - ${m(compsEvHigh - netDebt)}`],
          ],
          align: ["l", "r", "r"],
          foot: "INR million. Assumptions are disclosed in full; none of these figures is a market valuation.",
        },
        note: "DCF output is an assumption-driven estimate, not a verified valuation.",
      }),
    },
    {
      id: "deal",
      name: "Deal Intelligence Agent",
      responsibility: "Consolidates company and financial findings and identifies acquisition considerations.",
      input: "Outputs of the company, financial and valuation agents",
      activities: [
        "Reconciling outputs across the three documents",
        "Assessing concentration, leverage and margin quality",
        "Framing acquisition considerations for human review",
      ],
      run: () => ({
        status: "completed",
        lines: [
          `Revenue concentration: top five customers ${fmtPct(top5, 0)}`,
          `Leverage: ${netDebt <= 0 ? "net cash" : `net debt INR ${m(netDebt)} mn`}`,
          `Margin quality: ${fmtPct(margins[0])} EBITDA margin versus peer median ${fmtPct(peerMedianMargin)}`,
          `Cash conversion: ${fmtPct(cashConversion)} of EBITDA converted into operating cash flow`,
        ],
        table: {
          columns: ["Consideration", "Observation", "Review owner"],
          rows: [
            ["Customer concentration", `Top five at ${fmtPct(top5, 0)} of revenue`, "Commercial diligence"],
            ["Balance sheet capacity", netDebt <= 0 ? "Net cash; debt capacity available" : `Net debt ${m(netDebt)}`, "Treasury"],
            ["Working capital", receivables ? `Receivables INR ${m(receivables[0])} mn` : "Not extracted", "Finance"],
            ["Valuation spread", `${m(valuationLow)} - ${m(valuationHigh)}`, "Deal team"],
          ],
          align: ["l", "l", "l"],
          foot: "Observations only. Each item requires professional review before it informs a transaction view.",
        },
      }),
    },
    {
      id: "report",
      name: "Deal Documentation Agent",
      responsibility: "Generates the acquisition analysis report from the consolidated findings.",
      input: "Deal Intelligence Agent output",
      activities: [
        "Assembling the report structure",
        "Attaching tables, assumptions and source references",
        "Preparing the downloadable PDF",
      ],
      run: () => ({
        status: "completed",
        lines: [
          "Report assembled: executive summary, inputs, agent execution, financials, comparables, valuation, findings and assumptions",
          `Valuation range carried into the report: INR ${m(valuationLow)} mn to INR ${m(valuationHigh)} mn`,
          "PDF available in the results panel below",
        ],
        pairs: [
          ["Report title", `Acquisition analysis - ${str(valueAfter(profileText, "Legal name"), "target")}`],
          ["Sections", "8"],
          ["Source documents", "3"],
        ],
        note: "The report is generated in the browser from this run's results.",
      }),
    },
  ];

  return {
    stages,
    result: () => result,
    sourceNotes: [
      `${fin!.name} - ${threeYearSummary(yearsLabel)}`,
      `${profile!.name} - company and segment information`,
      `${compsFile!.name} - ${comps.length} peer companies`,
    ],
  };
}

function threeYearSummary(years: string[]) {
  return [years[2], years[1], years[0]].join(", ");
}

export const dealmindMeta = {
  title: "M&A intelligence workspace",
  lead:
    "Upload three fictional deal documents and watch company intelligence, financial analysis and valuation agents work through them, then download the acquisition report the pipeline produced.",
  demoScope: "Financial extraction, ratio analysis, DCF and trading comparables",
};


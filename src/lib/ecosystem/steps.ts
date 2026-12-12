import { annualisedVol, cagr, compound, correlation, maxDrawdown, mean, median, pctChange, sharpe, sma, stdev } from "@/lib/demo/stats";
import { fmt, fmtPct, fmtSignedPct, fmtX, round } from "@/lib/demo/models";
import { GOVERNANCE_REQUIREMENTS, type FinanceView } from "./datasets";
import type { EcoContext, IndustryDataset, StepOutput } from "./types";

const m0 = (rows: [string, number, number, number][], label: string) => rows.find((r) => r[0] === label)?.[1] ?? NaN;
const total = (r: { a: number; b: number; c: number }) => r.a + r.b + r.c;

function trendPct(values: number[]): number {
  const n = values.length;
  if (n < 2) return 0;
  const xMean = (n - 1) / 2;
  const yMean = mean(values);
  let num = 0;
  let den = 0;
  values.forEach((y, i) => {
    num += (i - xMean) * (y - yMean);
    den += (i - xMean) ** 2;
  });
  if (!den || !yMean) return 0;
  return ((num / den) / yMean) * 100 * 12;
}

/* ------------------------------ SignalForge ------------------------------ */

export function marketIntel(ds: IndustryDataset): StepOutput {
  const last = ds.monthly[ds.monthly.length - 1];
  const priorYear = ds.monthly[ds.monthly.length - 13];
  const priorMonth = ds.monthly[ds.monthly.length - 2];
  const yoy = pctChange(total(priorYear), total(last));
  const mom = pctChange(total(priorMonth), total(last));
  const segments = [["a", "b", "c"] as const].map(([k], i) => ({
    label: ds.monthlyLabels[i],
    growth: pctChange(priorYear[k], last[k]),
    share: (last[k] / total(last)) * 100,
  }));
  const growthSeries = ds.monthly.slice(1).map((r, i) => pctChange(total(ds.monthly[i]), total(r)));
  const indicatorGrowth = (key: "freight" | "input" | "exports" | "power") =>
    ds.indicators.slice(1).map((r, i) => pctChange(ds.indicators[i][key], r[key]));
  const corrFreight = correlation(growthSeries, indicatorGrowth("freight"));
  const corrInput = correlation(growthSeries, indicatorGrowth("input"));
  const corrExports = correlation(growthSeries, indicatorGrowth("exports"));
  const corrPower = correlation(growthSeries, indicatorGrowth("power"));
  const indLatest = ds.indicators[ds.indicators.length - 1];
  const indYearAgo = ds.indicators[ds.indicators.length - 13];
  const inputInflation = pctChange(indYearAgo.input, indLatest.input);
  const trend = trendPct(ds.monthly.map(total));
  const competitorGrowth = mean(ds.peers.map((p) => p.growth));
  const strongest = [...segments].sort((a, b) => b.growth - a.growth)[0];
  const bestCorr = [
    { label: ds.indicatorLabels[0], value: corrFreight },
    { label: ds.indicatorLabels[1], value: corrInput },
    { label: ds.indicatorLabels[2], value: corrExports },
    { label: ds.indicatorLabels[3], value: corrPower },
  ].sort((a, b) => Math.abs(b.value) - Math.abs(a.value))[0];

  const findings: StepOutput["findings"] = [];
  findings.push({
    tone: yoy >= 0 ? "pos" : "warn",
    title: yoy >= 0 ? "Volume growth is positive year on year" : "Volumes are contracting year on year",
    body: `The latest month is ${fmtSignedPct(yoy)} against the same month a year earlier (${fmtSignedPct(mom)} month on month). Growth is led by ${strongest.label} at ${fmtSignedPct(strongest.growth)}.`,
  });
  if (Number.isFinite(inputInflation) && inputInflation > yoy) {
    findings.push({
      tone: "warn",
      title: "Input costs are rising faster than volumes",
      body: `${ds.indicatorLabels[1]} is up ${fmtPct(inputInflation)} over twelve months against volume growth of ${fmtPct(yoy)}, which implies margin pressure unless pricing follows.`,
    });
  }
  findings.push({
    tone: "info",
    title: "The most informative corroborating indicator",
    body: `${bestCorr.label} has the strongest correlation with monthly volume growth in the supplied series (${bestCorr.value.toFixed(2)}). Correlation is descriptive of this sample, not evidence of causation.`,
  });
  if (competitorGrowth > yoy) {
    findings.push({
      tone: "warn",
      title: "Peers are reported growing faster than the market series",
      body: `The peer set's average reported growth is ${fmtPct(competitorGrowth)} against ${fmtPct(yoy)} for the market volume series. This may reflect mix, geography or reporting differences and needs review.`,
    });
  }

  return {
    status: "completed",
    headline: `${ds.industry}: volumes ${fmtSignedPct(yoy)} year on year, with ${ds.news.length} collected market developments.`,
    lines: [
      `Latest month ${last.month}: ${fmt(total(last))} units, ${fmtSignedPct(yoy)} YoY and ${fmtSignedPct(mom)} MoM.`,
      `${strongest.label} leads growth at ${fmtSignedPct(strongest.growth)} and represents ${fmtPct(strongest.share)} of current volumes.`,
      `Annualised trend in the 24-month series: ${fmtSignedPct(trend)}.`,
      `Peer growth averages ${fmtPct(competitorGrowth)}; ${ds.news.length} news items were supplied for context.`,
      `${bestCorr.label} correlates ${bestCorr.value.toFixed(2)} with month-on-month volume growth.`,
    ],
    metrics: [
      ["Latest-month volume", fmt(total(last))],
      ["Year-on-year growth", fmtSignedPct(yoy), ],
      ["Month-on-month growth", fmtSignedPct(mom)],
      ["Peer average growth", fmtPct(competitorGrowth)],
      ["Observations", `${ds.monthly.length} months`],
    ].map(([a, b]) => [a, b] as [string, string]),
    payload: [
      { field: "Industry", value: ds.industry },
      { field: "Year-on-year volume growth", value: fmtSignedPct(yoy) },
      { field: "Leading segment", value: `${strongest.label} (${fmtSignedPct(strongest.growth)})` },
      { field: "Input cost index change", value: fmtPct(inputInflation) },
      { field: "Peer growth average", value: fmtPct(competitorGrowth) },
    ],
    table: {
      title: "Segment growth and composition",
      columns: ["Segment", "Latest volume", "YoY growth", "Share of volumes"],
      rows: segments.map((s, i) => [s.label, fmt(last[(["a", "b", "c"] as const)[i]]), fmtSignedPct(s.growth), fmtPct(s.share)]),
      align: ["l", "r", "r", "r"],
    },
    findings,
  };
}

/* ------------------------------ DiligenceOS ------------------------------ */

export function dueDiligence(ds: IndustryDataset): StepOutput {
  const revenue = m0(ds.pl, "Revenue from operations");
  const ebitda = m0(ds.pl, "EBITDA");
  const pat = m0(ds.pl, "Profit after tax");
  const equity = m0(ds.bs, "Shareholders' equity");
  const borrowings = m0(ds.bs, "Borrowings");
  const cash = m0(ds.bs, "Cash and cash equivalents");
  const netDebt = borrowings - cash;
  const missing = ds.vdr.filter((r) => r.status !== "Available");
  const notProvided = missing.filter((r) => r.status === "Not provided");
  const incomplete = missing.filter((r) => r.status === "Incomplete");
  const revGap = ds.legal.representedRevenue - revenue;
  const revGapPct = (revGap / revenue) * 100;
  const contractPct = (ds.legal.contractValue / revenue) * 100;
  const covenantHeadroom = equity - ds.legal.covenant;

  const findings: StepOutput["findings"] = [
    {
      tone: notProvided.length ? "high" : "info",
      title: "Data room completeness",
      body: `${ds.vdr.length - missing.length} of ${ds.vdr.length} expected documents are available. ${notProvided.length} were not provided and ${incomplete.length} are incomplete: ${missing.map((r) => `${r.document} (${r.status.toLowerCase()})`).join("; ")}.`,
      refs: ["Virtual data room index"],
    },
    {
      tone: Math.abs(revGapPct) > 0.5 ? "high" : "pos",
      title: Math.abs(revGapPct) > 0.5 ? "Revenue representation differs from the statements" : "Revenue representation agrees with the statements",
      body: Math.abs(revGapPct) > 0.5
        ? `The customer agreement represents INR ${fmt(ds.legal.representedRevenue)} mn for FY2026 against INR ${fmt(revenue)} mn in the financial statements — a difference of INR ${fmt(revGap)} mn (${fmtSignedPct(revGapPct, 2)}).`
        : `The customer agreement represents INR ${fmt(ds.legal.representedRevenue)} mn for FY2026, consistent with the INR ${fmt(revenue)} mn reported in the financial statements.`,
      refs: ["Customer agreement", "Financial statements"],
    },
    {
      tone: contractPct > 15 ? "warn" : "info",
      title: "Customer concentration",
      body: `The largest customer contract is worth INR ${fmt(ds.legal.contractValue)} mn, or ${fmtPct(contractPct)} of FY2026 revenue. ${ds.legal.termination}`,
      refs: ["Customer agreement"],
    },
    {
      tone: "warn",
      title: "Change-of-control and exclusivity terms",
      body: `${ds.legal.changeOfControl} ${ds.legal.exclusivity}`,
      refs: ["Loan agreement", "Customer agreement", "Supplier agreement"],
    },
    {
      tone: covenantHeadroom < 0 ? "high" : "pos",
      title: "Financial covenant headroom",
      body: `Net worth of INR ${fmt(equity)} mn against a covenant floor of INR ${fmt(ds.legal.covenant)} mn leaves INR ${fmt(covenantHeadroom)} mn of headroom. Net debt is INR ${fmt(netDebt)} mn, ${fmtX(netDebt / ebitda)} EBITDA.`,
      refs: ["Loan agreement", "Financial statements"],
    },
  ];

  return {
    status: missing.length ? "warning" : "completed",
    headline: `${ds.vdr.length - missing.length}/${ds.vdr.length} data-room documents verified; ${missing.length} documentation gaps and ${findings.filter((f) => f.tone === "high").length} high-severity findings.`,
    lines: [
      `Extracted revenue INR ${fmt(revenue)} mn, EBITDA INR ${fmt(ebitda)} mn and profit after tax INR ${fmt(pat)} mn from the statements.`,
      `${ds.vdr.length - missing.length} documents available, ${notProvided.length} not provided and ${incomplete.length} incomplete.`,
      `Revenue representation differs by INR ${fmt(revGap)} mn (${fmtSignedPct(revGapPct, 2)}).`,
      `Largest contract equals ${fmtPct(contractPct)} of revenue; covenant headroom INR ${fmt(covenantHeadroom)} mn.`,
    ],
    metrics: [
      ["Documented revenue", `INR ${fmt(revenue)} mn`],
      ["EBITDA", `INR ${fmt(ebitda)} mn`],
      ["Documents available", `${ds.vdr.length - missing.length} of ${ds.vdr.length}`],
      ["High-severity findings", String(findings.filter((f) => f.tone === "high").length)],
      ["Covenant headroom", `INR ${fmt(covenantHeadroom)} mn`],
    ] as [string, string][],
    payload: [
      { field: "Verified revenue", value: `INR ${fmt(revenue)} mn` },
      { field: "Verified EBITDA", value: `INR ${fmt(ebitda)} mn` },
      { field: "Net debt", value: `INR ${fmt(netDebt)} mn` },
      { field: "Documents available", value: `${ds.vdr.length - missing.length} of ${ds.vdr.length}` },
      { field: "Documentation gaps", value: `${missing.length}` },
      { field: "Revenue representation gap", value: `${fmtSignedPct(revGapPct, 2)}` },
      { field: "Change-of-control terms", value: ds.legal.changeOfControl },
    ],
    table: {
      title: "Data room document status",
      columns: ["Document", "Category", "Status"],
      rows: ds.vdr.filter((r) => r.status !== "Available").map((r) => [r.document, r.category, r.status]),
      align: ["l", "l", "r"],
      foot: missing.length ? "These gaps carry into the consolidated report as open diligence items." : undefined,
    },
    findings,
  };
}

/* -------------------------------- DealMind ------------------------------- */

function dcfValue(fcf: number, growth: number, terminal: number, wacc: number): number {
  let pv = 0;
  let f = fcf;
  for (let i = 1; i <= 5; i++) {
    f *= 1 + growth;
    pv += f / (1 + wacc) ** i;
  }
  const tv = (f * (1 + terminal)) / (wacc - terminal);
  return pv + tv / (1 + wacc) ** 5;
}

export function valuation(f: FinanceView | IndustryDataset): StepOutput {
  const revenue = m0(f.pl, "Revenue from operations");
  const revenuePrev = f.pl[0][2];
  const revenueOld = f.pl[0][3];
  const ebitda = m0(f.pl, "EBITDA");
  const ebitdaPrev = f.pl[5][2];
  const ebit = m0(f.pl, "EBIT");
  const pat = m0(f.pl, "Profit after tax");
  const finance = m0(f.pl, "Finance costs");
  const equity = m0(f.bs, "Shareholders' equity");
  const borrowings = m0(f.bs, "Borrowings");
  const cash = m0(f.bs, "Cash and cash equivalents");
  const netDebt = borrowings - cash;
  const cfo = m0(f.cf, "Cash flow from operations");
  const capex = m0(f.cf, "Capital expenditure");
  const fcf = cfo - capex;

  const margins = [f.pl[5][1], f.pl[5][2], f.pl[5][3]].map((v) => (v / f.pl[0][1]) * 100);
  const growth = cagr(revenueOld, revenue, 2);
  const revGrowth = pctChange(revenuePrev, revenue);
  const netMargin = (pat / revenue) * 100;
  const roe = (pat / equity) * 100;
  const leverage = netDebt / ebitda;
  const interestCover = ebit / finance;

  const multiples = f.peers.map((p) => p.evEbitda);
  const revMultiples = f.peers.map((p) => p.evRev);
  const medEvEbitda = median(multiples);
  const medEvRev = median(revMultiples);
  const compFromEbitda = medEvEbitda * ebitda;
  const compFromRevenue = medEvRev * revenue;
  const dcf = dcfValue(fcf, Math.max(0.05, Math.min(0.14, growth / 100)), 0.04, 0.124);
  const estimates = [compFromEbitda, compFromRevenue, dcf].filter((v) => Number.isFinite(v) && v > 0);
  const low = Math.min(...estimates);
  const high = Math.max(...estimates);
  const base = median(estimates);

  const findings: StepOutput["findings"] = [
    {
      tone: "pos",
      title: "Valuation range",
      body: `Trading-multiple and discounted-cash-flow methods produce an enterprise value of INR ${fmt(low)} mn to INR ${fmt(high)} mn, with a central estimate of INR ${fmt(base)} mn (${fmtX(base / ebitda)} FY2026 EBITDA). Equity value after net debt of INR ${fmt(netDebt)} mn is INR ${fmt(base - netDebt)} mn.`,
    },
    {
      tone: margins[0] > margins[2] ? "pos" : "warn",
      title: "Margin trajectory",
      body: `EBITDA margin moved from ${fmtPct(margins[2])} to ${fmtPct(margins[0])} over two years; profit after tax margin is ${fmtPct(netMargin)} and return on equity ${fmtPct(roe)}.`,
    },
    {
      tone: leverage > 3 ? "high" : leverage > 2 ? "warn" : "pos",
      title: "Leverage and coverage",
      body: `${leverage < 0 ? `The company holds net cash of INR ${fmt(-netDebt)} mn` : `Net debt is ${fmtX(leverage)} EBITDA`} and EBIT covers finance costs ${fmtX(interestCover)}. ${leverage > 3 ? "This is above a typical acquisition comfort range and limits debt capacity." : "Leverage is within a range that could support a leveraged structure, subject to lender review."}`,
    },
    {
      tone: "info",
      title: "Method spread",
      body: `Comparable companies imply INR ${fmt(compFromEbitda)} mn on EBITDA and INR ${fmt(compFromRevenue)} mn on revenue; the DCF implies INR ${fmt(dcf)} mn at a 12.4% discount rate, 5-year explicit forecast and 4.0% terminal growth.`,
    },
  ];

  return {
    status: "completed",
    headline: `${f.company.short}: FY2026 revenue INR ${fmt(revenue)} mn, EBITDA INR ${fmt(ebitda)} mn, valuation range INR ${fmt(low)}–${fmt(high)} mn.`,
    lines: [
      `Revenue grew ${fmtSignedPct(revGrowth)} to INR ${fmt(revenue)} mn (two-year CAGR ${fmtPct(growth)}).`,
      `EBITDA margin ${fmtPct(margins[0])}; profit after tax INR ${fmt(pat)} mn; return on equity ${fmtPct(roe)}.`,
      `Net debt INR ${fmt(netDebt)} mn (${fmtX(leverage)} EBITDA); interest cover ${fmtX(interestCover)}.`,
      `Enterprise value range INR ${fmt(low)}–${fmt(high)} mn; central estimate INR ${fmt(base)} mn.`,
      `Equity value after net debt: INR ${fmt(base - netDebt)} mn.`,
    ],
    metrics: [
      ["Revenue FY2026", `INR ${fmt(revenue)} mn`],
      ["EBITDA margin", fmtPct(margins[0])],
      ["Enterprise value (central)", `INR ${fmt(base)} mn`],
      ["Equity value", `INR ${fmt(base - netDebt)} mn`],
      ["EV / EBITDA", fmtX(base / ebitda)],
    ] as [string, string][],
    payload: [
      { field: "Verified EBITDA", value: `INR ${fmt(ebitda)} mn` },
      { field: "Enterprise value (central)", value: `INR ${fmt(base)} mn` },
      { field: "Equity value", value: `INR ${fmt(base - netDebt)} mn` },
      { field: "Net debt", value: `INR ${fmt(netDebt)} mn` },
      { field: "EV / EBITDA", value: fmtX(base / ebitda) },
      { field: "Revenue CAGR (2y)", value: fmtPct(growth) },
    ],
    table: {
      title: "Valuation methods",
      columns: ["Method", "Basis", "Enterprise value (INR mn)"],
      rows: [
        ["Comparable EV/EBITDA", `${fmtX(medEvEbitda)} × ${fmt(ebitda)}`, fmt(compFromEbitda)],
        ["Comparable EV/Revenue", `${fmtX(medEvRev)} × ${fmt(revenue)}`, fmt(compFromRevenue)],
        ["Discounted cash flow", "12.4% WACC, 4.0% terminal growth", fmt(dcf)],
        ["Selected range", "Low / central / high", `${fmt(low)} / ${fmt(base)} / ${fmt(high)}`],
      ],
      align: ["l", "l", "r"],
    },
    findings,
  };
}

/* ------------------------------- PortfolioOS ----------------------------- */

export function portfolioImpact(ds: IndustryDataset, target?: { name: string; sector: string; equityValue: number; stakePct: number }): StepOutput {
  const values = ds.holdings.map((h) => h.qty * h.price);
  const portfolioValue = values.reduce((a, b) => a + b, 0);
  const weights = values.map((v) => v / portfolioValue);
  const topIdx = weights.indexOf(Math.max(...weights));
  const sectors = new Map<string, number>();
  ds.holdings.forEach((h, i) => sectors.set(h.sector, (sectors.get(h.sector) ?? 0) + weights[i]));
  const sectorRows = Array.from(sectors.entries()).sort((a, b) => b[1] - a[1]);
  const topSector = sectorRows[0];

  const quarterly = ds.quarters.map((_, q) => ds.holdings.reduce((acc, h, i) => acc + weights[i] * ds.returns[i][q], 0));
  const cum = compound(quarterly);
  const totalReturn = cum[cum.length - 1] - 100;
  const benchCum = compound(ds.benchmark);
  const benchTotal = benchCum[benchCum.length - 1] - 100;
  const vol = annualisedVol(quarterly, 4);
  const ratio = sharpe(quarterly, ds.risk.riskFree, 4);
  const maxDd = maxDrawdown(cum);

  const equityWeight = ds.holdings.reduce((a, h, i) => a + (h.cls === "Equity" ? weights[i] : 0), 0);
  const creditWeight = ds.holdings.reduce((a, h, i) => a + (h.cls === "Corporate bond" ? weights[i] : 0), 0);
  const equityShock = equityWeight * ds.risk.equityShock;
  const creditShock = creditWeight * ds.risk.creditBps * 0.04;
  const topEquitySector = sectorRows.filter(([s]) => ds.holdings.some((h) => h.sector === s && h.cls === "Equity"))[0] ?? topSector;
  const sectorShock = topEquitySector[1] * ds.risk.sectorShock;
  const combined = equityShock + creditShock;

  const targetWeight = target ? (target.equityValue * (target.stakePct / 100)) / portfolioValue : 0;
  const proformaSector = target ? (sectors.get(target.sector) ?? 0) + targetWeight : 0;

  const findings: StepOutput["findings"] = [
    {
      tone: weights[topIdx] > 0.15 ? "warn" : "pos",
      title: "Largest single position",
      body: `${ds.holdings[topIdx].name} is ${fmtPct(weights[topIdx] * 100)} of the INR ${fmt(portfolioValue / 1_000_000, 2)} bn portfolio${weights[topIdx] > 0.15 ? ", above the 15% single-position guideline in the configuration" : ", within the 15% single-position guideline"}.`,
    },
    {
      tone: topSector[1] > 0.32 ? "warn" : "pos",
      title: "Sector concentration",
      body: `${topSector[0]} is the largest sector exposure at ${fmtPct(topSector[1] * 100)} against a 32% guideline. ${sectorRows.slice(0, 3).map(([s, w]) => `${s} ${fmtPct(w * 100)}`).join(", ")}.`,
    },
    {
      tone: totalReturn >= benchTotal ? "pos" : "warn",
      title: "Performance and risk",
      body: `Over ${ds.quarters.length} quarters the portfolio returned ${fmtSignedPct(totalReturn)} against ${fmtSignedPct(benchTotal)} for the benchmark, with annualised volatility of ${fmtPct(vol)}, a Sharpe ratio of ${ratio.toFixed(2)} and a maximum drawdown of ${fmtPct(maxDd)}.`,
    },
    {
      tone: combined > 12 ? "high" : "warn",
      title: "Stress scenarios",
      body: `A ${fmtPct(ds.risk.equityShock)} equity shock costs ${fmtPct(equityShock)}; a ${ds.risk.creditBps} bp credit-spread shock costs ${fmtPct(creditShock)}; a ${fmtPct(ds.risk.sectorShock)} shock to ${topEquitySector[0]} costs ${fmtPct(sectorShock)}. Combined equity and credit stress: ${fmtPct(combined)}.`,
    },
  ];

  if (target && targetWeight > 0) {
    findings.push({
      tone: proformaSector > 0.32 ? "warn" : "info",
      title: "Hypothetical allocation to the target",
      body: `A ${fmtPct(target.stakePct, 0)} stake at the analysed equity value is INR ${fmt(target.equityValue * (target.stakePct / 100))} mn, equal to ${fmtPct(targetWeight * 100, 2)} of the portfolio at current market values. Pro-forma ${target.sector} exposure would be ${fmtPct(proformaSector * 100)}${proformaSector > 0.32 ? ", above the 32% guideline" : ", within the 32% guideline"}.`,
    });
  }

  return {
    status: "completed",
    headline: `Portfolio of INR ${fmt(portfolioValue / 1_000_000, 2)} bn returned ${fmtSignedPct(totalReturn)} against ${fmtSignedPct(benchTotal)}; combined stress impact ${fmtPct(combined)}.`,
    lines: [
      `${ds.holdings.length} positions; largest position ${ds.holdings[topIdx].name} at ${fmtPct(weights[topIdx] * 100)}.`,
      `Largest sector ${topSector[0]} at ${fmtPct(topSector[1] * 100)}.`,
      `Return ${fmtSignedPct(totalReturn)} versus benchmark ${fmtSignedPct(benchTotal)}, volatility ${fmtPct(vol)}, max drawdown ${fmtPct(maxDd)}.`,
      `Combined equity and credit stress impact: ${fmtPct(combined)}.`,
      target ? `Hypothetical ${fmtPct(target.stakePct, 0)} stake in ${target.name} equals ${fmtPct(targetWeight * 100, 2)} of the portfolio.` : "No new position was evaluated in this workflow.",
    ],
    metrics: [
      ["Portfolio value", `INR ${fmt(portfolioValue / 1_000_000, 2)} bn`],
      ["Since-inception return", fmtSignedPct(totalReturn)],
      ["Benchmark return", fmtSignedPct(benchTotal)],
      ["Annualised volatility", fmtPct(vol)],
      ["Maximum drawdown", fmtPct(maxDd)],
      ["Combined stress", fmtPct(combined)],
    ] as [string, string][],
    payload: [
      { field: "Portfolio value", value: `INR ${fmt(portfolioValue / 1_000_000, 2)} bn` },
      { field: "Largest sector", value: `${topSector[0]} ${fmtPct(topSector[1] * 100)}` },
      { field: "Annualised volatility", value: fmtPct(vol) },
      { field: "Combined stress impact", value: fmtPct(combined) },
      ...(target ? [{ field: "Hypothetical target weight", value: fmtPct(targetWeight * 100, 2) }] : []),
    ],
    table: {
      title: "Sector exposure and stress",
      columns: ["Sector", "Weight", "Equity shock", "Credit shock"],
      rows: sectorRows.map(([s, w]) => {
        const eq = ds.holdings.reduce((a, h, i) => a + (h.sector === s && h.cls === "Equity" ? weights[i] * ds.risk.equityShock : 0), 0);
        const cr = ds.holdings.reduce((a, h, i) => a + (h.sector === s && h.cls === "Corporate bond" ? weights[i] * ds.risk.creditBps * 0.04 : 0), 0);
        return [s, fmtPct(w * 100), fmtPct(eq), fmtPct(cr)];
      }),
      align: ["l", "r", "r", "r"],
      foot: "Stress impacts are percentage of portfolio value under the disclosed scenario assumptions.",
    },
    findings,
  };
}

/* ------------------------------- AuditTrail ------------------------------ */

export function governance(ds: IndustryDataset, ctx: Pick<EcoContext, "activity" | "upstream">): StepOutput {
  const registered = new Set(ds.systems.map((s) => s.id.toUpperCase()));
  const systemById = new Map(ds.systems.map((s) => [s.id.toUpperCase(), s]));
  const deniedByUser = new Map<string, number>();
  ds.events.forEach((e) => {
    if (/denied/i.test(e.outcome)) deniedByUser.set(e.user, (deniedByUser.get(e.user) ?? 0) + 1);
  });
  const flagged: { event: (typeof ds.events)[number]; rule: string; severity: "High" | "Medium" }[] = [];
  for (const e of ds.events) {
    const hour = Number(e.timestamp.slice(11, 13));
    if (e.records > ds.policy.bulkLimit) flagged.push({ event: e, rule: "Bulk extraction above policy threshold", severity: "High" });
    if (hour < ds.policy.startHour || hour > ds.policy.endHour) flagged.push({ event: e, rule: "Activity outside the permitted window", severity: "Medium" });
    if (e.dataClass === "Restricted" && e.approval === "none") flagged.push({ event: e, rule: "Restricted data without approval reference", severity: "High" });
    const system = systemById.get(e.system.toUpperCase());
    if (system?.risk === "High" && e.approval === "none" && /allowed/i.test(e.outcome)) flagged.push({ event: e, rule: "High-risk system without approval", severity: "High" });
    if (!registered.has(e.system.toUpperCase())) flagged.push({ event: e, rule: "Event from an unregistered system", severity: "High" });
    if ((deniedByUser.get(e.user) ?? 0) >= 2 && /denied/i.test(e.outcome)) flagged.push({ event: e, rule: "Repeated denied access attempts", severity: "Medium" });
  }
  const unique = new Map<string, (typeof flagged)[number]>();
  flagged.forEach((f) => unique.set(`${f.event.id}-${f.rule}`, f));
  const flags = Array.from(unique.values());
  const high = flags.filter((f) => f.severity === "High");
  const workflowRecords = ctx.activity.reduce((a, x) => a + x.records, 0);
  const upstreamFindings = Object.values(ctx.upstream).reduce((a, s) => a + s.findings.filter((f) => f.tone === "high").length, 0);

  const findings: StepOutput["findings"] = [
    {
      tone: high.length ? "high" : "pos",
      title: "Policy exceptions detected",
      body: `${flags.length} policy exceptions were detected across ${ds.events.length} logged requests, ${high.length} of them high severity. Rules applied: bulk extraction, permitted access window, restricted-data approval, high-risk approval, registry coverage and repeated denials.`,
    },
    {
      tone: "warn",
      title: "Registry coverage",
      body: `${ds.systems.length} systems are registered. ${flags.filter((f) => f.rule.includes("unregistered")).length} requests originated from an unregistered system and require ownership review.`,
    },
    {
      tone: "info",
      title: "Workflow activity captured",
      body: `${ctx.activity.length} integrated workflow steps recorded ${workflowRecords} structured data records in this session. ${upstreamFindings} high-severity findings from earlier products were carried into this governance summary for review.`,
    },
    {
      tone: "warn",
      title: "Human review required",
      body: "Policy outcomes are advisory. They are not a certification, audit opinion or regulatory approval, and no automated restriction is applied by this demonstration.",
    },
  ];

  return {
    status: high.length ? "warning" : "completed",
    headline: `${ds.systems.length} AI systems monitored, ${ds.events.length} requests evaluated, ${flags.length} policy exceptions (${high.length} high severity).`,
    lines: [
      `${ds.systems.length} registered systems; ${ds.events.length} activity records evaluated against 6 policy rules.`,
      `${flags.length} exceptions detected, of which ${high.length} are high severity.`,
      `${ctx.activity.length} workflow steps and ${workflowRecords} structured records were captured for this audit.`,
      `${upstreamFindings} high-severity findings from earlier products were carried into the governance summary.`,
    ],
    metrics: [
      ["Systems in scope", String(ds.systems.length)],
      ["Requests evaluated", String(ds.events.length)],
      ["Policy exceptions", String(flags.length)],
      ["High severity", String(high.length)],
      ["Workflow records", String(workflowRecords)],
    ] as [string, string][],
    payload: [
      { field: "Systems monitored", value: String(ds.systems.length) },
      { field: "Requests evaluated", value: String(ds.events.length) },
      { field: "Policy exceptions", value: `${flags.length} (${high.length} high)` },
      { field: "Workflow steps captured", value: String(ctx.activity.length) },
      { field: "Upstream high-severity findings", value: String(upstreamFindings) },
    ],
    table: {
      title: "Policy exceptions",
      columns: ["Request", "System", "Rule", "Severity"],
      rows: flags.slice(0, 12).map((f) => [f.event.id, f.event.system, f.rule, f.severity]),
      align: ["l", "l", "l", "r"],
      foot: flags.length > 12 ? `${flags.length - 12} further exceptions are listed in the consolidated report.` : undefined,
    },
    findings,
  };
}

/* -------------------------------- QuantPilot ----------------------------- */

export function quantResearch(ds: IndustryDataset): StepOutput {
  const closes = ds.prices.map((p) => p.close);
  const fast = sma(closes, ds.backtest.fast);
  const slow = sma(closes, ds.backtest.slow);
  const dailyReturns = closes.slice(1).map((c, i) => pctChange(closes[i], c));
  let position = 0;
  let trades = 0;
  let wins = 0;
  let entry = 0;
  const strategyReturns: number[] = [];
  const equity: number[] = [ds.backtest.capital];
  for (let i = 0; i < dailyReturns.length; i++) {
    const f = fast[i];
    const s = slow[i];
    const signal = f != null && s != null && f > s ? 1 : 0;
    let r = position * dailyReturns[i];
    if (signal !== position) {
      const cost = (ds.backtest.commission + ds.backtest.slippage) / 100;
      r -= cost * 100;
      if (position === 1) {
        trades += 1;
        if (closes[i] > entry) wins += 1;
      }
      if (signal === 1) entry = closes[i];
      position = signal;
    }
    strategyReturns.push(r);
    equity.push(equity[equity.length - 1] * (1 + r / 100));
  }
  const totalReturn = (equity[equity.length - 1] / equity[0] - 1) * 100;
  const benchReturn = (closes[closes.length - 1] / closes[0] - 1) * 100;
  const split = Math.floor(dailyReturns.length * 0.6);
  const inSample = (equity[split] / equity[0] - 1) * 100;
  const outSample = (equity[equity.length - 1] / equity[split] - 1) * 100;
  const vol = annualisedVol(strategyReturns, 252);
  const ratio = sharpe(strategyReturns, 6.8, 252);
  const dd = maxDrawdown(equity);
  const winRate = trades ? (wins / trades) * 100 : NaN;
  const benchDd = maxDrawdown(closes);

  const findings: StepOutput["findings"] = [
    {
      tone: totalReturn >= benchReturn ? "pos" : "warn",
      title: totalReturn >= benchReturn ? "Strategy outperformed the benchmark in simulation" : "Strategy underperformed the benchmark in simulation",
      body: `The ${ds.backtest.fast}/${ds.backtest.slow}-session crossover returned ${fmtSignedPct(totalReturn)} after costs against ${fmtSignedPct(benchReturn)} for buy-and-hold. This is a historical simulation on ${dailyReturns.length} sessions, not live or forward-looking performance.`,
    },
    {
      tone: outSample >= 0 ? "info" : "warn",
      title: "In-sample versus out-of-sample",
      body: `In-sample return was ${fmtSignedPct(inSample)} and out-of-sample ${fmtSignedPct(outSample)}. The split is chronological, but the parameter set was chosen with knowledge of the full series, so out-of-sample results are not a clean test.`,
    },
    {
      tone: "info",
      title: "Risk profile",
      body: `Annualised volatility ${fmtPct(vol)}, Sharpe ratio ${ratio.toFixed(2)}, maximum drawdown ${fmtPct(dd)} against ${fmtPct(benchDd)} for buy-and-hold, ${trades} completed round trips and a ${Number.isFinite(winRate) ? fmtPct(winRate) : "—"} win rate.`,
    },
    {
      tone: "info",
      title: "Transaction costs applied",
      body: `Commission of ${ds.backtest.commission}% and slippage of ${ds.backtest.slippage}% are charged on every position change, so the result is net of the disclosed costs rather than gross.`,
    },
  ];

  return {
    status: "completed",
    headline: `Crossover strategy returned ${fmtSignedPct(totalReturn)} after costs vs ${fmtSignedPct(benchReturn)} buy-and-hold over ${dailyReturns.length} sessions.`,
    lines: [
      `${ds.backtest.fast}/${ds.backtest.slow}-session moving-average rule on ${dailyReturns.length} daily observations.`,
      `Strategy ${fmtSignedPct(totalReturn)} net of costs; buy-and-hold ${fmtSignedPct(benchReturn)}.`,
      `Volatility ${fmtPct(vol)}, Sharpe ${ratio.toFixed(2)}, maximum drawdown ${fmtPct(dd)}.`,
      `${trades} round trips; in-sample ${fmtSignedPct(inSample)}, out-of-sample ${fmtSignedPct(outSample)}.`,
    ],
    metrics: [
      ["Strategy return", fmtSignedPct(totalReturn)],
      ["Buy-and-hold return", fmtSignedPct(benchReturn)],
      ["Annualised volatility", fmtPct(vol)],
      ["Sharpe ratio", ratio.toFixed(2)],
      ["Maximum drawdown", fmtPct(dd)],
      ["Round trips", String(trades)],
    ] as [string, string][],
    payload: [
      { field: "Strategy return (net)", value: fmtSignedPct(totalReturn) },
      { field: "Benchmark return", value: fmtSignedPct(benchReturn) },
      { field: "Annualised volatility", value: fmtPct(vol) },
      { field: "Maximum drawdown", value: fmtPct(dd) },
      { field: "Round trips", value: String(trades) },
      { field: "Out-of-sample return", value: fmtSignedPct(outSample) },
    ],
    table: {
      title: "Simulation summary",
      columns: ["Measure", "Strategy", "Buy-and-hold"],
      rows: [
        ["Cumulative return (net of costs)", fmtSignedPct(totalReturn), fmtSignedPct(benchReturn)],
        ["Maximum drawdown", fmtPct(dd), fmtPct(benchDd)],
        ["In-sample return", fmtSignedPct(inSample), "—"],
        ["Out-of-sample return", fmtSignedPct(outSample), "—"],
      ],
      align: ["l", "r", "r"],
      foot: "Historical simulation only. No live trading, order routing or market connection is involved.",
    },
    findings,
  };
}

/* --------------------- QuantPilot model monitoring (demo 6) --------------- */

export function modelMonitoring(ds: IndustryDataset): StepOutput {
  const perf = ds.modelPerf;
  const drifts = perf.map((p) => p.drift);
  const meanDrift = mean(drifts);
  const sdDrift = stdev(drifts);
  const breaches = perf.filter((p) => (p.drift - meanDrift) / (sdDrift || 1) > 1.5);
  const first = perf[0];
  const last = perf[perf.length - 1];
  const accuracyChange = last.accuracy - first.accuracy;
  const latencyChange = pctChange(first.latency, last.latency);
  const corr = correlation(perf.map((p) => p.drift), perf.map((p) => p.accuracy));

  const findings: StepOutput["findings"] = [
    {
      tone: accuracyChange < -3 ? "high" : accuracyChange < 0 ? "warn" : "pos",
      title: "Model accuracy trend",
      body: `Accuracy moved from ${first.accuracy.toFixed(1)}% in ${first.period} to ${last.accuracy.toFixed(1)}% in ${last.period} (${accuracyChange >= 0 ? "up" : "down"} ${Math.abs(accuracyChange).toFixed(1)} points). Latency changed ${fmtSignedPct(latencyChange)} over the same period.`,
    },
    {
      tone: breaches.length ? "high" : "info",
      title: "Drift observations above the review threshold",
      body: `${breaches.length === 1 ? "1 reporting period exceeds" : `${breaches.length} reporting periods exceed`} 1.5 standard deviations above the mean drift (mean ${meanDrift.toFixed(2)}, standard deviation ${sdDrift.toFixed(2)}). Periods: ${breaches.map((b) => b.period).join(", ") || "none"}.`,
    },
    {
      tone: "info",
      title: "Relationship between drift and accuracy",
      body: `The correlation between drift and accuracy across the supplied observations is ${corr.toFixed(2)}. This is a descriptive statistic on eight observations, not a validated causal model, and QuantPilot AI does not certify the model.`,
    },
    {
      tone: "warn",
      title: "Interpretation limits",
      body: "The observations were supplied in the sample dataset. No telemetry, production monitoring connection or independent validation is included in this demonstration.",
    },
  ];

  return {
    status: breaches.length >= 2 ? "warning" : "completed",
    headline: `Accuracy ${accuracyChange >= 0 ? "rose" : "fell"} ${Math.abs(accuracyChange).toFixed(1)} points across ${perf.length} periods; ${breaches.length === 1 ? "1 drift observation exceeds" : `${breaches.length} drift observations exceed`} the review threshold.`,
    lines: [
      `${perf.length} quarterly observations from ${first.period} to ${last.period}.`,
      `Accuracy ${first.accuracy.toFixed(1)}% → ${last.accuracy.toFixed(1)}%; latency +${fmtPct(latencyChange)}.`,
      `Drift mean ${meanDrift.toFixed(2)} sd, ${breaches.length} periods above the 1.5 sd review threshold.`,
      `Drift/accuracy correlation ${corr.toFixed(2)} across the supplied observations.`,
    ],
    metrics: [
      ["Latest accuracy", `${last.accuracy.toFixed(1)}%`],
      ["Accuracy change", `${fmtSignedPct(accuracyChange, 1)} pts`],
      ["Latest drift", `${last.drift.toFixed(2)} sd`],
      ["Review-threshold breaches", String(breaches.length)],
      ["Latency change", fmtSignedPct(latencyChange)],
    ] as [string, string][],
    payload: [
      { field: "Latest accuracy", value: `${last.accuracy.toFixed(1)}%` },
      { field: "Accuracy change", value: `${fmtSignedPct(accuracyChange, 1)} points` },
      { field: "Drift breaches", value: `${breaches.length} periods` },
      { field: "Latency change", value: fmtSignedPct(latencyChange) },
    ],
    table: {
      title: "Model performance observations",
      columns: ["Period", "Accuracy (%)", "Drift (sd)", "Latency (ms)"],
      rows: perf.map((p) => [p.period, p.accuracy.toFixed(1), p.drift.toFixed(2), String(p.latency)]),
      align: ["l", "r", "r", "r"],
      foot: "Supplied observations. QuantPilot AI does not certify the model and no production monitoring feed is connected.",
    },
    findings,
  };
}

/* -------------------------- governance documentation -------------------- */

export function governanceDocs(ds: IndustryDataset): StepOutput {
  const rows = GOVERNANCE_REQUIREMENTS.map((r) => ({ requirement: r.requirement, status: r.status }));
  const met = rows.filter((r) => r.status === "Met");
  const partial = rows.filter((r) => r.status === "Partially met");
  const unmet = rows.filter((r) => r.status === "Not met");
  const coverage = (met.length / rows.length) * 100;
  const missing = ds.vdr.filter((r) => r.status !== "Available");

  const findings: StepOutput["findings"] = [
    {
      tone: "high",
      title: "Third-party risk obligations are undocumented",
      body: "The documentation pack records no evidence for third-party model diligence or contractual audit rights, which is the only requirement assessed as not met.",
    },
    {
      tone: "warn",
      title: "Partial documentation across four requirements",
      body: `${partial.length} requirements are partially met: ${partial.map((r) => r.requirement).join(", ")}. ${unmet.length} requirement is unmet and ${met.length} are met.`,
    },
    {
      tone: "warn",
      title: "Data room gaps",
      body: `${missing.length} documents in the governance pack are missing or incomplete: ${missing.map((r) => r.document).join("; ")}.`,
    },
    {
      tone: "info",
      title: "Scope of this assessment",
      body: "This is a document-completeness and consistency analysis against internally defined obligations. It is not a legal, regulatory or audit conclusion.",
    },
  ];

  return {
    status: "warning",
    headline: `${met.length}/${rows.length} governance requirements fully evidenced; ${unmet.length} unmet and ${partial.length} partially met.`,
    lines: [
      `${rows.length} internally defined governance requirements assessed across ${ds.systems.length} AI systems.`,
      `${met.length} met, ${partial.length} partially met and ${unmet.length} not met.`,
      `${missing.length} documents in the governance pack are missing or incomplete.`,
      "Documentation completeness is ${fmtPct(coverage)}; this is not a legal or regulatory assessment.",
    ],
    metrics: [
      ["Requirements assessed", String(rows.length)],
      ["Fully evidenced", String(met.length)],
      ["Partially met", String(partial.length)],
      ["Not met", String(unmet.length)],
      ["Documents missing", String(missing.length)],
    ] as [string, string][],
    payload: [
      { field: "Requirements assessed", value: String(rows.length) },
      { field: "Requirements fully met", value: String(met.length) },
      { field: "Requirements partially met", value: String(partial.length) },
      { field: "Requirements not met", value: String(unmet.length) },
      { field: "Documentation gaps", value: String(missing.length) },
    ],
    table: {
      title: "Governance documentation status",
      columns: ["Requirement", "Evidence status"],
      rows: rows.map((r) => [r.requirement, r.status]),
      align: ["l", "r"],
    },
    findings,
  };
}

/* ------------------------------- helpers -------------------------------- */

export const stepTableNumeric = (rows: (string | number)[][]) => round(rows.length, 0);

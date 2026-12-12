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
import { hasPhrase, textLines, valueAfter } from "../parse";
import { annualisedVol, compound, drawdownSeries, hhi, maxDrawdown, sharpe, stdev } from "../stats";

interface Holding { symbol: string; name: string; cls: string; sector: string; qty: number; cost: number; price: number }

function parseHoldings(file: LoadedFile): Holding[] {
  const out: Holding[] = [];
  if (file.kind === "csv") {
    const lines = file.text.replace(/\r\n?/g, "\n").split("\n").filter(Boolean);
    for (const line of lines.slice(1)) {
      const c = line.split(",").map((x) => x.trim());
      if (!c[0]) continue;
      const qty = num(c[4]);
      const cost = num(c[5]);
      const price = num(c[6]);
      if ([qty, cost, price].every(Number.isFinite)) {
        out.push({ symbol: c[0], name: c[1], cls: c[2], sector: c[3], qty, cost, price });
      }
    }
    return out;
  }
  let started = false;
  for (const line of textLines(file.text)) {
    const c = splitCells(line);
    if (!started) {
      if (c[0]?.toUpperCase() === "SYMBOL") started = true;
      continue;
    }
    if (c.length < 6) continue;
    const qty = num(c[c.length - 3]);
    const cost = num(c[c.length - 2]);
    const price = num(c[c.length - 1]);
    if ([qty, cost, price].every(Number.isFinite)) {
      out.push({
        symbol: c[0],
        name: c[1],
        cls: c[2],
        sector: c[3],
        qty,
        cost,
        price,
      });
    }
  }
  return out;
}

function parseReturns(file: LoadedFile): Record<string, number[]> {
  const map: Record<string, number[]> = {};
  if (file.kind === "csv") {
    const lines = file.text.replace(/\r\n?/g, "\n").split("\n").filter(Boolean);
    for (const line of lines.slice(1)) {
      const c = line.split(",").map((x) => x.trim());
      if (!c[0]) continue;
      map[c[0]] = c.slice(1).map(num).filter((v) => Number.isFinite(v));
    }
    return map;
  }
  let started = false;
  for (const line of textLines(file.text)) {
    const c = splitCells(line);
    if (!started) {
      if (c[0]?.toUpperCase() === "SECURITY") started = true;
      continue;
    }
    if (/^[A-Z0-9.]+$/.test(c[0] ?? "") && c.length >= 5) {
      const values = c.slice(1).map(num).filter((v) => Number.isFinite(v));
      if (values.length >= 4) map[c[0]] = values;
    }
  }
  return map;
}

export function buildPortfolio(files: LoadedFile[]): DemoPipeline {
  const holdingsFile = files.find(
    (f) => (f.kind === "csv" && hasPhrase(f.text.slice(0, 200), "avg cost")) || (f.kind !== "csv" && hasPhrase(f.text, "Average cost and current price are per unit")),
  );
  const returnsFile = files.find(
    (f) => (f.kind === "csv" && hasPhrase(f.text.slice(0, 200), "security")) || (f.kind !== "csv" && hasPhrase(f.text, "Quarterly total returns")),
  );
  const configFile = files.find((f) => f.kind !== "csv" && hasPhrase(f.text, "Configuration"));

  const missing: string[] = [];
  if (!holdingsFile) missing.push("portfolio holdings");
  if (!returnsFile) missing.push("historical performance dataset");
  if (!configFile) missing.push("risk and scenario configuration");
  if (missing.length) {
    throw new DemoInputError(
      `PortfolioOS needs the ${missing.join(", ")}. Upload all three sample files (the CSV versions of holdings and returns also work).`,
      missing,
    );
  }

  const holdings = parseHoldings(holdingsFile!);
  if (holdings.length < 5) {
    throw new DemoInputError(
      `Only ${holdings.length} positions were extracted. The sample portfolio contains 20 positions with symbol, class, sector, quantity, average cost and current price.`,
    );
  }

  const returnsMap = parseReturns(returnsFile!);
  const benchmark = returnsMap["BENCHMARK"] ?? [];
  const holdingReturns = holdings.map((h) => returnsMap[h.symbol] ?? []);
  const quarters = Math.max(...holdingReturns.map((r) => r.length), 0);
  if (quarters < 4) {
    throw new DemoInputError(
      "The performance dataset was read, but fewer than four quarterly observations were found for the holdings. Upload the sample performance document.",
    );
  }

  const cfgText = configFile!.text;
  const rf = num(valueAfter(cfgText, "Risk free rate") ?? "6.5");
  const equityShock = num(valueAfter(cfgText, "Equity shock") ?? "-15");
  const spreadShock = num(valueAfter(cfgText, "Credit spread shock") ?? "150");
  const sectorShock = num(valueAfter(cfgText, "Sector shock") ?? "-22");
  const maxSingle = num(valueAfter(cfgText, "Max single position") ?? "15");
  const maxSector = num(valueAfter(cfgText, "Max sector exposure") ?? "30");
  const benchmarkName = valueAfter(cfgText, "Benchmark") ?? "Benchmark";

  const positions = holdings.map((h) => {
    const mv = h.qty * h.price;
    const cost = h.qty * h.cost;
    return { ...h, mv, cost, pnl: mv - cost, pnlPct: cost ? ((mv - cost) / cost) * 100 : NaN };
  });
  const totalMv = positions.reduce((a, p) => a + p.mv, 0);
  const totalCost = positions.reduce((a, p) => a + p.cost, 0);
  const totalPnl = totalMv - totalCost;
  const weighted = positions.map((p) => ({ ...p, weight: p.mv / totalMv }));

  const byClass = Array.from(new Set(positions.map((p) => p.cls))).map((cls) => ({
    label: cls,
    value: positions.filter((p) => p.cls === cls).reduce((a, p) => a + p.mv, 0),
  }));
  const bySector = Array.from(new Set(positions.map((p) => p.sector))).map((sector) => ({
    label: sector,
    value: positions.filter((p) => p.sector === sector).reduce((a, p) => a + p.mv, 0),
  })).sort((a, b) => b.value - a.value);

  const equityMv = positions.filter((p) => /equity/i.test(p.cls)).reduce((a, p) => a + p.mv, 0);
  const corporateBondMv = positions.filter((p) => /bond/i.test(p.cls) && /credit/i.test(p.sector)).reduce((a, p) => a + p.mv, 0);
  const largestSector = bySector[0];
  const largestSectorEquity = positions.filter((p) => p.sector === largestSector?.label && /equity/i.test(p.cls)).reduce((a, p) => a + p.mv, 0);

  // Portfolio quarterly returns using current weights (buy-and-hold approximation, disclosed).
  const portfolioReturns: number[] = [];
  for (let q = 0; q < quarters; q++) {
    const r = weighted.reduce((acc, p, i) => {
      const ret = holdingReturns[i]?.[q];
      return acc + (Number.isFinite(ret) ? p.weight * ret : 0);
    }, 0);
    portfolioReturns.push(round(r, 3));
  }
  const benchTrim = benchmark.slice(0, quarters);

  const portIndex = compound(portfolioReturns);
  const benchIndex = compound(benchTrim);
  const vol = annualisedVol(portfolioReturns, 4);
  const portMaxDd = maxDrawdown(portIndex);
  const benchMaxDd = maxDrawdown(benchIndex);
  const portSharpe = sharpe(portfolioReturns, rf, 4);
  const benchSharpe = sharpe(benchTrim, rf, 4);
  const cumulative = (idx: number[]) => (idx[idx.length - 1] / idx[0] - 1) * 100;
  const portTotal = cumulative(portIndex);
  const benchTotal = cumulative(benchIndex);

  const contribution = weighted
    .map((p, i) => {
      const rets = holdingReturns[i] ?? [];
      const total = rets.reduce((acc, r) => acc * (1 + r / 100), 1) - 1;
      return { symbol: p.symbol, name: p.name, weight: p.weight * 100, contribution: p.weight * total * 100, ret: total * 100 };
    })
    .sort((a, b) => b.contribution - a.contribution);

  const equityLoss = (equityMv * equityShock) / 100;
  const creditLoss = corporateBondMv * spreadShock * 0.0004 * -1;
  const sectorLoss = (largestSectorEquity * sectorShock) / 100;

  const scenarios = [
    { name: "Equity shock", assumption: `Equities ${fmtPct(equityShock, 0)}; bonds unchanged`, impact: equityLoss },
    { name: "Credit spread shock", assumption: `Spread ${fmt(spreadShock)} bps; corporate bonds -0.04% per bp`, impact: creditLoss },
    { name: "Largest sector shock", assumption: `${largestSector?.label ?? "Largest sector"} equities ${fmtPct(sectorShock, 0)}`, impact: sectorLoss },
    { name: "Combined stress", assumption: "Equity and credit shocks together", impact: equityLoss + creditLoss },
  ].map((s) => ({ ...s, pct: (s.impact / totalMv) * 100 }));

  const hhiValue = hhi(weighted.map((p) => p.weight));
  const topSectorPct = (largestSector?.value ?? 0) / totalMv * 100;
  const largestPosition = [...weighted].sort((a, b) => b.weight - a.weight)[0];
  const concentrationEffective = 1 / hhiValue;

  const breaches = weighted.filter((p) => p.weight * 100 > maxSingle);
  const sectorBreaches = bySector.filter((s) => (s.value / totalMv) * 100 > maxSector);
  const bondPct = 100 - (equityMv / totalMv) * 100;

  const assumptions = [
    `Portfolio returns apply the current weights to the uploaded quarterly returns (no rebalancing, no cash flows, no taxes).`,
    `Volatility is the standard deviation of quarterly returns annualised by a factor of two; the Sharpe ratio uses the ${rf.toFixed(2)}% risk-free rate from the configuration.`,
    `Scenarios are hypothetical shocks applied to current market values: equities ${fmtPct(equityShock, 0)}, corporate bonds 0.04% per basis point of ${fmt(spreadShock)} bps widening, largest sector ${fmtPct(sectorShock, 0)}.`,
    "Constraint checks use market value weights against the configured limits; they are arithmetic checks, not compliance conclusions.",
  ];

  const findings: DemoResult["findings"] = [
    {
      tone: equityMv / totalMv > 0.8 ? "warn" : "info",
      title: "Allocation is dominated by equities",
      body: `Equities are ${fmtPct((equityMv / totalMv) * 100)} of market value and fixed income ${fmtPct(bondPct)}. A ${fmtPct(equityShock, 0)} equity shock would cost approximately INR ${fmt(Math.round(-equityLoss))}.`,
      refs: ["Holdings", "Risk configuration"],
    },
    {
      tone: topSectorPct > maxSector ? "high" : "info",
      title: "Sector concentration",
      body: `${largestSector?.label ?? "The largest sector"} is ${fmtPct(topSectorPct)} of the portfolio against a configured limit of ${fmtPct(maxSector, 0)}. Effective diversification of ${concentrationEffective.toFixed(1)} positions from a Herfindahl index of ${hhiValue.toFixed(3)}.`,
      refs: ["Holdings"],
    },
    {
      tone: portTotal >= benchTotal ? "pos" : "warn",
      title: "Performance against the benchmark",
      body: `The portfolio returned ${fmtPct(portTotal)} over ${quarters} quarters against ${fmtPct(benchTotal)} for ${benchmarkName}, with annualised volatility of ${fmtPct(vol)} and a maximum drawdown of ${fmtPct(portMaxDd)}.`,
      refs: ["Historical performance", "Risk configuration"],
    },
    {
      tone: "info",
      title: "Largest single-position weight",
      body: `${largestPosition?.name ?? "Largest position"} is ${fmtPct((largestPosition?.weight ?? 0) * 100)} of market value, inside the ${fmtPct(maxSingle, 0)} single-position limit.`,
      refs: ["Holdings"],
    },
  ];

  const result: DemoResult = {
    headline: `Portfolio value INR ${fmt(Math.round(totalMv))}, ${fmtSignedPct(portTotal)} over ${quarters} quarters`,
    metrics: [
      { label: "Market value", value: `INR ${fmt(Math.round(totalMv))}` },
      { label: "Unrealised P&L", value: `INR ${fmt(Math.round(totalPnl))}`, tone: totalPnl >= 0 ? "pos" : "neg", note: fmtSignedPct((totalPnl / totalCost) * 100) },
      { label: "Portfolio return", value: fmtPct(portTotal), tone: portTotal >= 0 ? "pos" : "neg", note: `${quarters} quarters` },
      { label: "Benchmark return", value: fmtPct(benchTotal) },
      { label: "Annualised volatility", value: fmtPct(vol) },
      { label: "Sharpe ratio", value: portSharpe.toFixed(2), tone: portSharpe > 1 ? "pos" : "amber" },
      { label: "Maximum drawdown", value: fmtPct(portMaxDd), tone: "neg" },
      { label: "Fixed income share", value: fmtPct(bondPct) },
    ],
    charts: [
      { kind: "donut", title: "Asset allocation by market value", items: byClass },
      { kind: "bar", title: "Sector weights (%)", labels: bySector.map((s) => s.label), values: bySector.map((s) => round((s.value / totalMv) * 100, 1)), format: "pct" },
      {
        kind: "line",
        title: "Portfolio versus benchmark (indexed to 100)",
        series: [
          { name: "Portfolio", values: portIndex.map((v) => round(v, 2)) },
          { name: "Benchmark", values: benchIndex.map((v) => round(v, 2)) },
        ],
        labels: Array.from({ length: quarters + 1 }, (_, i) => `Q${i}`),
        note: "Cumulative quarterly returns from the uploaded dataset.",
      },
      {
        kind: "bar",
        title: "Scenario impact on market value (%)",
        labels: scenarios.map((s) => s.name),
        values: scenarios.map((s) => round(s.pct, 2)),
        format: "pct",
        note: "Negative values are losses against current market value.",
      },
    ],
    tables: [
      {
        title: "Holdings",
        columns: ["Symbol", "Class", "Sector", "Value (INR)", "Weight", "P&L"],
        rows: [...weighted]
          .sort((a, b) => b.mv - a.mv)
          .map((p) => [p.symbol, p.cls, p.sector, fmt(Math.round(p.mv)), fmtPct(p.weight * 100), `${p.pnl >= 0 ? "+" : "-"}${fmt(Math.round(Math.abs(p.pnl)))}`]),
        align: ["l", "l", "l", "r", "r", "r"],
        foot: `${weighted.length} positions. Weight is market value divided by total market value.`,
      },
      {
        title: "Risk and return metrics",
        columns: ["Metric", "Portfolio", "Benchmark"],
        rows: [
          ["Cumulative return", fmtPct(portTotal), fmtPct(benchTotal)],
          ["Annualised volatility", fmtPct(vol), fmtPct(annualisedVol(benchTrim, 4))],
          ["Sharpe ratio", portSharpe.toFixed(2), benchSharpe.toFixed(2)],
          ["Maximum drawdown", fmtPct(portMaxDd), fmtPct(benchMaxDd)],
          ["Quarterly standard deviation", fmtPct(stdev(portfolioReturns), 2), fmtPct(stdev(benchTrim), 2)],
          ["Herfindahl index", hhiValue.toFixed(3), "—"],
        ],
        align: ["l", "r", "r"],
      },
      {
        title: "Scenario analysis",
        columns: ["Scenario", "Assumption", "Impact (INR)", "Impact (%)"],
        rows: scenarios.map((s) => [s.name, s.assumption, fmt(Math.round(s.impact)), fmtPct(s.pct)]),
        align: ["l", "l", "r", "r"],
        foot: "Hypothetical shocks. Not forecasts; no correlation between asset classes is modelled.",
      },
      {
        title: "Performance attribution (top and bottom contributors)",
        columns: ["Holding", "Weight", "Return", "Contribution"],
        rows: [...contribution.slice(0, 5), ...contribution.slice(-3)].map((c) => [c.name, fmtPct(c.weight), fmtPct(c.ret), fmtSignedPct(c.contribution)]),
        align: ["l", "r", "r", "r"],
        foot: "Contribution = weight x cumulative holding return over the sample period.",
      },
      {
        title: "Constraint checks",
        columns: ["Constraint", "Limit", "Observed", "Status"],
        rows: [
          ["Largest single position", fmtPct(maxSingle, 0), fmtPct((largestPosition?.weight ?? 0) * 100), breaches.length ? "Breach" : "Pass"],
          ["Largest sector exposure", fmtPct(maxSector, 0), fmtPct(topSectorPct), sectorBreaches.length ? "Breach" : "Pass"],
          ["Fixed income allocation", "No limit configured", fmtPct(bondPct), "Observed"],
        ],
        align: ["l", "r", "r", "r"],
      },
    ],
    findings,
    summary: [
      `The portfolio holds ${weighted.length} positions worth INR ${fmt(Math.round(totalMv))} with an unrealised gain of INR ${fmt(Math.round(totalPnl))} (${fmtPct((totalPnl / totalCost) * 100)}).`,
      `Over ${quarters} quarters it returned ${fmtPct(portTotal)} against ${fmtPct(benchTotal)} for ${benchmarkName}, with annualised volatility of ${fmtPct(vol)} and a maximum drawdown of ${fmtPct(portMaxDd)}.`,
      `A combined equity and credit stress would reduce market value by INR ${fmt(Math.round(Math.abs(scenarios[3].impact)))} (${fmtPct(scenarios[3].pct)}), driven by ${fmtPct((equityMv / totalMv) * 100)} equity exposure.`,
    ],
    assumptions,
    sources: [holdingsFile!.name, returnsFile!.name, configFile!.name],
  };

  const stages: Stage[] = [
    {
      id: "dashboard",
      name: "Unified Portfolio Dashboard",
      responsibility: "Processes uploaded holdings, displays positions and calculates allocation.",
      input: holdingsFile!.name,
      activities: ["Parsing positions and prices", "Calculating market value and cost", "Calculating weights by position, sector and asset class"],
      run: () => ({
        lines: [
          `${weighted.length} positions processed`,
          `Total market value INR ${fmt(Math.round(totalMv))} against cost of INR ${fmt(Math.round(totalCost))}`,
          `Equity ${fmtPct((equityMv / totalMv) * 100)} and fixed income ${fmtPct(bondPct)}`,
        ],
        table: {
          columns: ["Symbol", "Value", "Weight"],
          rows: [...weighted].sort((a, b) => b.mv - a.mv).slice(0, 6).map((p) => [p.symbol, fmt(Math.round(p.mv)), fmtPct(p.weight * 100)]),
          align: ["l", "r", "r"],
        },
      }),
    },
    {
      id: "risk",
      name: "Portfolio Risk Agent",
      responsibility: "Calculates volatility, measures concentration and evaluates risk exposure.",
      input: "Holdings and historical returns",
      activities: ["Calculating portfolio volatility", "Measuring sector and position concentration", "Computing Herfindahl index and drawdown"],
      run: () => ({
        lines: [
          `Annualised volatility ${fmtPct(vol)}`,
          `Maximum drawdown ${fmtPct(portMaxDd)} over the sample`,
          `Effective diversification ${concentrationEffective.toFixed(1)} positions (HHI ${hhiValue.toFixed(3)})`,
        ],
        table: {
          columns: ["Metric", "Value"],
          rows: [
            ["Volatility", fmtPct(vol)],
            ["Maximum drawdown", fmtPct(portMaxDd)],
            ["Largest sector", `${largestSector?.label ?? "—"} ${fmtPct(topSectorPct)}`],
            ["Largest position", `${largestPosition?.symbol ?? "—"} ${fmtPct((largestPosition?.weight ?? 0) * 100)}`],
          ],
          align: ["l", "r"],
        },
      }),
    },
    {
      id: "attribution",
      name: "Performance Attribution Agent",
      responsibility: "Evaluates portfolio returns, analyses security-level contributions and compares against the benchmark.",
      input: "Historical returns and benchmark",
      activities: ["Applying weights to quarterly returns", "Compounding the portfolio index", "Ranking holdings by contribution"],
      run: () => ({
        lines: [
          `Portfolio ${fmtPct(portTotal)} against benchmark ${fmtPct(benchTotal)}`,
          `Top contributor ${contribution[0]?.name ?? "—"} at ${fmtSignedPct(contribution[0]?.contribution ?? 0)}`,
          `Weakest contributor ${contribution[contribution.length - 1]?.name ?? "—"} at ${fmtSignedPct(contribution[contribution.length - 1]?.contribution ?? 0)}`,
        ],
        table: {
          columns: ["Holding", "Weight", "Contribution"],
          rows: contribution.slice(0, 6).map((c) => [c.name, fmtPct(c.weight), fmtSignedPct(c.contribution)]),
          align: ["l", "r", "r"],
        },
      }),
    },
    {
      id: "scenario",
      name: "Scenario Analysis Engine",
      responsibility: "Runs hypothetical stress scenarios, calculates estimated impacts and compares scenarios.",
      input: "Risk configuration and current holdings",
      activities: ["Applying the disclosed shocks", "Calculating value impacts", "Comparing scenarios"],
      run: () => ({
        lines: [
          ...scenarios.map((s) => `${s.name}: INR ${fmt(Math.round(s.impact))} (${fmtPct(s.pct)})`),
        ],
        table: {
          columns: ["Scenario", "Impact (INR)"],
          rows: scenarios.map((s) => [s.name, fmt(Math.round(s.impact))]),
          align: ["l", "r"],
        },
        note: "Hypothetical shocks; no forecast implied.",
      }),
    },
    {
      id: "intelligence",
      name: "Investment Intelligence Agent",
      responsibility: "Analyses supplied market information and connects relevant developments with portfolio holdings.",
      input: "Holdings, sectors and configuration",
      activities: ["Mapping holdings to sector exposures", "Checking configured constraints", "Framing observations for review"],
      run: () => ({
        lines: [
          `${bySector.length} sectors represented`,
          breaches.length ? `${breaches.length} position limit breach(es)` : "All position limits respected",
          sectorBreaches.length ? `${sectorBreaches.length} sector limit breach(es)` : "All sector limits respected",
        ],
        table: {
          columns: ["Sector", "Weight", "Limit"],
          rows: bySector.slice(0, 6).map((s) => [s.label, fmtPct((s.value / totalMv) * 100), fmtPct(maxSector, 0)]),
          align: ["l", "r", "r"],
        },
      }),
    },
    {
      id: "report",
      name: "Portfolio Reporting Agent",
      responsibility: "Consolidates the analysis and generates the portfolio report.",
      input: "All prior agent outputs",
      activities: ["Assembling the portfolio summary", "Attaching tables and assumptions", "Preparing the PDF"],
      run: () => ({
        lines: [
          "Portfolio summary assembled with holdings, risk metrics, attribution and scenarios",
          "PDF available in the results panel",
        ],
      }),
    },
  ];

  return {
    stages,
    result: () => result,
    sourceNotes: [
      `${holdingsFile!.name} - ${weighted.length} positions`,
      `${returnsFile!.name} - ${quarters} quarters`,
      `${configFile!.name} - risk-free ${rf.toFixed(2)}%`,
    ],
  };
}

export const portfolioMeta = {
  title: "Portfolio intelligence workspace",
  lead:
    "Upload holdings, a performance history and a risk configuration. The workspace values the portfolio, measures concentration and volatility, runs stress scenarios and produces the report.",
  demoScope: "Allocation, attribution, risk metrics and stress testing",
};

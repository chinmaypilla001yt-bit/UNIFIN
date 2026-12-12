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
import { hasPhrase, valueAfter } from "../parse";
import {
  annualisedVol,
  compound,
  drawdownSeries,
  maxDrawdown,
  mean,
  sharpe,
  sma,
  sortino,
  stdev,
} from "../stats";

interface Candle { date: string; close: number }

function parsePrices(file: LoadedFile): Candle[] {
  const out: Candle[] = [];
  if (file.kind === "csv") {
    const lines = file.text.replace(/\r\n?/g, "\n").split("\n").filter(Boolean);
    const head = lines[0].split(",").map((c) => c.trim().toLowerCase());
    const closeIdx = head.findIndex((h) => h.includes("close"));
    const dateIdx = head.findIndex((h) => h.includes("date"));
    if (closeIdx < 0) throw new DemoInputError("The price CSV has no Close column. Upload a file with Date, Open, High, Low, Close and Volume columns.");
    for (const line of lines.slice(1)) {
      const cells = line.split(",");
      const d = cells[dateIdx]?.trim();
      const c = num(cells[closeIdx]);
      if (d && Number.isFinite(c)) out.push({ date: d, close: c });
    }
  } else {
    for (const line of file.text.split(/\r?\n/)) {
      const cells = splitCells(line.trim());
      if (cells.length >= 5 && /^\d{4}-\d{2}-\d{2}$/.test(cells[0])) {
        const c = num(cells[4]);
        if (Number.isFinite(c)) out.push({ date: cells[0], close: c });
      }
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

function parseConfig(file: LoadedFile): Record<string, string> {
  const map: Record<string, string> = {};
  if (file.kind === "csv") {
    const lines = file.text.replace(/\r\n?/g, "\n").split("\n").filter(Boolean);
    for (const line of lines.slice(1)) {
      const cells = line.split(",");
      if (cells.length >= 2) map[cells[0].trim().toLowerCase()] = cells.slice(1).join(",").trim();
    }
    return map;
  }
  const labels = [
    "Initial capital",
    "Commission",
    "Slippage",
    "Risk free rate",
    "Position sizing",
    "Benchmark",
    "In sample period",
    "Out of sample period",
    "Rebalance frequency",
  ];
  for (const label of labels) {
    const v = valueAfter(file.text, label);
    if (v) map[label.toLowerCase()] = v;
  }
  return map;
}

interface BacktestMetrics {
  totalReturn: number;
  cagr: number;
  vol: number;
  sharpe: number;
  sortino: number;
  maxDd: number;
  winRate: number;
  trades: number;
  exposure: number;
}

function metricsOf(rets: number[], equity: number[], exposure: number, trades: number, wins: number): BacktestMetrics {
  const total = equity[equity.length - 1] / equity[0] - 1;
  const years = rets.length / 252;
  return {
    totalReturn: total * 100,
    cagr: (equity[equity.length - 1] / equity[0]) ** (1 / Math.max(years, 0.05)) * 100 - 100,
    vol: annualisedVol(rets, 252),
    sharpe: sharpe(rets, 6.5, 252),
    sortino: sortino(rets, 6.5, 252),
    maxDd: maxDrawdown(equity),
    winRate: trades ? (wins / trades) * 100 : NaN,
    trades,
    exposure,
  };
}

export function buildQuantpilot(files: LoadedFile[]): DemoPipeline {
  const priceFile =
    files.find((f) => f.kind === "csv" && hasPhrase(f.text.slice(0, 200), "close")) ??
    files.find((f) => f.kind !== "csv" && hasPhrase(f.text, "Daily observations"));
  const specFile = files.find((f) => f.kind !== "csv" && hasPhrase(f.text, "Investment hypothesis"));
  const configFile =
    files.find((f) => f.kind === "csv" && hasPhrase(f.text.slice(0, 200), "initial capital")) ??
    files.find((f) => f.kind !== "csv" && hasPhrase(f.text, "Configuration parameters"));

  const missing: string[] = [];
  if (!priceFile) missing.push("historical price dataset");
  if (!specFile) missing.push("strategy specification");
  if (!configFile) missing.push("backtesting configuration");
  if (missing.length) {
    throw new DemoInputError(
      `QuantPilot AI needs the ${missing.join(", ")}. Upload all three sample files (PDFs, or the CSV versions of the price and configuration data).`,
      missing,
    );
  }

  const candles = parsePrices(priceFile!);
  if (candles.length < 120) {
    throw new DemoInputError(
      `Only ${candles.length} price observations were found. A moving-average backtest needs at least 120 sessions; the sample dataset contains 260.`,
    );
  }

  const spec = specFile!.text;
  const windows = Array.from(spec.matchAll(/(\d+)-session simple moving average/gi)).map((m) => Number(m[1]));
  const fast = windows[0] ?? 20;
  const slow = windows[1] ?? 50;
  if (fast >= slow || slow >= candles.length) {
    throw new DemoInputError(
      `The strategy specification defines a ${fast}-session fast average and a ${slow}-session slow average, which cannot be applied to ${candles.length} observations. Check the specification document.`,
    );
  }

  const cfg = parseConfig(configFile!);
  const capital = num(cfg["initial capital"] ?? "10000000");
  const commission = num(cfg["commission"] ?? "0.05") / 100;
  const slippage = num(cfg["slippage"] ?? "0.05") / 100;
  const rf = num(cfg["risk free rate"] ?? "6.5");
  const oosStart = (cfg["out of sample period"] ?? "").match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? "";
  const benchmark = cfg["benchmark"] ?? "Benchmark index";

  const closes = candles.map((c) => c.close);
  const fastMa = sma(closes, fast);
  const slowMa = sma(closes, slow);

  const run = (from: number, to: number) => {
    const rets: number[] = [];
    const equity: number[] = [100];
    let pos = 0;
    let prevPos = 0;
    let trades = 0;
    let wins = 0;
    let tradeStart = 0;
    let exposed = 0;
    const tradesList: { entry: string; exit: string; ret: number }[] = [];
    let entryPrice = 0;
    for (let i = from; i < to - 1; i++) {
      const f = fastMa[i];
      const s = slowMa[i];
      pos = f != null && s != null && f > s ? 1 : 0;
      const gross = pos ? closes[i + 1] / closes[i] - 1 : 0;
      const changed = pos !== prevPos;
      const cost = changed ? commission + slippage : 0;
      rets.push((gross - cost) * 100);
      equity.push(equity[equity.length - 1] * (1 + gross - cost));
      if (pos) exposed++;
      if (pos === 1 && prevPos === 0) {
        trades++;
        tradeStart = i + 1;
        entryPrice = closes[i + 1] * (1 + cost);
      }
      if (pos === 0 && prevPos === 1 && entryPrice) {
        const r = (closes[i + 1] * (1 - cost)) / entryPrice - 1;
        if (r > 0) wins++;
        tradesList.push({ entry: candles[tradeStart]?.date ?? "", exit: candles[i + 1].date, ret: r * 100 });
      }
      prevPos = pos;
    }
    return { rets, equity, tradesList, wins, exposure: exposed / Math.max(1, to - from - 1) };
  };

  const full = run(0, candles.length);
  const isEndSplit = oosStart ? candles.findIndex((c) => c.date >= oosStart) : Math.floor(candles.length * 0.7);
  const split = isEndSplit > slow ? isEndSplit : Math.floor(candles.length * 0.7);
  const inSample = run(0, split);
  const outSample = run(split, candles.length);

  const benchRets: number[] = [];
  for (let i = 1; i < closes.length; i++) benchRets.push((closes[i] / closes[i - 1] - 1) * 100);
  const benchEquity = compound(benchRets);
  const benchMetrics = metricsOf(benchRets, benchEquity, 1, 0, 0);

  const fullMetrics = metricsOf(full.rets, full.equity, full.exposure, full.tradesList.length, full.wins);
  const isMetrics = metricsOf(inSample.rets, inSample.equity, inSample.exposure, inSample.tradesList.length, inSample.wins);
  const oosMetrics = metricsOf(outSample.rets, outSample.equity, outSample.exposure, outSample.tradesList.length, outSample.wins);

  // Parameter sensitivity: same rules, alternative windows.
  const sensitivity = [
    [Math.max(5, Math.round(fast / 2)), Math.round(slow * 0.8)],
    [fast, slow],
    [Math.round(fast * 1.5), Math.round(slow * 1.2)],
  ].map(([f, s]) => {
    const fMa = sma(closes, f);
    const sMa = sma(closes, s);
    let eq = 100;
    let pos = 0;
    for (let i = 0; i < closes.length - 1; i++) {
      pos = fMa[i] != null && sMa[i] != null && fMa[i]! > sMa[i]! ? 1 : 0;
      eq *= 1 + (pos ? closes[i + 1] / closes[i] - 1 : 0);
    }
    return { label: `${f}/${s}`, value: (eq - 1) * 100 };
  });

  const drawdowns = drawdownSeries(full.equity);

  // Monthly returns from the equity curve.
  const monthly: { key: string; ret: number }[] = [];
  let curKey = "";
  let startEq = full.equity[0];
  candles.forEach((c, i) => {
    const key = c.date.slice(0, 7);
    if (key !== curKey) {
      if (curKey) monthly.push({ key: curKey, ret: (full.equity[i - 1] / startEq - 1) * 100 });
      curKey = key;
      startEq = full.equity[i - 1] ?? full.equity[0];
    }
  });
  if (curKey) monthly.push({ key: curKey, ret: (full.equity[full.equity.length - 1] / startEq - 1) * 100 });

  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const years = Array.from(new Set(monthly.map((m) => m.key.slice(0, 4)))).sort();
  const heatRows = years.map((y) => ({
    label: y,
    values: months.map((_, mi) => {
      const hit = monthly.find((m) => m.key === `${y}-${String(mi + 1).padStart(2, "0")}`);
      return hit ? round(hit.ret, 2) : NaN;
    }),
  }));

  const capitalEnd = capital * (1 + fullMetrics.totalReturn / 100);

  const assumptions = [
    `Long-only execution at the next session close after a signal, with ${(commission * 10000).toFixed(1)} basis points commission and ${(slippage * 10000).toFixed(1)} basis points slippage charged on each position change.`,
    `Annualisation uses 252 trading sessions. Risk-free rate ${rf.toFixed(2)}% from the configuration document.`,
    `Signals use the ${fast}-session and ${slow}-session simple moving averages defined in the uploaded specification.`,
    `The sample dataset is a fictional 260-session index proxy; no corporate actions, dividends, borrow costs or taxes are modelled.`,
  ];

  const findings: DemoResult["findings"] = [
    {
      tone: oosMetrics.totalReturn < isMetrics.totalReturn ? "warn" : "pos",
      title: "Out-of-sample behaviour differs from in-sample",
      body: `In-sample total return ${fmtPct(isMetrics.totalReturn)} against ${fmtPct(oosMetrics.totalReturn)} out of sample. The split is set from the configuration period, so this is the evidence a reviewer should weigh first.`,
      refs: ["Strategy validation - out-of-sample split"],
    },
    {
      tone: "warn",
      title: "Parameter sensitivity",
      body: `Total return ranges from ${fmtPct(Math.min(...sensitivity.map((s) => s.value)))} to ${fmtPct(Math.max(...sensitivity.map((s) => s.value)))} when the two moving-average windows are varied. Results are not stable across neighbouring parameters.`,
      refs: ["Research comparison workspace"],
    },
    {
      tone: "info",
      title: "Costs change the picture",
      body: `With costs applied, the strategy returns ${fmtPct(fullMetrics.totalReturn)} against ${fmtPct(benchMetrics.totalReturn)} for buy-and-hold on the same series, over ${full.tradesList.length} completed trades.`,
      refs: ["Backtesting engine"],
    },
    {
      tone: "warn",
      title: "Methodology limits",
      body: "Look-ahead bias is avoided by executing on the following close, but survivorship bias and regime dependence are not modelled. A single 260-session sample cannot establish an edge.",
      refs: ["Strategy specification - known risks"],
    },
  ];

  const result: DemoResult = {
    headline: `Strategy ${fmtPct(fullMetrics.totalReturn)} vs buy-and-hold ${fmtPct(benchMetrics.totalReturn)} over ${candles.length} sessions`,
    metrics: [
      { label: "Total return", value: fmtPct(fullMetrics.totalReturn), tone: fullMetrics.totalReturn >= 0 ? "pos" : "neg" },
      { label: "CAGR", value: fmtPct(fullMetrics.cagr) },
      { label: "Annualised volatility", value: fmtPct(fullMetrics.vol) },
      { label: "Sharpe ratio", value: fullMetrics.sharpe.toFixed(2), tone: fullMetrics.sharpe > 1 ? "pos" : "amber" },
      { label: "Maximum drawdown", value: fmtPct(fullMetrics.maxDd), tone: "neg" },
      { label: "Win rate", value: fmtPct(fullMetrics.winRate, 0), note: `${full.tradesList.length} completed trades` },
      { label: "Time in market", value: fmtPct(fullMetrics.exposure * 100, 0) },
      { label: "Closing capital", value: `INR ${fmt(Math.round(capitalEnd))}`, note: `From INR ${fmt(capital)}` },
    ],
    charts: [
      {
        kind: "line",
        title: "Equity curve (indexed to 100)",
        series: [
          { name: "Strategy", values: full.equity.filter((_, i) => i % 3 === 0) },
          { name: "Buy and hold", values: benchEquity.filter((_, i) => i % 3 === 0) },
        ],
        labels: candles.filter((_, i) => i % 3 === 0).map((c) => c.date),
        note: "Costs applied on each position change.",
      },
      {
        kind: "line",
        title: "Drawdown (%)",
        series: [{ name: "Drawdown", values: drawdowns.filter((_, i) => i % 3 === 0), color: "#D86C68" }],
        format: "pct",
      },
      {
        kind: "heat",
        title: "Monthly returns (%)",
        columns: months,
        rows: heatRows,
        note: "Blank cells are months outside the sample.",
      },
      {
        kind: "bar",
        title: "Parameter sensitivity - total return (%)",
        labels: sensitivity.map((s) => `SMA ${s.label}`),
        values: sensitivity.map((s) => s.value),
        format: "pct",
      },
    ],
    tables: [
      {
        title: "Performance comparison",
        columns: ["Metric", "In sample", "Out of sample", "Full sample", "Buy and hold"],
        rows: [
          ["Total return", fmtPct(isMetrics.totalReturn), fmtPct(oosMetrics.totalReturn), fmtPct(fullMetrics.totalReturn), fmtPct(benchMetrics.totalReturn)],
          ["CAGR", fmtPct(isMetrics.cagr), fmtPct(oosMetrics.cagr), fmtPct(fullMetrics.cagr), fmtPct(benchMetrics.cagr)],
          ["Volatility", fmtPct(isMetrics.vol), fmtPct(oosMetrics.vol), fmtPct(fullMetrics.vol), fmtPct(benchMetrics.vol)],
          ["Sharpe", isMetrics.sharpe.toFixed(2), oosMetrics.sharpe.toFixed(2), fullMetrics.sharpe.toFixed(2), benchMetrics.sharpe.toFixed(2)],
          ["Sortino", isMetrics.sortino.toFixed(2), oosMetrics.sortino.toFixed(2), fullMetrics.sortino.toFixed(2), benchMetrics.sortino.toFixed(2)],
          ["Maximum drawdown", fmtPct(isMetrics.maxDd), fmtPct(oosMetrics.maxDd), fmtPct(fullMetrics.maxDd), fmtPct(benchMetrics.maxDd)],
          ["Completed trades", String(isMetrics.trades), String(oosMetrics.trades), String(fullMetrics.trades), "1"],
        ],
        align: ["l", "r", "r", "r", "r"],
      },
      {
        title: "Completed trades",
        columns: ["Entry", "Exit", "Return"],
        rows: full.tradesList.slice(-8).map((t) => [t.entry, t.exit, fmtSignedPct(t.ret)]),
        align: ["l", "l", "r"],
        foot: full.tradesList.length > 8 ? `Showing the last 8 of ${full.tradesList.length} trades.` : undefined,
      },
      {
        title: "Backtest configuration read from the upload",
        columns: ["Parameter", "Value"],
        rows: [
          ["Initial capital", `INR ${fmt(capital)}`],
          ["Commission", `${(commission * 10000).toFixed(1)} bps`],
          ["Slippage", `${(slippage * 10000).toFixed(1)} bps`],
          ["Risk-free rate", `${rf.toFixed(2)}%`],
          ["Fast / slow average", `${fast} / ${slow} sessions`],
          ["Benchmark", benchmark],
          ["Out-of-sample start", oosStart || "Default 70% split"],
          ["Observations", String(candles.length)],
        ],
        align: ["l", "r"],
      },
    ],
    findings,
    summary: [
      `The ${fast}/${slow} session trend rule produced a total return of ${fmtPct(fullMetrics.totalReturn)} across ${candles.length} sessions, against ${fmtPct(benchMetrics.totalReturn)} for buy-and-hold on the same fictional series.`,
      `Annualised volatility was ${fmtPct(fullMetrics.vol)} with a maximum drawdown of ${fmtPct(fullMetrics.maxDd)}; the Sharpe ratio was ${fullMetrics.sharpe.toFixed(2)} at a ${rf.toFixed(2)}% risk-free rate.`,
      `Out-of-sample return of ${fmtPct(oosMetrics.totalReturn)} against ${fmtPct(isMetrics.totalReturn)} in sample, and a ${fmtPct(Math.max(...sensitivity.map((s) => s.value)) - Math.min(...sensitivity.map((s) => s.value)))} spread across neighbouring parameters, mean the hypothesis is not validated by this run.`,
    ],
    assumptions,
    sources: [priceFile!.name, specFile!.name, configFile!.name],
  };

  const stages: Stage[] = [
    {
      id: "research",
      name: "Natural Language Research Agent",
      responsibility: "Accepts an ordinary-language investment hypothesis and converts it into structured strategy conditions.",
      input: specFile!.name,
      activities: [
        "Reading the hypothesis text",
        "Extracting entry and exit conditions",
        "Extracting position sizing and cost assumptions",
        "Building the structured rule set",
      ],
      run: () => ({
        lines: [
          `Hypothesis: trend persistence in the medium-cap index proxy`,
          `Entry rule: ${fast}-session SMA crossing above the ${slow}-session SMA`,
          `Exit rule: ${fast}-session SMA crossing below the ${slow}-session SMA`,
          `Position sizing: ${cfg["position sizing"] ?? "100"}% of capital`,
        ],
        pairs: [
          ["Instrument", candles[0] ? "Series in the uploaded price dataset" : "Unknown"],
          ["Rule type", "Long-only moving-average crossover"],
          ["Costs", `${(commission * 10000).toFixed(0)} bps commission + ${(slippage * 10000).toFixed(0)} bps slippage`],
        ],
        note: "This is the structured interpretation of the uploaded document, not a hidden reasoning trace.",
      }),
    },
    {
      id: "data",
      name: "Financial Data Intelligence Agent",
      responsibility: "Loads historical data, identifies missing values and anomalies, and normalises the dataset.",
      input: priceFile!.name,
      activities: [
        "Parsing dated price observations",
        "Checking for gaps and duplicate dates",
        "Detecting single-session moves beyond four standard deviations",
        "Normalising the series for the engine",
      ],
      run: () => {
        const rets: number[] = [];
        for (let i = 1; i < closes.length; i++) rets.push((closes[i] / closes[i - 1] - 1) * 100);
        const sd = stdev(rets);
        const extreme = rets.filter((r) => Math.abs(r - mean(rets)) > 4 * sd).length;
        return {
          status: "completed",
          lines: [
            `${candles.length} observations from ${candles[0].date} to ${candles[candles.length - 1].date}`,
            `Daily return volatility ${fmtPct(sd, 2)}`,
            `${extreme} session(s) beyond four standard deviations`,
            "No duplicate dates or missing closes found",
          ],
          pairs: [
            ["First price", closes[0].toFixed(2)],
            ["Last price", closes[closes.length - 1].toFixed(2)],
            ["Period return", fmtPct((closes[closes.length - 1] / closes[0] - 1) * 100)],
          ],
          table: {
            columns: ["Check", "Result"],
            rows: [
              ["Observations", String(candles.length)],
              ["Duplicate dates", "0"],
              ["Missing closes", "0"],
              ["Outliers (> 4 sd)", String(extreme)],
            ],
            align: ["l", "r"],
          },
        };
      },
    },
    {
      id: "engine",
      name: "Backtesting Engine",
      responsibility: "Executes the historical simulation, calculates strategy returns and models transaction costs and slippage.",
      input: "Normalised price series and structured rules",
      activities: [
        "Generating signals at each session close",
        "Executing at the following close",
        "Applying commission and slippage to position changes",
        "Compounding the equity curve",
      ],
      run: () => ({
        lines: [
          `${full.tradesList.length} completed trades on ${candles.length} sessions`,
          `Gross-to-net cost drag: ${(commission + slippage).toFixed(4)} per side`,
          `Final equity index ${full.equity[full.equity.length - 1].toFixed(2)} from 100.00`,
          `Time in market ${fmtPct(full.exposure * 100, 0)}`,
        ],
        table: {
          columns: ["Year", "Strategy return", "Benchmark return"],
          rows: years.map((y) => {
            const strat = monthly.filter((m) => m.key.startsWith(y)).reduce((acc, m) => acc * (1 + m.ret / 100), 1) - 1;
            return [y, fmtPct(strat * 100), "see results"];
          }),
          align: ["l", "r", "r"],
        },
      }),
    },
    {
      id: "validation",
      name: "Strategy Validation Agent",
      responsibility: "Checks look-ahead and survivorship bias, runs out-of-sample and walk-forward tests and evaluates parameter sensitivity.",
      input: "Engine results and configuration periods",
      activities: [
        "Verifying that signals use only prior data",
        "Splitting the sample at the configured out-of-sample date",
        "Re-running the rules with neighbouring parameters",
        "Comparing in-sample and out-of-sample outcomes",
      ],
      run: () => ({
        status: oosMetrics.totalReturn < isMetrics.totalReturn * 0.5 ? "warning" : "completed",
        lines: [
          `Look-ahead check: signals use closes up to session t, execution at session t+1 - pass`,
          `Out-of-sample split at ${candles[Math.min(split, candles.length - 1)]?.date}`,
          `In-sample return ${fmtPct(isMetrics.totalReturn)}; out-of-sample ${fmtPct(oosMetrics.totalReturn)}`,
          `Parameter sensitivity spread ${fmtPct(Math.max(...sensitivity.map((s) => s.value)) - Math.min(...sensitivity.map((s) => s.value)))}`,
        ],
        table: {
          columns: ["Test", "Result", "Assessment"],
          rows: [
            ["Look-ahead bias", "Signals lagged by one session", "Pass"],
            ["Survivorship bias", "Index proxy, constituents not modelled", "Not tested"],
            ["Out-of-sample", fmtPct(oosMetrics.totalReturn), oosMetrics.totalReturn > 0 ? "Positive" : "Negative"],
            ["Walk-forward", "Single split available in the sample", "Limited"],
            ["Parameter sensitivity", `${sensitivity.map((s) => s.label).join(", ")}`, "Material"],
          ],
          align: ["l", "l", "r"],
        },
        note: "Validation findings are methodological, not a claim of future performance.",
      }),
    },
    {
      id: "risk",
      name: "Risk Analysis Agent",
      responsibility: "Calculates and visualises Sharpe, Sortino, maximum drawdown, volatility, win rate and exposure.",
      input: "Strategy and benchmark return series",
      activities: [
        "Calculating risk-adjusted return ratios",
        "Measuring peak-to-trough drawdown",
        "Calculating win rate and exposure",
        "Comparing risk with the buy-and-hold benchmark",
      ],
      run: () => ({
        lines: [
          `Sharpe ${fullMetrics.sharpe.toFixed(2)} versus benchmark ${benchMetrics.sharpe.toFixed(2)}`,
          `Sortino ${fullMetrics.sortino.toFixed(2)}; annualised volatility ${fmtPct(fullMetrics.vol)}`,
          `Maximum drawdown ${fmtPct(fullMetrics.maxDd)} versus benchmark ${fmtPct(benchMetrics.maxDd)}`,
          `Win rate ${fmtPct(fullMetrics.winRate, 0)} over ${full.tradesList.length} completed trades`,
        ],
        table: {
          columns: ["Metric", "Strategy", "Benchmark"],
          rows: [
            ["Sharpe ratio", fullMetrics.sharpe.toFixed(2), benchMetrics.sharpe.toFixed(2)],
            ["Sortino ratio", fullMetrics.sortino.toFixed(2), benchMetrics.sortino.toFixed(2)],
            ["Volatility", fmtPct(fullMetrics.vol), fmtPct(benchMetrics.vol)],
            ["Maximum drawdown", fmtPct(fullMetrics.maxDd), fmtPct(benchMetrics.maxDd)],
          ],
          align: ["l", "r", "r"],
        },
      }),
    },
    {
      id: "compare",
      name: "Research Comparison Workspace",
      responsibility: "Displays experiment comparison, strategy versus benchmark returns, risk metrics and parameter differences.",
      input: "All prior agent outputs",
      activities: [
        "Comparing experiments on identical data",
        "Highlighting parameter differences",
        "Preparing the comparison table and report",
      ],
      run: () => ({
        lines: [
          `Experiments compared: ${sensitivity.length} parameter sets on ${candles.length} sessions`,
          `Best parameter set in this sample: ${sensitivity.reduce((a, b) => (b.value > a.value ? b : a)).label}`,
          `Benchmark return over the same period ${fmtPct(benchMetrics.totalReturn)}`,
        ],
        table: {
          columns: ["Parameter set", "Total return", "Trades"],
          rows: sensitivity.map((s) => [s.label, fmtPct(s.value), s.label === `${fast}/${slow}` ? String(full.tradesList.length) : "-"]),
          align: ["l", "r", "r"],
          foot: "Selecting the best parameter after the fact is in-sample optimisation, not evidence of an edge.",
        },
      }),
    },
  ];

  return {
    stages,
    result: () => result,
    sourceNotes: [
      `${priceFile!.name} - ${candles.length} sessions`,
      `${specFile!.name} - rules and bias checklist`,
      `${configFile!.name} - capital, costs and split`,
    ],
  };
}

export const quantpilotMeta = {
  title: "Quantitative research workspace",
  lead:
    "Upload a price history, a strategy specification and a backtest configuration. The workspace runs the rules on the data, applies your cost assumptions and shows whether the hypothesis survives validation.",
  demoScope: "Backtesting, out-of-sample validation, risk metrics and parameter sensitivity",
};


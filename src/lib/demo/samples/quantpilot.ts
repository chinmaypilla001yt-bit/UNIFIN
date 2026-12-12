import type { SampleDoc } from "../models";
import { toCsv } from "../files";
import { QUANT_CONFIG, QUANT_SYMBOL, csvSample, pdfSample, priceSeries } from "./data";

function marketData(): SampleDoc {
  return pdfSample({
    id: "qp-prices",
    title: "Historical Market Price Dataset",
    filename: "midcap-daily-prices.pdf",
    description: "260 daily sessions with open, high, low, close and volume.",
    subtitle: "Demo dataset - daily OHLCV",
    meta: [
      ["Instrument", QUANT_SYMBOL],
      ["Sessions", "260"],
      ["Period", "2025-01-01 to 2026-01-02"],
      ["Fields", "Date, Open, High, Low, Close, Volume"],
    ],
    blocks: () => {
      const rows = priceSeries();
      return [
        { t: "p", text: `Daily prices for ${QUANT_SYMBOL}. Values are fictional and generated deterministically for this demonstration. Use this file, or the equivalent CSV, as the price input for backtesting.` },
        { t: "h2", text: "Daily observations" },
        {
          t: "table",
          head: ["Date", "Open", "High", "Low", "Close", "Volume"],
          rows: rows.map((r) => [
            r.date,
            r.open.toLocaleString("en-US", { minimumFractionDigits: 2 }),
            r.high.toLocaleString("en-US", { minimumFractionDigits: 2 }),
            r.low.toLocaleString("en-US", { minimumFractionDigits: 2 }),
            r.close.toLocaleString("en-US", { minimumFractionDigits: 2 }),
            r.volume.toLocaleString("en-US"),
          ]),
          align: ["l", "r", "r", "r", "r", "r"],
          weights: [1.5, 1, 1, 1, 1, 1.3],
        },
        { t: "note", text: "Fictional prices. Past-performance style calculations in this demo describe the sample series only and are not investment advice." },
      ];
    },
  });
}

function strategySpec(): SampleDoc {
  return pdfSample({
    id: "qp-strategy",
    title: "Quantitative Trading Strategy Specification",
    filename: "trend-strategy-specification.pdf",
    description: "Hypothesis, entry and exit rules, position sizing and risk parameters.",
    subtitle: "Demo document - strategy specification",
    meta: [
      ["Strategy", "Trend following, long only"],
      ["Universe", QUANT_SYMBOL],
      ["Status", "Hypothesis stage - not validated"],
    ],
    blocks: () => [
      { t: "h2", text: "Investment hypothesis" },
      { t: "p", text: "Medium-cap equity indices exhibit persistent intermediate trends. A long-only moving-average crossover may capture part of that persistence while avoiding the worst drawdowns of a buy-and-hold exposure." },
      { t: "h2", text: "Rules" },
      { t: "kv", rows: [
        ["Entry", "Enter long when the 20-session simple moving average crosses above the 50-session simple moving average"],
        ["Exit", "Exit to cash when the 20-session simple moving average crosses below the 50-session simple moving average"],
        ["Position sizing", "100% of capital when in position, otherwise cash"],
        ["Execution", "Next session close after a signal"],
        ["Transaction costs", "5 basis points commission plus 5 basis points slippage"],
        ["Risk limit", "Reduce exposure when drawdown exceeds 20%"],
        ["Rebalance", "Daily close"],
      ] },
      { t: "h2", text: "Known risks and biases to test" },
      { t: "bullets", items: [
        "Parameter sensitivity: the 20 and 50 session windows are chosen without optimisation evidence.",
        "Look-ahead bias: signals must use data available at the close of the signal session.",
        "Survivorship bias: the instrument is an index proxy, so constituent history is not modelled.",
        "Regime dependence: trend rules typically underperform in range-bound markets.",
      ] },
      { t: "note", text: "A hypothesis is not a validated strategy. This document describes a test plan and must not be read as evidence of future returns." },
    ],
  });
}

function configPdf(): SampleDoc {
  return pdfSample({
    id: "qp-config",
    title: "Backtesting Configuration Dataset",
    filename: "backtest-configuration.pdf",
    description: "Capital, costs, slippage, benchmark and in-sample / out-of-sample split.",
    subtitle: "Demo document - backtest configuration",
    meta: [["Currency", "INR"], ["Frequency", "Daily"]],
    blocks: () => [
      { t: "p", text: "Configuration used by the demonstration backtest. The workspace reads these values from the uploaded document and applies them to the execution engine." },
      { t: "h2", text: "Configuration parameters" },
      { t: "kv", rows: QUANT_CONFIG.map(([k, v]) => [k.charAt(0).toUpperCase() + k.slice(1), v]) },
      { t: "note", text: "Fictional configuration. Costs and slippage are assumptions, not observed broker data." },
    ],
  });
}

export const QUANTPILOT_DOCS: SampleDoc[] = [
  marketData(),
  strategySpec(),
  configPdf(),
  csvSample({
    id: "qp-prices-csv",
    title: "Price dataset (CSV)",
    filename: "midcap-daily-prices.csv",
    description: "The same 260 sessions as CSV, for spreadsheet checks or faster upload.",
    build: () =>
      toCsv([
        ["Date", "Open", "High", "Low", "Close", "Volume"],
        ...priceSeries().map((r) => [r.date, r.open, r.high, r.low, r.close, r.volume]),
      ]),
  }),
  csvSample({
    id: "qp-config-csv",
    title: "Backtest configuration (CSV)",
    filename: "backtest-configuration.csv",
    description: "Configuration parameters in key/value CSV form.",
    build: () => toCsv([["Parameter", "Value"], ...QUANT_CONFIG]),
  }),
];

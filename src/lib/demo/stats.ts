import { round } from "./models";

/** Percent change from a to b. */
export const pctChange = (a: number, b: number) => (a === 0 ? NaN : ((b - a) / Math.abs(a)) * 100);

/** Compound annual growth rate, given first/last values and number of periods. */
export function cagr(first: number, last: number, periods: number): number {
  if (first <= 0 || periods <= 0) return NaN;
  return ((last / first) ** (1 / periods) - 1) * 100;
}

export function mean(xs: number[]): number {
  if (!xs.length) return NaN;
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

/** Sample standard deviation with configurable degrees of freedom. */
export function stdev(xs: number[], ddof = 1): number {
  if (xs.length <= ddof) return NaN;
  const m = mean(xs);
  const v = xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - ddof);
  return Math.sqrt(v);
}

export function median(xs: number[]): number {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/** Simple (non-compounded) annualised volatility from periodic returns in %. */
export const annualisedVol = (returnsPct: number[], periodsPerYear: number) =>
  stdev(returnsPct) * Math.sqrt(periodsPerYear);

/** Sharpe ratio using an annual risk-free rate in %. */
export function sharpe(returnsPct: number[], rfAnnualPct: number, periodsPerYear: number): number {
  const sd = stdev(returnsPct);
  if (!Number.isFinite(sd) || sd === 0) return NaN;
  const excess = mean(returnsPct) - rfAnnualPct / periodsPerYear;
  return (excess / sd) * Math.sqrt(periodsPerYear);
}

/** Sortino ratio: downside deviation only. */
export function sortino(returnsPct: number[], rfAnnualPct: number, periodsPerYear: number): number {
  const target = rfAnnualPct / periodsPerYear;
  const downs = returnsPct.map((r) => Math.min(0, r - target));
  const dd = Math.sqrt(downs.reduce((a, b) => a + b * b, 0) / Math.max(1, returnsPct.length - 1));
  if (!dd) return NaN;
  return ((mean(returnsPct) - target) / dd) * Math.sqrt(periodsPerYear);
}

/** Maximum peak-to-trough drawdown (%, negative) for an equity curve. */
export function maxDrawdown(equity: number[]): number {
  let peak = -Infinity;
  let worst = 0;
  for (const v of equity) {
    if (v > peak) peak = v;
    const dd = peak > 0 ? ((v - peak) / peak) * 100 : 0;
    if (dd < worst) worst = dd;
  }
  return worst;
}

/** Drawdown series aligned to an equity curve. */
export function drawdownSeries(equity: number[]): number[] {
  let peak = -Infinity;
  return equity.map((v) => {
    if (v > peak) peak = v;
    return peak > 0 ? round(((v - peak) / peak) * 100, 2) : 0;
  });
}

export function returnsFromPrices(prices: number[]): number[] {
  const out: number[] = [];
  for (let i = 1; i < prices.length; i++) {
    out.push(prices[i - 1] === 0 ? 0 : ((prices[i] - prices[i - 1]) / prices[i - 1]) * 100);
  }
  return out;
}

/** Compound a series of percentage returns into an equity curve starting at 100. */
export function compound(returnsPct: number[], start = 100): number[] {
  const out = [start];
  for (const r of returnsPct) out.push(out[out.length - 1] * (1 + r / 100));
  return out;
}

export function sma(values: number[], window: number): (number | null)[] {
  const out: (number | null)[] = [];
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= window) sum -= values[i - window];
    out.push(i >= window - 1 ? sum / window : null);
  }
  return out;
}

export function correlation(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length);
  if (n < 3) return NaN;
  const x = a.slice(0, n);
  const y = b.slice(0, n);
  const mx = mean(x);
  const my = mean(y);
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (x[i] - mx) * (y[i] - my);
    sxx += (x[i] - mx) ** 2;
    syy += (y[i] - my) ** 2;
  }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : NaN;
}

/** Herfindahl concentration index (0-1) for weights that sum to 1. */
export const hhi = (weights: number[]) => weights.reduce((a, b) => a + b * b, 0);

/** Deterministic pseudo-random generator so sample data never drifts. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

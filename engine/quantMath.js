/**
 * InkTape Studio — Deterministic Financial & Macro Quant Math Engine (Zero Dependencies)
 * Parses CSV/TSV price or macro series, computes Total Return, CAGR, Max Drawdown
 * (with peak/trough indices), Annualized Volatility, Sharpe Ratio, SMA-N, and Heckbert Nice Ticks.
 */

export function parseMarketSeries(rawText) {
  const lines = String(rawText || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));

  if (lines.length < 2) return { points: [], headers: [], hasBenchmark: false };

  const delim = lines[0].includes('\t') ? '\t' : ',';
  const rows = lines.map((l) => l.split(delim).map((c) => c.trim().replace(/^"|"$/g, '')));

  // Detect optional header row
  const firstNumeric = Number(rows[0][1]);
  const hasHeader = Number.isNaN(firstNumeric);
  const headers = hasHeader ? rows[0] : ['Date', 'Price', 'Benchmark'];
  const dataRows = hasHeader ? rows.slice(1) : rows;

  const points = [];
  let hasBenchmark = false;

  for (const r of dataRows) {
    if (r.length < 2) continue;
    const label = r[0];
    const value = Number(r[1].replace(/[$,%]/g, ''));
    if (!Number.isFinite(value)) continue;
    const benchRaw = r.length >= 3 && r[2] !== '' ? Number(r[2].replace(/[$,%]/g, '')) : NaN;
    const note = r.length >= 4 ? r[3] : '';
    const bench = Number.isFinite(benchRaw) ? benchRaw : null;
    if (bench !== null) hasBenchmark = true;
    points.push({ label, value, bench, note });
  }

  return { points, headers, hasBenchmark };
}

export function computeSma(values, window = 5) {
  const out = [];
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= window) sum -= values[i - window];
    out.push(i >= window - 1 ? sum / window : null);
  }
  return out;
}

export function computeQuantAnalytics(points, { periodsPerYear = 52, riskFreeRate = 0.04 } = {}) {
  if (!points || points.length < 2) {
    return {
      startVal: 0,
      endVal: 0,
      totalReturnPct: 0,
      maxDrawdownPct: 0,
      peakIdx: 0,
      troughIdx: 0,
      volatilityPct: 0,
      sharpe: 0,
      minVal: 0,
      maxVal: 0,
      meanVal: 0,
      smaShort: [],
      isUp: true,
    };
  }

  const vals = points.map((p) => p.value);
  const startVal = vals[0];
  const endVal = vals[vals.length - 1];
  const totalReturnPct = startVal !== 0 ? ((endVal - startVal) / Math.abs(startVal)) * 100 : 0;

  let peak = vals[0];
  let peakIdxRunning = 0;
  let maxDd = 0;
  let peakIdx = 0;
  let troughIdx = 0;
  let minVal = vals[0];
  let maxVal = vals[0];
  let sum = 0;
  const returns = [];

  for (let i = 0; i < vals.length; i++) {
    const v = vals[i];
    sum += v;
    if (v < minVal) minVal = v;
    if (v > maxVal) maxVal = v;
    if (v > peak) {
      peak = v;
      peakIdxRunning = i;
    }
    const dd = peak > 0 ? (v - peak) / peak : 0;
    if (dd < maxDd) {
      maxDd = dd;
      peakIdx = peakIdxRunning;
      troughIdx = i;
    }
    if (i > 0 && vals[i - 1] !== 0) {
      returns.push((v - vals[i - 1]) / Math.abs(vals[i - 1]));
    }
  }

  const meanRet = returns.length ? returns.reduce((a, b) => a + b, 0) / returns.length : 0;
  const variance = returns.length > 1
    ? returns.reduce((acc, r) => acc + (r - meanRet) ** 2, 0) / (returns.length - 1)
    : 0;
  const stdPeriod = Math.sqrt(variance);
  const volatilityPct = stdPeriod * Math.sqrt(periodsPerYear) * 100;
  const annReturn = meanRet * periodsPerYear;
  const sharpe = volatilityPct > 0.001 ? (annReturn - riskFreeRate) / (volatilityPct / 100) : 0;

  const smaWindow = Math.max(3, Math.min(10, Math.floor(vals.length / 4)));
  const smaShort = computeSma(vals, smaWindow);

  return {
    startVal,
    endVal,
    totalReturnPct,
    maxDrawdownPct: maxDd * 100,
    peakIdx,
    troughIdx,
    volatilityPct,
    sharpe,
    minVal,
    maxVal,
    meanVal: sum / vals.length,
    smaShort,
    smaWindow,
    isUp: endVal >= startVal,
  };
}

/**
 * Paul Heckbert's "Nice Numbers for Graph Labels" algorithm (Graphics Gems, 1990).
 */
export function niceTicks(minV, maxV, maxTicks = 5) {
  let lo = Number(minV);
  let hi = Number(maxV);
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return { min: 0, max: 100, ticks: [0, 50, 100] };
  if (lo === hi) {
    const pad = Math.abs(lo) * 0.1 || 1;
    lo -= pad;
    hi += pad;
  }
  const niceNum = (range, round) => {
    const exp = Math.floor(Math.log10(range));
    const frac = range / 10 ** exp;
    let nf;
    if (round) nf = frac < 1.5 ? 1 : frac < 3 ? 2 : frac < 7 ? 5 : 10;
    else nf = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10;
    return nf * 10 ** exp;
  };

  const range = niceNum(hi - lo, false);
  const step = niceNum(range / Math.max(2, maxTicks - 1), true);
  const graphMin = Math.floor(lo / step) * step;
  const graphMax = Math.ceil(hi / step) * step;
  const ticks = [];
  for (let v = graphMin; v <= graphMax + step * 0.5; v += step) {
    ticks.push(Number(v.toFixed(6)));
  }
  return { min: graphMin, max: graphMax, step, ticks };
}

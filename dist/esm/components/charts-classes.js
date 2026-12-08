// src/components/charts-classes.ts
function niceNumber(x, round) {
  const e = Math.floor(Math.log10(x));
  const f = x / 10 ** e;
  const nf = round ? f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10 : f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return nf * 10 ** e;
}
function niceTicks(min, max, count) {
  if (!Number.isFinite(min) || !Number.isFinite(max) || !Number.isFinite(count)) {
    throw new RangeError(`niceTicks needs finite numbers, got ${min}, ${max}, ${count}`);
  }
  let a = Math.min(min, max);
  let b = Math.max(min, max);
  if (a === b) {
    const d = Math.abs(a) * 0.05 || 1;
    a -= d;
    b += d;
  }
  const n = Math.max(2, Math.floor(count));
  const range = niceNumber(b - a, false);
  const step = Number(niceNumber(range / (n - 1), true).toPrecision(12));
  const clean = (v) => Number(v.toFixed(12));
  const lo = clean(Math.floor(a / step) * step);
  const hi = clean(Math.ceil(b / step) * step);
  const ticks = [];
  const steps = Math.round((hi - lo) / step);
  for (let i = 0; i <= steps; i++) ticks.push(clean(lo + i * step));
  return { ticks, min: lo, max: hi, step };
}
var STACKED_BAR_MAX_SERIES = 5;
export {
  STACKED_BAR_MAX_SERIES,
  niceTicks
};

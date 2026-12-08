// Pure helpers for charts.tsx. No directive and no React runtime import, so server code can
// import this file.

/** Heckbert's nice number: a 1, 2, 5 or 10 times a power of ten close to `x`. With `round`, the
 *  nearest one; without, the smallest one not below `x`. */
function niceNumber(x: number, round: boolean): number {
  const e = Math.floor(Math.log10(x));
  const f = x / 10 ** e;
  const nf = round ? (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) : f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return nf * 10 ** e;
}

/** Round axis ticks that cover `min` to `max` with about `count` labels (Heckbert's nice numbers):
 *  a step of 1, 2 or 5 times a power of ten, and ticks on whole multiples of it. Equal `min` and
 *  `max` are widened by 5% (or 1 at zero) first. Throws a RangeError for non-finite input. */
export function niceTicks(min: number, max: number, count: number): { ticks: number[]; min: number; max: number; step: number } {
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
  const clean = (v: number) => Number(v.toFixed(12));
  const lo = clean(Math.floor(a / step) * step);
  const hi = clean(Math.ceil(b / step) * step);
  const ticks: number[] = [];
  const steps = Math.round((hi - lo) / step);
  for (let i = 0; i <= steps; i++) ticks.push(clean(lo + i * step));
  return { ticks, min: lo, max: hi, step };
}

/** The most series a StackedBarChart takes; more throws. */
export const STACKED_BAR_MAX_SERIES = 5;

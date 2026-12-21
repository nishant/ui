// src/components/map-view-classes.ts
var MAP_RAMP_STEPS = 16;
var RAMP_ROLES = ["indigo", "teal", "amber", "rose"];
var known = (v) => typeof v === "number" && !Number.isNaN(v);
function mapPathColor(value) {
  if (!known(value)) return "var(--nish-hi3)";
  const at = Math.min(1, Math.max(0, value)) * (RAMP_ROLES.length - 1);
  const i = Math.min(RAMP_ROLES.length - 2, Math.floor(at));
  const part = Math.round((at - i) * 100);
  if (part === 0) return `var(--nish-${RAMP_ROLES[i]})`;
  if (part === 100) return `var(--nish-${RAMP_ROLES[i + 1]})`;
  return `color-mix(in oklch, var(--nish-${RAMP_ROLES[i + 1]}) ${part}%, var(--nish-${RAMP_ROLES[i]}))`;
}
var valid = (p) => !!p && Number.isFinite(p.lat) && Number.isFinite(p.lon) && Math.abs(p.lat) <= 90;
function hasMapPlot(path, pins) {
  return !!path?.some(valid) || !!pins?.some(valid);
}
var nearest = (lon, near) => lon - 360 * Math.round((lon - near) / 360);
var stepOf = (v) => v === null ? -1 : Math.round(Math.min(1, Math.max(0, v)) * (MAP_RAMP_STEPS - 1));
function between(a, b) {
  if (a === null) return b;
  return b === null ? a : (a + b) / 2;
}
function mapPlot(path = [], pins = []) {
  const lines = /* @__PURE__ */ new Map();
  const dots = /* @__PURE__ */ new Map();
  const all = [];
  let last = null;
  let run = null;
  let runStep = -1;
  let drawn = false;
  let prevLon = null;
  const add = (to, step, item) => {
    const list = to.get(step);
    if (list) list.push(item);
    else to.set(step, [item]);
  };
  const endPiece = () => {
    if (last && !drawn) add(dots, stepOf(last.value), last.at);
    last = null;
    run = null;
    drawn = false;
  };
  for (const p of path) {
    if (!p || !valid(p)) {
      endPiece();
      continue;
    }
    if (p.gap) endPiece();
    const lon = prevLon === null ? p.lon : nearest(p.lon, prevLon);
    prevLon = lon;
    const at = [lon, p.lat];
    const value = known(p.value) ? p.value : null;
    const from = last;
    if (from && from.at[0] === at[0] && from.at[1] === at[1]) {
      last = { at: from.at, value: value ?? from.value };
      continue;
    }
    all.push(at);
    if (from) {
      const step = stepOf(between(from.value, value));
      if (run && step === runStep) run.push(at);
      else {
        run = [from.at, at];
        runStep = step;
        add(lines, step, run);
      }
      drawn = true;
    }
    last = { at, value };
  }
  endPiece();
  let usable = pins.filter(valid);
  if (all.length) {
    const [w, , e] = extent(all);
    const middle = (w + e) / 2;
    const shift = nearest(middle, 0) - middle;
    if (shift) for (const at of all) at[0] += shift;
    usable = usable.map((p) => ({ ...p, lon: nearest(p.lon, middle + shift) }));
  } else if (usable.length) {
    const west = westOf(usable.map((p) => p.lon));
    usable = usable.map((p) => ({ ...p, lon: west + turn(p.lon - west) }));
  }
  const features = [];
  for (const [step, coordinates] of lines) features.push({ type: "Feature", properties: { kind: "line", step }, geometry: { type: "MultiLineString", coordinates } });
  for (const [step, coordinates] of dots) features.push({ type: "Feature", properties: { kind: "dot", step }, geometry: { type: "MultiPoint", coordinates } });
  return {
    data: { type: "FeatureCollection", features },
    bounds: extent([...all, ...usable.map((p) => [p.lon, p.lat])]),
    pins: usable
  };
}
var turn = (d) => (d % 360 + 360) % 360;
function westOf(lons) {
  const sorted = lons.map((l) => nearest(l, 0)).sort((a, b) => a - b);
  let west = sorted[0];
  let widest = turn(west - sorted[sorted.length - 1]) || 360;
  for (let i = 1; i < sorted.length; i++) {
    const empty = sorted[i] - sorted[i - 1];
    if (empty > widest) {
      widest = empty;
      west = sorted[i];
    }
  }
  return west;
}
function extent(all) {
  if (!all.length) return null;
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [lon, lat] of all) {
    if (lon < b[0]) b[0] = lon;
    if (lat < b[1]) b[1] = lat;
    if (lon > b[2]) b[2] = lon;
    if (lat > b[3]) b[3] = lat;
  }
  return b;
}
function sameMapPath(a = [], b = []) {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  return a.every((p, i) => {
    const q = b[i];
    if (!p || !q) return !p && !q;
    return p.lat === q.lat && p.lon === q.lon && (p.value ?? null) === (q.value ?? null) && !p.gap === !q.gap;
  });
}
function sameMapPins(a = [], b = []) {
  if (a === b) return true;
  return a.length === b.length && a.every((p, i) => p.lat === b[i].lat && p.lon === b[i].lon && p.kind === b[i].kind && p.label === b[i].label);
}
function mapFitPadding(width, height) {
  const x = (want) => Math.min(want, Math.floor(width / 4));
  const y = (want) => Math.min(want, Math.floor(height / 4));
  return { top: y(48), right: x(64), bottom: y(56), left: x(64) };
}
function mapGlColor(css) {
  const m = /^color\(srgb\s+([\d.e+-]+)\s+([\d.e+-]+)\s+([\d.e+-]+)/.exec(css);
  if (!m) return css;
  return `rgb(${m.slice(1, 4).map((v) => Math.round(Math.min(1, Math.max(0, Number(v))) * 255)).join(", ")})`;
}
export {
  MAP_RAMP_STEPS,
  hasMapPlot,
  mapFitPadding,
  mapGlColor,
  mapPathColor,
  mapPlot,
  sameMapPath,
  sameMapPins
};

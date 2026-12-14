// Pure helpers for MapView (no directive, no DOM): the value ramp, and the path and pins as a small GeoJSON
// with a bounded number of features.

/** One recorded position of a path. */
export interface MapPathPoint {
  /** Latitude in degrees, -90 to 90. */
  lat: number;
  /** Longitude in degrees. Past 180 the path carries on across the antimeridian. */
  lon: number;
  /** 0 to 1 colors the line through the ramp; null or left out draws it in a neutral gray. */
  value?: number | null;
  /** True starts a new piece here: no line from the point before. */
  gap?: boolean;
}

export type MapPinKind = 'start' | 'end' | 'point';

/** See-through picture tiles over the map and under the path and the street names. */
export interface MapOverlay {
  /** Address of the tiles with {z}, {x} and {y} in it. A new address swaps the pictures without moving the map. */
  tiles: string;
  /** 0 to 1. Default 0.6. */
  opacity?: number;
  /** The closest-out zoom that has tiles. Default 0. */
  minZoom?: number;
  /** The closest-in zoom that has tiles; nearer, they are enlarged. Default 22. */
  maxZoom?: number;
  /** A tile's width in pixels. Default 256. */
  tileSize?: number;
  /** Credit added to the map's credit line. MapLibre reads it as sanitized HTML. */
  attribution?: string;
}

/** A labelled place on the map. */
export interface MapPin {
  /** Latitude in degrees. */
  lat: number;
  /** Longitude in degrees. */
  lon: number;
  /** start: a ring with its label above. end: a square with its label below. point: a dot with its label below. */
  kind: MapPinKind;
  /** The words next to the pin, also its accessible name. */
  label: string;
}

export type MapPath = readonly (MapPathPoint | null)[];

/** How many colors the ramp is cut into. It bounds the number of line features whatever the path's length. */
export const MAP_RAMP_STEPS = 16;

/** The ramp's stops, from 0 to 1: hue roles, which carry no meaning of their own. */
const RAMP_ROLES = ['indigo', 'teal', 'amber', 'rose'] as const;

const known = (v: number | null | undefined): v is number => typeof v === 'number' && !Number.isNaN(v);

/** The CSS color MapView gives a path value: 0 to 1 (clamped) through indigo, teal, amber and rose, and a neutral
 *  gray for null. It is built from the theme's tokens, so a legend or a drawn fallback that uses it matches the map. */
export function mapPathColor(value: number | null | undefined): string {
  if (!known(value)) return 'var(--nish-hi3)';
  const at = Math.min(1, Math.max(0, value)) * (RAMP_ROLES.length - 1);
  const i = Math.min(RAMP_ROLES.length - 2, Math.floor(at));
  const part = Math.round((at - i) * 100);
  if (part === 0) return `var(--nish-${RAMP_ROLES[i]})`;
  if (part === 100) return `var(--nish-${RAMP_ROLES[i + 1]})`;
  // oklch turns through the hues between two stops; srgb would cross a muddy gray that reads as "no value".
  return `color-mix(in oklch, var(--nish-${RAMP_ROLES[i + 1]}) ${part}%, var(--nish-${RAMP_ROLES[i]}))`;
}

type Position = [lon: number, lat: number];

/** west, south, east, north. West can be below -180, or east past 180, when the path crosses the antimeridian. */
export type MapBounds = [number, number, number, number];

interface MapFeature {
  type: 'Feature';
  properties: { kind: 'line' | 'dot'; step: number };
  geometry: { type: 'MultiLineString'; coordinates: Position[][] } | { type: 'MultiPoint'; coordinates: Position[] };
}

export interface MapPlot {
  /** At most one line and one dot feature per ramp step, plus the neutral pair. `step` is -1 for neutral. */
  data: { type: 'FeatureCollection'; features: MapFeature[] };
  /** null when there is nothing to show. */
  bounds: MapBounds | null;
  /** The pins with usable coordinates, moved to the copy of the world the path is on. */
  pins: MapPin[];
}

const valid = (p: { lat: number; lon: number } | null | undefined): boolean =>
  !!p && Number.isFinite(p.lat) && Number.isFinite(p.lon) && Math.abs(p.lat) <= 90;

/** True when the path or the pins hold at least one usable position. */
export function hasMapPlot(path: MapPath | undefined, pins: readonly MapPin[] | undefined): boolean {
  return !!path?.some(valid) || !!pins?.some(valid);
}

/** `lon` moved by whole turns to within 180 degrees of `near`. */
const nearest = (lon: number, near: number): number => lon - 360 * Math.round((lon - near) / 360);

const stepOf = (v: number | null): number => (v === null ? -1 : Math.round(Math.min(1, Math.max(0, v)) * (MAP_RAMP_STEPS - 1)));

/** A segment takes the mean of its two ends, or the end that is known. */
function between(a: number | null, b: number | null): number | null {
  if (a === null) return b;
  return b === null ? a : (a + b) / 2;
}

/** Turns a path and pins into what the map draws. Longitudes are unwrapped point to point, so a path over the
 *  antimeridian stays one short line; a null entry, a `gap` point or an unusable position breaks it. */
export function mapPlot(path: MapPath = [], pins: readonly MapPin[] = []): MapPlot {
  const lines = new Map<number, Position[][]>();
  const dots = new Map<number, Position[]>();
  const all: Position[] = [];

  let last: { at: Position; value: number | null } | null = null;
  let run: Position[] | null = null;
  let runStep = -1;
  let drawn = false; // the current piece has at least one line
  let prevLon: number | null = null;

  const add = <T,>(to: Map<number, T[]>, step: number, item: T) => {
    const list = to.get(step);
    if (list) list.push(item);
    else to.set(step, [item]);
  };
  // A piece that never moved (one point, or the same point over and over) is a dot: a line would not show.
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
    const lon: number = prevLon === null ? p.lon : nearest(p.lon, prevLon);
    prevLon = lon;
    const at: Position = [lon, p.lat];
    const value = known(p.value) ? p.value : null;
    const from = last as { at: Position; value: number | null } | null;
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
    // Put the middle of the path on the main world, then bring each pin to the path.
    const [w, , e] = extent(all)!;
    const middle = (w + e) / 2;
    const shift = nearest(middle, 0) - middle;
    if (shift) for (const at of all) at[0] += shift;
    usable = usable.map((p) => ({ ...p, lon: nearest(p.lon, middle + shift) }));
  } else if (usable.length) {
    const west = westOf(usable.map((p) => p.lon));
    usable = usable.map((p) => ({ ...p, lon: west + turn(p.lon - west) }));
  }

  const features: MapFeature[] = [];
  for (const [step, coordinates] of lines) features.push({ type: 'Feature', properties: { kind: 'line', step }, geometry: { type: 'MultiLineString', coordinates } });
  for (const [step, coordinates] of dots) features.push({ type: 'Feature', properties: { kind: 'dot', step }, geometry: { type: 'MultiPoint', coordinates } });
  return {
    data: { type: 'FeatureCollection', features },
    bounds: extent([...all, ...usable.map((p): Position => [p.lon, p.lat])]),
    pins: usable,
  };
}

/** A longitude difference as 0 to 360 going east. */
const turn = (d: number): number => ((d % 360) + 360) % 360;

/** The western edge of the shortest arc that holds every longitude: just after the widest empty stretch. */
function westOf(lons: number[]): number {
  const sorted = lons.map((l) => nearest(l, 0)).sort((a, b) => a - b);
  let west = sorted[0]!;
  let widest = turn(west - sorted[sorted.length - 1]!) || 360;
  for (let i = 1; i < sorted.length; i++) {
    const empty = sorted[i]! - sorted[i - 1]!;
    if (empty > widest) {
      widest = empty;
      west = sorted[i]!;
    }
  }
  return west;
}

// A loop, not Math.min(...all): a long path has more points than a call takes arguments.
function extent(all: readonly Position[]): MapBounds | null {
  if (!all.length) return null;
  const b: MapBounds = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [lon, lat] of all) {
    if (lon < b[0]) b[0] = lon;
    if (lat < b[1]) b[1] = lat;
    if (lon > b[2]) b[2] = lon;
    if (lat > b[3]) b[3] = lat;
  }
  return b;
}

/** True when two paths hold the same points, so a path rebuilt on every render is not drawn again. */
export function sameMapPath(a: MapPath = [], b: MapPath = []): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  return a.every((p, i) => {
    const q = b[i];
    if (!p || !q) return !p && !q;
    return p.lat === q.lat && p.lon === q.lon && (p.value ?? null) === (q.value ?? null) && !p.gap === !q.gap;
  });
}

/** True when two pin lists are the same. */
export function sameMapPins(a: readonly MapPin[] = [], b: readonly MapPin[] = []): boolean {
  if (a === b) return true;
  return a.length === b.length && a.every((p, i) => p.lat === b[i]!.lat && p.lon === b[i]!.lon && p.kind === b[i]!.kind && p.label === b[i]!.label);
}

/** Room around the path for the pin labels, the buttons (top end, which is the left in right-to-left pages) and the credit (bottom), at most a quarter of
 *  the box on each side so a short or narrow map still has a middle to fit into. */
export function mapFitPadding(width: number, height: number): { top: number; right: number; bottom: number; left: number } {
  const x = (want: number) => Math.min(want, Math.floor(width / 4));
  const y = (want: number) => Math.min(want, Math.floor(height / 4));
  return { top: y(48), right: x(64), bottom: y(56), left: x(64) };
}

/** A resolved CSS color as MapLibre reads it: browsers report a color-mix in srgb as `color(srgb r g b)`, which its
 *  parser does not know. Parts outside 0 to 1 (a mix past what srgb can show) are clipped. */
export function mapGlColor(css: string): string {
  const m = /^color\(srgb\s+([\d.e+-]+)\s+([\d.e+-]+)\s+([\d.e+-]+)/.exec(css);
  if (!m) return css;
  return `rgb(${m.slice(1, 4).map((v) => Math.round(Math.min(1, Math.max(0, Number(v))) * 255)).join(', ')})`;
}

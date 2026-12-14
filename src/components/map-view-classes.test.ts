import { describe, expect, it } from 'vitest';
import { hasMapPlot, MAP_RAMP_STEPS, mapFitPadding, mapGlColor, mapPathColor, mapPlot, sameMapPath, sameMapPins, type MapPathPoint, type MapPin } from './map-view-classes';

const pt = (lon: number, lat = 0, value?: number | null): MapPathPoint => ({ lon, lat, value });
const pin = (lon: number, lat = 0): MapPin => ({ lon, lat, kind: 'point', label: 'x' });
const lines = (p: ReturnType<typeof mapPlot>) => p.data.features.filter((f) => f.properties.kind === 'line');
const dots = (p: ReturnType<typeof mapPlot>) => p.data.features.filter((f) => f.properties.kind === 'dot');

describe('mapPathColor', () => {
  it('runs through the stops, clamps, and is neutral without a value', () => {
    expect(mapPathColor(0)).toBe('var(--nish-indigo)');
    expect(mapPathColor(-3)).toBe('var(--nish-indigo)');
    expect(mapPathColor(1 / 3)).toBe('var(--nish-teal)');
    expect(mapPathColor(0.5)).toBe('color-mix(in oklch, var(--nish-amber) 50%, var(--nish-teal))');
    expect(mapPathColor(1)).toBe('var(--nish-rose)');
    expect(mapPathColor(Infinity)).toBe('var(--nish-rose)');
    for (const v of [null, undefined, NaN]) expect(mapPathColor(v)).toBe('var(--nish-hi3)');
  });
});

describe('mapPlot', () => {
  it('joins neighbours of one color into one run and shares the point where the color changes', () => {
    const p = mapPlot([pt(0, 0, 0), pt(1, 0, 0), pt(2, 0, 0), pt(3, 0, 1), pt(4, 0, 1)]);
    expect(lines(p)).toEqual([
      { type: 'Feature', properties: { kind: 'line', step: 0 }, geometry: { type: 'MultiLineString', coordinates: [[[0, 0], [1, 0], [2, 0]]] } },
      { type: 'Feature', properties: { kind: 'line', step: 8 }, geometry: { type: 'MultiLineString', coordinates: [[[2, 0], [3, 0]]] } },
      { type: 'Feature', properties: { kind: 'line', step: 15 }, geometry: { type: 'MultiLineString', coordinates: [[[3, 0], [4, 0]]] } },
    ]);
    expect(p.bounds).toEqual([0, 0, 4, 0]);
  });

  it('is neutral where neither end has a value, and takes the known end otherwise', () => {
    expect(lines(mapPlot([pt(0), pt(1, 0, null)])).map((f) => f.properties.step)).toEqual([-1]);
    expect(lines(mapPlot([pt(0, 0, 1), pt(1, 0, null)])).map((f) => f.properties.step)).toEqual([MAP_RAMP_STEPS - 1]);
  });

  it('breaks at a null entry, a gap point and an unusable position', () => {
    for (const path of [
      [pt(0), pt(1), null, pt(2), pt(3)],
      [pt(0), pt(1), { ...pt(2), gap: true }, pt(3)],
      [pt(0), pt(1), pt(NaN), pt(2), pt(3)],
      [pt(0), pt(1), pt(1, 91), pt(2), pt(3)],
    ]) {
      expect(lines(mapPlot(path))[0]!.geometry.coordinates).toEqual([[[0, 0], [1, 0]], [[2, 0], [3, 0]]]);
    }
  });

  it('draws one point, and identical points, as one dot', () => {
    for (const path of [[pt(5, 6, 1)], Array.from({ length: 50 }, () => pt(5, 6, 1))]) {
      const p = mapPlot(path);
      expect(lines(p)).toEqual([]);
      expect(dots(p)).toEqual([{ type: 'Feature', properties: { kind: 'dot', step: 15 }, geometry: { type: 'MultiPoint', coordinates: [[5, 6]] } }]);
      expect(p.bounds).toEqual([5, 6, 5, 6]);
    }
  });

  it('has nothing without a usable point', () => {
    for (const path of [undefined, [], [null], [pt(NaN), pt(0, 200)]]) {
      expect(mapPlot(path)).toEqual({ data: { type: 'FeatureCollection', features: [] }, bounds: null, pins: [] });
      expect(hasMapPlot(path, [])).toBe(false);
    }
    expect(hasMapPlot([null, pt(1)], undefined)).toBe(true);
    expect(hasMapPlot([], [pin(1)])).toBe(true);
  });

  it('crosses the antimeridian in one short line, either way, with the pins beside it', () => {
    const east = mapPlot([pt(178), pt(-179)], [pin(-179), pin(178)]);
    expect(east.bounds).toEqual([178, 0, 181, 0]);
    expect(east.pins.map((p) => p.lon)).toEqual([181, 178]);
    const west = mapPlot([pt(-179), pt(179)]);
    expect(west.bounds![2] - west.bounds![0]).toBe(2);
    // Going round more than once keeps the middle on the main world.
    const around = mapPlot(Array.from({ length: 41 }, (_, i) => pt(((i * 20 + 180) % 360) - 180)));
    expect(around.bounds![2] - around.bounds![0]).toBe(800);
    expect(Math.abs(around.bounds![0] + around.bounds![2]) / 2).toBeLessThanOrEqual(180);
  });

  it('frames pins alone by the shortest arc', () => {
    expect(mapPlot([], [pin(-179), pin(179)]).bounds).toEqual([179, 0, 181, 0]);
    expect(mapPlot([], [pin(0), pin(100), pin(-100)]).bounds).toEqual([-100, 0, 100, 0]);
    expect(mapPlot([], [pin(7, 8)]).bounds).toEqual([7, 8, 7, 8]);
    expect(mapPlot([], [pin(NaN), pin(7, 8)]).pins).toHaveLength(1);
  });

  it('keeps 20,000 points to a bounded number of features and loses no segment', () => {
    const path = Array.from({ length: 20_000 }, (_, i) => pt(i / 1000, Math.sin(i), i % 7 ? Math.abs(Math.sin(i / 3)) : null));
    const p = mapPlot(path);
    expect(p.data.features.length).toBeLessThanOrEqual(2 * (MAP_RAMP_STEPS + 1));
    const segments = lines(p).flatMap((f) => f.geometry.coordinates as unknown[][]).reduce((n, run) => n + run.length - 1, 0);
    expect(segments).toBe(19_999);
    expect(p.bounds![2]).toBeCloseTo(19.999);
  });
});

describe('comparing, padding and colors', () => {
  it('sameMapPath and sameMapPins compare the content', () => {
    expect(sameMapPath([pt(1), null], [pt(1, 0, null), null])).toBe(true);
    expect(sameMapPath([pt(1)], [pt(1, 0, 0.5)])).toBe(false);
    expect(sameMapPath([pt(1)], [null])).toBe(false);
    expect(sameMapPath([pt(1)], [{ ...pt(1), gap: true }])).toBe(false);
    expect(sameMapPath(undefined, [])).toBe(true);
    expect(sameMapPins([pin(1)], [pin(1)])).toBe(true);
    expect(sameMapPins([pin(1)], [{ ...pin(1), label: 'y' }])).toBe(false);
  });

  it('mapFitPadding leaves half of a small box free', () => {
    expect(mapFitPadding(1000, 600)).toEqual({ top: 48, right: 64, bottom: 56, left: 64 });
    expect(mapFitPadding(100, 80)).toEqual({ top: 20, right: 25, bottom: 20, left: 25 });
  });

  it('mapGlColor rewrites color(srgb) and leaves the rest', () => {
    expect(mapGlColor('color(srgb 1 0.5 -0.02)')).toBe('rgb(255, 128, 0)');
    expect(mapGlColor('color(srgb 1e-7 1.2 0.2 / 1)')).toBe('rgb(0, 255, 51)');
    expect(mapGlColor('rgb(1, 2, 3)')).toBe('rgb(1, 2, 3)');
  });
});

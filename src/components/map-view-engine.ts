'use client';
import type * as MapLibre from 'maplibre-gl';
import { cn } from '../cn';
import { onThemeChange, readToken } from '../theme';
import { warnDev } from './display-classes';
import { lazyModule } from './lazy-module';
import { MAP_RAMP_STEPS, mapFitPadding, mapGlColor, mapPathColor, mapPlot, sameMapPath, sameMapPins, type MapPath, type MapPin, type MapPlot } from './map-view-classes';

type Lib = typeof MapLibre;

/** maplibre-gl is an optional peer: only this import() names it, and it runs when a map mounts. */
const library = /* @__PURE__ */ lazyModule<Lib>(() => import('maplibre-gl'));

const SOURCE = 'nish-path';
const CASING = 'nish-path-casing';
const LINE = 'nish-path-line';
const DOT = 'nish-path-dot';
/** Source and layer ids of the picture tiles; a number follows, because two are on the map while one replaces the other. */
const OVERLAY = 'nish-overlay-';
/** One place, or a very short path, stops here instead of at the closest zoom. */
const FIT_MAX_ZOOM = 15;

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

/** The whole address, with its {z}, {x} and {y} left alone: MapLibre takes no relative ones. */
const tileAddress = (url: string): string => {
  try {
    return new URL(url, document.baseURI).href.replace(/%7B/gi, '{').replace(/%7D/gi, '}');
  } catch {
    return url;
  }
};
const overlayOpacity = (v: MapOverlay): number => Math.min(1, Math.max(0, v.opacity ?? 0.6));
/** The same pictures: only the opacity may differ. */
const samePictures = (a: MapOverlay, b: MapOverlay): boolean =>
  a.tiles === b.tiles && a.minZoom === b.minZoom && a.maxZoom === b.maxZoom && a.tileSize === b.tileSize && a.attribution === b.attribution;

export type MapEngineState = 'loading' | 'ready' | 'failed';

export interface MapEngineOptions {
  /** The empty element MapLibre fills. */
  container: HTMLElement;
  styles: { light: string; dark: string };
  workerUrl: string;
  path: MapPath | undefined;
  pins: readonly MapPin[] | undefined;
  overlay: MapOverlay | null | undefined;
  /** The closest the map goes by itself. */
  maxFitZoom: number | undefined;
  /** MapLibre's own words, by its locale keys. */
  locale: Record<string, string>;
  onState: (state: MapEngineState) => void;
}

export interface MapEngine {
  update: (path: MapPath | undefined, pins: readonly MapPin[] | undefined) => void;
  overlay: (next: MapOverlay | null | undefined) => void;
  maxFitZoom: (zoom: number | undefined) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  fit: () => void;
  destroy: () => void;
}

/** The worker's full address, or null when it is on another origin: MapLibre would wrap that one in a blob: worker. */
function workerAddress(url: string): string | null {
  try {
    const full = new URL(url, document.baseURI);
    return url && full.origin === location.origin ? full.href : null;
  } catch {
    return null;
  }
}

/** The scheme of the nearest themed element, so a map inside a themed subtree gets that subtree's style. */
const isLight = (el: HTMLElement): boolean => el.closest('[data-scheme]')?.getAttribute('data-scheme') === 'light';

/** Everything MapView does with MapLibre. It owns at most one map (one WebGL context) and gives it back on failure
 *  and on destroy(), which is safe at any moment, the load included. */
export function createMapEngine(o: MapEngineOptions): MapEngine {
  const { container } = o;
  let { path, pins, overlay, maxFitZoom } = o;
  let overlayIds: string[] = []; // oldest first; more than one only while the newest is still loading
  let overlayCount = 0;
  let laid: MapOverlay | null | undefined; // what overlayIds show or are loading
  let plot: MapPlot = mapPlot(path, pins);
  let lib: Lib | null = null;
  let map: MapLibre.Map | null = null;
  let markers: MapLibre.Marker[] = [];
  let styleUrl = '';
  let styleReady = false;
  let shown = false;
  let failed = false;
  let touched = false; // the reader moved the map, so new data and resizes leave the view alone
  let attempt = 0; // a load that finishes for an older attempt is dropped

  const styleFor = () => (isLight(container) ? o.styles.light : o.styles.dark);

  const stop = () => {
    attempt++;
    styleReady = false;
    shown = false;
    const old = map;
    map = null;
    overlayIds = [];
    for (const m of markers) m.remove();
    markers = [];
    old?.remove(); // releases the WebGL context at once
  };

  const fail = (why: string) => {
    // No address in the message: a style or tile URL can say which place is being looked at.
    warnDev(`<MapView> shows its fallback: ${why}.`);
    failed = true;
    stop();
    o.onState('failed');
  };

  const fitOptions = () => ({ padding: mapFitPadding(container.clientWidth, container.clientHeight), maxZoom: maxFitZoom ?? FIT_MAX_ZOOM });
  const fit = (animate: boolean) => {
    if (map && plot.bounds) map.fitBounds(plot.bounds, { ...fitOptions(), linear: true, duration: animate ? 300 : 0 });
  };

  /** The theme's colors as MapLibre can read them, resolved where the map sits. */
  const colors = () => {
    const read = (css: string, token: string) => {
      // A new element for each color: base.css gives everything a tiny transition under reduced motion, and a probe
      // used twice would still report the color it is leaving.
      const probe = document.createElement('i');
      // Mixed with itself in srgb, whatever space the color was made in, so it resolves to a form mapGlColor reads.
      probe.style.color = `color-mix(in srgb, ${css}, ${css})`;
      container.append(probe);
      const color = mapGlColor(getComputedStyle(probe).color);
      probe.remove();
      return color || readToken(token);
    };
    const line: unknown[] = ['match', ['get', 'step']];
    for (let i = 0; i < MAP_RAMP_STEPS; i++) line.push(i, read(mapPathColor(i / (MAP_RAMP_STEPS - 1)), 'accent'));
    line.push(read(mapPathColor(null), 'hi3'));
    const edge = read('var(--nish-surface)', 'surface');
    return { line: line as MapLibre.ExpressionSpecification, edge };
  };

  const recolor = () => {
    if (!map || !styleReady) return;
    const { line, edge } = colors();
    map.setPaintProperty(CASING, 'line-color', edge);
    map.setPaintProperty(LINE, 'line-color', line);
    map.setPaintProperty(DOT, 'circle-color', line);
    map.setPaintProperty(DOT, 'circle-stroke-color', edge);
  };

  const dropOverlays = (keep: number) => {
    for (const id of overlayIds.splice(0, overlayIds.length - keep)) {
      map?.removeLayer(id);
      map?.removeSource(id);
    }
  };

  /** Puts the pictures on the map. With others already there the new ones load unseen, and `settleOverlay` swaps them. */
  const layOverlay = () => {
    if (!map || !styleReady) return;
    laid = overlay;
    if (!overlay) return dropOverlays(0);
    // A third set while the second still loads: the second was never seen, so it goes and the first stays up.
    if (overlayIds.length > 1) {
      const unseen = overlayIds.pop()!;
      map.removeLayer(unseen);
      map.removeSource(unseen);
    }
    const id = `${OVERLAY}${++overlayCount}`;
    const { tiles, minZoom, maxZoom, tileSize, attribution } = overlay;
    map.addSource(id, {
      type: 'raster',
      tiles: [tileAddress(tiles)],
      tileSize: tileSize ?? 256,
      ...(minZoom !== undefined && { minzoom: minZoom }),
      ...(maxZoom !== undefined && { maxzoom: maxZoom }),
      ...(attribution && { attribution }),
    });
    map.addLayer({ id, type: 'raster', source: id, paint: { 'raster-opacity': overlayIds.length ? 0 : overlayOpacity(overlay), 'raster-fade-duration': 0 } }, CASING);
    overlayIds.push(id);
  };

  /** The map has drawn everything it will, missing tiles included: the newest pictures take over. */
  const settleOverlay = () => {
    if (!map || !styleReady || !overlay || overlayIds.length < 2) return;
    map.setPaintProperty(overlayIds[overlayIds.length - 1]!, 'raster-opacity', overlayOpacity(overlay));
    dropOverlays(1);
  };

  /** Adds the path to a style that has just loaded. A style restored after a lost context already has it. */
  const draw = () => {
    if (!map) return;
    const source = map.getSource<MapLibre.GeoJSONSource>(SOURCE);
    if (source) {
      source.setData(plot.data);
      recolor();
      return;
    }
    const { line, edge } = colors();
    // Under the labels that close the style, so street names stay readable.
    const layers = map.getStyle().layers;
    let top = layers.length;
    while (top > 0 && layers[top - 1]!.type === 'symbol') top--;
    const before = layers[top]?.id;
    const round = { 'line-cap': 'round', 'line-join': 'round' } as const;
    const width = (wide: number): MapLibre.ExpressionSpecification => ['interpolate', ['linear'], ['zoom'], 8, 3 + wide, 15, 5 + wide];
    map.addSource(SOURCE, { type: 'geojson', data: plot.data });
    map.addLayer({ id: CASING, type: 'line', source: SOURCE, filter: ['==', ['get', 'kind'], 'line'], layout: round, paint: { 'line-color': edge, 'line-width': width(4) } }, before);
    map.addLayer({ id: LINE, type: 'line', source: SOURCE, filter: ['==', ['get', 'kind'], 'line'], layout: round, paint: { 'line-color': line, 'line-width': width(0) } }, before);
    map.addLayer(
      { id: DOT, type: 'circle', source: SOURCE, filter: ['==', ['get', 'kind'], 'dot'], paint: { 'circle-radius': 6, 'circle-color': line, 'circle-stroke-width': 2, 'circle-stroke-color': edge } },
      before,
    );
  };

  const pin = () => {
    for (const m of markers) m.remove();
    if (!map || !lib) return;
    const { Marker } = lib;
    const on = map;
    markers = plot.pins.map((p) => {
      const above = p.kind === 'start';
      // The mark's middle, not the element's edge, sits on the place: half of the 16px mark.
      return new Marker({ element: pinElement(p), anchor: above ? 'bottom' : 'top', offset: [0, above ? 8 : -8] }).setLngLat([p.lon, p.lat]).addTo(on);
    });
  };

  const build = (l: Lib) => {
    styleUrl = styleFor();
    const m = new l.Map({
      container,
      style: styleUrl,
      bounds: plot.bounds ?? undefined,
      fitBoundsOptions: fitOptions(),
      attributionControl: { compact: false },
      cooperativeGestures: true,
      // North stays up: there is no compass to turn it back with.
      dragRotate: false,
      touchPitch: false,
      pitchWithRotate: false,
      locale: o.locale,
    });
    map = m;
    m.touchZoomRotate.disableRotation();
    m.keyboard.disableRotation();
    m.on('style.load', () => {
      styleReady = true;
      // A style restored after a lost context still has the pictures; a new style has none of them.
      const kept = map?.getSource(SOURCE) !== undefined;
      draw();
      if (!kept) overlayIds = [];
      if (!kept || laid !== overlay) layOverlay();
    });
    m.on('sourcedata', (e) => {
      // Our own source is cut up in the worker, so this also says the worker runs. Tiles may still be on their way.
      if (shown || !styleReady || e.sourceId !== SOURCE || !e.isSourceLoaded) return;
      shown = true;
      o.onState('ready');
    });
    m.on('idle', () => {
      if (map === m) settleOverlay();
    });
    m.on('error', () => {
      // Before the style is in, an error is the style's own. After it, a missing tile only leaves a blank square.
      if (map === m && !styleReady) fail('the map style did not load');
    });
    m.on('webglcontextlost', () => {
      if (map !== m) return;
      styleReady = false;
      shown = false;
      o.onState('loading'); // MapLibre reloads the style if the browser gives the context back
    });
    m.on('movestart', (e) => {
      if (e.originalEvent) touched = true;
    });
    m.on('resize', () => {
      if (map === m && !touched) fit(false);
    });
    dress(container);
    pin();
    if (getComputedStyle(m.getCanvas()).position !== 'absolute') {
      warnDev("<MapView> needs MapLibre's stylesheet: load maplibre-gl/dist/maplibre-gl.css next to the component.");
    }
  };

  const start = () => {
    failed = false;
    const mine = ++attempt;
    if (typeof WebGL2RenderingContext === 'undefined') return fail('this browser has no WebGL2');
    const worker = workerAddress(o.workerUrl);
    if (!worker) return fail('workerUrl is empty or on another origin');
    library.load().then(
      (l) => {
        if (mine !== attempt) return;
        lib = l;
        try {
          l.setWorkerUrl(worker);
          build(l);
        } catch {
          fail('the map could not start (WebGL2 may be off)');
        }
      },
      () => {
        if (mine === attempt) fail('maplibre-gl could not be loaded');
      },
    );
  };

  const offTheme = onThemeChange(() => {
    if (failed) {
      o.onState('loading');
      start();
      return;
    }
    if (!map) return;
    const next = styleFor();
    if (next === styleUrl) {
      recolor();
      return;
    }
    styleUrl = next;
    styleReady = false;
    map.setStyle(next, { diff: false });
  });

  start();

  return {
    update(nextPath, nextPins) {
      const path2 = !sameMapPath(path, nextPath);
      const pins2 = !sameMapPins(pins, nextPins);
      path = nextPath;
      pins = nextPins;
      if (!path2 && !pins2) return;
      const was = String(plot.bounds);
      plot = mapPlot(path, pins);
      if (!map) return;
      if (styleReady && path2) map.getSource<MapLibre.GeoJSONSource>(SOURCE)?.setData(plot.data);
      pin();
      if (!touched && String(plot.bounds) !== was) fit(false);
    },
    overlay(next) {
      const was = overlay;
      overlay = next;
      if (was && next && samePictures(was, next)) {
        // Unseen pictures stay unseen: settleOverlay gives them the new opacity.
        if (map && styleReady && overlayIds[0] && overlayOpacity(was) !== overlayOpacity(next)) map.setPaintProperty(overlayIds[0], 'raster-opacity', overlayOpacity(next));
        return;
      }
      if (was || next) layOverlay();
    },
    maxFitZoom(zoom) {
      if (zoom === maxFitZoom) return;
      maxFitZoom = zoom;
      if (!touched) fit(false);
    },
    zoomIn() {
      touched = true;
      map?.zoomIn();
    },
    zoomOut() {
      touched = true;
      map?.zoomOut();
    },
    fit() {
      touched = false;
      fit(true);
    },
    destroy() {
      offTheme();
      stop();
    },
  };
}

/** Puts theme roles on the two pieces of MapLibre's own interface that show: the credit and the gesture hint. */
function dress(container: HTMLElement): void {
  const add = (selector: string, classes: string) => container.querySelector(selector)?.classList.add(...classes.split(' '));
  add('.maplibregl-ctrl-attrib', 'rounded-ss-md bg-th-surface! text-th-hi2! [&_a]:text-th-hi! [&_a]:underline!');
  add('.maplibregl-cooperative-gesture-screen', 'bg-th-invert-bg/85! text-th-invert-text! text-center');
}

const MARK = 'block size-4 shrink-0 shadow-card forced-colors:border-[CanvasText]';

function pinElement(p: MapPin): HTMLElement {
  const el = document.createElement('div');
  el.className = cn('pointer-events-none flex items-center gap-0.5', p.kind === 'start' ? 'flex-col-reverse' : 'flex-col');
  el.dataset.pin = p.kind;
  const mark = document.createElement('span');
  mark.className = cn(
    MARK,
    p.kind === 'start' && 'rounded-full border-4 border-th-accent bg-th-surface',
    p.kind === 'end' && 'rounded-xs border-2 border-th-surface bg-th-accent',
    p.kind === 'point' && 'rounded-full border-2 border-th-surface bg-th-hi',
  );
  el.append(mark);
  if (p.label) {
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', p.label);
    const text = document.createElement('span');
    text.className = 'max-w-32 truncate rounded-sm border border-th-line bg-th-surface px-1.5 py-0.5 text-xs font-medium text-th-hi shadow-card';
    text.textContent = p.label;
    el.append(text);
  } else el.setAttribute('aria-hidden', 'true');
  return el;
}

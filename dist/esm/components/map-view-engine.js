"use client";

// src/components/map-view-engine.ts
import { cn } from "../cn.js";
import { onThemeChange, readToken } from "../theme.js";
import { warnDev } from "./display-classes.js";
import { lazyModule } from "./lazy-module.js";
import { MAP_RAMP_STEPS, mapFitPadding, mapGlColor, mapPathColor, mapPlot, sameMapPath, sameMapPins } from "./map-view-classes.js";
var library = /* @__PURE__ */ lazyModule(() => import("maplibre-gl"));
var SOURCE = "nish-path";
var CASING = "nish-path-casing";
var LINE = "nish-path-line";
var DOT = "nish-path-dot";
var OVERLAY = "nish-overlay-";
var FIT_MAX_ZOOM = 15;
var tileAddress = (url) => {
  try {
    return new URL(url, document.baseURI).href.replace(/%7B/gi, "{").replace(/%7D/gi, "}");
  } catch {
    return url;
  }
};
var overlayOpacity = (v) => Math.min(1, Math.max(0, v.opacity ?? 0.6));
var samePictures = (a, b) => a.tiles === b.tiles && a.minZoom === b.minZoom && a.maxZoom === b.maxZoom && a.tileSize === b.tileSize && a.attribution === b.attribution;
function workerAddress(url) {
  try {
    const full = new URL(url, document.baseURI);
    return url && full.origin === location.origin ? full.href : null;
  } catch {
    return null;
  }
}
var isLight = (el) => el.closest("[data-scheme]")?.getAttribute("data-scheme") === "light";
function createMapEngine(o) {
  const { container } = o;
  let { path, pins, overlay, maxFitZoom } = o;
  let overlayIds = [];
  let overlayCount = 0;
  let laid;
  let plot = mapPlot(path, pins);
  let lib = null;
  let map = null;
  let markers = [];
  let styleUrl = "";
  let styleReady = false;
  let shown = false;
  let failed = false;
  let touched = false;
  let attempt = 0;
  const styleFor = () => isLight(container) ? o.styles.light : o.styles.dark;
  const stop = () => {
    attempt++;
    styleReady = false;
    shown = false;
    const old = map;
    map = null;
    overlayIds = [];
    for (const m of markers) m.remove();
    markers = [];
    old?.remove();
  };
  const fail = (why) => {
    warnDev(`<MapView> shows its fallback: ${why}.`);
    failed = true;
    stop();
    o.onState("failed");
  };
  const fitOptions = () => ({ padding: mapFitPadding(container.clientWidth, container.clientHeight), maxZoom: maxFitZoom ?? FIT_MAX_ZOOM });
  const fit = (animate) => {
    if (map && plot.bounds) map.fitBounds(plot.bounds, { ...fitOptions(), linear: true, duration: animate ? 300 : 0 });
  };
  const colors = () => {
    const read = (css, token) => {
      const probe = document.createElement("i");
      probe.style.color = `color-mix(in srgb, ${css}, ${css})`;
      container.append(probe);
      const color = mapGlColor(getComputedStyle(probe).color);
      probe.remove();
      return color || readToken(token);
    };
    const line = ["match", ["get", "step"]];
    for (let i = 0; i < MAP_RAMP_STEPS; i++) line.push(i, read(mapPathColor(i / (MAP_RAMP_STEPS - 1)), "accent"));
    line.push(read(mapPathColor(null), "hi3"));
    const edge = read("var(--nish-surface)", "surface");
    return { line, edge };
  };
  const recolor = () => {
    if (!map || !styleReady) return;
    const { line, edge } = colors();
    map.setPaintProperty(CASING, "line-color", edge);
    map.setPaintProperty(LINE, "line-color", line);
    map.setPaintProperty(DOT, "circle-color", line);
    map.setPaintProperty(DOT, "circle-stroke-color", edge);
  };
  const dropOverlays = (keep) => {
    for (const id of overlayIds.splice(0, overlayIds.length - keep)) {
      map?.removeLayer(id);
      map?.removeSource(id);
    }
  };
  const layOverlay = () => {
    if (!map || !styleReady) return;
    laid = overlay;
    if (!overlay) return dropOverlays(0);
    if (overlayIds.length > 1) {
      const unseen = overlayIds.pop();
      map.removeLayer(unseen);
      map.removeSource(unseen);
    }
    const id = `${OVERLAY}${++overlayCount}`;
    const { tiles, minZoom, maxZoom, tileSize, attribution } = overlay;
    map.addSource(id, {
      type: "raster",
      tiles: [tileAddress(tiles)],
      tileSize: tileSize ?? 256,
      ...minZoom !== void 0 && { minzoom: minZoom },
      ...maxZoom !== void 0 && { maxzoom: maxZoom },
      ...attribution && { attribution }
    });
    map.addLayer({ id, type: "raster", source: id, paint: { "raster-opacity": overlayIds.length ? 0 : overlayOpacity(overlay), "raster-fade-duration": 0 } }, CASING);
    overlayIds.push(id);
  };
  const settleOverlay = () => {
    if (!map || !styleReady || !overlay || overlayIds.length < 2) return;
    map.setPaintProperty(overlayIds[overlayIds.length - 1], "raster-opacity", overlayOpacity(overlay));
    dropOverlays(1);
  };
  const draw = () => {
    if (!map) return;
    const source = map.getSource(SOURCE);
    if (source) {
      source.setData(plot.data);
      recolor();
      return;
    }
    const { line, edge } = colors();
    const layers = map.getStyle().layers;
    let top = layers.length;
    while (top > 0 && layers[top - 1].type === "symbol") top--;
    const before = layers[top]?.id;
    const round = { "line-cap": "round", "line-join": "round" };
    const width = (wide) => ["interpolate", ["linear"], ["zoom"], 8, 3 + wide, 15, 5 + wide];
    map.addSource(SOURCE, { type: "geojson", data: plot.data });
    map.addLayer({ id: CASING, type: "line", source: SOURCE, filter: ["==", ["get", "kind"], "line"], layout: round, paint: { "line-color": edge, "line-width": width(4) } }, before);
    map.addLayer({ id: LINE, type: "line", source: SOURCE, filter: ["==", ["get", "kind"], "line"], layout: round, paint: { "line-color": line, "line-width": width(0) } }, before);
    map.addLayer(
      { id: DOT, type: "circle", source: SOURCE, filter: ["==", ["get", "kind"], "dot"], paint: { "circle-radius": 6, "circle-color": line, "circle-stroke-width": 2, "circle-stroke-color": edge } },
      before
    );
  };
  const pin = () => {
    for (const m of markers) m.remove();
    if (!map || !lib) return;
    const { Marker } = lib;
    const on = map;
    markers = plot.pins.map((p) => {
      const above = p.kind === "start";
      return new Marker({ element: pinElement(p), anchor: above ? "bottom" : "top", offset: [0, above ? 8 : -8] }).setLngLat([p.lon, p.lat]).addTo(on);
    });
  };
  const build = (l) => {
    styleUrl = styleFor();
    const m = new l.Map({
      container,
      style: styleUrl,
      bounds: plot.bounds ?? void 0,
      fitBoundsOptions: fitOptions(),
      attributionControl: { compact: false },
      cooperativeGestures: true,
      // North stays up: there is no compass to turn it back with.
      dragRotate: false,
      touchPitch: false,
      pitchWithRotate: false,
      locale: o.locale
    });
    map = m;
    m.touchZoomRotate.disableRotation();
    m.keyboard.disableRotation();
    m.on("style.load", () => {
      styleReady = true;
      const kept = map?.getSource(SOURCE) !== void 0;
      draw();
      if (!kept) overlayIds = [];
      if (!kept || laid !== overlay) layOverlay();
    });
    m.on("sourcedata", (e) => {
      if (shown || !styleReady || e.sourceId !== SOURCE || !e.isSourceLoaded) return;
      shown = true;
      o.onState("ready");
    });
    m.on("idle", () => {
      if (map === m) settleOverlay();
    });
    m.on("error", () => {
      if (map === m && !styleReady) fail("the map style did not load");
    });
    m.on("webglcontextlost", () => {
      if (map !== m) return;
      styleReady = false;
      shown = false;
      o.onState("loading");
    });
    m.on("movestart", (e) => {
      if (e.originalEvent) touched = true;
    });
    m.on("resize", () => {
      if (map === m && !touched) fit(false);
    });
    dress(container);
    pin();
    if (getComputedStyle(m.getCanvas()).position !== "absolute") {
      warnDev("<MapView> needs MapLibre's stylesheet: load maplibre-gl/dist/maplibre-gl.css next to the component.");
    }
  };
  const start = () => {
    failed = false;
    const mine = ++attempt;
    if (typeof WebGL2RenderingContext === "undefined") return fail("this browser has no WebGL2");
    const worker = workerAddress(o.workerUrl);
    if (!worker) return fail("workerUrl is empty or on another origin");
    library.load().then(
      (l) => {
        if (mine !== attempt) return;
        lib = l;
        try {
          l.setWorkerUrl(worker);
          build(l);
        } catch {
          fail("the map could not start (WebGL2 may be off)");
        }
      },
      () => {
        if (mine === attempt) fail("maplibre-gl could not be loaded");
      }
    );
  };
  const offTheme = onThemeChange(() => {
    if (failed) {
      o.onState("loading");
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
      if (styleReady && path2) map.getSource(SOURCE)?.setData(plot.data);
      pin();
      if (!touched && String(plot.bounds) !== was) fit(false);
    },
    overlay(next) {
      const was = overlay;
      overlay = next;
      if (was && next && samePictures(was, next)) {
        if (map && styleReady && overlayIds[0] && overlayOpacity(was) !== overlayOpacity(next)) map.setPaintProperty(overlayIds[0], "raster-opacity", overlayOpacity(next));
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
    }
  };
}
function dress(container) {
  const add = (selector, classes) => container.querySelector(selector)?.classList.add(...classes.split(" "));
  add(".maplibregl-ctrl-attrib", "rounded-ss-md bg-th-surface! text-th-hi2! [&_a]:text-th-hi! [&_a]:underline!");
  add(".maplibregl-cooperative-gesture-screen", "bg-th-invert-bg/85! text-th-invert-text! text-center");
}
var MARK = "block size-4 shrink-0 shadow-card forced-colors:border-[CanvasText]";
function pinElement(p) {
  const el = document.createElement("div");
  el.className = cn("pointer-events-none flex items-center gap-0.5", p.kind === "start" ? "flex-col-reverse" : "flex-col");
  el.dataset.pin = p.kind;
  const mark = document.createElement("span");
  mark.className = cn(
    MARK,
    p.kind === "start" && "rounded-full border-4 border-th-accent bg-th-surface",
    p.kind === "end" && "rounded-xs border-2 border-th-surface bg-th-accent",
    p.kind === "point" && "rounded-full border-2 border-th-surface bg-th-hi"
  );
  el.append(mark);
  if (p.label) {
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", p.label);
    const text = document.createElement("span");
    text.className = "max-w-32 truncate rounded-sm border border-th-line bg-th-surface px-1.5 py-0.5 text-xs font-medium text-th-hi shadow-card";
    text.textContent = p.label;
    el.append(text);
  } else el.setAttribute("aria-hidden", "true");
  return el;
}
export {
  createMapEngine
};

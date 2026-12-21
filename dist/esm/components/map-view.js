"use client";

// src/components/map-view.tsx
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "../cn.js";
import { MinusIcon, PlusIcon, Maximize2Icon } from "./icons.js";
import { createMapEngine } from "./map-view-engine.js";
import { hasMapPlot } from "./map-view-classes.js";
import { useLatest } from "./latest.js";
import { IconButton } from "./primitives.js";
import { useStrings } from "./provider.js";
import { CANVAS_STRINGS } from "./strings.js";
import { mapPathColor } from "./map-view-classes.js";
import { jsx, jsxs } from "react/jsx-runtime";
function MapView({ styles, workerUrl, path, pins, overlay, maxFitZoom, summary, fallback, height = 320, labels, className, style, ref, ...rest }) {
  const t = useStrings(CANVAS_STRINGS);
  const nameId = useId();
  const container = useRef(null);
  const engine = useRef(null);
  const [state, setState] = useState("loading");
  const input = useLatest({ path, pins, overlay, maxFitZoom, labels });
  const { light, dark } = styles;
  const plotted = hasMapPlot(path, pins);
  useEffect(() => {
    const el = container.current;
    if (!el || !plotted) return;
    const { path: p, pins: k, overlay: v, maxFitZoom: z, labels: l } = input.current;
    const own = createMapEngine({
      container: el,
      styles: { light, dark },
      workerUrl,
      path: p,
      pins: k,
      overlay: v,
      maxFitZoom: z,
      locale: {
        "Map.Title": l?.map ?? "Map. Arrow keys move it, plus and minus zoom.",
        "CooperativeGesturesHandler.MobileHelpText": l?.twoFingers ?? "Use two fingers to move the map",
        "CooperativeGesturesHandler.WindowsHelpText": l?.ctrlScroll ?? "Use Ctrl + scroll to zoom the map",
        "CooperativeGesturesHandler.MacHelpText": l?.commandScroll ?? "Use \u2318 + scroll to zoom the map"
      },
      onState: setState
    });
    engine.current = own;
    return () => {
      engine.current = null;
      own.destroy();
      setState("loading");
    };
  }, [plotted, light, dark, workerUrl, input]);
  useEffect(() => {
    engine.current?.update(path, pins);
  }, [path, pins]);
  useEffect(() => {
    engine.current?.overlay(overlay);
  }, [overlay]);
  useEffect(() => {
    engine.current?.maxFitZoom(maxFitZoom);
  }, [maxFitZoom]);
  const ready = plotted && state === "ready";
  const size = ready ? { height, ...style } : { minHeight: height, ...style };
  return /* @__PURE__ */ jsxs(
    "div",
    {
      ref,
      role: "group",
      "aria-labelledby": nameId,
      "data-state": plotted ? state : "empty",
      ...rest,
      className: cn("relative isolate w-full min-w-0 overflow-hidden rounded-lg border border-th-line bg-th-surface", className),
      style: size,
      children: [
        /* @__PURE__ */ jsx("p", { id: nameId, className: "sr-only", children: summary }),
        ready ? null : fallback,
        plotted ? (
          // Drawn at its real size behind the fallback, then shown. visibility also keeps it from the keyboard and screen
          // readers. It stays after a failure, so a theme change can try again in the same element.
          /* @__PURE__ */ jsxs("div", { className: cn("absolute inset-x-0 top-0", !ready && "invisible"), style: { height: ready ? "100%" : height }, children: [
            /* @__PURE__ */ jsx("div", { ref: container, className: "size-full [&_canvas]:focus-visible:-outline-offset-2" }),
            /* @__PURE__ */ jsxs("div", { className: "absolute end-2 top-2 z-10 flex flex-col rounded-md border border-th-line bg-th-surface shadow-card", children: [
              /* @__PURE__ */ jsx(IconButton, { label: t.zoomIn, className: "size-11", onClick: () => engine.current?.zoomIn(), children: /* @__PURE__ */ jsx(PlusIcon, {}) }),
              /* @__PURE__ */ jsx(IconButton, { label: t.zoomOut, className: "size-11", onClick: () => engine.current?.zoomOut(), children: /* @__PURE__ */ jsx(MinusIcon, {}) }),
              /* @__PURE__ */ jsx(IconButton, { label: t.fitToScreen, className: "size-11", onClick: () => engine.current?.fit(), children: /* @__PURE__ */ jsx(Maximize2Icon, {}) })
            ] })
          ] })
        ) : null
      ]
    }
  );
}
export {
  MapView,
  mapPathColor
};

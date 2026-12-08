"use client";

// src/components/charts.tsx
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState
} from "react";
import { cn } from "../cn.js";
import { CHART, seriesColor, tooltipStyle } from "../chart.js";
import { isRtl } from "./client.js";
import { niceTicks, STACKED_BAR_MAX_SERIES } from "./charts-classes.js";
import { chartNumber, decimateMinMax, mergeRefs } from "./data-classes.js";
import { Skeleton } from "./feedback.js";
import { useMediaQuery, useNarrow } from "./hooks.js";
import { ChevronLeftIcon, ChevronRightIcon } from "./icons.js";
import { IconButton } from "./primitives.js";
import { useNishContext, useStrings } from "./provider.js";
import { CALENDAR_VIEW_STRINGS, DISPLAY_STRINGS } from "./strings.js";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
function toneColor(tone, index) {
  if (!tone) return seriesColor(index);
  if (tone === "ok") return "var(--nish-ok-fill)";
  if (tone === "loss") return "var(--nish-loss-fill)";
  if (tone === "accent") return "var(--nish-accent)";
  return `var(--nish-${tone})`;
}
function useWidth() {
  const [el, setEl] = useState(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!el) {
      setWidth(0);
      return;
    }
    setWidth(el.clientWidth);
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return [setEl, width, el];
}
function useChartRtl(el) {
  const { dir } = useNishContext();
  const [measured, setMeasured] = useState(false);
  useEffect(() => {
    setMeasured(isRtl(el));
  }, [el, dir]);
  return dir ? dir === "rtl" : measured;
}
function xPos(x, xMin, xMax, padLeft, plotW, rtl) {
  const f = (x - xMin) / (xMax - xMin);
  return padLeft + (rtl ? 1 - f : f) * plotW;
}
function ticksBetween(min, max, count) {
  const n = Math.max(2, Math.floor(count));
  return Array.from({ length: n }, (_, i) => min + (max - min) * i / (n - 1));
}
var PAD_TOP = 10;
var PAD_BOTTOM = 24;
var PAD_RIGHT = 12;
function LineChart({
  data,
  series,
  height = 200,
  area,
  yFormat,
  xFormat,
  yTicks = 4,
  xTicks = 4,
  nice = false,
  baseline,
  tone,
  label,
  loading,
  empty,
  locale,
  className,
  ref,
  ...rest
}) {
  const t = useStrings(DISPLAY_STRINGS);
  const config = useNishContext();
  const loc = locale ?? config.locale ?? "en-US";
  const yFmt = yFormat ?? ((v) => chartNumber(v, loc));
  const xFmt = xFormat ?? ((v) => chartNumber(v, loc));
  const [wrapRef, width, wrapEl] = useWidth();
  const rootRef = useMemo(() => mergeRefs(wrapRef, ref), [wrapRef, ref]);
  const rtl = useChartRtl(wrapEl);
  const gradId = `nish-area-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const [active, setActive] = useState(null);
  const fromKey = useRef(false);
  const [viaKey, setViaKey] = useState(false);
  const lines = useMemo(() => series ?? (data ? [{ label, tone, points: data }] : []), [series, data, label, tone]);
  const xs = useMemo(() => {
    const set = /* @__PURE__ */ new Set();
    for (const s of lines) for (const p of s.points) if (p.y != null && Number.isFinite(p.y) && Number.isFinite(p.x)) set.add(p.x);
    return [...set].sort((a, b) => a - b);
  }, [lines]);
  const lookup = useMemo(
    () => lines.map((s) => new Map(s.points.filter((p) => p.y != null && Number.isFinite(p.y)).map((p) => [p.x, p.y]))),
    [lines]
  );
  const scale = useMemo(() => {
    if (!xs.length) return null;
    let yMin = Infinity;
    let yMax = -Infinity;
    for (const s of lines) for (const p of s.points) if (p.y != null && Number.isFinite(p.y)) {
      yMin = Math.min(yMin, p.y);
      yMax = Math.max(yMax, p.y);
    }
    if (baseline != null && Number.isFinite(baseline)) {
      yMin = Math.min(yMin, baseline);
      yMax = Math.max(yMax, baseline);
    }
    const xMin = xs[0];
    const xMax = xs[xs.length - 1];
    const xRange = { xMin, xMax: xMax === xMin ? xMin + 1 : xMax };
    if (nice) {
      const n = niceTicks(yMin, yMax, yTicks);
      return { ...xRange, yMin: n.min, yMax: n.max, yTickValues: n.ticks };
    }
    if (yMin === yMax) {
      const d = Math.abs(yMin) * 0.05 || 1;
      yMin -= d;
      yMax += d;
    } else {
      const d = (yMax - yMin) * 0.06;
      yMin -= d;
      yMax += d;
    }
    return { ...xRange, yMin, yMax, yTickValues: null };
  }, [lines, xs, baseline, nice, yTicks]);
  const runs = useMemo(
    () => lines.map((s) => {
      const out = [];
      let cur = [];
      for (const p of [...s.points].sort((a, b) => a.x - b.x)) {
        if (p.y == null || !Number.isFinite(p.y) || !Number.isFinite(p.x)) {
          if (cur.length) out.push(cur);
          cur = [];
        } else cur.push({ x: p.x, y: p.y });
      }
      if (cur.length) out.push(cur);
      return out;
    }),
    [lines]
  );
  useEffect(() => {
    if (active == null) return;
    const onDown = (e) => {
      if (wrapEl && !wrapEl.contains(e.target)) setActive(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [active, wrapEl]);
  const yLabels = scale ? (scale.yTickValues ?? ticksBetween(scale.yMin, scale.yMax, yTicks)).map((v) => ({ v, text: yFmt(v) })) : [];
  const padLeft = Math.ceil(Math.max(0, ...yLabels.map((l) => l.text.length)) * 6.6) + 10;
  const plotW = Math.max(0, width - padLeft - PAD_RIGHT);
  const plotX = rtl ? PAD_RIGHT : padLeft;
  const plotH = Math.max(0, height - PAD_TOP - PAD_BOTTOM);
  const paths = useMemo(() => {
    if (!scale) return [];
    const sy2 = (y) => PAD_TOP + (1 - (y - scale.yMin) / (scale.yMax - scale.yMin)) * plotH;
    return runs.map(
      (segs) => segs.map(
        (seg) => decimateMinMax(seg, scale.xMin, scale.xMax, plotW).map(
          (p) => `${xPos(p.x, scale.xMin, scale.xMax, plotX, plotW, rtl).toFixed(1)},${sy2(p.y).toFixed(1)}`
        )
      )
    );
  }, [runs, scale, plotW, plotH, plotX, rtl]);
  if (loading) return /* @__PURE__ */ jsx(Skeleton, { className: cn("w-full rounded-xl", className), style: { height } });
  if (!scale) {
    return /* @__PURE__ */ jsx(
      "div",
      {
        ...rest,
        ref,
        role: "img",
        "aria-label": t.noDataNamed(label),
        className: cn("flex w-full items-center justify-center text-sm text-th-hi3", className),
        style: { height, ...rest.style },
        children: empty ?? t.noData
      }
    );
  }
  const sx = (x) => xPos(x, scale.xMin, scale.xMax, plotX, plotW, rtl);
  const sy = (y) => PAD_TOP + (1 - (y - scale.yMin) / (scale.yMax - scale.yMin)) * plotH;
  const bottom = PAD_TOP + plotH;
  const xLabels = ticksBetween(scale.xMin, scale.xMax, Math.min(xTicks, Math.max(2, Math.floor(plotW / 72))));
  const moveTo = (clientX, el) => {
    const rect = el.getBoundingClientRect();
    const f = (clientX - rect.left - plotX) / (plotW || 1);
    const x = scale.xMin + (rtl ? 1 - f : f) * (scale.xMax - scale.xMin);
    let lo = 0;
    let hi = xs.length - 1;
    while (hi - lo > 1) {
      const mid = lo + hi >> 1;
      if (xs[mid] < x) lo = mid;
      else hi = mid;
    }
    setActive(Math.abs(xs[lo] - x) <= Math.abs(xs[hi] - x) ? lo : hi);
  };
  const onPointer = (e) => {
    fromKey.current = false;
    setViaKey(false);
    moveTo(e.clientX, e.currentTarget);
  };
  const onKey = (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      fromKey.current = true;
      setViaKey(true);
      const dir = (e.key === "ArrowRight" ? 1 : -1) * (rtl ? -1 : 1);
      setActive((a) => a == null ? dir > 0 ? 0 : xs.length - 1 : Math.min(xs.length - 1, Math.max(0, a + dir)));
    } else if (e.key === "Escape") setActive(null);
  };
  const ax = active != null ? xs[active] : null;
  const cx = ax != null ? sx(ax) : 0;
  const tipRows = ax != null ? lines.map((s, i) => ({ s, i, y: lookup[i].get(ax) })).filter((r) => r.y != null) : [];
  const tipRight = cx < width / 2;
  const tableXs = xs.slice(0, 200);
  const announce = ax != null && viaKey ? `${xFmt(ax)}: ${tipRows.map((r) => lines.length > 1 ? `${r.s.label} ${yFmt(r.y)}` : yFmt(r.y)).join(", ")}` : "";
  return /* @__PURE__ */ jsxs("div", { ...rest, ref: rootRef, className: cn("relative w-full select-none", className), style: { height, ...rest.style }, children: [
    width > 0 && /* @__PURE__ */ jsxs(
      "svg",
      {
        width,
        height,
        role: "img",
        tabIndex: 0,
        "aria-label": label,
        className: "block rounded-md outline-none forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-[Highlight] focus-visible:ring-2 focus-visible:ring-th-accent",
        style: { touchAction: "pan-y" },
        onPointerDown: onPointer,
        onPointerMove: onPointer,
        onPointerLeave: (e) => {
          if (e.pointerType === "mouse") setActive(null);
        },
        onKeyDown: onKey,
        onBlur: () => {
          if (fromKey.current) setActive(null);
        },
        children: [
          area && lines[0] && /* @__PURE__ */ jsx("defs", { children: /* @__PURE__ */ jsxs("linearGradient", { id: gradId, x1: "0", y1: "0", x2: "0", y2: "1", children: [
            /* @__PURE__ */ jsx("stop", { offset: "0%", stopColor: toneColor(lines[0].tone, 0), stopOpacity: 0.2 }),
            /* @__PURE__ */ jsx("stop", { offset: "100%", stopColor: toneColor(lines[0].tone, 0), stopOpacity: 0 })
          ] }) }),
          yLabels.map((l, i) => /* @__PURE__ */ jsxs("g", { children: [
            /* @__PURE__ */ jsx("line", { x1: plotX, x2: plotX + plotW, y1: sy(l.v), y2: sy(l.v), stroke: CHART.grid, strokeWidth: 1 }),
            /* @__PURE__ */ jsx(
              "text",
              {
                x: rtl ? plotX + plotW + 6 : plotX - 6,
                y: sy(l.v),
                textAnchor: rtl ? "start" : "end",
                dominantBaseline: "middle",
                fontSize: 11,
                fill: CHART.text,
                style: { fontVariantNumeric: "tabular-nums" },
                children: l.text
              }
            )
          ] }, i)),
          xLabels.map((v, i) => /* @__PURE__ */ jsx(
            "text",
            {
              x: sx(v),
              y: height - 6,
              textAnchor: i === 0 ? rtl ? "end" : "start" : i === xLabels.length - 1 ? rtl ? "start" : "end" : "middle",
              fontSize: 11,
              fill: CHART.text,
              style: { fontVariantNumeric: "tabular-nums" },
              children: xFmt(v)
            },
            i
          )),
          baseline != null && Number.isFinite(baseline) && /* @__PURE__ */ jsx("line", { x1: plotX, x2: plotX + plotW, y1: sy(baseline), y2: sy(baseline), stroke: CHART.zero, strokeWidth: 1, strokeDasharray: "4 4" }),
          area && paths[0]?.map((seg, i) => /* @__PURE__ */ jsx("polygon", { points: `${seg[0].split(",")[0]},${bottom} ${seg.join(" ")} ${seg[seg.length - 1].split(",")[0]},${bottom}`, fill: `url(#${gradId})` }, i)),
          paths.map(
            (segs, si) => segs.map(
              (seg, i) => seg.length === 1 ? /* @__PURE__ */ jsx("circle", { cx: seg[0].split(",")[0], cy: seg[0].split(",")[1], r: 2, fill: toneColor(lines[si].tone, si) }, `${si}-${i}`) : /* @__PURE__ */ jsx("polyline", { points: seg.join(" "), fill: "none", stroke: toneColor(lines[si].tone, si), strokeWidth: 2, strokeLinejoin: "round", strokeLinecap: "round" }, `${si}-${i}`)
            )
          ),
          ax != null && /* @__PURE__ */ jsxs("g", { pointerEvents: "none", children: [
            /* @__PURE__ */ jsx("line", { x1: cx, x2: cx, y1: PAD_TOP, y2: bottom, stroke: CHART.axis, strokeWidth: 1 }),
            tipRows.map((r) => /* @__PURE__ */ jsx("circle", { cx, cy: sy(r.y), r: 4, fill: toneColor(r.s.tone, r.i), stroke: "var(--nish-surface)", strokeWidth: 2 }, r.i))
          ] })
        ]
      }
    ),
    ax != null && width > 0 && /* @__PURE__ */ jsxs(
      "div",
      {
        ref: (el) => {
          if (!el) return;
          const w = el.offsetWidth;
          if (tipRight) el.style.left = `${Math.max(0, Math.min(cx + 10, width - w))}px`;
          else el.style.right = `${Math.max(0, Math.min(width - cx + 10, width - w))}px`;
        },
        className: "pointer-events-none absolute top-1 z-[var(--nish-z-tooltip,10)] overflow-hidden whitespace-nowrap px-2 py-1 tabular-nums",
        style: { ...tooltipStyle, maxWidth: "calc(100% - 8px)", ...tipRight ? { left: cx + 10 } : { right: width - cx + 10 } },
        children: [
          /* @__PURE__ */ jsx("div", { className: "text-th-hi3", children: xFmt(ax) }),
          tipRows.map((r) => /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1.5", children: [
            /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: "inline-block size-2 rounded-full", style: { background: toneColor(r.s.tone, r.i) } }),
            lines.length > 1 && /* @__PURE__ */ jsx("span", { className: "text-th-hi3", children: r.s.label }),
            /* @__PURE__ */ jsx("span", { className: "font-medium", children: yFmt(r.y) })
          ] }, r.i))
        ]
      }
    ),
    /* @__PURE__ */ jsx("div", { className: "sr-only", "aria-live": "polite", children: announce }),
    /* @__PURE__ */ jsxs("table", { className: "sr-only", children: [
      /* @__PURE__ */ jsx("caption", { children: label }),
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("th", { scope: "col", children: "x" }),
        lines.map((s, i) => /* @__PURE__ */ jsx("th", { scope: "col", children: s.label }, i))
      ] }) }),
      /* @__PURE__ */ jsxs("tbody", { children: [
        tableXs.map((x) => /* @__PURE__ */ jsxs("tr", { children: [
          /* @__PURE__ */ jsx("th", { scope: "row", children: xFmt(x) }),
          lines.map((_, i) => /* @__PURE__ */ jsx("td", { children: lookup[i].has(x) ? yFmt(lookup[i].get(x)) : "" }, i))
        ] }, x)),
        xs.length > tableXs.length && /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("th", { scope: "row", colSpan: lines.length + 1, children: t.chartTruncated(tableXs.length, xs.length) }) })
      ] })
    ] })
  ] });
}
var BAR_TOP = 18;
var BAR_BOTTOM = 22;
function BarChart({
  data,
  height = 140,
  tone = "chart-1",
  valueFormat,
  showValues = "auto",
  xTicks = "ends",
  label,
  empty,
  locale,
  className,
  ref,
  ...rest
}) {
  const t = useStrings(DISPLAY_STRINGS);
  const config = useNishContext();
  const loc = locale ?? config.locale ?? "en-US";
  const fmt = valueFormat ?? ((v) => chartNumber(v, loc));
  const [wrapRef, width, wrapEl] = useWidth();
  const rootRef = useMemo(() => mergeRefs(wrapRef, ref), [wrapRef, ref]);
  const rtl = useChartRtl(wrapEl);
  const coarse = useMediaQuery("(pointer: coarse)");
  const [pickedBar, setSelected] = useState(null);
  const selected = pickedBar != null && pickedBar < data.length ? pickedBar : null;
  const color = toneColor(tone, 0);
  const pick = useCallback(
    (clientX, el) => {
      const rect = el.getBoundingClientRect();
      const i = Math.floor((clientX - rect.left) / (rect.width || 1) * data.length);
      const clamped = Math.min(data.length - 1, Math.max(0, i));
      setSelected(rtl ? data.length - 1 - clamped : clamped);
    },
    [data.length, rtl]
  );
  if (!data.length) {
    return /* @__PURE__ */ jsx(
      "div",
      {
        ...rest,
        ref,
        role: "img",
        "aria-label": t.noDataNamed(label),
        className: cn("flex w-full items-center justify-center text-sm text-th-hi3", className),
        style: { height, ...rest.style },
        children: empty ?? t.noData
      }
    );
  }
  const values = data.map((d) => Number.isFinite(d.value) ? d.value : 0);
  const vMax = Math.max(0, ...values);
  const vMin = Math.min(0, ...values);
  const span = vMax - vMin || 1;
  const plotH = Math.max(0, height - BAR_TOP - BAR_BOTTOM);
  const zeroY = BAR_TOP + vMax / span * plotH;
  const band = width / data.length;
  const barW = Math.max(1, band * 0.72);
  const printValues = showValues === "always" || coarse;
  const slot = (i) => rtl ? data.length - 1 - i : i;
  const onKey = (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const dir = (e.key === "ArrowRight" ? 1 : -1) * (rtl ? -1 : 1);
      setSelected(() => selected == null ? dir > 0 ? 0 : data.length - 1 : Math.min(data.length - 1, Math.max(0, selected + dir)));
    } else if (e.key === "Escape") setSelected(null);
  };
  return /* @__PURE__ */ jsxs("div", { ...rest, ref: rootRef, className: cn("w-full", className), children: [
    width > 0 && /* @__PURE__ */ jsxs(
      "svg",
      {
        width,
        height,
        role: "img",
        tabIndex: 0,
        "aria-label": label,
        className: "block rounded-md outline-none forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-[Highlight] focus-visible:ring-2 focus-visible:ring-th-accent",
        style: { touchAction: "pan-y" },
        onPointerDown: (e) => pick(e.clientX, e.currentTarget),
        onPointerMove: (e) => {
          if (e.pointerType === "mouse" || e.buttons) pick(e.clientX, e.currentTarget);
        },
        onPointerLeave: (e) => {
          if (e.pointerType === "mouse") setSelected(null);
        },
        onKeyDown: onKey,
        children: [
          /* @__PURE__ */ jsx("line", { x1: 0, x2: width, y1: zeroY, y2: zeroY, stroke: CHART.grid, strokeWidth: 1 }),
          values.map((v, i) => {
            const h = Math.max(2, Math.abs(v) / span * plotH);
            const y = v < 0 ? zeroY : zeroY - h;
            const x = slot(i) * band + (band - barW) / 2;
            const isSel = selected === i;
            const showVal = isSel || printValues && (showValues === "always" || band >= 26);
            return /* @__PURE__ */ jsxs("g", { children: [
              /* @__PURE__ */ jsx("rect", { x, y, width: barW, height: h, rx: 2, fill: color, opacity: selected == null || isSel ? 1 : 0.55 }),
              showVal && /* @__PURE__ */ jsx("text", { x: x + barW / 2, y: v < 0 ? y + h + 11 : Math.max(11, y - 4), textAnchor: "middle", fontSize: 11, fill: CHART.text, style: { fontVariantNumeric: "tabular-nums" }, children: fmt(v) })
            ] }, i);
          }),
          data.map((d, i) => {
            const show = xTicks === "all" || i === 0 || i === data.length - 1;
            if (!show) return null;
            const atLeft = slot(i) === 0;
            const anchor = xTicks === "all" ? "middle" : atLeft ? "start" : "end";
            const x = xTicks === "all" ? slot(i) * band + band / 2 : atLeft ? 0 : width;
            return /* @__PURE__ */ jsx("text", { x, y: height - 6, textAnchor: anchor, fontSize: 11, fill: CHART.text, children: d.label }, i);
          })
        ]
      }
    ),
    /* @__PURE__ */ jsx("div", { className: "mt-1 min-h-5 text-sm tabular-nums text-th-hi2", "aria-live": "polite", children: selected != null ? `${data[selected].label}: ${fmt(values[selected])}` : "" }),
    /* @__PURE__ */ jsxs("table", { className: "sr-only", children: [
      /* @__PURE__ */ jsx("caption", { children: label }),
      /* @__PURE__ */ jsx("tbody", { children: data.map((d, i) => /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("th", { scope: "row", children: d.label }),
        /* @__PURE__ */ jsx("td", { children: fmt(values[i]) })
      ] }, i)) })
    ] })
  ] });
}
var stackValue = (v) => typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0;
function StackedBarChart({
  buckets,
  series,
  height = 160,
  valueFormat,
  showValues = "auto",
  xTicks = "ends",
  label,
  loading,
  empty,
  locale,
  className,
  ref,
  ...rest
}) {
  if (series.length > STACKED_BAR_MAX_SERIES) {
    throw new Error(`StackedBarChart takes at most ${STACKED_BAR_MAX_SERIES} series, got ${series.length}`);
  }
  const t = useStrings(DISPLAY_STRINGS);
  const config = useNishContext();
  const loc = locale ?? config.locale ?? "en-US";
  const fmt = valueFormat ?? ((v) => chartNumber(v, loc));
  const [wrapRef, width, wrapEl] = useWidth();
  const rootRef = useMemo(() => mergeRefs(wrapRef, ref), [wrapRef, ref]);
  const rtl = useChartRtl(wrapEl);
  const coarse = useMediaQuery("(pointer: coarse)");
  const [picked, setPicked] = useState(null);
  const n = buckets.length;
  const selected = picked != null && picked < n ? picked : null;
  const pick = useCallback(
    (clientX, el) => {
      if (!n) return;
      const rect = el.getBoundingClientRect();
      const i = Math.min(n - 1, Math.max(0, Math.floor((clientX - rect.left) / (rect.width || 1) * n)));
      setPicked(rtl ? n - 1 - i : i);
    },
    [n, rtl]
  );
  if (loading) return /* @__PURE__ */ jsx(Skeleton, { className: cn("w-full rounded-xl", className), style: { height } });
  if (!n || !series.length) {
    return /* @__PURE__ */ jsx(
      "div",
      {
        ...rest,
        ref,
        role: "img",
        "aria-label": t.noDataNamed(label),
        className: cn("flex w-full items-center justify-center text-sm text-th-hi3", className),
        style: { height, ...rest.style },
        children: empty ?? t.noData
      }
    );
  }
  const grid = series.map((s) => buckets.map((_, i) => stackValue(s.values[i])));
  const totals = buckets.map((_, i) => grid.reduce((sum, row) => sum + row[i], 0));
  const seriesTotals = grid.map((row) => row.reduce((a, b) => a + b, 0));
  const vMax = Math.max(0, ...totals) || 1;
  const plotH = Math.max(0, height - BAR_TOP - BAR_BOTTOM);
  const baseY = BAR_TOP + plotH;
  const band = width / n;
  const barW = Math.max(1, band * 0.72);
  const printValues = showValues === "always" || coarse;
  const slot = (i) => rtl ? n - 1 - i : i;
  const colors = series.map((s, i) => toneColor(s.tone, i));
  const onKey = (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const dir = (e.key === "ArrowRight" ? 1 : -1) * (rtl ? -1 : 1);
      setPicked(() => selected == null ? dir > 0 ? 0 : n - 1 : Math.min(n - 1, Math.max(0, selected + dir)));
    } else if (e.key === "Escape") setPicked(null);
  };
  const readout = selected != null ? `${buckets[selected]}: ${series.map((s, si) => `${s.label} ${fmt(grid[si][selected])}`).join(", ")}; ${t.chartTotal} ${fmt(totals[selected])}` : "";
  return /* @__PURE__ */ jsxs("div", { ...rest, ref: rootRef, className: cn("w-full min-w-0", className), "data-series": series.length, children: [
    /* @__PURE__ */ jsx("ul", { className: "mb-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-th-hi2", "aria-hidden": "true", children: series.map((s, si) => /* @__PURE__ */ jsxs("li", { className: "flex min-w-0 items-center gap-1.5", children: [
      /* @__PURE__ */ jsx("span", { className: "inline-block size-2.5 shrink-0 rounded-sm forced-colors:bg-[color:CanvasText]", style: { background: colors[si] } }),
      /* @__PURE__ */ jsx("span", { className: "truncate", children: s.label }),
      /* @__PURE__ */ jsx("span", { className: "font-medium tabular-nums text-th-hi", children: fmt(seriesTotals[si]) })
    ] }, si)) }),
    width > 0 && /* @__PURE__ */ jsxs(
      "svg",
      {
        width,
        height,
        role: "img",
        tabIndex: 0,
        "aria-label": label,
        className: "block rounded-md outline-none forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-[Highlight] focus-visible:ring-2 focus-visible:ring-th-accent",
        style: { touchAction: "pan-y" },
        onPointerDown: (e) => pick(e.clientX, e.currentTarget),
        onPointerMove: (e) => {
          if (e.pointerType === "mouse" || e.buttons) pick(e.clientX, e.currentTarget);
        },
        onPointerLeave: (e) => {
          if (e.pointerType === "mouse") setPicked(null);
        },
        onKeyDown: onKey,
        children: [
          /* @__PURE__ */ jsx("line", { x1: 0, x2: width, y1: baseY, y2: baseY, stroke: CHART.grid, strokeWidth: 1 }),
          buckets.map((_, i) => {
            const x = slot(i) * band + (band - barW) / 2;
            const isSel = selected === i;
            const dim = selected != null && !isSel ? 0.55 : 1;
            let y = baseY;
            const segs = grid.map((row, si) => {
              const h = row[i] / vMax * plotH;
              y -= h;
              return h > 0 ? /* @__PURE__ */ jsx("rect", { x, y, width: barW, height: h, fill: colors[si], opacity: dim, "data-series": si }, si) : null;
            });
            const top = totals[i] > 0 ? y : baseY - 2;
            const showVal = isSel || printValues && (showValues === "always" || band >= 26);
            return /* @__PURE__ */ jsxs("g", { children: [
              totals[i] > 0 ? segs : /* @__PURE__ */ jsx("rect", { x, y: baseY - 2, width: barW, height: 2, fill: CHART.grid }),
              showVal && /* @__PURE__ */ jsx("text", { x: x + barW / 2, y: Math.max(11, top - 4), textAnchor: "middle", fontSize: 11, fill: CHART.text, style: { fontVariantNumeric: "tabular-nums" }, children: fmt(totals[i]) })
            ] }, i);
          }),
          buckets.map((b, i) => {
            const show = xTicks === "all" || i === 0 || i === n - 1;
            if (!show) return null;
            const atLeft = slot(i) === 0;
            const anchor = xTicks === "all" || n === 1 ? "middle" : atLeft ? "start" : "end";
            const x = xTicks === "all" || n === 1 ? slot(i) * band + band / 2 : atLeft ? 0 : width;
            return /* @__PURE__ */ jsx("text", { x, y: height - 6, textAnchor: anchor, fontSize: 11, fill: CHART.text, children: b }, i);
          })
        ]
      }
    ),
    /* @__PURE__ */ jsx("div", { className: "mt-1 min-h-5 text-sm tabular-nums text-th-hi2", "aria-live": "polite", children: readout }),
    /* @__PURE__ */ jsxs("table", { className: "sr-only", children: [
      /* @__PURE__ */ jsx("caption", { children: label }),
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("td", {}),
        series.map((s, si) => /* @__PURE__ */ jsx("th", { scope: "col", children: s.label }, si)),
        /* @__PURE__ */ jsx("th", { scope: "col", children: t.chartTotal })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { children: buckets.map((b, i) => /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("th", { scope: "row", children: b }),
        grid.map((row, si) => /* @__PURE__ */ jsx("td", { children: fmt(row[i]) }, si)),
        /* @__PURE__ */ jsx("td", { children: fmt(totals[i]) })
      ] }, i)) })
    ] })
  ] });
}
function RangeBar({ min, max, low, high, current, label, locale, className, ref, ...rest }) {
  const t = useStrings(DISPLAY_STRINGS);
  const config = useNishContext();
  const loc = locale ?? config.locale ?? "en-US";
  const num = (v) => chartNumber(v, loc);
  const span = max - min;
  const pos = (v) => span > 0 ? Math.min(100, Math.max(0, (v - min) / span * 100)) : 0;
  const a = pos(Math.min(low, high));
  const b = pos(Math.max(low, high));
  return /* @__PURE__ */ jsxs(
    "div",
    {
      ...rest,
      ref,
      role: "img",
      "aria-label": label ?? t.rangeLabel(num(low), num(high), current != null ? num(current) : null, num(min), num(max)),
      className: cn("relative h-1.5 w-full rounded-full bg-th-line forced-colors:bg-[color:GrayText]", className),
      children: [
        /* @__PURE__ */ jsx(
          "div",
          {
            className: "absolute inset-y-0 rounded-full bg-gradient-to-r from-[var(--nish-chart-2)] to-[var(--nish-chart-5)] rtl:bg-gradient-to-l forced-colors:bg-none forced-colors:bg-[color:Highlight]",
            style: { insetInlineStart: `${a}%`, width: `${Math.max(b - a, 1)}%` }
          }
        ),
        current != null && /* @__PURE__ */ jsx(
          "span",
          {
            "aria-hidden": "true",
            className: "absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-th-surface bg-th-hi rtl:translate-x-1/2 forced-colors:bg-[color:CanvasText]",
            style: { insetInlineStart: `${pos(current)}%` }
          }
        )
      ]
    }
  );
}
var HEAT_MIX = [8, 28, 46, 64, 82, 100];
function heatFill(color, step) {
  return step >= 5 ? color : `color-mix(in srgb, ${color} ${HEAT_MIX[step]}%, var(--nish-surface))`;
}
var HEAT_NONE = "repeating-linear-gradient(135deg, var(--nish-line) 0 2px, transparent 2px 6px)";
function HeatGrid({
  rows,
  cols,
  values,
  tone = "chart-1",
  valueFormat,
  colRange,
  colTicks,
  legend = true,
  label,
  loading,
  empty,
  locale,
  className,
  ref,
  ...rest
}) {
  if (values.length !== rows.length) throw new Error(`HeatGrid: ${values.length} value rows for ${rows.length} rows`);
  values.forEach((row, r) => {
    if (row.length !== cols.length) throw new Error(`HeatGrid: row ${r} has ${row.length} values for ${cols.length} columns`);
  });
  const t = useStrings(DISPLAY_STRINGS, CALENDAR_VIEW_STRINGS);
  const config = useNishContext();
  const loc = locale ?? config.locale ?? "en-US";
  const fmt = valueFormat ?? ((v) => chartNumber(v, loc));
  const narrow = useNarrow();
  const coarse = useMediaQuery("(pointer: coarse)");
  const [sel, setSel] = useState(null);
  if (loading) return /* @__PURE__ */ jsx(Skeleton, { className: cn("h-48 w-full rounded-xl", className) });
  if (!rows.length || !cols.length) {
    return /* @__PURE__ */ jsx(
      "div",
      {
        ...rest,
        ref,
        role: "img",
        "aria-label": t.noDataNamed(label),
        className: cn("flex min-h-32 w-full items-center justify-center text-sm text-th-hi3", className),
        children: empty ?? t.noData
      }
    );
  }
  const lo = colRange ? Math.max(0, Math.min(cols.length - 1, Math.min(colRange[0], colRange[1]))) : 0;
  const hi = colRange ? Math.max(lo, Math.min(cols.length - 1, Math.max(colRange[0], colRange[1]))) : cols.length - 1;
  const shownCols = [];
  for (let c = lo; c <= hi; c++) shownCols.push(c);
  const ticks = colTicks ?? (narrow ? "every3" : "all");
  let vMin = Infinity;
  let vMax = -Infinity;
  for (const row of values) {
    for (const c of shownCols) {
      const v = row[c];
      if (typeof v === "number" && Number.isFinite(v)) {
        vMin = Math.min(vMin, v);
        vMax = Math.max(vMax, v);
      }
    }
  }
  const hasData = vMax > -Infinity;
  const color = toneColor(tone, 0);
  const stepOf = (v) => {
    if (typeof v !== "number" || !Number.isFinite(v)) return null;
    if (v <= 0 || vMax <= 0) return 0;
    return Math.min(5, Math.max(1, Math.ceil(v / vMax * 5)));
  };
  const cur = sel && sel.r < rows.length && sel.c >= lo && sel.c <= hi ? sel : null;
  const flat = rows.length * shownCols.length;
  const posOf = (s) => s.r * shownCols.length + (s.c - lo);
  const atPos = (p) => ({ r: Math.floor(p / shownCols.length), c: lo + p % shownCols.length });
  const step = (d) => setSel(atPos(cur ? Math.min(flat - 1, Math.max(0, posOf(cur) + d)) : d > 0 ? 0 : flat - 1));
  const readout = cur ? `${rows[cur.r]} ${cols[cur.c]}: ${values[cur.r][cur.c] == null ? t.noData : fmt(values[cur.r][cur.c])}` : "";
  const onKey = (e) => {
    const rtl = isRtl(e.currentTarget);
    const base = cur ?? { r: 0, c: lo };
    let next = null;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      const d = (e.key === "ArrowRight" ? 1 : -1) * (rtl ? -1 : 1);
      next = cur ? { r: base.r, c: Math.min(hi, Math.max(lo, base.c + d)) } : base;
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      next = cur ? { r: Math.min(rows.length - 1, Math.max(0, base.r + (e.key === "ArrowDown" ? 1 : -1))), c: base.c } : base;
    } else if (e.key === "Home") next = { r: base.r, c: lo };
    else if (e.key === "End") next = { r: base.r, c: hi };
    else if (e.key === "Escape") {
      setSel(null);
      return;
    }
    if (next) {
      e.preventDefault();
      setSel(next);
    }
  };
  const pickFrom = (target) => {
    const el = target?.closest?.("[data-cell]");
    if (!el) return;
    const r = Number(el.getAttribute("data-r"));
    const c = Number(el.getAttribute("data-c"));
    if (Number.isFinite(r) && Number.isFinite(c)) setSel({ r, c });
  };
  return /* @__PURE__ */ jsxs("div", { ...rest, ref, className: cn("w-full min-w-0", className), "data-cols": shownCols.length, children: [
    /* @__PURE__ */ jsx("div", { className: "w-full overflow-x-auto", children: /* @__PURE__ */ jsxs(
      "div",
      {
        role: "img",
        tabIndex: 0,
        "aria-label": label,
        className: "grid w-full gap-0.5 rounded-md p-0.5 outline-none focus-visible:ring-2 focus-visible:ring-th-accent forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-[Highlight]",
        style: { gridTemplateColumns: `max-content repeat(${shownCols.length}, minmax(20px, 1fr))`, touchAction: "pan-x pan-y" },
        onKeyDown: onKey,
        onPointerDown: (e) => pickFrom(e.target),
        onPointerMove: (e) => {
          if (e.pointerType === "mouse") pickFrom(e.target);
        },
        onPointerLeave: (e) => {
          if (e.pointerType === "mouse") setSel(null);
        },
        children: [
          rows.map((rowLabel, r) => /* @__PURE__ */ jsxs("div", { className: "contents", children: [
            /* @__PURE__ */ jsx("div", { className: "flex items-center pe-1.5 text-xs text-th-hi3", "aria-hidden": "true", children: rowLabel }),
            shownCols.map((c) => {
              const v = values[r][c];
              const s = stepOf(v);
              const isSel = cur?.r === r && cur.c === c;
              return /* @__PURE__ */ jsx(
                "div",
                {
                  "data-cell": "",
                  "data-r": r,
                  "data-c": c,
                  "data-step": s ?? "none",
                  "aria-hidden": "true",
                  className: cn(
                    "h-5 min-w-5 rounded-sm forced-colors:border forced-colors:border-[color:CanvasText]",
                    isSel && "outline-2 outline-offset-1 outline-solid outline-th-hi forced-colors:outline-[Highlight]"
                  ),
                  style: { background: s == null ? HEAT_NONE : heatFill(color, s) }
                },
                c
              );
            })
          ] }, r)),
          /* @__PURE__ */ jsx("div", { "aria-hidden": "true" }),
          shownCols.map((c) => /* @__PURE__ */ jsx("div", { "aria-hidden": "true", className: "relative h-4 overflow-visible", children: (ticks === "all" || c % 3 === 0) && /* @__PURE__ */ jsx("span", { className: "absolute start-0 top-0 whitespace-nowrap text-2xs leading-4 text-th-hi3", children: cols[c] }) }, c))
        ]
      }
    ) }),
    /* @__PURE__ */ jsxs("div", { className: "mt-1 flex min-h-5 items-center gap-1", children: [
      coarse && /* @__PURE__ */ jsx(IconButton, { label: t.heatPrevious, className: "min-h-11 min-w-11", onClick: () => step(-1), children: /* @__PURE__ */ jsx(ChevronLeftIcon, { className: "rtl:-scale-x-100" }) }),
      /* @__PURE__ */ jsx("div", { className: "min-w-0 flex-1 text-sm tabular-nums text-th-hi2", "aria-live": "polite", children: readout }),
      coarse && /* @__PURE__ */ jsx(IconButton, { label: t.heatNext, className: "min-h-11 min-w-11", onClick: () => step(1), children: /* @__PURE__ */ jsx(ChevronRightIcon, { className: "rtl:-scale-x-100" }) })
    ] }),
    legend && hasData && /* @__PURE__ */ jsxs("div", { className: "mt-1 flex items-center gap-2 text-xs tabular-nums text-th-hi3", "aria-hidden": "true", "data-legend": "", children: [
      /* @__PURE__ */ jsx("span", { children: fmt(vMin) }),
      /* @__PURE__ */ jsx("span", { className: "flex gap-0.5", children: [0, 1, 2, 3, 4, 5].map((s) => /* @__PURE__ */ jsx("span", { className: "h-3 w-4 rounded-sm forced-colors:border forced-colors:border-[color:CanvasText]", style: { background: heatFill(color, s) } }, s)) }),
      /* @__PURE__ */ jsx("span", { children: fmt(vMax) })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "sr-only", children: /* @__PURE__ */ jsxs("table", { children: [
      /* @__PURE__ */ jsx("caption", { children: label }),
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("td", {}),
        cols.map((c, i) => /* @__PURE__ */ jsx("th", { scope: "col", children: c }, i))
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { children: rows.map((rowLabel, r) => /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("th", { scope: "row", children: rowLabel }),
        values[r].map((v, c) => /* @__PURE__ */ jsx("td", { children: v == null ? t.noData : fmt(v) }, c))
      ] }, r)) })
    ] }) })
  ] });
}
function RankedBars({
  items,
  max = 10,
  valueFormat,
  tone = "chart-1",
  onSelect,
  sorted = false,
  label,
  loading,
  empty,
  locale,
  className,
  ref,
  ...rest
}) {
  const t = useStrings(DISPLAY_STRINGS);
  const config = useNishContext();
  const loc = locale ?? config.locale ?? "en-US";
  const fmt = valueFormat ?? ((v) => chartNumber(v, loc));
  if (loading) {
    return /* @__PURE__ */ jsx("div", { ...rest, ref, "aria-hidden": "true", className: cn("flex w-full flex-col gap-3", className), children: [0, 1, 2, 3].map((i) => /* @__PURE__ */ jsx(Skeleton, { className: "h-9 w-full rounded-md" }, i)) });
  }
  if (!items.length) {
    return /* @__PURE__ */ jsx("div", { ...rest, ref, role: "img", "aria-label": t.noDataNamed(label), className: cn("flex min-h-24 w-full items-center justify-center text-sm text-th-hi3", className), children: empty ?? t.noData });
  }
  const clean = (v) => Number.isFinite(v) && v > 0 ? v : 0;
  const rowsAll = sorted ? items : items.map((it, i) => ({ it, i })).sort((a, b) => clean(b.it.value) - clean(a.it.value) || a.i - b.i).map((x) => x.it);
  const rowsShown = rowsAll.slice(0, Math.max(0, max));
  const top = Math.max(0, ...rowsShown.map((it) => clean(it.value))) || 1;
  const color = toneColor(tone, 0);
  return /* @__PURE__ */ jsx("div", { ...rest, ref, className: cn("w-full min-w-0", className), children: /* @__PURE__ */ jsx("ol", { "aria-label": label, className: "flex flex-col gap-1", children: rowsShown.map((it) => {
    const v = clean(it.value);
    const body = /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsxs("span", { className: "flex items-baseline gap-2", children: [
        /* @__PURE__ */ jsx("span", { className: "min-w-0 flex-1 truncate text-sm text-th-hi", title: it.label, children: it.label }),
        /* @__PURE__ */ jsx("span", { className: "shrink-0 text-sm font-medium tabular-nums text-th-hi", children: fmt(it.value) })
      ] }),
      /* @__PURE__ */ jsx("span", { className: "mt-1 block h-2 w-full overflow-hidden rounded-full bg-th-overlay forced-colors:border forced-colors:border-[color:CanvasText]", "aria-hidden": "true", children: /* @__PURE__ */ jsx("span", { className: "block h-full rounded-full forced-colors:bg-[color:Highlight]", style: { width: `${v / top * 100}%`, background: color } }) }),
      it.detail && /* @__PURE__ */ jsx("span", { className: "mt-0.5 block truncate text-xs text-th-hi3", children: it.detail })
    ] });
    return /* @__PURE__ */ jsx("li", { "data-id": it.id, children: onSelect ? /* @__PURE__ */ jsx(
      "button",
      {
        type: "button",
        onClick: () => onSelect(it.id),
        className: "block min-h-11 w-full rounded-lg px-1.5 py-1 text-start outline-none hover:bg-th-elevated focus-visible:ring-2 focus-visible:ring-th-accent forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-[Highlight]",
        children: body
      }
    ) : /* @__PURE__ */ jsx("div", { className: "px-1.5 py-1", children: body }) }, it.id);
  }) }) });
}
export {
  BarChart,
  HeatGrid,
  LineChart,
  RangeBar,
  RankedBars,
  StackedBarChart
};

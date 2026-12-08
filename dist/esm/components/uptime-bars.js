// src/components/uptime-bars.tsx
import { cn } from "../cn.js";
import { FORCED_MARK, warnDev } from "./display-classes.js";
import { jsx, jsxs } from "react/jsx-runtime";
var MAX_BARS = 120;
var DEFAULT_HEIGHT = 28;
var MIN_HEIGHT = 16;
var STATE_WORD = { up: "up", degraded: "degraded", down: "down", none: "no data" };
var BAR_FILL = {
  up: cn("bg-th-ok-fill", FORCED_MARK),
  degraded: cn("bg-th-warn-fill", FORCED_MARK),
  down: cn("bg-th-loss-fill", FORCED_MARK),
  none: "bg-th-ghost forced-colors:forced-color-adjust-none forced-colors:bg-[GrayText]"
};
var SPLIT_TOP = "calc(50% - 1.5px)";
var SPLIT_BOTTOM = "calc(50% + 1.5px)";
var BAR_SHAPE = {
  up: { height: "100%" },
  degraded: { height: "66.667%" },
  down: {
    height: "100%",
    clipPath: `polygon(0 0, 100% 0, 100% ${SPLIT_TOP}, 0 ${SPLIT_TOP}, 0 ${SPLIT_BOTTOM}, 100% ${SPLIT_BOTTOM}, 100% 100%, 0 100%)`
  },
  none: { height: "25%" }
};
function barHeight(height) {
  if (height === void 0 || !Number.isFinite(height)) return DEFAULT_HEIGHT;
  return Math.max(MIN_HEIGHT, height);
}
function UptimeBars({
  values,
  label,
  startLabel,
  endLabel,
  height,
  className,
  ref,
  ...rest
}) {
  if (values.length > MAX_BARS) {
    warnDev(`UptimeBars: got ${values.length} values; only the last ${MAX_BARS} are drawn.`);
  }
  const shown = values.length > MAX_BARS ? values.slice(values.length - MAX_BARS) : values;
  const counts = { up: 0, degraded: 0, down: 0, none: 0 };
  for (const v of shown) counts[v] = (counts[v] ?? 0) + 1;
  const name = `${label}: ${counts.up} up, ${counts.degraded} degraded, ${counts.down} down, ${counts.none} no data`;
  const px = barHeight(height);
  const hasEnds = shown.length > 0 && (startLabel !== void 0 || endLabel !== void 0);
  return /* @__PURE__ */ jsxs(
    "div",
    {
      ...rest,
      ref,
      role: "img",
      "aria-label": name,
      "data-count": shown.length,
      className: cn("w-full min-w-0", className),
      children: [
        shown.length > 0 ? /* @__PURE__ */ jsx(
          "div",
          {
            "data-uptime-row": "",
            className: "flex w-full items-end justify-end gap-px overflow-hidden",
            style: { height: `${px}px` },
            children: shown.map((state, i) => /* @__PURE__ */ jsx(
              "span",
              {
                "data-state": state,
                title: `Day ${i + 1}: ${STATE_WORD[state]}`,
                className: cn("block min-w-[2px] flex-1 basis-0 rounded-[1px]", BAR_FILL[state]),
                style: BAR_SHAPE[state]
              },
              i
            ))
          }
        ) : null,
        hasEnds ? /* @__PURE__ */ jsxs("div", { "aria-hidden": "true", className: "mt-1 flex items-start justify-between gap-3 text-xs text-th-hi3", children: [
          /* @__PURE__ */ jsx("span", { className: "min-w-0 [overflow-wrap:anywhere]", children: startLabel }),
          /* @__PURE__ */ jsx("span", { className: "min-w-0 text-end [overflow-wrap:anywhere]", children: endLabel })
        ] }) : null
      ]
    }
  );
}
export {
  UptimeBars
};

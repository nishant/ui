// src/components/calendar-mark.tsx
import { cn } from "../cn.js";
import { AlertTriangleIcon, CarIcon, ClockIcon, InfoIcon, TimerIcon } from "./icons.js";
import { jsx, jsxs } from "react/jsx-runtime";
var ICONS = {
  alert: AlertTriangleIcon,
  timer: TimerIcon,
  clock: ClockIcon,
  car: CarIcon,
  info: InfoIcon
};
var TONE = {
  warn: "border-th-warn/30 bg-th-warn-soft text-th-warn",
  loss: "border-th-loss/30 bg-th-loss-soft text-th-loss",
  info: "border-th-info/30 bg-th-info-soft text-th-info",
  accent: "border-th-accent/30 bg-th-accent-soft text-th-accent",
  neutral: "border-th-line bg-th-elevated text-th-hi2"
};
function CalendarMark({ mark, compact = false, className, ref, ...rest }) {
  const Icon = ICONS[mark.icon ?? "alert"] ?? AlertTriangleIcon;
  const tone = mark.tone ?? "warn";
  return /* @__PURE__ */ jsxs(
    "span",
    {
      ref,
      "data-mark": mark.icon ?? "alert",
      "data-tone": tone,
      title: compact ? mark.label : void 0,
      ...rest,
      className: cn(
        "inline-flex shrink-0 items-center whitespace-nowrap rounded-full border font-medium forced-colors:border-[color:CanvasText]",
        compact ? "size-4 justify-center" : "gap-1 px-1.5 text-3xs leading-4",
        TONE[tone] ?? TONE.warn,
        className
      ),
      children: [
        /* @__PURE__ */ jsx(Icon, { size: compact ? 10 : 11, className: "shrink-0" }),
        compact ? /* @__PURE__ */ jsx("span", { className: "sr-only", children: mark.label }) : mark.label
      ]
    }
  );
}
export {
  CalendarMark
};

"use client";

// src/components/dashboard.tsx
import { cn } from "../cn.js";
import { safeUrl } from "../url.js";
import { KPI_TONE, dashGridClass, deltaTone, kpiColsClass, tileClass } from "./dashboard-classes.js";
import { Sparkline } from "./display.js";
import { ArrowDownRightIcon, ArrowUpRightIcon, ChevronRightIcon, MinusIcon } from "./icons.js";
import { useStrings } from "./provider.js";
import { DASH_STRINGS } from "./strings.js";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
function Tile({
  title,
  icon,
  meta,
  action,
  openHref,
  onOpen,
  openLabel,
  span = "m",
  flush = false,
  titleAs = "h2",
  className,
  children,
  ref,
  ...rest
}) {
  const strings = useStrings(DASH_STRINGS);
  const Heading = titleAs;
  const href = openHref === void 0 ? null : safeUrl(openHref);
  const openClass = "-me-1 inline-flex min-h-8 shrink-0 items-center rounded px-1 text-xs text-th-hi3 hover:text-th-accent pointer-coarse:min-h-11";
  const openBody = /* @__PURE__ */ jsxs(Fragment, { children: [
    openLabel ?? strings.tileOpen,
    /* @__PURE__ */ jsx(ChevronRightIcon, { size: 14, className: "rtl:rotate-180" })
  ] });
  const open = href ? /* @__PURE__ */ jsx("a", { href, className: openClass, children: openBody }) : onOpen ? /* @__PURE__ */ jsx("button", { type: "button", onClick: onOpen, className: openClass, children: openBody }) : null;
  const hasHeader = title !== void 0 && title !== null && title !== false && title !== "" || !!action;
  return /* @__PURE__ */ jsxs("section", { ref, className: tileClass(span, className), ...rest, children: [
    hasHeader ? /* @__PURE__ */ jsxs("header", { className: "flex min-h-10 items-center gap-2 px-3 pt-2", children: [
      icon ? /* @__PURE__ */ jsx("span", { className: "shrink-0 text-th-hi3 [&>svg]:size-4", "aria-hidden": "true", children: icon }) : null,
      /* @__PURE__ */ jsx(Heading, { className: "min-w-0 flex-1 truncate text-sm font-semibold text-th-hi", children: title }),
      meta !== void 0 && meta !== null ? /* @__PURE__ */ jsx("span", { className: "shrink-0 text-xs tabular-nums text-th-hi3", children: meta }) : null,
      action,
      open
    ] }) : null,
    /* @__PURE__ */ jsx("div", { className: cn("min-w-0 flex-1", flush ? "pt-1" : "px-(--nish-dash-pad) pb-(--nish-dash-pad) pt-2"), children })
  ] });
}
function DashGrid({ className, ref, ...rest }) {
  return /* @__PURE__ */ jsx("div", { ref, className: dashGridClass(className), ...rest });
}
function Delta({ value, suffix = "", invert = false, className, ref, ...rest }) {
  const strings = useStrings(DASH_STRINGS);
  const finite = Number.isFinite(value);
  const dir = !finite || value === 0 ? 0 : value > 0 ? 1 : -1;
  const Icon = dir === 0 ? MinusIcon : dir > 0 ? ArrowUpRightIcon : ArrowDownRightIcon;
  const word = dir === 0 ? strings.deltaFlat : dir > 0 ? strings.deltaUp : strings.deltaDown;
  return /* @__PURE__ */ jsxs(
    "span",
    {
      ref,
      className: cn("inline-flex items-center gap-0.5 text-xs font-medium tabular-nums", deltaTone(value, invert), className),
      ...rest,
      children: [
        /* @__PURE__ */ jsx(Icon, { size: 12, className: "shrink-0" }),
        /* @__PURE__ */ jsx("span", { className: "sr-only", children: `${word} ` }),
        finite ? /* @__PURE__ */ jsx("span", { children: `${dir > 0 ? "+" : dir < 0 ? "\u2212" : ""}${Math.abs(value)}${suffix}` }) : null
      ]
    }
  );
}
function KpiStrip({ items, label, className, ref, ...rest }) {
  const strings = useStrings(DASH_STRINGS);
  if (items.length === 0) return null;
  return /* @__PURE__ */ jsx(
    "div",
    {
      ref,
      role: "group",
      "aria-label": label,
      className: cn("min-w-0 overflow-hidden rounded-lg border border-th-line bg-th-surface", className),
      ...rest,
      children: /* @__PURE__ */ jsx("div", { className: cn("-mb-px -me-px", kpiColsClass(items.length)), children: items.map((k, i) => {
        const body = /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsxs("span", { className: "flex min-w-0 items-center gap-1.5 text-xs text-th-hi3", children: [
            k.icon ? /* @__PURE__ */ jsx("span", { className: "shrink-0 [&>svg]:size-3.5", "aria-hidden": "true", children: k.icon }) : null,
            /* @__PURE__ */ jsx("span", { className: "truncate", children: k.label })
          ] }),
          /* @__PURE__ */ jsxs("span", { className: "mt-1 flex items-end justify-between gap-2", children: [
            /* @__PURE__ */ jsxs("span", { className: "block min-w-0", children: [
              /* @__PURE__ */ jsx("span", { className: cn("block truncate text-xl font-semibold leading-tight tabular-nums", KPI_TONE[k.tone ?? "none"]), children: k.value }),
              k.delta || k.sub ? /* @__PURE__ */ jsxs("span", { className: "flex min-w-0 items-center gap-1.5 text-xs text-th-hi3", children: [
                k.delta ? /* @__PURE__ */ jsx(Delta, { ...k.delta }) : null,
                k.sub ? /* @__PURE__ */ jsx("span", { className: "truncate", children: k.sub }) : null
              ] }) : null
            ] }),
            k.spark ? /* @__PURE__ */ jsx(
              Sparkline,
              {
                values: k.spark,
                label: strings.kpiTrend(k.label),
                width: 64,
                height: 24,
                fill: true,
                className: "hidden shrink-0 sm:block"
              }
            ) : null
          ] })
        ] });
        const cell = "block min-w-0 border-b border-e border-th-line bg-th-surface px-3 py-2.5 text-start";
        const interactive = "transition-colors hover:bg-th-elevated focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-th-accent";
        const href = k.href === void 0 ? null : safeUrl(k.href);
        const key = `${i}:${k.label}`;
        if (href) {
          return /* @__PURE__ */ jsx("a", { href, className: cn(cell, interactive), children: body }, key);
        }
        if (k.onClick) {
          return /* @__PURE__ */ jsx("button", { type: "button", onClick: k.onClick, className: cn(cell, "w-full", interactive), children: body }, key);
        }
        return /* @__PURE__ */ jsx("div", { className: cell, children: body }, key);
      }) })
    }
  );
}
export {
  DashGrid,
  Delta,
  KpiStrip,
  Tile
};

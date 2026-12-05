"use client";

// src/components/appearance.tsx
import { useRef, useState } from "react";
import { cn } from "../cn.js";
import { APPEARANCE } from "../tokens.mjs";
import { isRtl } from "./client.js";
import { Switch } from "./forms.js";
import { CheckIcon } from "./icons.js";
import { useStrings } from "./provider.js";
import { Segmented } from "./segmented.js";
import { SettingRow } from "./settings.js";
import { APPEARANCE_STRINGS } from "./strings.js";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
var keys = (o) => Object.keys(o);
var ACCENT_IDS = keys(APPEARANCE.accents);
var FONT_IDS = keys(APPEARANCE.fonts);
var TEXT_OPTIONS = keys(APPEARANCE.textSizes).map((id) => ({ value: id, label: APPEARANCE.textSizes[id].label }));
var DENSITY_OPTIONS = keys(APPEARANCE.densities).map((id) => ({ value: id, label: APPEARANCE.densities[id].label }));
var OPTION_BASE = "rounded-lg border text-start transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60";
var OPTION_OFF = "border-th-line bg-th-surface text-th-hi hover:bg-th-elevated disabled:hover:bg-th-surface";
var OPTION_ON = "border-th-accent bg-th-accent-soft text-th-hi forced-colors:border-[color:Highlight] forced-colors:outline forced-colors:outline-2 forced-colors:outline-[color:Highlight]";
function RadioCards({ label, describedBy, ids, value, disabled, onPick, className, optionClass, renderOption, onPreview }) {
  const groupRef = useRef(null);
  const refs = useRef([]);
  const selected = ids.indexOf(value);
  const tabStop = selected >= 0 ? selected : 0;
  const pick = (i) => {
    const id = ids[i];
    if (id === void 0 || disabled) return;
    onPick(id);
    refs.current[i]?.focus();
  };
  const onKeyDown = (e) => {
    if (disabled || !ids.length) return;
    const rtl = isRtl(groupRef.current);
    const from = refs.current.findIndex((el) => el === document.activeElement);
    const at = from >= 0 ? from : tabStop;
    const last = ids.length - 1;
    let to = -1;
    if (e.key === (rtl ? "ArrowLeft" : "ArrowRight") || e.key === "ArrowDown") to = at >= last ? 0 : at + 1;
    else if (e.key === (rtl ? "ArrowRight" : "ArrowLeft") || e.key === "ArrowUp") to = at <= 0 ? last : at - 1;
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = last;
    if (to < 0) return;
    e.preventDefault();
    pick(to);
  };
  return /* @__PURE__ */ jsx("div", { ref: groupRef, role: "radiogroup", "aria-label": label, "aria-describedby": describedBy, "aria-disabled": disabled || void 0, onKeyDown, className, children: ids.map((id, i) => {
    const on = i === selected;
    return /* @__PURE__ */ jsx(
      "button",
      {
        ref: (el) => {
          refs.current[i] = el;
        },
        type: "button",
        role: "radio",
        "aria-checked": on,
        "data-state": on ? "checked" : "unchecked",
        "data-value": id,
        tabIndex: i === tabStop ? 0 : -1,
        disabled,
        onClick: () => pick(i),
        onPointerEnter: onPreview ? () => onPreview(id) : void 0,
        onFocus: onPreview ? () => onPreview(id) : void 0,
        className: cn(OPTION_BASE, on ? OPTION_ON : OPTION_OFF, optionClass),
        children: renderOption(id, on)
      },
      id
    );
  }) });
}
function AppearanceFields({ value, onChange, disabled = false, ref, className, ...rest }) {
  const t = useStrings(APPEARANCE_STRINGS);
  const [previewed, setPreviewed] = useState(() => /* @__PURE__ */ new Set());
  const preview = (id) => setPreviewed((prev) => prev.has(id) ? prev : new Set(prev).add(id));
  const set = (key, next) => {
    if (value[key] !== next) onChange({ ...value, [key]: next });
  };
  return /* @__PURE__ */ jsxs("div", { ...rest, ref, className: cn("flex flex-col divide-y divide-th-line", className), children: [
    /* @__PURE__ */ jsx(SettingRow, { stacked: true, label: t.appearanceAccent, description: t.appearanceAccentHint, children: /* @__PURE__ */ jsx(
      RadioCards,
      {
        label: t.appearanceAccent,
        ids: ACCENT_IDS,
        value: value.accent,
        disabled,
        onPick: (id) => set("accent", id),
        className: "flex flex-wrap gap-2",
        optionClass: "inline-flex min-h-11 items-center gap-2 px-3 text-sm font-medium",
        renderOption: (id, on) => /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx("span", { "aria-hidden": "true", "data-accent": id, className: "nish-accent-swatch size-5 shrink-0 rounded-full border border-th-line-strong" }),
          APPEARANCE.accents[id].label,
          on ? /* @__PURE__ */ jsx(CheckIcon, { "aria-hidden": "true", className: "size-4 shrink-0 text-th-accent" }) : null
        ] })
      }
    ) }),
    /* @__PURE__ */ jsx(SettingRow, { stacked: true, label: t.appearanceFont, children: /* @__PURE__ */ jsx(
      RadioCards,
      {
        label: t.appearanceFont,
        ids: FONT_IDS,
        value: value.font,
        disabled,
        onPick: (id) => set("font", id),
        onPreview: preview,
        className: "grid w-full grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4",
        optionClass: "flex min-h-11 min-w-0 flex-col gap-1 px-3 py-2.5",
        renderOption: (id, on) => /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsxs("span", { className: "flex items-center justify-between gap-2 text-xs font-medium text-th-hi2", children: [
            /* @__PURE__ */ jsx("span", { className: "truncate", children: APPEARANCE.fonts[id].label }),
            on ? /* @__PURE__ */ jsx(CheckIcon, { "aria-hidden": "true", className: "size-4 shrink-0 text-th-accent" }) : null
          ] }),
          /* @__PURE__ */ jsx("span", { "aria-hidden": "true", "data-font": on || previewed.has(id) ? id : void 0, className: "nish-font-sample truncate text-base text-th-hi", children: t.appearanceFontSample })
        ] })
      }
    ) }),
    /* @__PURE__ */ jsx(SettingRow, { stacked: true, label: t.appearanceTextSize, children: /* @__PURE__ */ jsx(
      Segmented,
      {
        label: t.appearanceTextSize,
        value: value.textSize,
        onValueChange: (id) => set("textSize", id),
        options: TEXT_OPTIONS.map((o) => ({ ...o, disabled }))
      }
    ) }),
    /* @__PURE__ */ jsx(SettingRow, { stacked: true, label: t.appearanceDensity, description: t.appearanceDensityHint, children: /* @__PURE__ */ jsx(
      Segmented,
      {
        label: t.appearanceDensity,
        value: value.density,
        onValueChange: (id) => set("density", id),
        options: DENSITY_OPTIONS.map((o) => ({ ...o, disabled }))
      }
    ) }),
    /* @__PURE__ */ jsx(SettingRow, { inline: true, label: t.appearanceMonoNumbers, description: t.appearanceMonoNumbersHint, children: /* @__PURE__ */ jsx(
      Switch,
      {
        "aria-label": t.appearanceMonoNumbers,
        checked: value.monoNumbers,
        disabled,
        onCheckedChange: (on) => set("monoNumbers", on)
      }
    ) })
  ] });
}
export {
  AppearanceFields
};

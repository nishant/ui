// src/appearance.ts
import { APPEARANCE } from "./tokens.mjs";
import { warnDev } from "./components/display-classes.js";
var DEFAULT_APPEARANCE = { accent: "theme", font: "inter", textSize: "md", density: "compact", monoNumbers: false };
var has = (map, id) => typeof id === "string" && Object.prototype.hasOwnProperty.call(map, id);
function normalizeAppearance(input) {
  const o = input !== null && typeof input === "object" ? input : {};
  return {
    accent: has(APPEARANCE.accents, o.accent) ? o.accent : DEFAULT_APPEARANCE.accent,
    font: has(APPEARANCE.fonts, o.font) ? o.font : DEFAULT_APPEARANCE.font,
    textSize: has(APPEARANCE.textSizes, o.textSize) ? o.textSize : DEFAULT_APPEARANCE.textSize,
    density: has(APPEARANCE.densities, o.density) ? o.density : DEFAULT_APPEARANCE.density,
    monoNumbers: typeof o.monoNumbers === "boolean" ? o.monoNumbers : DEFAULT_APPEARANCE.monoNumbers
  };
}
var ATTRS = [
  ["accent", "data-nish-accent", APPEARANCE.accents],
  ["font", "data-nish-font", APPEARANCE.fonts],
  ["textSize", "data-nish-text", APPEARANCE.textSizes],
  ["density", "data-nish-density", APPEARANCE.densities]
];
function applyAppearance(prefs) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  for (const [key, attr, map] of ATTRS) {
    if (!(key in prefs)) continue;
    const v = prefs[key];
    if (v === void 0 || v === DEFAULT_APPEARANCE[key]) {
      root.removeAttribute(attr);
    } else if (has(map, v)) {
      root.setAttribute(attr, v);
    } else {
      warnDev(`applyAppearance: unknown ${key} "${String(v)}".`);
      root.removeAttribute(attr);
    }
  }
  if ("monoNumbers" in prefs) {
    if (prefs.monoNumbers === true) root.setAttribute("data-nish-mono-numbers", "");
    else root.removeAttribute("data-nish-mono-numbers");
  }
}
export {
  DEFAULT_APPEARANCE,
  applyAppearance,
  normalizeAppearance
};

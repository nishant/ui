// Per-user appearance: accent preset, font, text size, density and monospace numbers. No directive and no React,
// so server code and theme-init-style scripts can import it. The CSS is generated at build time from APPEARANCE in
// tokens.mjs (appended to tokens.css); this file only reads and writes the data-nish-* attributes on <html>.
import { APPEARANCE } from './tokens.mjs';
import { warnDev } from './components/display-classes';

/** An accent preset id; `theme` keeps the theme's own accent. */
export type AccentId = keyof typeof APPEARANCE.accents;
/** A font id; `inter` is the default, `system` loads nothing, the others need `@nish/ui/fonts-extra.css`. */
export type FontId = keyof typeof APPEARANCE.fonts;
/** A text size id: sm 15px, md 16px (default), lg 17px. */
export type TextSizeId = keyof typeof APPEARANCE.textSizes;
/** A density id: compact (default) or comfortable (wider dashboard gaps and tile padding). */
export type DensityId = keyof typeof APPEARANCE.densities;

/** One person's appearance choices. */
export interface AppearancePrefs {
  /** Accent preset; `theme` keeps the theme's accent. Ignored under the contrast theme. */
  accent: AccentId;
  /** Font for UI text (`--nish-font-sans`). */
  font: FontId;
  /** Root font size. */
  textSize: TextSizeId;
  /** Dashboard gap and tile padding. */
  density: DensityId;
  /** Numbers in `.tabular-nums` use the monospace font. */
  monoNumbers: boolean;
}

/** The look with nothing chosen: no data-nish-* attribute set. */
export const DEFAULT_APPEARANCE: AppearancePrefs = { accent: 'theme', font: 'inter', textSize: 'md', density: 'compact', monoNumbers: false };

const has = <T extends object>(map: T, id: unknown): id is keyof T =>
  typeof id === 'string' && Object.prototype.hasOwnProperty.call(map, id);

/** Fills defaults and drops unknown ids or wrong types. Never throws. */
export function normalizeAppearance(input: unknown): AppearancePrefs {
  const o: Record<string, unknown> = input !== null && typeof input === 'object' ? (input as Record<string, unknown>) : {};
  return {
    accent: has(APPEARANCE.accents, o.accent) ? o.accent : DEFAULT_APPEARANCE.accent,
    font: has(APPEARANCE.fonts, o.font) ? o.font : DEFAULT_APPEARANCE.font,
    textSize: has(APPEARANCE.textSizes, o.textSize) ? o.textSize : DEFAULT_APPEARANCE.textSize,
    density: has(APPEARANCE.densities, o.density) ? o.density : DEFAULT_APPEARANCE.density,
    monoNumbers: typeof o.monoNumbers === 'boolean' ? o.monoNumbers : DEFAULT_APPEARANCE.monoNumbers,
  };
}

const ATTRS = [
  ['accent', 'data-nish-accent', APPEARANCE.accents],
  ['font', 'data-nish-font', APPEARANCE.fonts],
  ['textSize', 'data-nish-text', APPEARANCE.textSizes],
  ['density', 'data-nish-density', APPEARANCE.densities],
] as const;

/** Sets the data-nish-* attributes on <html>; a default value removes its attribute. No-op without a document. */
export function applyAppearance(prefs: Partial<AppearancePrefs>): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  for (const [key, attr, map] of ATTRS) {
    if (!(key in prefs)) continue;
    const v = prefs[key];
    if (v === undefined || v === DEFAULT_APPEARANCE[key]) {
      root.removeAttribute(attr);
    } else if (has(map, v)) {
      root.setAttribute(attr, v);
    } else {
      warnDev(`applyAppearance: unknown ${key} "${String(v)}".`);
      root.removeAttribute(attr);
    }
  }
  if ('monoNumbers' in prefs) {
    if (prefs.monoNumbers === true) root.setAttribute('data-nish-mono-numbers', '');
    else root.removeAttribute('data-nish-mono-numbers');
  }
}

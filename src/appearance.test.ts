import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyAppearance, DEFAULT_APPEARANCE, normalizeAppearance } from './appearance';
import { APPEARANCE, SCALE } from './tokens.mjs';

const ATTRS = ['data-nish-accent', 'data-nish-font', 'data-nish-text', 'data-nish-density', 'data-nish-mono-numbers'];
const html = () => document.documentElement;

afterEach(() => {
  for (const a of ATTRS) html().removeAttribute(a);
  vi.restoreAllMocks();
});

describe('normalizeAppearance', () => {
  it('fills every default from nothing', () => {
    for (const input of [undefined, null, 42, 'indigo', [], {}]) expect(normalizeAppearance(input)).toEqual(DEFAULT_APPEARANCE);
  });

  it('keeps known ids and booleans', () => {
    const prefs = { accent: 'teal', font: 'serif', textSize: 'lg', density: 'comfortable', monoNumbers: true };
    expect(normalizeAppearance(prefs)).toEqual(prefs);
  });

  it('drops unknown ids, inherited keys and wrong types, and keeps the rest', () => {
    expect(
      normalizeAppearance({ accent: 'chartreuse', font: 'toString', textSize: 16, density: null, monoNumbers: 'yes', extra: 1 }),
    ).toEqual(DEFAULT_APPEARANCE);
    expect(normalizeAppearance({ accent: 'rose', font: 'comic' })).toEqual({ ...DEFAULT_APPEARANCE, accent: 'rose' });
  });

  it('returns a new object, never the defaults themselves', () => {
    expect(normalizeAppearance({})).not.toBe(DEFAULT_APPEARANCE);
  });
});

describe('applyAppearance', () => {
  it('sets each attribute for a non-default value', () => {
    applyAppearance({ accent: 'indigo', font: 'geist', textSize: 'sm', density: 'comfortable', monoNumbers: true });
    expect(html().getAttribute('data-nish-accent')).toBe('indigo');
    expect(html().getAttribute('data-nish-font')).toBe('geist');
    expect(html().getAttribute('data-nish-text')).toBe('sm');
    expect(html().getAttribute('data-nish-density')).toBe('comfortable');
    expect(html().getAttribute('data-nish-mono-numbers')).toBe('');
  });

  it('removes each attribute for its default value', () => {
    applyAppearance({ accent: 'indigo', font: 'geist', textSize: 'lg', density: 'comfortable', monoNumbers: true });
    applyAppearance(DEFAULT_APPEARANCE);
    for (const a of ATTRS) expect(html().hasAttribute(a)).toBe(false);
  });

  it('leaves attributes it was not given alone', () => {
    applyAppearance({ accent: 'amber', monoNumbers: true });
    applyAppearance({ font: 'mono' });
    expect(html().getAttribute('data-nish-accent')).toBe('amber');
    expect(html().getAttribute('data-nish-mono-numbers')).toBe('');
    expect(html().getAttribute('data-nish-font')).toBe('mono');
  });

  it('removes the attribute for an unknown id, with a dev warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    applyAppearance({ accent: 'sky' });
    applyAppearance({ accent: 'chartreuse' as never });
    expect(html().hasAttribute('data-nish-accent')).toBe(false);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('chartreuse'));
  });

  it('turns monospace numbers off', () => {
    applyAppearance({ monoNumbers: true });
    applyAppearance({ monoNumbers: false });
    expect(html().hasAttribute('data-nish-mono-numbers')).toBe(false);
  });
});

describe('APPEARANCE tokens', () => {
  it('Inter is the shared sans stack and every preset with colors has both schemes', () => {
    expect(APPEARANCE.fonts.inter.stack).toBe(SCALE['font-sans']);
    expect(SCALE['dash-gap']).toBe(APPEARANCE.densities.compact.gap);
    expect(SCALE['dash-pad']).toBe(APPEARANCE.densities.compact.pad);
    for (const [id, a] of Object.entries(APPEARANCE.accents)) {
      if (id === 'theme') continue;
      const c = a as { light: string; dark: string };
      expect(c.light, id).toMatch(/^#[0-9a-f]{6}$/);
      expect(c.dark, id).toMatch(/^#[0-9a-f]{6}$/);
    }
    expect(APPEARANCE.textSizes.md.px).toBe(16);
  });
});

// The built files (npm run build). scripts/build.mjs throws on the same problems, so a missing dist only skips these.
const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
describe.skipIf(!existsSync(join(dist, 'fonts-extra.css')))('built appearance CSS', () => {
  it('tokens.css has the indigo light rule, never under the contrast theme', () => {
    const css = readFileSync(join(dist, 'tokens.css'), 'utf8');
    expect(css).toContain(
      `:root[data-scheme='light'][data-nish-accent='indigo']:not([data-theme='contrast']) { --nish-accent: ${APPEARANCE.accents.indigo.light}; --nish-on-accent: #ffffff; }`,
    );
    expect(css).not.toContain("[data-nish-accent='theme']");
    expect(css).toContain(":root[data-nish-text='sm'] { font-size: 15px; }");
    expect(css).toContain(":root[data-nish-density='comfortable'] { --nish-dash-gap: 1rem; --nish-dash-pad: 1rem; }");
  });

  it('fonts-extra.css references only files that exist, one face per extra family', () => {
    const css = readFileSync(join(dist, 'fonts-extra.css'), 'utf8');
    const refs = [...css.matchAll(/url\('\.\/([^']+)'\)/g)].map((m) => m[1]);
    expect(refs).toHaveLength(5);
    for (const ref of refs) expect(existsSync(join(dist, ref)), ref).toBe(true);
    for (const id of ['geist', 'plex', 'manrope', 'serif', 'mono'] as const) {
      expect(css).toContain(`font-family: ${APPEARANCE.fonts[id].stack.split(',')[0]};`);
    }
  });

  it('keeps the extra fonts out of files.json static', () => {
    const files = JSON.parse(readFileSync(join(dist, 'files.json'), 'utf8')) as { static: string[] };
    expect(files.static.some((f) => /geist|plex|manrope|serif|jetbrains|fonts-extra/.test(f))).toBe(false);
  });
});

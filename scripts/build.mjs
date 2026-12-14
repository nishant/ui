// Builds dist/: generated CSS from src/tokens.mjs, the copied fonts, theme-init.js
// with the theme list baked in, the React-free tokens entry, the types and the standalone single files via tsup,
// and the bundler-facing preserved-modules ESM build (dist/esm/) via esbuild.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve as resolvePath } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execSync } from 'node:child_process';
import vm from 'node:vm';
import { APPEARANCE, COLOR_ROLES, DEFAULT_THEME, HUE_ROLES, SCALE, SHADOWS, SOFT_ROLES, THEMES } from '../src/tokens.mjs';
import { TH_COLORS } from '../src/th-colors.mjs';
import { buildComponentsCss } from './build-components.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'src');
const dist = join(root, 'dist');
const HEADER = '/* Generated from src/tokens.mjs by scripts/build.mjs. Do not edit. */\n';

rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, 'fonts'), { recursive: true });

execSync('npx tsup', { cwd: root, stdio: 'inherit' });
const pkgVersion = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
await buildEsm();

// --- tokens.css ----------------------------------------------------------------
for (const [name, t] of Object.entries(THEMES)) {
  const missing = COLOR_ROLES.filter((r) => !t.colors[r]);
  if (missing.length) throw new Error(`theme ${name} is missing ${missing.join(', ')}`);
}

const colorBlock = (t) =>
  [`  color-scheme: ${t.scheme};`, ...COLOR_ROLES.map((r) => `  --nish-${r}: ${t.colors[r]};`)].join('\n');

const def = THEMES[DEFAULT_THEME];
const parts = [HEADER];

// Theme-independent tokens.
parts.push(
  ':root {',
  ...Object.entries(SCALE).map(([k, v]) => `  --nish-${k}: ${v};`),
  '}',
  '',
);
// Tokens derived from theme colors (soft tints, shadows, focus). A custom property
// that references another resolves where it is declared, so these are declared on
// every element that sets a theme, not only on html. That lets a nested
// <div data-theme="light"> (the docs site's all-themes view, a preview pane) get
// tints and shadows computed from its own colors.
parts.push(
  ':root,',
  '[data-theme] {',
  ...Object.entries(SHADOWS).map(([k, v]) => `  --nish-shadow-${k}: ${v};`),
  ...SOFT_ROLES.flatMap((r) => [
    `  --nish-${r}-soft: color-mix(in srgb, var(--nish-${r}) 14%, transparent);`,
    // Opaque twin of -soft (14% over the page bg) for sticky and fixed bars.
    `  --nish-${r}-soft-solid: color-mix(in srgb, var(--nish-${r}) 14%, var(--nish-bg));`,
  ]),
  '  --nish-focus: var(--nish-accent);',
  '}',
  '',
);

parts.push(`:root,\n[data-theme='${DEFAULT_THEME}'] {\n${colorBlock(def)}\n}\n`);
// Before any script runs (or with JS off), follow the OS.
parts.push(
  `@media (prefers-color-scheme: light) {\n  :root:not([data-theme]) {\n${colorBlock(THEMES.light)
    .split('\n')
    .map((l) => '  ' + l)
    .join('\n')}\n  }\n}\n`,
);
for (const [name, t] of Object.entries(THEMES)) {
  if (name === DEFAULT_THEME) continue;
  parts.push(`[data-theme='${name}'] {\n${colorBlock(t)}\n}\n`);
}
parts.push(appearanceCss());
const tokensCss = parts.join('\n');
if (!tokensCss.includes(`:root[data-scheme='light'][data-nish-accent='indigo']:not([data-theme='contrast']) { --nish-accent: ${APPEARANCE.accents.indigo.light};`)) {
  throw new Error('tokens.css is missing the appearance accent rules');
}
writeFileSync(join(dist, 'tokens.css'), tokensCss);

// --- fonts, base, nish.css (everything a static page links) -------------------
// Font files get content-hashed names (inter-latin-wght-normal.1a2b3c4d.woff2), so a
// static site can serve /assets with a one-year immutable cache.
const fontDir = join(root, 'node_modules/@fontsource-variable/inter/files');
let fontsCss = readFileSync(join(src, 'css/fonts.css'), 'utf8');
const fontFiles = [];
for (const f of ['inter-latin-wght-normal.woff2', 'inter-latin-ext-wght-normal.woff2']) {
  const buf = readFileSync(join(fontDir, f));
  const hashed = f.replace(/\.woff2$/, `.${createHash('sha256').update(buf).digest('hex').slice(0, 8)}.woff2`);
  writeFileSync(join(dist, 'fonts', hashed), buf);
  const ref = `./fonts/${f}`;
  if (!fontsCss.includes(ref)) throw new Error(`src/css/fonts.css does not reference ${ref}`);
  fontsCss = fontsCss.replaceAll(ref, `./fonts/${hashed}`);
  fontFiles.push(`fonts/${hashed}`);
}
// fonts-extra.css: the appearance picker's optional faces, opt-in (@nish/ui/fonts-extra.css). Hashed like Inter,
// each license copied next to its file, and kept out of files.json static (static sites do not vendor them).
const EXTRA_FONTS = [
  ['geist', 'geist-latin-wght-normal.woff2', 'Geist'],
  ['ibm-plex-sans', 'ibm-plex-sans-latin-wght-normal.woff2', 'IBM-Plex-Sans'],
  ['manrope', 'manrope-latin-wght-normal.woff2', 'Manrope'],
  ['source-serif-4', 'source-serif-4-latin-wght-normal.woff2', 'Source-Serif-4'],
  ['jetbrains-mono', 'jetbrains-mono-latin-wght-normal.woff2', 'JetBrains-Mono'],
];
let fontsExtraCss = readFileSync(join(src, 'css/fonts-extra.css'), 'utf8');
for (const [pkg, f, name] of EXTRA_FONTS) {
  const pkgDir = join(root, 'node_modules/@fontsource-variable', pkg);
  const file = join(pkgDir, 'files', f);
  if (!existsSync(file)) throw new Error(`fonts-extra: missing font file ${relative(root, file)} (run npm ci)`);
  const buf = readFileSync(file);
  const hashed = f.replace(/\.woff2$/, `.${createHash('sha256').update(buf).digest('hex').slice(0, 8)}.woff2`);
  writeFileSync(join(dist, 'fonts', hashed), buf);
  const ref = `./fonts/${f}`;
  if (!fontsExtraCss.includes(ref)) throw new Error(`src/css/fonts-extra.css does not reference ${ref}`);
  fontsExtraCss = fontsExtraCss.replaceAll(ref, `./fonts/${hashed}`);
  copyFileSync(join(pkgDir, 'LICENSE'), join(dist, `fonts/LICENSE-${name}.txt`));
}
// Every family APPEARANCE.fonts names (other than Inter and the system stack) has a face here.
for (const [id, { stack }] of Object.entries(APPEARANCE.fonts)) {
  if (id === 'inter' || id === 'system') continue;
  const family = stack.split(',')[0].trim();
  if (!fontsExtraCss.includes(`font-family: ${family};`)) throw new Error(`src/css/fonts-extra.css has no @font-face for ${family} (APPEARANCE.fonts.${id})`);
}
// Every url() resolves to a file the build wrote.
for (const [, ref] of fontsExtraCss.matchAll(/url\('\.\/([^']+)'\)/g)) {
  if (!existsSync(join(dist, ref))) throw new Error(`dist/fonts-extra.css references ${ref}, which does not exist`);
}
writeFileSync(join(dist, 'fonts-extra.css'), fontsExtraCss);
const baseCss = readFileSync(join(src, 'css/base.css'), 'utf8');
writeFileSync(join(dist, 'fonts.css'), fontsCss);
writeFileSync(join(dist, 'base.css'), baseCss);
// Tailwind apps import base.css into Tailwind's own `base` layer. A nested `nish.base` sublayer would lose to the
// preflight rules that sit directly in `base`, so that copy has no layer wrapper of its own.
const LAYER_OPEN = '@layer nish.base {';
const openAt = baseCss.indexOf(LAYER_OPEN);
const closeAt = baseCss.lastIndexOf('}');
if (openAt < 0 || closeAt < openAt) throw new Error('src/css/base.css must be one @layer nish.base { ... } block');
writeFileSync(join(dist, 'base-tailwind.css'), baseCss.slice(0, openAt) + baseCss.slice(openAt + LAYER_OPEN.length, closeAt) + baseCss.slice(closeAt + 1));
writeFileSync(join(dist, 'nish.css'), [HEADER, tokensCss, fontsCss, baseCss].join('\n'));
// Opt-in component classes for static pages (not part of nish.css).
const componentsCss = buildComponentsCss(src, dist);

// --- tailwind.css ------------------------------------------------------------------
// Consumers: @import "tailwindcss"; @import "@nish/ui/tailwind.css";
const tailwindLines = (withSource) => [
  HEADER,
  '@import "./tokens.css";',
  '@import "./fonts.css";',
  '@import "./base-tailwind.css" layer(base);',
  '',
  '/* Class names used by the components in this package. */',
  // Only the component modules of the preserved-modules build (dist/esm/components, the canvas included). Not
  // the Vite plugin, ESLint preset or CLI (dist/node), theme.global.js, maps or .d.ts. When dist sits in a
  // gitignored node_modules, an explicit @source scans the whole folder it names, so that folder is the narrowest.
  // tailwind-core.css has no @source line: an app that scans only the modules it uses adds its own.
  ...(withSource ? ['@source "./esm/components";', ''] : ['']),
  '/* dark: follows the active theme, not the OS. */',
  "@custom-variant dark (&:where([data-scheme='dark'], [data-scheme='dark'] *));",
  "@custom-variant light (&:where([data-scheme='light'], [data-scheme='light'] *));",
  '',
  '@theme inline {',
  ...TH_COLORS.map(([name, role]) => `  --color-th-${name}: var(--nish-${role});`),
  // Dense type below text-xs (Nishboard widgets, table meta). cn() knows both sizes.
  ...['2xs', '3xs'].flatMap((s) => [`  --text-${s}: var(--nish-text-${s});`, `  --text-${s}--line-height: var(--nish-text-${s}-lh);`]),
  '  --font-sans: var(--nish-font-sans);',
  '  --font-mono: var(--nish-font-mono);',
  '  --shadow-card: var(--nish-shadow-card);',
  '  --shadow-pop: var(--nish-shadow-pop);',
  '  --shadow-modal: var(--nish-shadow-modal);',
  '  --ease-nish: var(--nish-ease-out);',
  '  --animate-fade-in: nish-fade-in var(--nish-dur-fast) ease-out;',
  '  --animate-rise-in: nish-rise-in var(--nish-dur-fast) var(--nish-ease-out);',
  '  --animate-slide-in-right: nish-slide-in-right var(--nish-dur-med) var(--nish-ease-out);',
  '  --animate-slide-in-left: nish-slide-in-left var(--nish-dur-med) var(--nish-ease-out);',
  '}',
  '',
  // Tailwind 4 dropped the gray default border color and the pointer cursor on buttons;
  // every app had put both back by hand. Base layer, so any utility still wins.
  '@layer base {',
  '  *, ::before, ::after, ::backdrop, ::file-selector-button {',
  '    border-color: var(--nish-line);',
  '  }',
  "  button:not(:disabled), [role='button']:not([aria-disabled='true']) {",
  '    cursor: pointer;',
  '  }',
  '}',
  '',
];
const tailwindCss = tailwindLines(true).join('\n');
writeFileSync(join(dist, 'tailwind.css'), tailwindCss);
writeFileSync(join(dist, 'tailwind-core.css'), tailwindLines(false).join('\n').replace('/* Class names used by the components in this package. */\n', ''));

// --- minified static CSS ------------------------------------------------------------
// The files a static page links, minified (nish-components.css halves its gzip size). No browser targets, so the
// syntax is left as written.
const { transform } = await import('lightningcss');
const minifiedCss = [];
for (const f of ['nish.css', componentsCss]) {
  const out = f.replace(/\.css$/, '.min.css');
  const res = transform({ filename: f, code: readFileSync(join(dist, f)), minify: true });
  writeFileSync(join(dist, out), res.code);
  minifiedCss.push(out);
}

// --- theme-init.js -----------------------------------------------------------------
const schemes = Object.fromEntries(Object.entries(THEMES).map(([k, t]) => [k, t.scheme]));
const bgs = Object.fromEntries(Object.entries(THEMES).map(([k, t]) => [k, t.colors.bg]));
const init = readFileSync(join(src, 'theme-init.js'), 'utf8')
  .replace('var THEMES = __THEMES__;', `var THEMES = ${JSON.stringify(schemes)};`)
  .replace('var BG = __BG__;', `var BG = ${JSON.stringify(bgs)};`)
  .replace('var DEFAULT = __DEFAULT__;', `var DEFAULT = ${JSON.stringify(DEFAULT_THEME)};`);
testInit(init);
writeFileSync(join(dist, 'theme-init.js'), init);
// For a CSP script-src hash: sha256-<base64> of the file as shipped.
const themeInitHash = 'sha256-' + createHash('sha256').update(init).digest('base64');
writeFileSync(join(dist, 'theme-init.sha256'), themeInitHash + '\n');

testGlobal(readFileSync(join(dist, 'theme.global.js'), 'utf8'));
testStandalone();
await testSourceScan();
await testVitePlugin();

// --- @nish/ui/tokens: plain data for Node scripts (no React) ------------
// src/tokens.mjs imports nothing, so it ships as is (dist/esm/tokens.mjs), with its hand-written types.
copyFileSync(join(src, 'tokens.d.mts'), join(dist, 'tokens.d.ts'));
await testTokensEntry();
await testCn();
await testEsmBuild();

// --- tokens.json and tokens.dtcg.json: the same tokens as data, for design tools and other build chains ------
const tokensJson = { defaultTheme: DEFAULT_THEME, themes: THEMES, scale: SCALE, shadows: SHADOWS, softRoles: SOFT_ROLES, hueRoles: HUE_ROLES, colorRoles: COLOR_ROLES };
writeFileSync(join(dist, 'tokens.json'), JSON.stringify(tokensJson, null, 2) + '\n');
writeFileSync(join(dist, 'tokens.dtcg.json'), JSON.stringify(buildDtcg(), null, 2) + '\n');

// The Inter license travels with the font files it covers.
copyFileSync(join(root, 'node_modules/@fontsource-variable/inter/LICENSE'), join(dist, 'fonts/LICENSE-Inter.txt'));

// What a static site vendors, with the hashed font names, so a sync script never has
// to guess them (hosting's scripts/sync-ui.mjs can read this instead of a fixed list).
writeFileSync(
  join(dist, 'files.json'),
  JSON.stringify(
    {
      static: ['nish.css', componentsCss, ...minifiedCss, 'theme-init.js', 'theme.js', 'theme.global.js', 'elements.js', 'elements-forms.js', 'elements-data.js', 'elements-charts.js', 'elements-all.js', ...fontFiles],
      themeInitHash,
    },
    null,
    2,
  ) + '\n',
);

console.log('built dist/');

/** The appearance rules appended to tokens.css: accent presets per scheme (never under the contrast theme), fonts,
 *  text sizes, density, monospace numbers, and the swatch and sample classes AppearanceFields uses. They key on the
 *  data-nish-* attributes applyAppearance sets on <html>, so they work under any CSP and no component holds a hex. */
function appearanceCss() {
  const out = ['/* Appearance presets (APPEARANCE in src/tokens.mjs), switched by data-nish-* attributes on <html>. */'];
  const accents = Object.entries(APPEARANCE.accents).filter(([id]) => id !== 'theme');
  for (const [id, a] of accents) {
    for (const scheme of ['light', 'dark']) {
      out.push(
        `:root[data-scheme='${scheme}'][data-nish-accent='${id}']:not([data-theme='contrast']) { --nish-accent: ${a[scheme]}; --nish-on-accent: ${APPEARANCE.onAccent[scheme]}; }`,
      );
    }
  }
  for (const [id, f] of Object.entries(APPEARANCE.fonts)) {
    if (id !== 'inter') out.push(`:root[data-nish-font='${id}'] { --nish-font-sans: ${f.stack}; }`);
  }
  for (const [id, t] of Object.entries(APPEARANCE.textSizes)) {
    if (id !== 'md') out.push(`:root[data-nish-text='${id}'] { font-size: ${t.px}px; }`);
  }
  for (const [id, d] of Object.entries(APPEARANCE.densities)) {
    if (id !== 'compact') out.push(`:root[data-nish-density='${id}'] { --nish-dash-gap: ${d.gap}; --nish-dash-pad: ${d.pad}; }`);
  }
  out.push(':root[data-nish-mono-numbers] .tabular-nums { font-family: var(--nish-font-mono); }');
  out.push(".nish-accent-swatch[data-accent='theme'] { background: var(--nish-accent); }");
  for (const [id, a] of accents) {
    out.push(`.nish-accent-swatch[data-accent='${id}'] { background: linear-gradient(135deg, ${a.light} 50%, ${a.dark} 50%); }`);
  }
  for (const [id, f] of Object.entries(APPEARANCE.fonts)) out.push(`.nish-font-sample[data-font='${id}'] { font-family: ${f.stack}; }`);
  return out.join('\n') + '\n';
}

/** Preserved-modules ESM build of the bundler-facing entries into dist/esm/, mirroring src/.
 *
 *  Tool: esbuild, one file per source module (bundle: true per file, with a plugin that marks every relative import
 *  external and rewrites its specifier to the emitted file, `.js` appended). rolldown/rollup preserveModules would work
 *  too; esbuild is already installed (tsup) and keeps the PURE annotation comments and the `"use client"` directive as written.
 *  The module graph is walked from the entries, so only modules something imports are emitted.
 *  Not minified, no source maps, target es2022, automatic JSX; react, react-dom, clsx and tailwind-merge stay external.
 *  src/tokens.mjs (and any other .mjs a module imports) is copied as is. */
async function buildEsm() {
  const esbuild = await import('esbuild');
  const out = join(dist, 'esm');
  const entries = ['index', 'theme', 'chart', 'format', 'split-layout', 'inbox-client', 'system-canvas', 'inbox', 'chat', 'map', 'service-tokens']
    .map((n) => join(src, `${n}.ts`))
    .filter((f) => existsSync(f));
  const seen = new Set(entries);
  const copied = new Set();
  let queue = [...entries];

  /** The source file a relative import points at, or undefined. */
  const locate = (fromFile, spec) => {
    const base = resolvePath(dirname(fromFile), spec);
    const stem = base.replace(/\.js$/, '');
    for (const c of [base, `${stem}.ts`, `${stem}.tsx`, `${base}.ts`, `${base}.tsx`, `${base}.mjs`, `${base}.js`, join(base, 'index.ts'), join(base, 'index.tsx')]) {
      if (existsSync(c) && statSync(c).isFile()) return c;
    }
    return undefined;
  };
  const plugin = {
    name: 'nish-preserve-modules',
    setup(build) {
      build.onResolve({ filter: /^\.\.?(\/|$)/ }, (args) => {
        if (args.kind === 'entry-point') return undefined;
        const file = locate(args.importer, args.path);
        if (!file) throw new Error(`${relative(root, args.importer)}: cannot resolve ${args.path}`);
        let spec = args.path;
        if (/\.(ts|tsx)$/.test(file)) {
          spec = (/\.js$/.test(spec) ? spec.replace(/\.js$/, '') : spec).replace(/\/$/, '');
          const viaDirectory = /^index\.tsx?$/.test(basename(file)) && !/(^|\/)index$/.test(spec);
          spec = viaDirectory ? `${spec}/index.js` : `${spec}.js`;
          if (!seen.has(file)) {
            seen.add(file);
            next.push(file);
          }
        } else if (!copied.has(file)) {
          copied.add(file);
          const dest = join(out, relative(src, file));
          mkdirSync(dirname(dest), { recursive: true });
          copyFileSync(file, dest);
        }
        return { path: spec, external: true };
      });
    },
  };
  let next = [];
  while (queue.length) {
    next = [];
    await esbuild.build({
      entryPoints: queue,
      outdir: out,
      outbase: src,
      bundle: true,
      format: 'esm',
      target: 'es2022',
      jsx: 'automatic',
      platform: 'neutral',
      mainFields: ['module', 'main'],
      packages: 'external',
      sourcemap: false,
      minify: false,
      legalComments: 'none',
      define: { __NISH_UI_VERSION__: JSON.stringify(pkgVersion) },
      plugins: [plugin],
      logLevel: 'warning',
    });
    queue = next;
  }

  // A source module whose first statement is 'use client' must start its output with "use client";.
  const directive = /^(?:\s*(?:\/\/[^\n]*\n|\/\*[^*]*\*+(?:[^/*][^*]*\*+)*\/))*\s*(['"])use client\1/;
  for (const file of seen) {
    if (!directive.test(readFileSync(file, 'utf8'))) continue;
    const dest = join(out, relative(src, file).replace(/\.tsx?$/, '.js'));
    const code = readFileSync(dest, 'utf8');
    if (!code.startsWith('"use client";')) writeFileSync(dest, `"use client";\n${code.replace(/^\s*(['"])use client\1;?\s*/, '')}`);
  }
}

/** The tokens in W3C Design Tokens (DTCG) format: colors per theme, plus the scale entries that are lengths or durations. */
function buildDtcg() {
  const color = {};
  for (const [name, t] of Object.entries(THEMES)) {
    color[name] = { $description: `${name} theme (${t.scheme})` };
    for (const r of COLOR_ROLES) color[name][r] = { $type: 'color', $value: t.colors[r] };
  }
  const dimension = {};
  const duration = {};
  for (const [k, v] of Object.entries(SCALE)) {
    if (/^-?\d*\.?\d+(px|rem|em)$/.test(v)) dimension[k] = { $type: 'dimension', $value: v };
    else if (/^\d*\.?\d+(ms|s)$/.test(v)) duration[k] = { $type: 'duration', $value: v };
  }
  return { color, dimension, duration };
}

/** dist/esm must hold the preserved modules the package exports point at, with the version defined and no maps. */
async function testEsmBuild() {
  const esm = join(dist, 'esm');
  for (const f of ['index.js', 'theme.js', 'format.js', 'split-layout.js', 'inbox-client.js', 'system-canvas.js', 'inbox.js', 'chat.js', 'map.js', 'service-tokens.js', 'tokens.mjs']) {
    if (!existsSync(join(esm, f))) throw new Error(`dist/esm/${f} is missing`);
  }
  const all = [];
  (function walk(d) {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory()) walk(join(d, e.name));
      else all.push(join(d, e.name));
    }
  })(esm);
  const maps = all.filter((f) => f.endsWith('.map'));
  if (maps.length) throw new Error(`dist/esm must have no source maps (${maps.length} found)`);
  for (const f of all.filter((f) => f.endsWith('.js'))) {
    const code = readFileSync(f, 'utf8');
    if (code.includes('__NISH_UI_VERSION__')) throw new Error(`${relative(root, f)}: __NISH_UI_VERSION__ was not defined`);
    const bad = code.match(/\bfrom\s*["'](\.\.?\/[^"']*)["']/g)?.find((m) => !/\.m?js["']$/.test(m));
    if (bad) throw new Error(`${relative(root, f)}: relative import without extension (${bad})`);
  }
  // Each module is its own file: the main entry re-exports from them rather than carrying copies.
  const index = readFileSync(join(esm, 'index.js'), 'utf8');
  if (!/from "\.\/components\//.test(index) || index.length > 60_000) throw new Error('dist/esm/index.js must re-export from per-module files');
}

/** dist/tailwind.css must scan only the component modules of the preserved-modules build (dist/esm/components), never
 *  all of dist (that pulled in .map files with sourcesContent and .d.ts files, which minted classes nothing uses).
 *  dist/tailwind-core.css has no @source line. Checked by a real Tailwind compile in a temp git project that ignores
 *  node_modules, like a consumer's. */
async function testSourceScan() {
  const css = readFileSync(join(dist, 'tailwind.css'), 'utf8');
  if (css.includes('@source "./";')) throw new Error('dist/tailwind.css must not scan all of dist (@source "./")');
  if (!css.includes('@source "./esm/components";')) throw new Error('dist/tailwind.css must contain @source "./esm/components";');
  if ((css.match(/@source/g) ?? []).length !== 1) throw new Error('dist/tailwind.css must have exactly one @source line');
  const core = readFileSync(join(dist, 'tailwind-core.css'), 'utf8');
  if (core.includes('@source')) throw new Error('dist/tailwind-core.css must have no @source line');

  const { compile } = await import('@tailwindcss/node');
  const { Scanner } = await import('@tailwindcss/oxide');
  const tmp = mkdtempSync(join(tmpdir(), 'nish-scan-'));
  try {
    execSync('git init -q', { cwd: tmp });
    writeFileSync(join(tmp, '.gitignore'), 'node_modules\n');
    const pkg = join(tmp, 'node_modules/@nish/ui/dist');
    for (const d of ['node', 'sub', 'esm/components']) mkdirSync(join(pkg, d), { recursive: true });
    for (const f of ['tokens.css', 'fonts.css', 'base.css', 'base-tailwind.css', 'tailwind.css']) copyFileSync(join(dist, f), join(pkg, f));
    for (const f of readdirSync(join(dist, 'fonts'))) {
      mkdirSync(join(pkg, 'fonts'), { recursive: true });
      copyFileSync(join(dist, 'fonts', f), join(pkg, 'fonts', f));
    }
    writeFileSync(join(pkg, 'esm/components/x.js'), 'export const a = "scan-keep-index flex";\n');
    for (const f of ['index.js', 'index.js.map', 'index.d.ts', 'node/x.js', 'theme.global.js', 'sub/x.js', 'esm/index.js', 'esm/theme.js']) {
      writeFileSync(join(pkg, f), `x("scan-leak-${f.replace(/[^a-z]/gi, '-')}")`);
    }
    const twIndex = join(root, 'node_modules/tailwindcss/index.css').replaceAll('\\', '/');
    const input = `@import "${twIndex}";\n@import "./node_modules/@nish/ui/dist/tailwind.css";\n`;
    const compiler = await compile(input, { base: tmp, onDependency() {} });
    // Like @tailwindcss/vite and postcss: the auto-detect root (the whole project, which is what
    // reaches the gitignored dist folder) plus the @source entries the stylesheet declares.
    const sources = [...(compiler.root === 'none' ? [] : [{ base: tmp, pattern: '**/*', negated: false }]), ...compiler.sources];
    const scanner = new Scanner({ sources });
    const candidates = scanner.scan();
    const out = compiler.build(candidates);
    // Candidates are only minted into CSS when they are valid utilities; check the scanned strings instead.
    const seen = new Set(candidates);
    const leaked = [...seen].filter((c) => c.startsWith('scan-leak-'));
    if (!seen.has('flex') && !out.includes('.flex')) throw new Error('dist/tailwind.css no longer scans dist/esm/components');
    if (leaked.length) throw new Error(`dist/tailwind.css scans files it must not (${leaked.join(', ')})`);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

/** @nish/ui/vite must inject dist/theme-init.js (without its whole-line comments) as the first thing in a
 *  <head> that has no <meta charset>. */
async function testVitePlugin() {
  const { nishThemeInit } = await import(pathToFileURL(join(dist, 'node/vite.js')).href);
  const tags = nishThemeInit().transformIndexHtml.handler('<html><head></head></html>');
  const want = readFileSync(join(dist, 'theme-init.js'), 'utf8').replace(/^[ \t]*\/\/.*(?:\r?\n|$)/gm, '').trim();
  if (!Array.isArray(tags) || tags.length !== 1 || tags[0].children !== want || tags[0].injectTo !== 'head-prepend') {
    throw new Error('dist/node/vite.js: nishThemeInit() must inject dist/theme-init.js once, at head-prepend');
  }
}

/** @nish/ui/tokens must load in plain Node with nothing else installed: it may not
 *  import anything, and it must carry the documented exports. */
async function testTokensEntry() {
  const file = join(dist, 'esm/tokens.mjs'); // what the ./tokens export points at
  const code = readFileSync(file, 'utf8');
  if (/^\s*import\s|\brequire\(/m.test(code)) throw new Error('dist/esm/tokens.mjs must not import anything');
  const mod = await import(pathToFileURL(file).href);
  const want = ['THEMES', 'SCALE', 'COLOR_ROLES', 'SOFT_ROLES', 'HUE_ROLES', 'SHADOWS', 'DEFAULT_THEME', 'APPEARANCE'];
  const missing = want.filter((k) => mod[k] === undefined);
  if (missing.length) throw new Error(`dist/esm/tokens.mjs is missing ${missing.join(', ')}`);
  if (mod.THEMES[mod.DEFAULT_THEME]?.colors.bg !== THEMES[DEFAULT_THEME].colors.bg) throw new Error('dist/esm/tokens.mjs THEMES differ from src');
}

/** tailwind-merge must keep a th-* color next to the small type sizes and the custom
 *  shadows, and still resolve real conflicts. */
async function testCn() {
  const { cn } = await import(pathToFileURL(join(dist, 'esm/index.js')).href);
  const cases = [
    [['text-th-hi', 'text-2xs'], 'text-th-hi text-2xs'],
    [['text-th-hi2', 'text-3xs'], 'text-th-hi2 text-3xs'],
    [['text-2xs text-th-hi', 'text-sm'], 'text-th-hi text-sm'],
    [['text-xs', 'text-2xs'], 'text-2xs'],
    [['text-th-hi', 'text-th-accent'], 'text-th-accent'],
    [['shadow-card', 'shadow-pop'], 'shadow-pop'],
    [['text-th-hi', 'text-sm'], 'text-th-hi text-sm'],
  ];
  for (const [input, want] of cases) {
    const got = cn(...input);
    if (got !== want) throw new Error(`cn(${input.map((x) => JSON.stringify(x)).join(', ')}) gave "${got}", expected "${want}"`);
  }
}

/** The classic-script build must define window.nishTheme with the documented API. */
function testGlobal(code) {
  let stored = 'light';
  const attrs = {};
  const el = {
    style: {},
    getAttribute: (k) => attrs[k] ?? null,
    setAttribute: (k, v) => (attrs[k] = v),
  };
  const ctx = {
    document: {
      cookie: '',
      documentElement: el,
      head: { appendChild() {} },
      querySelector: () => null,
      createElement: () => ({ hasWord: true, setAttribute() {}, removeAttribute() {}, append() {}, appendChild() {} }),
      createElementNS: (_ns, tag) => {
        const a = {};
        return { tagName: tag, a, setAttribute: (k, v) => (a[k] = v), getAttribute: (k) => a[k] ?? null, removeAttribute: (k) => delete a[k], append() {}, appendChild() {} };
      },
      addEventListener() {},
    },
    localStorage: { getItem: () => stored, setItem: (k, v) => (stored = v) },
    location: { hostname: 'localhost', protocol: 'http:' },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    setTimeout() {},
    getComputedStyle: () => ({ getPropertyValue: () => '#f7f6f3' }),
    addEventListener() {},
  };
  ctx.window = ctx;
  vm.runInNewContext(code, ctx);
  const api = ctx.window.nishTheme;
  const want = ['initTheme', 'setThemeChoice', 'cycleTheme', 'onThemeChange', 'readToken', 'registerThemes', 'getThemeChoice', 'mountThemeToggle', 'showToast', 'confirmDialog', 'mountTooltips'];
  const missing = want.filter((k) => typeof api?.[k] !== 'function');
  if (missing.length) throw new Error(`theme.global.js: window.nishTheme is missing ${missing.join(', ')}`);
  if (api.initTheme() !== 'light' || attrs['data-theme'] !== 'light') {
    throw new Error(`theme.global.js: initTheme() gave ${attrs['data-theme']}, expected light`);
  }

  // mountThemeToggle: label, data-choice, icons, cycling and cleanup.
  const btnAttrs = {};
  let icons = [];
  let kids = [];
  const handlers = {};
  const word = { textContent: '' };
  const button = {
    tagName: 'BUTTON',
    getAttribute: (k) => btnAttrs[k] ?? null,
    setAttribute: (k, v) => (btnAttrs[k] = v),
    replaceChildren: (...nodes) => {
      kids = nodes;
      icons = nodes.filter((n) => n.tagName === 'svg');
    },
    querySelector: (sel) => (sel === '[data-theme-word]' && kids.some((n) => n.hasWord) ? word : null),
    querySelectorAll: () => icons,
    addEventListener: (t, fn) => (handlers[t] = fn),
    removeEventListener: (t, fn) => handlers[t] === fn && delete handlers[t],
  };
  const expectLabel = (want, step) => {
    if (btnAttrs['aria-label'] !== want || btnAttrs.title !== want) {
      throw new Error(`theme.global.js: mountThemeToggle ${step}: label "${btnAttrs['aria-label']}", expected "${want}"`);
    }
  };
  const stop = api.mountThemeToggle(button);
  if (btnAttrs.type !== 'button' || icons.length !== 3) throw new Error('theme.global.js: mountThemeToggle did not fill the button');
  expectLabel('Theme: Light. Switch to Dark', 'on light');
  if (btnAttrs['data-choice'] !== 'light' || icons[1].a.display || icons[2].a.display !== 'none') {
    throw new Error('theme.global.js: mountThemeToggle shows the wrong icon');
  }
  handlers.click();
  if (stored !== 'dark') throw new Error(`theme.global.js: a click saved ${stored}, expected dark`);
  expectLabel('Theme: Dark. Switch to System', 'after a click');
  stored = 'mocha';
  api.initTheme();
  expectLabel('Theme: Mocha (set on another site). Switch to System', 'with a preset');
  if (icons[2].a.display) throw new Error('theme.global.js: a dark preset should show the dark icon');
  stop();
  if (handlers.click) throw new Error('theme.global.js: mountThemeToggle cleanup left the click handler');
  const labelled = api.mountThemeToggle(button, { labels: { system: 'Auto', dark: 'Night' } });
  expectLabel('Theme: Mocha (set on another site). Switch to Auto', 'with labels');
  labelled();
  // showLabel: the visible word follows the choice; the label is unchanged.
  const worded = api.mountThemeToggle(button, { showLabel: true });
  if (!kids.some((n) => n.hasWord) || word.textContent !== 'Mocha') {
    throw new Error(`theme.global.js: mountThemeToggle showLabel word "${word.textContent}", expected "Mocha"`);
  }
  expectLabel('Theme: Mocha (set on another site). Switch to System', 'with showLabel');
  handlers.click();
  if (word.textContent !== 'System') throw new Error(`theme.global.js: showLabel word "${word.textContent}" after a click, expected "System"`);
  worded();
}

/** Run the pre-paint script against a stub document: v0.1.0 shipped one that threw. */
function testInit(code) {
  const cases = [
    { cookie: 'nish-theme=light', expect: 'light' },
    { cookie: 'a=1; nish-theme=mocha', expect: 'mocha' },
    { cookie: '', stored: 'slate', expect: 'slate' },
    { cookie: '', light: true, expect: 'light' },
    { cookie: '', expect: DEFAULT_THEME },
    { cookie: 'nish-theme=bogus', expect: DEFAULT_THEME },
    { cookie: 'nish-theme=mocha', allowed: 'dark light', expect: 'dark' },
    { cookie: 'nish-theme=rose', extra: { rose: 'light' }, expect: 'rose', scheme: 'light' },
    { cookie: 'nish-theme=rose', expect: DEFAULT_THEME },
    // <meta name="theme-color">: created when missing, updated when the page has one,
    // and left alone for an app's own theme (theme.ts sets it once the CSS is live).
    { cookie: 'nish-theme=light', expect: 'light', meta: THEMES.light.colors.bg },
    { cookie: '', light: true, expect: 'light', meta: THEMES.light.colors.bg, hasMeta: '#000000' },
    { cookie: 'nish-theme=mocha', expect: 'mocha', meta: THEMES.mocha.colors.bg, hasMeta: '#0a0b0f' },
    { cookie: 'nish-theme=mocha', allowed: 'dark light', expect: 'dark', meta: THEMES.dark.colors.bg },
    { cookie: 'nish-theme=rose', extra: { rose: 'light' }, expect: 'rose', scheme: 'light', meta: null },
    { cookie: 'nish-theme=rose', extra: { rose: 'light' }, expect: 'rose', scheme: 'light', meta: '#123456', hasMeta: '#123456' },
  ];
  for (const c of cases) {
    const attrs = { 'data-nish-themes': c.allowed ?? null };
    const root = {
      style: {},
      getAttribute: (k) => attrs[k] ?? null,
      setAttribute: (k, v) => (attrs[k] = v),
    };
    const makeMeta = (content) => {
      const a = { name: 'theme-color', content };
      return { setAttribute: (k, v) => (a[k] = v), get content() { return a.content ?? null; } };
    };
    let meta = c.hasMeta ? makeMeta(c.hasMeta) : null;
    const head = { appendChild: (el) => (meta = el) };
    const ctx = {
      document: {
        cookie: c.cookie,
        documentElement: root,
        head,
        querySelector: (sel) => (sel === 'meta[name="theme-color"]' ? meta : null),
        createElement: () => makeMeta(undefined),
      },
      localStorage: { getItem: () => c.stored ?? null },
      window: { matchMedia: () => ({ matches: !!c.light }), __nishExtraThemes: c.extra },
    };
    new Function('document', 'localStorage', 'window', code)(ctx.document, ctx.localStorage, ctx.window);
    if (attrs['data-theme'] !== c.expect || attrs['data-scheme'] !== (c.scheme ?? THEMES[c.expect].scheme)) {
      throw new Error(`theme-init.js: ${JSON.stringify(c)} gave ${attrs['data-theme']}/${attrs['data-scheme']}`);
    }
    if ('meta' in c && (meta?.content ?? null) !== c.meta) {
      throw new Error(`theme-init.js: ${JSON.stringify(c)} set theme-color to ${meta?.content}, expected ${c.meta}`);
    }
  }
  // Without querySelector (an odd embed), the theme must still apply.
  const attrs = {};
  const bare = { style: {}, getAttribute: () => null, setAttribute: (k, v) => (attrs[k] = v) };
  new Function('document', 'localStorage', 'window', code)(
    { cookie: 'nish-theme=light', documentElement: bare },
    { getItem: () => null },
    { matchMedia: () => ({ matches: false }) },
  );
  if (attrs['data-theme'] !== 'light') throw new Error('theme-init.js threw without document.querySelector');
}

/** Entries a static site may vendor as one file must not import a chunk (v1.0.0's
 *  dist/format.js imported ./chunk-*.js and 404'd in hosting). */
function testStandalone() {
  for (const f of ['theme.js', 'format.js', 'chart.js', 'inbox-client.js']) {
    let code;
    try {
      code = readFileSync(join(dist, f), 'utf8');
    } catch {
      if (f === 'chart.js') continue; // chart.js is optional
      throw new Error(`dist/${f} is missing`);
    }
    const rel = code.match(/\b(?:from|import)\s*\(?\s*["']\.{1,2}\/[^"']+["']/);
    if (rel) throw new Error(`dist/${f} must stand alone but imports ${rel[0]}`);
    // A bare specifier ("react") cannot be resolved by a static page that vendors the file.
    const bare = code.match(/\b(?:from|import)\s*\(?\s*["'](?!\.{1,2}\/|node:|https?:|data:)[^"']+["']/);
    if (bare) throw new Error(`dist/${f} must stand alone but imports the bare specifier ${bare[0]}`);
  }
}

// WCAG contrast check for every theme in src/tokens.mjs. Fails (exit 1) when any
// pair is under its minimum. Run in CI and before every release. The pairs live in
// tools/contrast-rules.mjs, shared with the docs site's contrast matrix.
import { APPEARANCE, THEMES } from '../src/tokens.mjs';
import { checkAccentPreset, checkTheme } from './contrast-rules.mjs';

let failures = 0;
let checked = 0;
for (const [name, t] of Object.entries(THEMES)) {
  const results = checkTheme(t.colors);
  checked += results.length;
  const bad = results.filter((r) => !r.pass).map((r) => `${r.label}: ${r.ratio.toFixed(2)} < ${r.min}`);
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${name}${bad.length ? '\n  ' + bad.join('\n  ') : ''}`);
  failures += bad.length;
}
// Appearance accent presets: each preset's light or dark color on every theme of that scheme. The contrast theme
// ignores presets (the generated rules exclude it), so it is skipped here too.
for (const [id, a] of Object.entries(APPEARANCE.accents)) {
  if (!a.light) continue;
  const bad = [];
  for (const [name, t] of Object.entries(THEMES)) {
    if (name === 'contrast') continue;
    const results = checkAccentPreset(t.colors, a[t.scheme], APPEARANCE.onAccent[t.scheme]);
    checked += results.length;
    bad.push(...results.filter((r) => !r.pass).map((r) => `${name}: ${r.label}: ${r.ratio.toFixed(2)} < ${r.min}`));
  }
  console.log(`${bad.length ? 'FAIL' : 'ok  '} accent preset ${id}${bad.length ? '\n  ' + bad.join('\n  ') : ''}`);
  failures += bad.length;
}
if (failures) {
  console.error(`\n${failures} contrast failure(s)`);
  process.exit(1);
}
console.log(`\n${checked} pairs checked across ${Object.keys(THEMES).length} themes and their accent presets`);

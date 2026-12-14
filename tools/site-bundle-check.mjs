// Fails when a docs route loads more JavaScript than its budget. Reads .site-stats.json, which the
// site build (site/vite.config.ts, nish-site-stats) writes at the repo root: the gzip size and the
// links of every chunk. A route's JS is the entry chunk, the shell or frame chunk, the page chunk
// and the doc's chunk, each with everything they import statically (each chunk counted once).
// The docgen data is a static import of the component page, so it is in that page's closure.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const statsFile = join(root, '.site-stats.json');

// gzip KB per route: the measured size (2026-11-05: 158.3, 231.1, 119.9) rounded up to the next 5 or 10 KB, with at least 5 KB of room
// (6.7, 8.9 and 10.1 KB of room; at least 5), never above the caps (/overview 200, /components/button 300, /frame/modal 160). Raise one only with
// the new measured size in this comment (2026-11-11: /components/button 240.3, so 250; 2026-12-03: /overview 165.2 with the sign-in kit, so 175;
// 2026-12-03: /components/button 251.0 with the dashboard kit's docgen entries, so 260;
// 2026-12-07: /components/button 261.8 with the StackedBarChart, SandboxFrame and nish-ui/server docgen entries, so 270;
// 2026-12-08: /frame/modal 130.5 with the calendar view strings in the shared chunk, so 140;
// 2026-12-08: /components/button 272.3 with the chat-polish docgen entries (highlighting, files, voice, TaskRow), so 280).
const BUDGETS = {
  '/overview': 175,
  '/components/button': 280,
  '/frame/modal': 140,
};

if (!existsSync(statsFile)) {
  console.error('site-bundle-check: run the site build first (.site-stats.json is missing)');
  process.exit(1);
}
const stats = JSON.parse(readFileSync(statsFile, 'utf8'));

/** The chunk whose entry module is `facade` (a repo-relative path). */
function chunkOf(facade) {
  const hit = Object.entries(stats.chunks).find(([, c]) => c.facade === facade);
  if (!hit) {
    console.error(`site-bundle-check: no chunk has ${facade} as its entry module (was it merged into another chunk?)`);
    process.exit(1);
  }
  return hit[0];
}

/** A chunk plus everything it imports statically, recursively. */
function closure(name, into = new Set()) {
  if (into.has(name)) return into;
  into.add(name);
  for (const dep of stats.chunks[name]?.imports ?? []) closure(dep, into);
  return into;
}

const ROUTES = {
  '/overview': ['site/shell.tsx', 'site/pages/overview.tsx'],
  '/components/button': ['site/shell.tsx', 'site/pages/component.tsx', 'site/components/button.tsx'],
  '/frame/modal': ['site/pages/frame.tsx', 'site/components/modal.tsx'],
};

let failed = false;
const rows = [];
for (const [route, facades] of Object.entries(ROUTES)) {
  const set = closure(stats.entry);
  for (const f of facades) closure(chunkOf(f), set);
  const missing = [...set].find((c) => !stats.chunks[c]);
  if (missing) {
    console.error(`site-bundle-check: ${route} imports ${missing}, which is not in .site-stats.json (stale or partial stats; rebuild the site)`);
    process.exit(1);
  }
  const bytes = [...set].reduce((n, c) => n + stats.chunks[c].gzip, 0);
  const kb = bytes / 1024;
  const over = kb > BUDGETS[route];
  if (over) failed = true;
  rows.push([route, kb.toFixed(1), String(BUDGETS[route]), over ? 'OVER' : 'ok', String(set.size)]);
}

const head = ['route', 'gzip KB', 'budget', '', 'chunks'];
const widths = head.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)));
const line = (r) => r.map((c, i) => (i === 0 ? c.padEnd(widths[i]) : c.padStart(widths[i]))).join('  ');
console.log(line(head));
for (const r of rows) console.log(line(r));

// The biggest single chunk (raw bytes are not in the stats, so this reads the built file). maplibre-gl is one
// 1.1 MB module that cannot be split; only the MapView page fetches it, when a map mounts.
const WHOLE_LIBRARY = /^node_modules\/maplibre-gl\//;
let biggest = { name: '', size: 0 };
for (const [name, chunk] of Object.entries(stats.chunks)) {
  if (WHOLE_LIBRARY.test(chunk.facade ?? '')) continue;
  const f = join(root, 'site-dist', name);
  if (!existsSync(f)) continue;
  const size = readFileSync(f).length;
  if (size > biggest.size) biggest = { name, size };
}
if (biggest.name) console.log(`largest chunk: ${biggest.name}, ${(biggest.size / 1024).toFixed(1)} KB raw`);

if (biggest.size > 500 * 1024) {
  console.error(`site-bundle-check: ${biggest.name} is ${(biggest.size / 1024).toFixed(1)} KB raw (limit 500)`);
  failed = true;
}

if (failed) {
  console.error('site-bundle-check: a route is over its budget');
  process.exit(1);
}
console.log('site-bundle-check: ok');

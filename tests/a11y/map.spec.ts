// MapView with the real maplibre-gl in a real browser (software WebGL is enough): that it draws, under a policy with
// no blob worker, follows the theme, leaves one finger to the page, and gives every WebGL context back.
import { expect, test, type Page } from '@playwright/test';
import { PNG } from 'pngjs';
import { scan } from './helpers';

const URL_ = 'http://localhost:5195/map.html';
const LAND = { light: [240, 236, 228], dark: [20, 24, 32] } as const;

const style = (scheme: 'light' | 'dark') => ({
  version: 8,
  sources: { none: { type: 'geojson', attribution: 'Made-up map <img alt="" src=x onerror="window.hacked=1">', data: { type: 'FeatureCollection', features: [] } } },
  layers: [
    { id: 'land', type: 'background', paint: { 'background-color': `rgb(${LAND[scheme].join(',')})` } },
    { id: 'none', type: 'line', source: 'none' },
  ],
});

const POLICY = "worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' ws://localhost:5195; object-src 'none'";

interface Watch {
  contexts: WebGL2RenderingContext[];
  violations: string[];
}

async function open(page: Page, o: { styleStatus?: number; before?: () => void } = {}) {
  const outside: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith('http://localhost:5195/') && !r.url().startsWith('data:')) outside.push(r.url().slice(0, 80));
  });
  await page.addInitScript(() => {
    const w = window as unknown as Watch;
    w.contexts = [];
    w.violations = [];
    document.addEventListener('securitypolicyviolation', (e) => w.violations.push(`${e.violatedDirective} ${e.blockedURI}`));
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...a: unknown[]) {
      const ctx = (real as (...x: unknown[]) => unknown).apply(this, a);
      if (a[0] === 'webgl2' && ctx) w.contexts.push(ctx as WebGL2RenderingContext);
      return ctx;
    } as typeof real;
    localStorage.setItem('nish-theme', 'light');
  });
  if (o.before) await page.addInitScript(o.before);
  await page.route('**/map.html', async (route) => {
    const res = await route.fetch();
    await route.fulfill({ response: res, headers: { ...res.headers(), 'content-security-policy': POLICY } });
  });
  for (const s of ['light', 'dark'] as const) {
    await page.route(`**/style/${s}.json`, (route) => route.fulfill({ status: o.styleStatus ?? 200, json: style(s) }));
  }
  await page.goto(URL_);
  return { outside };
}

const map = (page: Page) => page.getByRole('group', { name: 'A short made-up walk from west to east.' });
const live = (page: Page) => page.evaluate(() => (window as unknown as Watch).contexts.filter((c) => !c.isContextLost()).length);

/** Counts pixels with the pins hidden: the style's land color, and strongly colored ones (only the path is). */
async function pixels(page: Page, scheme: 'light' | 'dark') {
  const png = PNG.sync.read(await page.locator('.maplibregl-canvas').screenshot({ style: '[data-pin] { visibility: hidden }' }));
  let land = 0;
  let vivid = 0;
  const hues = new Set<string>(); // which channel leads: a path by value has red, green and blue parts
  for (let i = 0; i < png.data.length; i += 4) {
    const [r, g, b] = [png.data[i]!, png.data[i + 1]!, png.data[i + 2]!];
    if (LAND[scheme].every((v, k) => Math.abs(v - [r, g, b][k]!) < 4)) land++;
    if (Math.max(r, g, b) - Math.min(r, g, b) > 90) {
      vivid++;
      hues.add(r > g && r > b ? 'red' : g > b ? 'green' : 'blue');
    }
  }
  return { land: land / (png.width * png.height), vivid, hues: [...hues].sort() };
}

test('draws the style, the path and the pins under a strict policy, asking no other host', async ({ page }) => {
  const { outside } = await open(page);
  await expect(map(page)).toHaveAttribute('data-state', 'ready');
  await expect(page.getByTestId('fallback')).toHaveCount(0);
  await expect(page.getByRole('img', { name: 'Start' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'End' })).toBeVisible();
  const drawn = await pixels(page, 'light');
  expect(drawn.land).toBeGreaterThan(0.5);
  expect(drawn.vivid).toBeGreaterThan(600);
  expect(drawn.hues).toEqual(['blue', 'green', 'red']);

  // The credit shows without a tap, and only its text and links survive.
  await expect(page.getByText('Made-up map')).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { hacked?: number }).hacked)).toBeUndefined();

  expect(await page.evaluate(() => (window as unknown as Watch).violations)).toEqual([]);
  expect(outside).toEqual([]); // blob: workers would be listed here too
  expect(await live(page)).toBe(1); // StrictMode mounted it twice
  expect(await scan(page)).toEqual([]);
});

test('a theme change swaps the style and draws the path again', async ({ page }) => {
  await open(page);
  await expect(map(page)).toHaveAttribute('data-state', 'ready');
  await page.evaluate(() => window.setTheme('dark'));
  await expect.poll(async () => (await pixels(page, 'dark')).land).toBeGreaterThan(0.5);
  await expect.poll(async () => (await pixels(page, 'dark')).vivid).toBeGreaterThan(600);
  await expect(page.locator('[data-pin]')).toHaveCount(2);
  // Two dark themes share a style: only the colors change. Back and forth in a hurry ends on the last one.
  await page.evaluate(() => ['mocha', 'light', 'dark', 'light'].forEach((t) => window.setTheme(t)));
  await expect.poll(async () => (await pixels(page, 'light')).land).toBeGreaterThan(0.5);
  await expect.poll(async () => (await pixels(page, 'light')).vivid).toBeGreaterThan(600);
  expect(await live(page)).toBe(1);
});

test('gives every WebGL context back, also when unmounted while loading', async ({ page }) => {
  test.slow();
  await open(page);
  await expect(map(page)).toHaveAttribute('data-state', 'ready');
  for (let i = 0; i < 20; i++) {
    await page.evaluate(() => window.setMap({ show: false }));
    expect(await live(page)).toBe(0);
    await page.evaluate(() => window.setMap({ show: true }));
    if (i % 2) await expect(map(page)).toHaveAttribute('data-state', 'ready');
  }
  await page.evaluate(() => window.setMap({ show: false }));
  await page.waitForTimeout(300);
  expect(await live(page)).toBe(0);
  expect(await page.evaluate(() => (window as unknown as Watch).contexts.length)).toBeGreaterThan(19);
});

test('a lost WebGL context shows the fallback until the browser gives it back', async ({ page }) => {
  await open(page);
  await expect(map(page)).toHaveAttribute('data-state', 'ready');
  await page.evaluate(() => {
    const w = window as unknown as Watch & { lost: WEBGL_lose_context };
    w.lost = w.contexts.find((c) => !c.isContextLost())!.getExtension('WEBGL_lose_context')!;
    w.lost.loseContext();
  });
  await expect(page.getByTestId('fallback')).toBeVisible();
  await page.evaluate(() => (window as unknown as { lost: WEBGL_lose_context }).lost.restoreContext());
  await expect(map(page)).toHaveAttribute('data-state', 'ready');
  await expect.poll(async () => (await pixels(page, 'light')).vivid).toBeGreaterThan(600);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 760 }, hasTouch: true, isMobile: true });

  test('one finger scrolls the page, two move the map, and the buttons are 44px', async ({ page }) => {
    await open(page);
    await expect(map(page)).toHaveAttribute('data-state', 'ready');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    for (const name of ['Zoom in', 'Zoom out', 'Fit to screen']) {
      const box = (await page.getByRole('button', { name }).boundingBox())!;
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
    }

    const cdp = await page.context().newCDPSession(page);
    const drag = async (fingers: { x: number; y: number }[], dy: number) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: fingers.map((f, id) => ({ ...f, id })) });
      for (let i = 1; i <= 10; i++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: fingers.map((f, id) => ({ x: f.x, y: f.y + (dy * i) / 10, id })) });
        await page.waitForTimeout(16);
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(500);
    };
    const pinInMap = async () => (await page.locator('[data-pin=start]').boundingBox())!.y - (await map(page).boundingBox())!.y;

    const before = await pinInMap();
    await drag([{ x: 120, y: 300 }], -120);
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(40);
    expect(Math.abs((await pinInMap()) - before)).toBeLessThan(2);

    await page.evaluate(() => scrollTo(0, 0));
    await drag([{ x: 100, y: 280 }, { x: 180, y: 280 }], -80);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    expect(before - (await pinInMap())).toBeGreaterThan(30);

    await page.getByRole('button', { name: 'Fit to screen' }).click();
    await expect.poll(async () => Math.abs((await pinInMap()) - before)).toBeLessThan(2);
  });
});

test('zoom buttons and reduced motion: the map jumps instead of flying', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await expect(map(page)).toHaveAttribute('data-state', 'ready');
  const gap = async () => (await page.locator('[data-pin=end]').boundingBox())!.x - (await page.locator('[data-pin=start]').boundingBox())!.x;
  const before = await gap();
  expect((await pixels(page, 'light')).hues).toEqual(['blue', 'green', 'red']);
  await page.getByRole('button', { name: 'Zoom out' }).click();
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  expect((await gap()) / before).toBeCloseTo(0.5, 1);
});

test('a 20,000-point path across the antimeridian draws in one piece', async ({ page }) => {
  await open(page);
  await page.evaluate(() =>
    window.setMap({
      pins: [],
      path: Array.from({ length: 20_000 }, (_, i) => {
        const lon = 179 + i * 0.0001;
        return { lon: lon > 180 ? lon - 360 : lon, lat: 0.4 * Math.sin(i / 900), value: 0.5 + 0.5 * Math.sin(i / 7) };
      }),
    }),
  );
  await expect(map(page)).toHaveAttribute('data-state', 'ready');
  await expect.poll(async () => (await pixels(page, 'light')).vivid).toBeGreaterThan(1500);
});

test.describe('the fallback stays', () => {
  test('when the style cannot load, and a theme change tries again', async ({ page }) => {
    await open(page, { styleStatus: 500 });
    await expect(map(page)).toHaveAttribute('data-state', 'failed');
    await expect(page.getByTestId('fallback')).toBeVisible();
    expect(await live(page)).toBe(0);
    await page.unroute('**/style/dark.json');
    await page.route('**/style/dark.json', (route) => route.fulfill({ json: style('dark') }));
    await page.evaluate(() => window.setTheme('dark'));
    await expect(map(page)).toHaveAttribute('data-state', 'ready');
    await expect.poll(async () => (await pixels(page, 'dark')).vivid).toBeGreaterThan(600);
  });

  test('when WebGL2 is off', async ({ page }) => {
    await open(page, {
      before: () => {
        HTMLCanvasElement.prototype.getContext = () => null;
      },
    });
    await expect(map(page)).toHaveAttribute('data-state', 'failed');
    await expect(page.getByTestId('fallback')).toBeVisible();
  });

  test('when maplibre-gl cannot be fetched', async ({ page }) => {
    await page.route(/maplibre-gl\.js|maplibre-gl\.mjs/, (route) => route.abort());
    await open(page);
    await expect(map(page)).toHaveAttribute('data-state', 'failed');
    await expect(page.getByTestId('fallback')).toBeVisible();
  });

  test('when the worker cannot start', async ({ page }) => {
    await open(page);
    await page.evaluate(() => window.setMap({ workerUrl: '/missing-worker.js', show: false }));
    await page.evaluate(() => window.setMap({ show: true }));
    await page.waitForTimeout(1500);
    await expect(page.getByTestId('fallback')).toBeVisible();
    await expect(map(page)).toHaveAttribute('data-state', /loading|failed/);
  });
});

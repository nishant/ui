import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef, StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setThemeChoice } from '../theme';
import { MapView, type MapViewProps } from './map-view';
import { NishProvider } from './provider';

// A stand-in for maplibre-gl: it records what the component asks for and lets a test fire the map's events.
const fake = vi.hoisted(() => {
  type Handler = (e: Record<string, unknown>) => void;
  class FakeMap {
    static all: FakeMap[] = [];
    static broken = false;
    handlers: Record<string, Handler[]> = {};
    layers: { id: string; type: string }[] = [{ id: 'land', type: 'background' }, { id: 'early-label', type: 'symbol' }, { id: 'road', type: 'line' }, { id: 'street-name', type: 'symbol' }, { id: 'town-name', type: 'symbol' }];
    added: { id: string; before?: string }[] = [];
    data: unknown = null;
    /** Picture sources on the map, and the opacity of each one's layer. */
    pictures = new Map<string, { source: Record<string, unknown>; opacity: number; before?: string }>();
    removed = 0;
    paint: [string, string, unknown][] = [];
    fits: { bounds: unknown; duration: number }[] = [];
    styles: string[] = [];
    touchZoomRotate = { disableRotation: () => undefined };
    keyboard = { disableRotation: () => undefined };
    zoomIn = vi.fn();
    zoomOut = vi.fn();
    constructor(public options: Record<string, unknown>) {
      if (FakeMap.broken) throw new Error('no webgl2');
      this.styles.push(options.style as string);
      FakeMap.all.push(this);
    }
    on(type: string, fn: Handler) {
      (this.handlers[type] ??= []).push(fn);
    }
    fire(type: string, e: Record<string, unknown> = {}) {
      this.handlers[type]?.forEach((fn) => fn(e));
    }
    getCanvas() {
      return document.createElement('canvas');
    }
    getStyle() {
      return { layers: this.layers };
    }
    getSource(id: string) {
      if (id !== 'nish-path') return this.pictures.get(id);
      return this.data ? { setData: (d: unknown) => (this.data = d) } : undefined;
    }
    addSource(id: string, s: Record<string, unknown>) {
      if (id === 'nish-path') this.data = s.data;
      else this.pictures.set(id, { source: s, opacity: -1 });
    }
    removeSource(id: string) {
      this.pictures.delete(id);
    }
    removeLayer(id: string) {
      if (!this.pictures.has(id)) throw new Error('no such layer');
    }
    addLayer(l: { id: string; paint?: Record<string, unknown> }, before?: string) {
      const picture = this.pictures.get(l.id);
      if (picture) {
        picture.opacity = l.paint!['raster-opacity'] as number;
        picture.before = before;
        return;
      }
      this.added.push({ id: l.id, before });
    }
    setPaintProperty(...a: [string, string, unknown]) {
      const picture = this.pictures.get(a[0]);
      if (picture) picture.opacity = a[2] as number;
      else this.paint.push(a);
    }
    fitBounds(bounds: unknown, o: { duration: number }) {
      this.fits.push({ bounds, duration: o.duration });
    }
    setStyle(url: string) {
      this.styles.push(url);
      this.data = null;
      this.pictures.clear();
    }
    remove() {
      this.removed++;
    }
    /** What a real map does once its style and our source are in. */
    finish() {
      this.fire('style.load');
      this.fire('sourcedata', { sourceId: 'nish-path', isSourceLoaded: true });
    }
  }
  class FakeMarker {
    static on: { element: HTMLElement; at: unknown }[] = [];
    entry: { element: HTMLElement; at: unknown };
    constructor(o: { element: HTMLElement }) {
      this.entry = { element: o.element, at: null };
    }
    setLngLat(at: unknown) {
      this.entry.at = at;
      return this;
    }
    addTo() {
      FakeMarker.on.push(this.entry);
      return this;
    }
    remove() {
      FakeMarker.on = FakeMarker.on.filter((e) => e !== this.entry);
    }
  }
  return { FakeMap, FakeMarker, setWorkerUrl: vi.fn() };
});
vi.mock('maplibre-gl', () => ({ Map: fake.FakeMap, Marker: fake.FakeMarker, setWorkerUrl: fake.setWorkerUrl }));

const { FakeMap, FakeMarker } = fake;
const PATH = [
  { lat: 0, lon: 0, value: 0 },
  { lat: 1, lon: 1, value: 1 },
];
const base: MapViewProps = {
  styles: { light: '/light.json', dark: '/dark.json' },
  workerUrl: '/worker.mjs',
  path: PATH,
  summary: 'A walk.',
  fallback: <p>Drawn path</p>,
};
const settle = () => act(() => new Promise<void>((r) => setTimeout(r, 0)));
const root = () => screen.getByRole('group', { name: 'A walk.' });
const last = () => FakeMap.all[FakeMap.all.length - 1]!;

async function ready(props: Partial<MapViewProps> = {}) {
  const view = render(<MapView {...base} {...props} />);
  await settle();
  act(() => last().finish());
  return view;
}

beforeEach(() => {
  FakeMap.all = [];
  FakeMap.broken = false;
  FakeMarker.on = [];
  fake.setWorkerUrl.mockClear();
  vi.stubGlobal('WebGL2RenderingContext', class {});
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  setThemeChoice('light');
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('MapView', () => {
  it('shows the fallback on the server and until the path is on the map', async () => {
    const html = renderToString(<MapView {...base} />);
    expect(html).toContain('Drawn path');
    expect(html).toContain('A walk.');
    render(<MapView {...base} />);
    expect(root().dataset.state).toBe('loading');
    await settle();
    expect(screen.getByText('Drawn path')).toBeTruthy();
    act(() => last().fire('sourcedata', { sourceId: 'nish-path', isSourceLoaded: true })); // before the style: not ours
    expect(root().dataset.state).toBe('loading');
    act(() => last().finish());
    expect(root().dataset.state).toBe('ready');
    expect(screen.queryByText('Drawn path')).toBeNull();
  });

  it('asks MapLibre for cooperative gestures, an open credit, the worker and the path in view', async () => {
    await ready();
    const { options } = last();
    expect(options).toMatchObject({ style: '/light.json', cooperativeGestures: true, attributionControl: { compact: false }, bounds: [0, 0, 1, 1], dragRotate: false });
    expect(fake.setWorkerUrl).toHaveBeenCalledWith(new URL('/worker.mjs', document.baseURI).href);
    // Only the labels that close the style stay above the line.
    expect(last().added).toEqual(['nish-path-casing', 'nish-path-line', 'nish-path-dot'].map((id) => ({ id, before: 'street-name' })));
  });

  it('passes ref, className, style and rest to the root', async () => {
    const ref = createRef<HTMLDivElement>();
    await ready({ ref, className: 'rounded-none', style: { margin: 3 }, id: 'm', height: 200 });
    expect(ref.current).toBe(root());
    expect(root().id).toBe('m');
    expect(root().className).toContain('rounded-none');
    expect(root().className).not.toContain('rounded-lg');
    expect(root().style.height).toBe('200px');
    expect(root().style.margin).toBe('3px');
  });

  it('places named pins as text, never as markup', async () => {
    const { rerender } = await ready({
      pins: [
        { lat: 0, lon: 0, kind: 'start', label: '<b>Start</b>' },
        { lat: 1, lon: 1, kind: 'end', label: '' },
      ],
    });
    expect(FakeMarker.on.map((m) => m.at)).toEqual([[0, 0], [1, 1]]);
    const [start, end] = FakeMarker.on.map((m) => m.element);
    expect(start!.getAttribute('aria-label')).toBe('<b>Start</b>');
    expect(start!.querySelector('b')).toBeNull();
    expect(end!.getAttribute('aria-hidden')).toBe('true');
    rerender(<MapView {...base} pins={[]} />);
    expect(FakeMarker.on).toEqual([]);
  });

  it('redraws for new data, not for an equal path, and keeps a view the reader chose', async () => {
    const { rerender } = await ready();
    const data = last().data;
    rerender(<MapView {...base} path={PATH.map((p) => ({ ...p }))} />);
    expect(last().data).toBe(data);
    expect(last().fits).toEqual([]);
    rerender(<MapView {...base} path={[...PATH, { lat: 2, lon: 2 }]} />);
    expect(last().data).not.toBe(data);
    expect(last().fits).toEqual([{ bounds: [0, 0, 2, 2], duration: 0 }]);
    act(() => last().fire('movestart', { originalEvent: {} }));
    rerender(<MapView {...base} path={[...PATH, { lat: 3, lon: 3 }]} />);
    act(() => last().fire('resize'));
    expect(last().fits).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Fit to screen' }));
    expect(last().fits[1]).toEqual({ bounds: [0, 0, 3, 3], duration: 300 });
    act(() => last().fire('resize'));
    expect(last().fits).toHaveLength(3);
    expect(FakeMap.all).toHaveLength(1);
  });

  it('zooms with its own buttons, named by the provider', async () => {
    render(
      <NishProvider strings={{ zoomIn: 'Plus', zoomOut: 'Moins' }}>
        <MapView {...base} labels={{ map: 'Carte', twoFingers: 'Deux doigts' }} />
      </NishProvider>,
    );
    await settle();
    act(() => last().finish());
    fireEvent.click(screen.getByRole('button', { name: 'Plus' }));
    fireEvent.click(screen.getByRole('button', { name: 'Moins' }));
    expect(last().zoomIn).toHaveBeenCalledOnce();
    expect(last().zoomOut).toHaveBeenCalledOnce();
    expect(last().options.locale).toMatchObject({ 'Map.Title': 'Carte', 'CooperativeGesturesHandler.MobileHelpText': 'Deux doigts' });
  });

  it('follows the theme: a new scheme loads its style and draws again, the same scheme only recolors', async () => {
    await ready();
    act(() => void setThemeChoice('dark'));
    expect(last().styles).toEqual(['/light.json', '/dark.json']);
    expect(last().data).toBeNull();
    act(() => last().fire('style.load'));
    expect(last().data).not.toBeNull();
    expect(last().paint).toEqual([]);
    act(() => void setThemeChoice('mocha'));
    expect(last().styles).toHaveLength(2);
    expect(last().paint.map(([layer]) => layer)).toEqual(['nish-path-casing', 'nish-path-line', 'nish-path-dot', 'nish-path-dot']);
    expect(root().dataset.state).toBe('ready');
  });

  it('uses the scheme of the themed element it sits in', async () => {
    render(
      <div data-scheme="dark">
        <MapView {...base} />
      </div>,
    );
    await settle();
    expect(last().styles).toEqual(['/dark.json']);
  });

  it('falls back when the style fails, ignores a missing tile, and tries again on a theme change', async () => {
    await ready();
    act(() => last().fire('error'));
    expect(root().dataset.state).toBe('ready');
    act(() => void setThemeChoice('dark'));
    act(() => last().fire('error'));
    expect(root().dataset.state).toBe('failed');
    expect(screen.getByText('Drawn path')).toBeTruthy();
    expect(last().removed).toBe(1);
    act(() => void setThemeChoice('light'));
    await settle();
    expect(FakeMap.all).toHaveLength(2);
    act(() => last().finish());
    expect(root().dataset.state).toBe('ready');
  });

  it.each([
    ['without WebGL2', () => vi.stubGlobal('WebGL2RenderingContext', undefined), {}],
    ['when the map cannot start', () => (FakeMap.broken = true), {}],
    ['without a worker address', () => undefined, { workerUrl: '' }],
    ['with a worker on another origin', () => undefined, { workerUrl: 'https://cdn.example.com/worker.mjs' }],
  ])('falls back %s', async (_name, arrange, props) => {
    arrange();
    render(<MapView {...base} {...props} />);
    await settle();
    expect(root().dataset.state).toBe('failed');
    expect(screen.getByText('Drawn path')).toBeTruthy();
    expect(FakeMap.all).toHaveLength(0);
  });

  it('never writes an address into its warnings', async () => {
    render(<MapView {...base} styles={{ light: '/secret-place.json', dark: '/secret-place.json' }} />);
    await settle();
    act(() => last().fire('error', { error: new Error('/secret-place.json') }));
    expect(root().dataset.state).toBe('failed');
    expect(JSON.stringify(vi.mocked(console.warn).mock.calls)).not.toContain('secret-place');
  });

  it('shows the fallback while a WebGL context is lost', async () => {
    await ready();
    act(() => last().fire('webglcontextlost'));
    expect(root().dataset.state).toBe('loading');
    expect(screen.getByText('Drawn path')).toBeTruthy();
    act(() => last().finish());
    expect(root().dataset.state).toBe('ready');
  });

  it('does not load a map with nothing to plot, and starts one when a point arrives', async () => {
    const { rerender } = render(<MapView {...base} path={[null]} />);
    await settle();
    expect(root().dataset.state).toBe('empty');
    expect(screen.queryByRole('button', { hidden: true })).toBeNull();
    expect(FakeMap.all).toHaveLength(0);
    rerender(<MapView {...base} path={[{ lat: 4, lon: 5 }]} />);
    await settle();
    expect(FakeMap.all).toHaveLength(1);
    rerender(<MapView {...base} path={[]} />);
    expect(last().removed).toBe(1);
  });

  const shownPictures = () => [...last().pictures.values()].map((p) => [(p.source.tiles as string[])[0]!.replace(/^.*\//, ''), p.opacity]);

  it('lays picture tiles under the path, with a whole address and its placeholders kept', async () => {
    await ready({ overlay: { tiles: '/rain/{z}/{x}/{y}.png', opacity: 0.5, minZoom: 3, maxZoom: 10, attribution: 'Rain Co' } });
    const [picture] = [...last().pictures.values()];
    expect(picture).toMatchObject({ opacity: 0.5, before: 'nish-path-casing' });
    expect(picture!.source).toEqual({ type: 'raster', tiles: [`${location.origin}/rain/{z}/{x}/{y}.png`], tileSize: 256, minzoom: 3, maxzoom: 10, attribution: 'Rain Co' });
  });

  it('keeps the old pictures until the new ones are drawn, and skips a set nobody saw', async () => {
    const { rerender } = await ready({ overlay: { tiles: '/1' } });
    expect(shownPictures()).toEqual([['1', 0.6]]);
    rerender(<MapView {...base} overlay={{ tiles: '/1' }} />); // equal: nothing to do
    expect(last().pictures.size).toBe(1);
    rerender(<MapView {...base} overlay={{ tiles: '/2' }} />);
    expect(shownPictures()).toEqual([['1', 0.6], ['2', 0]]);
    rerender(<MapView {...base} overlay={{ tiles: '/3' }} />);
    expect(shownPictures()).toEqual([['1', 0.6], ['3', 0]]);
    act(() => last().fire('idle'));
    expect(shownPictures()).toEqual([['3', 0.6]]);
    rerender(<MapView {...base} overlay={{ tiles: '/3', opacity: 4 }} />);
    expect(shownPictures()).toEqual([['3', 1]]);
    rerender(<MapView {...base} overlay={null} />);
    expect(shownPictures()).toEqual([]);
  });

  it('lays the pictures again on a new style, and keeps them when a lost context comes back', async () => {
    const { rerender } = await ready({ overlay: { tiles: '/1' } });
    act(() => setThemeChoice('dark'));
    expect(shownPictures()).toEqual([]);
    act(() => last().finish());
    expect(shownPictures()).toEqual([['1', 0.6]]);
    act(() => last().fire('webglcontextlost'));
    rerender(<MapView {...base} overlay={{ tiles: '/2' }} />); // while the context is away
    act(() => last().finish()); // the same style, its sources still in it
    act(() => last().fire('idle'));
    expect(shownPictures()).toEqual([['2', 0.6]]);
  });

  it('opens no closer than maxFitZoom', async () => {
    const { rerender } = await ready({ path: undefined, pins: [{ lat: 0, lon: 0, kind: 'point', label: 'Home' }], maxFitZoom: 7 });
    expect(last().options.fitBoundsOptions).toMatchObject({ maxZoom: 7 });
    const before = last().fits.length;
    rerender(<MapView {...base} path={undefined} pins={[{ lat: 0, lon: 0, kind: 'point', label: 'Home' }]} maxFitZoom={9} />);
    expect(last().fits.length).toBe(before + 1);
  });

  it('removes the map once on unmount, makes none after an unmount while loading, and one under StrictMode', async () => {
    const { unmount } = await ready({ pins: [{ lat: 0, lon: 0, kind: 'start', label: 'Start' }] });
    const map = last();
    unmount();
    expect(map.removed).toBe(1);
    expect(FakeMarker.on).toEqual([]);
    act(() => void setThemeChoice('dark')); // no listener is left behind
    expect(map.styles).toHaveLength(1);

    render(<MapView {...base} />).unmount();
    await settle();
    expect(FakeMap.all).toHaveLength(1);

    render(
      <StrictMode>
        <MapView {...base} />
      </StrictMode>,
    );
    await settle();
    expect(FakeMap.all).toHaveLength(2);
  });
});

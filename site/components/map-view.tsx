import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { useState } from 'react';
import { Button } from '../../src';
import { MapView, mapPathColor, type MapPathPoint, type MapPin } from '../../src/map';
import { jsx } from '../lib/jsx';
import type { ComponentDoc } from './types';

// --- MapView (nish-ui/map) ------------------------------------------------------------------

// The place and the trip are invented: a town drawn for this page around 0, 0, served from this site.
const STYLES = { light: 'map-demo/light.json', dark: 'map-demo/dark.json' };

/** A smooth wander through the sample town. */
const WALK: MapPathPoint[] = Array.from({ length: 160 }, (_, i) => {
  const t = i / 159;
  return {
    lon: -0.03 + 0.06 * t + 0.003 * Math.sin(t * 9),
    lat: 0.002 + 0.009 * Math.sin(t * Math.PI * 1.5) + 0.0015 * Math.cos(t * 17),
    value: 0.5 - 0.5 * Math.cos(t * Math.PI * 3),
  };
});
const PLAIN = WALK.map((p) => ({ ...p, value: null }));
const first = WALK[0]!;
const final = WALK[WALK.length - 1]!;
const ENDS: MapPin[] = [
  { lat: first.lat, lon: first.lon, kind: 'start', label: 'Start' },
  { lat: final.lat, lon: final.lon, kind: 'end', label: 'End' },
];

const GAPS: (MapPathPoint | null)[] = [
  ...WALK.slice(0, 50),
  null,
  ...WALK.slice(70, 110).map((p) => ({ ...p, value: null })),
  { ...WALK[125]!, gap: true },
  ...WALK.slice(126),
];

const CROSSING: MapPathPoint[] = Array.from({ length: 40 }, (_, i) => {
  const lon = 178.2 + i * 0.1;
  return { lon: lon > 180 ? lon - 360 : lon, lat: -11.2 + 1.8 * Math.sin(i / 13), value: i / 39 };
});

/** The same line as plain SVG, colored with mapPathColor. It shows until the map is up, and when it cannot be. */
function Sketch({ height = 320 }: { height?: number }) {
  return (
    <svg viewBox="-0.036 -0.016 0.072 0.026" width="100%" height={height} role="img" aria-label="The path without streets" className="block">
      {WALK.slice(1).map((p, i) => {
        const q = WALK[i]!;
        return <line key={i} x1={q.lon} y1={-q.lat} x2={p.lon} y2={-p.lat} stroke={mapPathColor(p.value)} strokeWidth={4} strokeLinecap="round" vectorEffect="non-scaling-stroke" />;
      })}
    </svg>
  );
}

/** Two made-up rain pictures, the same one in every tile. */
function Rain() {
  const [frame, setFrame] = useState(1);
  return (
    <div className="flex w-full flex-col gap-2">
      <MapView
        styles={STYLES}
        workerUrl={workerUrl}
        pins={[{ lat: 0.0063, lon: 0.0035, kind: 'point', label: 'Home' }]}
        overlay={{ tiles: `map-demo/rain-${frame}.png`, attribution: 'Invented rain' }}
        maxFitZoom={12}
        summary={`Rain around home, picture ${frame} of 2.`}
        fallback={note('Loading the map', 278)}
        height={280}
      />
      <Button className="self-start" onClick={() => setFrame((f) => 3 - f)}>
        Next picture
      </Button>
    </div>
  );
}

const note = (text: string, height = 280) => (
  <p className="grid place-items-center p-4 text-center text-sm text-th-hi2" style={{ height }}>
    {text}
  </p>
);

export const mapView: ComponentDoc = {
  id: 'map-view',
  name: 'MapView',
  exports: ['MapView'],
  summary:
    'A path and labelled pins on a MapLibre map, from its own entry point, nish-ui/map. The line is colored by a 0 to 1 value. It follows the theme, lets one finger scroll the page, keeps the map credit visible, and shows your fallback while the map loads or when it cannot.',
  importLine: "import { MapView } from '@nish/ui/map';",
  controls: [
    { key: 'color', label: 'Line', type: 'select', options: ['by value', 'neutral'] },
    { key: 'pins', label: 'Pins', type: 'boolean' },
    { key: 'height', label: 'Height', type: 'number', min: 200, max: 480 },
    { key: 'state', label: 'State', type: 'select', options: ['map', 'fallback'] },
  ],
  initial: { color: 'by value', pins: true, height: 320, state: 'map' },
  render: (a) => (
    <MapView
      styles={STYLES}
      workerUrl={a.state === 'map' ? workerUrl : ''}
      path={a.color === 'neutral' ? PLAIN : WALK}
      pins={a.pins ? ENDS : undefined}
      summary="A 7 km walk from west to east across the sample town, past the lake."
      fallback={<Sketch height={(a.height as number) - 2} />}
      height={a.height as number}
    />
  ),
  code: (a) =>
    jsx('MapView', {
      styles: "{{ light: '/map/light.json', dark: '/map/dark.json' }}",
      workerUrl: '{workerUrl}',
      path: '{points}',
      pins: a.pins ? "{[{ lat, lon, kind: 'start', label: 'Start' }, …]}" : undefined,
      summary: 'A 7 km walk from west to east across the sample town, past the lake.',
      fallback: '{<DrawnPath points={points} />}',
      height: a.height === 320 ? undefined : a.height,
    }),
  stories: [
    {
      id: 'gaps',
      name: 'Gaps and unknown values',
      note: 'A null entry, or a point with gap, breaks the line. A point whose value is null is drawn in a neutral gray.',
      wide: true,
      render: () => <MapView styles={STYLES} workerUrl={workerUrl} path={GAPS} summary="Three pieces of a walk, the middle one without speeds." fallback={note('Loading the map', 278)} height={280} />,
    },
    {
      id: 'antimeridian',
      name: 'Across the 180th meridian',
      note: 'Longitudes may jump from 180 to -180: the line takes the short way and the map frames it in one piece.',
      render: () => <MapView styles={STYLES} workerUrl={workerUrl} path={CROSSING} summary="A crossing between made-up islands on both sides of the 180th meridian." fallback={note('Loading the map', 278)} height={280} />,
    },
    {
      id: 'place',
      name: 'One place',
      note: 'One pin, or a path that never moved, is framed at street level.',
      render: () => (
        <MapView
          styles={STYLES}
          workerUrl={workerUrl}
          pins={[{ lat: 0.0063, lon: 0.0035, kind: 'point', label: 'Market square' }]}
          summary="Market square, in the middle of the sample town."
          fallback={note('Loading the map', 278)}
          height={280}
        />
      ),
    },
    {
      id: 'overlay',
      name: 'Picture tiles over the map',
      note: 'overlay lays see-through tiles under the street names. The next picture loads unseen and then replaces the last one. maxFitZoom keeps the town around the pin in view.',
      wide: true,
      render: () => <Rain />,
    },
    {
      id: 'nothing',
      name: 'Nothing to plot',
      note: 'Without a usable point the fallback stays and MapLibre is not loaded at all.',
      render: () => <MapView styles={STYLES} workerUrl={workerUrl} path={[]} summary="No walk recorded." fallback={note('No walk recorded yet.', 158)} height={160} />,
    },
  ],
  usage: `npm install maplibre-gl

// Vite. Load this file with React.lazy or a route split, so the stylesheet comes with the page that has a map.
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { MapView, mapPathColor } from '@nish/ui/map';

<MapView
  styles={{ light: '/map/light.json', dark: '/map/dark.json' }}
  workerUrl={workerUrl}
  path={points} // { lat, lon, value?, gap? } or null for a break
  pins={[
    { lat: 0.002, lon: -0.03, kind: 'start', label: 'Start' },
    { lat: -0.007, lon: 0.03, kind: 'end', label: 'End' },
  ]}
  summary="A 7 km walk from west to east, 1 h 20 min."
  fallback={<DrawnPath points={points} colorOf={(p) => mapPathColor(p.value)} />}
/>`,
  guidelines: [
    'maplibre-gl (6.22 or later) is an optional peer: install it in the app that shows a map. It is fetched when a MapView mounts, and no other nish-ui entry point mentions it.',
    "Import maplibre-gl/dist/maplibre-gl.css yourself. Vite writes it to a .css file, so style-src 'self' is enough for it. MapView adds no style element.",
    "workerUrl must be on the page's own origin, served as JavaScript (some servers need a type for .mjs). A policy needs worker-src 'self', connect-src for the style, tiles and fonts, and img-src data: blob:. An address on another origin shows the fallback, because MapLibre would start it from a blob.",
    'No address is built in. Everything the map contacts is named in your style documents, and whoever serves the tiles can see which area is being looked at.',
    'overlay.tiles is an address the map contacts too: the same policy entry and the same thought about who sees it apply. Say in words what the colors mean, next to the map.',
    'Keep the attribution your map data asks for in the style\'s sources. It is sanitized and always visible.',
    'summary is the accessible name and the text alternative: say what the line shows, with the numbers that matter. Color is never the only place a value is given.',
    'A browser keeps about 16 WebGL maps at once. Show one map per screen and a drawn line in lists.',
    'If the worker cannot start, the fallback stays up: the map only replaces it once the path has been drawn.',
  ],
  api: { functions: ['mapPathColor'], interfaces: ['MapPathPoint', 'MapPin', 'MapOverlay', 'MapViewLabels'] },
};

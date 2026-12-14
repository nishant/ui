'use client';
import { useEffect, useId, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import { cn } from '../cn';
import { MinusIcon, PlusIcon, Maximize2Icon } from './icons';
import { createMapEngine, type MapEngine, type MapEngineState, type MapOverlay } from './map-view-engine';
import { hasMapPlot, type MapPathPoint, type MapPin } from './map-view-classes';
import { useLatest } from './latest';
import { IconButton } from './primitives';
import { useStrings } from './provider';
import { CANVAS_STRINGS } from './strings';

export type { MapOverlay } from './map-view-engine';
export { mapPathColor, type MapPathPoint, type MapPin, type MapPinKind } from './map-view-classes';

/** The map's own words. The zoom and fit buttons use `zoomIn`, `zoomOut` and `fitToScreen` from NishProvider. */
export interface MapViewLabels {
  /** Name of the part that takes the keyboard. Default "Map. Arrow keys move it, plus and minus zoom." */
  map?: string;
  /** Shown when one finger drags over the map. Default "Use two fingers to move the map". */
  twoFingers?: string;
  /** Shown when the wheel turns over the map without Ctrl. Default "Use Ctrl + scroll to zoom the map". */
  ctrlScroll?: string;
  /** The same on a Mac. Default "Use ⌘ + scroll to zoom the map". */
  commandScroll?: string;
}

export interface MapViewProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
  /** Addresses of the two MapLibre style documents. The one for the current theme's scheme is loaded; nothing is
   *  built in, so every address the map contacts comes from these documents. */
  styles: { light: string; dark: string };
  /** Address of MapLibre's worker file on the page's own origin. In Vite:
   *  `import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'`. */
  workerUrl: string;
  /** The line, in order. A null entry, or a point with `gap`, starts a new piece. A piece with one place is a dot. */
  path?: readonly (MapPathPoint | null)[];
  /** Labelled places. Their labels always show, so keep them few and short. */
  pins?: readonly MapPin[];
  /** See-through picture tiles, such as rain, over the map and under the path and the street names. A new `tiles`
   *  address loads unseen and then replaces the old pictures, so stepping through frames does not blink. Tiles that
   *  do not load leave the plain map. */
  overlay?: MapOverlay | null;
  /** The closest zoom the map opens at by itself, 0 to 22. It decides how much shows around one pin. Default 15. */
  maxFitZoom?: number;
  /** What the map shows, in words: its accessible name and its text alternative. */
  summary: string;
  /** Shown while the map loads, when it cannot (no WebGL2, no maplibre-gl, no style), and when there is nothing to
   *  plot. Give it the same height as the map so the page does not jump. */
  fallback: ReactNode;
  /** The map's height: pixels or any CSS length. */
  height?: number | string;
  /** The map's own words, for another language. */
  labels?: MapViewLabels;
  /** Merged onto the root's classes. */
  className?: string;
}

/**
 * A path and a few labelled pins on a street map (MapLibre GL). The map is loaded when the component mounts, frames
 * the path and pins, follows theme changes, and gives its WebGL context back on unmount. One finger scrolls the
 * page and two move the map. Needs the optional peer `maplibre-gl`, its stylesheet and a same-origin `workerUrl`.
 */
export function MapView({ styles, workerUrl, path, pins, overlay, maxFitZoom, summary, fallback, height = 320, labels, className, style, ref, ...rest }: MapViewProps) {
  const t = useStrings(CANVAS_STRINGS);
  const nameId = useId();
  const container = useRef<HTMLDivElement>(null);
  const engine = useRef<MapEngine | null>(null);
  const [state, setState] = useState<MapEngineState>('loading');
  const input = useLatest({ path, pins, overlay, maxFitZoom, labels });
  const { light, dark } = styles;
  const plotted = hasMapPlot(path, pins);

  useEffect(() => {
    const el = container.current;
    if (!el || !plotted) return;
    const { path: p, pins: k, overlay: v, maxFitZoom: z, labels: l } = input.current;
    const own = createMapEngine({
      container: el,
      styles: { light, dark },
      workerUrl,
      path: p,
      pins: k,
      overlay: v,
      maxFitZoom: z,
      locale: {
        'Map.Title': l?.map ?? 'Map. Arrow keys move it, plus and minus zoom.',
        'CooperativeGesturesHandler.MobileHelpText': l?.twoFingers ?? 'Use two fingers to move the map',
        'CooperativeGesturesHandler.WindowsHelpText': l?.ctrlScroll ?? 'Use Ctrl + scroll to zoom the map',
        'CooperativeGesturesHandler.MacHelpText': l?.commandScroll ?? 'Use ⌘ + scroll to zoom the map',
      },
      onState: setState,
    });
    engine.current = own;
    return () => {
      engine.current = null;
      own.destroy();
      setState('loading');
    };
  }, [plotted, light, dark, workerUrl, input]);

  useEffect(() => {
    engine.current?.update(path, pins);
  }, [path, pins]);
  useEffect(() => {
    engine.current?.overlay(overlay);
  }, [overlay]);
  useEffect(() => {
    engine.current?.maxFitZoom(maxFitZoom);
  }, [maxFitZoom]);

  const ready = plotted && state === 'ready';
  const size: CSSProperties = ready ? { height, ...style } : { minHeight: height, ...style };
  return (
    <div
      ref={ref}
      role="group"
      aria-labelledby={nameId}
      data-state={plotted ? state : 'empty'}
      {...rest}
      className={cn('relative isolate w-full min-w-0 overflow-hidden rounded-lg border border-th-line bg-th-surface', className)}
      style={size}
    >
      <p id={nameId} className="sr-only">
        {summary}
      </p>
      {ready ? null : fallback}
      {plotted ? (
        // Drawn at its real size behind the fallback, then shown. visibility also keeps it from the keyboard and screen
        // readers. It stays after a failure, so a theme change can try again in the same element.
        <div className={cn('absolute inset-x-0 top-0', !ready && 'invisible')} style={{ height: ready ? '100%' : height }}>
          <div ref={container} className="size-full [&_canvas]:focus-visible:-outline-offset-2" />
          <div className="absolute end-2 top-2 z-10 flex flex-col rounded-md border border-th-line bg-th-surface shadow-card">
            <IconButton label={t.zoomIn} className="size-11" onClick={() => engine.current?.zoomIn()}>
              <PlusIcon />
            </IconButton>
            <IconButton label={t.zoomOut} className="size-11" onClick={() => engine.current?.zoomOut()}>
              <MinusIcon />
            </IconButton>
            <IconButton label={t.fitToScreen} className="size-11" onClick={() => engine.current?.fit()}>
              <Maximize2Icon />
            </IconButton>
          </div>
        </div>
      ) : null}
    </div>
  );
}

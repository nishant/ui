import * as react from 'react';
import { HTMLAttributes, Ref, ReactNode } from 'react';

/** One recorded position of a path. */
interface MapPathPoint {
    /** Latitude in degrees, -90 to 90. */
    lat: number;
    /** Longitude in degrees. Past 180 the path carries on across the antimeridian. */
    lon: number;
    /** 0 to 1 colors the line through the ramp; null or left out draws it in a neutral gray. */
    value?: number | null;
    /** True starts a new piece here: no line from the point before. */
    gap?: boolean;
}
type MapPinKind = 'start' | 'end' | 'point';
/** A labelled place on the map. */
interface MapPin {
    /** Latitude in degrees. */
    lat: number;
    /** Longitude in degrees. */
    lon: number;
    /** start: a ring with its label above. end: a square with its label below. point: a dot with its label below. */
    kind: MapPinKind;
    /** The words next to the pin, also its accessible name. */
    label: string;
}
/** The CSS color MapView gives a path value: 0 to 1 (clamped) through indigo, teal, amber and rose, and a neutral
 *  gray for null. It is built from the theme's tokens, so a legend or a drawn fallback that uses it matches the map. */
declare function mapPathColor(value: number | null | undefined): string;

/** The map's own words. The zoom and fit buttons use `zoomIn`, `zoomOut` and `fitToScreen` from NishProvider. */
interface MapViewLabels {
    /** Name of the part that takes the keyboard. Default "Map. Arrow keys move it, plus and minus zoom." */
    map?: string;
    /** Shown when one finger drags over the map. Default "Use two fingers to move the map". */
    twoFingers?: string;
    /** Shown when the wheel turns over the map without Ctrl. Default "Use Ctrl + scroll to zoom the map". */
    ctrlScroll?: string;
    /** The same on a Mac. Default "Use ⌘ + scroll to zoom the map". */
    commandScroll?: string;
}
interface MapViewProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    /** The root element. */
    ref?: Ref<HTMLDivElement>;
    /** Addresses of the two MapLibre style documents. The one for the current theme's scheme is loaded; nothing is
     *  built in, so every address the map contacts comes from these documents. */
    styles: {
        light: string;
        dark: string;
    };
    /** Address of MapLibre's worker file on the page's own origin. In Vite:
     *  `import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'`. */
    workerUrl: string;
    /** The line, in order. A null entry, or a point with `gap`, starts a new piece. A piece with one place is a dot. */
    path?: readonly (MapPathPoint | null)[];
    /** Labelled places. Their labels always show, so keep them few and short. */
    pins?: readonly MapPin[];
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
declare function MapView({ styles, workerUrl, path, pins, summary, fallback, height, labels, className, style, ref, ...rest }: MapViewProps): react.JSX.Element;

export { MapView, mapPathColor };
export type { MapPathPoint, MapPin, MapPinKind, MapViewLabels, MapViewProps };

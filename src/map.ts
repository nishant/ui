// nish-ui/map: MapView, a path and pins on a MapLibre map. Its own subpath, so no other entry names the optional
// peer `maplibre-gl`; this one loads it with import() when a map mounts.
export { MapView } from './components/map-view';
export type { MapViewProps, MapViewLabels } from './components/map-view';
export { mapPathColor } from './components/map-view-classes';
export type { MapOverlay, MapPathPoint, MapPin, MapPinKind } from './components/map-view-classes';

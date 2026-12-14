// MapView in StrictMode with props the spec sets from outside (window.setMap). The style is tiny, made up and
// answered by the spec (page.route), so nothing here asks another host.
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { initTheme, setThemeChoice } from '../../src/theme';
import { MapView, type MapViewProps } from '../../src/map';
import './styles.css';

type Props = Partial<MapViewProps> & { show?: boolean };
declare global {
  interface Window {
    setMap: (p: Props) => void;
    setTheme: (t: string) => void;
  }
}

initTheme();
window.setTheme = setThemeChoice;

const PATH = Array.from({ length: 60 }, (_, i) => ({ lon: -0.02 + i * 0.0007, lat: 0.004 * Math.sin(i / 9), value: i / 59 }));

function App() {
  const [{ show = true, ...props }, set] = useState<Props>({});
  window.setMap = (p) => set((old) => ({ ...old, ...p }));
  return (
    <main className="p-4">
      <h1 className="mb-4 text-lg font-semibold">Map</h1>
      {show ? (
        <MapView
          styles={{ light: '/style/light.json', dark: '/style/dark.json' }}
          workerUrl={workerUrl}
          path={PATH}
          pins={[
            { ...PATH[0]!, kind: 'start', label: 'Start' },
            { ...PATH[59]!, kind: 'end', label: 'End' },
          ]}
          summary="A short made-up walk from west to east."
          fallback={<p data-testid="fallback">The walk without a map.</p>}
          {...props}
        />
      ) : null}
      <div style={{ height: 1500 }} />
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

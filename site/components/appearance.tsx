import { useEffect, useState } from 'react';
import '../../dist/fonts-extra.css';
import { Badge, Button, Card } from '../../src';
import { AppearanceFields } from '../../src/components/appearance';
import { applyAppearance, DEFAULT_APPEARANCE, type AppearancePrefs } from '../../src/appearance';
import { jsx } from '../lib/jsx';
import type { ComponentDoc } from './types';

// --- AppearanceFields ---------------------------------------------------------------

function Sample() {
  return (
    <Card className="flex w-full flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-th-hi">Orders this week</p>
        <Badge tone="accent">Live</Badge>
      </div>
      <p className="text-2xl font-semibold tabular-nums text-th-hi">1,284</p>
      <p className="text-sm text-th-hi2">
        Revenue <span className="tabular-nums">$18,940.50</span>, up <span className="tabular-nums">8.2%</span> on last week.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button>View orders</Button>
        <Button variant="secondary">Export</Button>
      </div>
    </Card>
  );
}

/** Applies the choices to this docs page while mounted, and puts the defaults back on the way out. */
function LiveDemo() {
  const [prefs, setPrefs] = useState<AppearancePrefs>(DEFAULT_APPEARANCE);
  useEffect(() => {
    applyAppearance(prefs);
  }, [prefs]);
  useEffect(() => () => applyAppearance(DEFAULT_APPEARANCE), []);
  return (
    <div className="grid w-full gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
      <Card padding="none" className="w-full">
        <AppearanceFields value={prefs} onChange={setPrefs} />
      </Card>
      <Sample />
    </div>
  );
}

function PreviewDemo({ disabled }: { disabled: boolean }) {
  const [prefs, setPrefs] = useState<AppearancePrefs>({ ...DEFAULT_APPEARANCE, accent: 'teal', font: 'geist' });
  return (
    <Card padding="none" className="w-full max-w-3xl">
      <AppearanceFields value={prefs} onChange={setPrefs} disabled={disabled} />
    </Card>
  );
}

export const appearance: ComponentDoc = {
  id: 'appearance',
  name: 'AppearanceFields',
  exports: ['AppearanceFields'],
  summary:
    'The pickers for a settings page: accent color, font, text size, density and monospace numbers. applyAppearance turns the choices into data-nish-* attributes on <html>, and the generated CSS in tokens.css does the rest, with no injected style tag.',
  importLine: "import { AppearanceFields, applyAppearance, normalizeAppearance } from '@nish/ui';",
  controls: [{ key: 'disabled', label: 'Disabled', type: 'boolean' }],
  initial: { disabled: false },
  render: (a) => <PreviewDemo disabled={!!a.disabled} />,
  code: (a) => jsx('AppearanceFields', { value: '{prefs}', onChange: '{save}', disabled: !!a.disabled }),
  stories: [
    {
      id: 'live',
      name: 'Live on this page',
      note: 'Every choice applies to this whole page while the story is open; leaving the page puts the defaults back.',
      wide: true,
      render: () => <LiveDemo />,
    },
    { id: 'disabled', name: 'Disabled', note: 'While a save is in flight, or when the choice is managed elsewhere.', wide: true, render: () => <PreviewDemo disabled /> },
  ],
  usage: `import { useEffect, useState } from 'react';
import { AppearanceFields, applyAppearance, normalizeAppearance, type AppearancePrefs } from '@nish/ui';

// Once, in the app's CSS, for Geist, IBM Plex Sans, Manrope, Source Serif and JetBrains Mono:
// @import '@nish/ui/fonts-extra.css';

const [prefs, setPrefs] = useState<AppearancePrefs>(() => normalizeAppearance(loadSaved()));
useEffect(() => applyAppearance(prefs), [prefs]);

<AppearanceFields
  value={prefs}
  onChange={(next) => {
    setPrefs(next);
    save(next);
  }}
/>`,
  guidelines: [
    "Import '@nish/ui/fonts-extra.css' once for the extra fonts. A browser downloads a face only when it is chosen, or hovered or focused in the picker; Inter and System cost nothing.",
    'APPEARANCE (from the tokens) lists the accent, font, text size and density presets the fields offer.',
    'Run stored data through normalizeAppearance before use: it fills defaults and drops unknown ids and wrong types, and never throws.',
    'applyAppearance sets data-nish-accent, data-nish-font, data-nish-text, data-nish-density and data-nish-mono-numbers on <html>. A default value removes its attribute, so the defaults leave <html> untouched.',
    'Call applyAppearance as early as you can (before the first paint when the choice is stored locally) so the page does not flash the defaults.',
    'Accent presets have a light and a dark color and follow the theme’s scheme. The High contrast theme ignores them.',
    'Text size Default is 16px, so touch inputs stay at 16px and phones do not zoom on focus.',
    'Density changes --nish-dash-gap and --nish-dash-pad, the dashboard grid gap and tile padding.',
    'It is controlled: onChange always gets the whole next object. disabled turns off every control.',
    'The accent and font pickers are radio groups with one Tab stop; arrow keys, Home and End move the choice.',
  ],
  api: { functions: ['applyAppearance', 'normalizeAppearance'], interfaces: ['AppearancePrefs'] },
};

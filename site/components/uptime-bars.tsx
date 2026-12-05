import { UptimeBars, type UptimeBarState } from '../../src';
import type { ComponentDoc } from './types';

// --- UptimeBars -----------------------------------------------------------------------------

/** A repeatable history: mostly up, a short outage, a few degraded days and a gap with no data. */
function history(n: number): UptimeBarState[] {
  return Array.from({ length: n }, (_, i): UptimeBarState => {
    const back = n - 1 - i;
    if (back === 41 || back === 40) return 'down';
    if (back % 23 === 7 || back === 3) return 'degraded';
    if (back >= 70 && back < 74) return 'none';
    return 'up';
  });
}

const ALL_STATES: UptimeBarState[] = [
  ...Array.from({ length: 6 }, () => 'up' as const),
  ...Array.from({ length: 6 }, () => 'degraded' as const),
  ...Array.from({ length: 6 }, () => 'down' as const),
  ...Array.from({ length: 6 }, () => 'none' as const),
];

/** A site name over its bars, the way a status page lists them. */
function SiteRow({ host, days, height }: { host: string; days: number; height?: number }) {
  return (
    <div className="w-full">
      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0 font-medium text-th-hi [overflow-wrap:anywhere]">{host}</span>
        <span className="shrink-0 tabular-nums text-th-hi3">99.2%</span>
      </div>
      <UptimeBars
        values={history(days)}
        label={`${host}, last ${days} days`}
        startLabel={`${days} days ago`}
        endLabel="Today"
        height={height}
      />
    </div>
  );
}

export const uptimeBars: ComponentDoc = {
  id: 'uptime-bars',
  name: 'UptimeBars',
  exports: ['UptimeBars'],
  summary:
    'A row of thin bars, one per day, for the uptime strip of a status page. Each state has its own color and its own shape: up is full height, degraded two thirds, down full height split by a gap across the middle, and no data a quarter.',
  importLine: "import { UptimeBars } from '@nish/ui';",
  controls: [
    { key: 'days', label: 'Bars', type: 'select', options: ['30', '90', '120'] },
    { key: 'height', label: 'Height', type: 'number', min: 16, max: 64 },
    { key: 'ends', label: 'End labels', type: 'boolean' },
  ],
  initial: { days: '90', height: 28, ends: true },
  render: (a) => {
    const days = Number(a.days) || 90;
    return (
      <div className="w-full max-w-xl">
        <UptimeBars
          values={history(days)}
          label={`app.example.com, last ${days} days`}
          startLabel={a.ends ? `${days} days ago` : undefined}
          endLabel={a.ends ? 'Today' : undefined}
          height={Number(a.height) || undefined}
        />
      </div>
    );
  },
  code: (a) =>
    [
      '<UptimeBars',
      '  values={days}',
      `  label="app.example.com, last ${a.days} days"`,
      ...(a.ends ? [`  startLabel="${a.days} days ago"`, '  endLabel="Today"'] : []),
      ...(Number(a.height) && Number(a.height) !== 28 ? [`  height={${Number(a.height)}}`] : []),
      '/>',
    ].join('\n'),
  stories: [
    {
      id: 'ninety',
      name: '90 days',
      note: 'The usual status page strip, with a site name and its uptime above it.',
      wide: true,
      render: () => <SiteRow host="app.example.com" days={90} />,
    },
    {
      id: 'thirty',
      name: '30 days',
      note: 'Fewer bars get wider; the row always fills its width.',
      render: () => <SiteRow host="docs.example.com" days={30} />,
    },
    {
      id: 'states',
      name: 'Every state',
      note: 'Up, degraded, down and no data, six days each. The shapes still tell them apart in grayscale and in forced colors.',
      render: () => (
        <div className="w-full">
          <UptimeBars values={ALL_STATES} label="Every state" startLabel="Up" endLabel="No data" height={36} />
        </div>
      ),
    },
    {
      id: 'phone',
      name: '360px wide',
      note: '90 bars in a phone-width card: each bar is at least 2px with a 1px gap, so 90 need 269px and nothing overflows.',
      render: () => (
        <div className="w-full max-w-[328px] rounded-xl border border-th-line bg-th-surface p-3">
          <SiteRow host="a-very-long-service-name.status.example.com" days={90} />
        </div>
      ),
    },
    {
      id: 'empty',
      name: 'No values',
      note: 'With no values only the accessible name is rendered, so the caller shows its own empty state.',
      render: () => (
        <div className="w-full text-sm text-th-hi3">
          <UptimeBars values={[]} label="new.example.com, last 90 days" />
          No checks yet.
        </div>
      ),
    },
  ],
  usage: `import { UptimeBars, type UptimeBarState } from '@nish/ui';

export function SiteUptime({ host, days }: { host: string; days: UptimeBarState[] }) {
  return (
    <section>
      <h3>{host}</h3>
      <UptimeBars
        values={days}
        label={\`\${host}, last \${days.length} days\`}
        startLabel={\`\${days.length} days ago\`}
        endLabel="Today"
      />
    </section>
  );
}`,
  guidelines: [
    'Pass one state per period, oldest first: up, degraded, down, or none for a period with no checks. More than 120 values keeps the last 120 and warns in development.',
    'Make the label name the thing and the period ("app.example.com, last 90 days"). The row is one image to screen readers, named with the label and the counts: "app.example.com, last 90 days: 86 up, 2 degraded, 2 down, 0 no data".',
    'Bars are not focusable or tappable. Each has a "Day <i>: <state>" title for mouse hover only, so put anything a phone user needs (the uptime percent, the latest incident) in text beside the row.',
    'Bars share the width, at least 2px each with a 1px gap: 90 bars need 269px, which fits a 360px phone with 16px gutters. If the row is narrower still, the oldest bars are cut off, never the newest.',
    'Colors come from the status roles (ok, warn, loss and a muted gray), so every theme and the high contrast theme work. Color is never the only signal: each state has its own height, and down is split by a gap.',
    'With no values only the label is rendered: show your own empty state next to it.',
  ],
};

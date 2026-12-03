import { Delta, KpiStrip, type KpiItem } from '../../src/components/dashboard';
import { jsx } from '../lib/jsx';
import { ChartIcon, InboxIcon, RefreshIcon, ShieldIcon } from '../lib/icons';
import type { ComponentDoc } from './types';

// --- KpiStrip and Delta -------------------------------------------------------------

const FOUR: KpiItem[] = [
  { label: 'Orders', value: '1,284', icon: <ChartIcon />, delta: { value: 8.2, suffix: '%' }, sub: 'vs last week', spark: [42, 47, 45, 51, 56, 53, 61, 64] },
  { label: 'Uptime', value: '99.97%', icon: <ShieldIcon />, tone: 'ok', sub: '30 days', spark: [100, 100, 99.9, 100, 100, 99.8, 100, 100] },
  { label: 'Build time', value: '74 s', icon: <RefreshIcon />, delta: { value: -6, suffix: ' s', invert: true }, spark: [84, 81, 88, 79, 76, 74, 77, 74] },
  { label: 'Open tickets', value: '17', icon: <InboxIcon />, tone: 'warn', delta: { value: 3, invert: true }, sub: '4 urgent' },
];

const SIX: KpiItem[] = [
  ...FOUR,
  { label: 'Refunds', value: '$412', tone: 'loss', delta: { value: 21, suffix: '%', invert: true } },
  { label: 'New sign-ups', value: '96', delta: { value: 0 }, sub: 'same as last week' },
];

export const kpiStrip: ComponentDoc = {
  id: 'kpi-strip',
  name: 'KpiStrip',
  exports: ['KpiStrip', 'Delta'],
  summary:
    'A strip of compact metrics in one hairline frame, with a Delta and a sparkline per cell: 2 columns on phones, 3 from 640px, 4 or 6 from 1024px. Cells can be links or buttons.',
  importLine: "import { Delta, KpiStrip } from '@nish/ui';",
  controls: [
    { key: 'count', label: 'Items', type: 'number', min: 1, max: 6 },
    { key: 'delta', label: 'Delta value', type: 'number', min: -50, max: 50 },
    { key: 'invert', label: 'Invert delta', type: 'boolean' },
  ],
  initial: { count: 4, delta: 8, invert: false },
  render: (a) => {
    const items = SIX.slice(0, Number(a.count)).map((k, i) =>
      i === 0 ? { ...k, delta: { value: Number(a.delta), suffix: '%', invert: !!a.invert } } : k,
    );
    return <KpiStrip items={items} label="Store numbers" className="w-full" />;
  },
  code: (a) =>
    [
      `const items = [`,
      `  { label: 'Orders', value: '1,284', delta: { value: ${Number(a.delta)}, suffix: '%'${a.invert ? ', invert: true' : ''} }, spark: orders },`,
      `  { label: 'Uptime', value: '99.97%', tone: 'ok', sub: '30 days' },`,
      `];`,
      ``,
      jsx('KpiStrip', { items: '{items}', label: 'Store numbers' }),
    ].join('\n'),
  stories: [
    {
      id: 'four',
      name: 'Four items',
      note: 'Two columns on phones, three from 640px, four from 1024px. Sparklines show from 640px.',
      wide: true,
      render: () => <KpiStrip items={FOUR} label="Store numbers" className="w-full" />,
    },
    {
      id: 'six',
      name: 'Six items',
      note: 'Six or more items make six columns from 1024px.',
      wide: true,
      render: () => <KpiStrip items={SIX} label="Store numbers" className="w-full" />,
    },
    {
      id: 'short-row',
      name: 'Short last row',
      note: 'Five items in two or three columns leave a short last row: the hairlines stop at the last cell, with no colored holes.',
      wide: true,
      render: () => <KpiStrip items={SIX.slice(0, 5)} label="Store numbers" className="w-full" />,
    },
    {
      id: 'clickable',
      name: 'Clickable cells',
      note: 'href makes a cell a link (through safeUrl); onClick makes it a button.',
      wide: true,
      render: () => (
        <KpiStrip
          label="Store numbers"
          className="w-full"
          items={[
            { ...FOUR[0]!, href: '#/components/kpi-strip' },
            { ...FOUR[1]!, href: '#/components/kpi-strip' },
            { ...FOUR[3]!, onClick: () => undefined },
          ]}
        />
      ),
    },
    {
      id: 'delta',
      name: 'Delta',
      note: 'Up is good by default; invert makes a fall good (costs, latency). Screen readers hear up, down or no change before the number.',
      render: () => (
        <div className="flex flex-wrap items-center gap-4">
          <Delta value={4.2} suffix="%" />
          <Delta value={-1.8} suffix="%" />
          <Delta value={0} />
          <Delta value={-12} suffix=" ms" invert />
          <Delta value={3} invert />
        </div>
      ),
    },
    {
      id: 'long',
      name: 'Long labels truncate',
      render: () => (
        <KpiStrip
          className="w-full max-w-xs"
          items={[
            { label: 'Average order value across every region', value: '$1,950,000.00' },
            { label: 'Returns', value: '2.1%', delta: { value: -0.4, suffix: ' pts', invert: true } },
          ]}
        />
      ),
    },
  ],
  usage: `import { Delta, KpiStrip } from '@nish/ui';

<KpiStrip
  label="Store numbers"
  items={[
    { label: 'Orders', value: fmt(orders), delta: { value: change, suffix: '%' }, spark: lastTen, href: '#/orders' },
    { label: 'Build time', value: \`\${secs} s\`, delta: { value: -6, suffix: ' s', invert: true } },
  ]}
/>

<Delta value={-12} suffix=" ms" invert />`,
  guidelines: [
    'Use one KpiStrip at the top of a page for its headline numbers; use StatGrid for cards of numbers elsewhere.',
    'Format values before passing them, and keep labels short: they truncate on one line.',
    'Set invert on a delta when a fall is good (costs, latency, errors) so the color matches the meaning.',
    'Give the strip a label so screen readers announce the group.',
    'Labels are keys: keep them unique within a strip.',
  ],
};

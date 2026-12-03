import { DashGrid, Tile, type TileSpan } from '../../src/components/dashboard';
import { ListRow } from '../../src/components/data';
import { Sparkline } from '../../src/components/display';
import { jsx } from '../lib/jsx';
import { BellIcon, ChartIcon, InboxIcon, LayersIcon, RefreshIcon, ShieldIcon } from '../lib/icons';
import type { ComponentDoc } from './types';

// --- Tile and DashGrid --------------------------------------------------------------

const SPANS = ['s', 'm', 'l', 'xl', 'full'] as const;

const SPAN_NOTE: Record<TileSpan, string> = {
  s: '3 of 6, 3 of 12',
  m: '3 of 6, 4 of 12',
  l: '6 of 6, 6 of 12',
  xl: '6 of 6, 8 of 12',
  full: '6 of 6, 12 of 12',
};

const ORDERS = [42, 47, 45, 51, 56, 53, 61, 64, 60, 68];

const QUEUE = [
  { title: 'Nightly backup', sub: 'Storage · 2.4 GB', meta: '03:30' },
  { title: 'Rebuild search index', sub: 'Search · 18,204 items', meta: '04:00' },
  { title: 'Send weekly digest', sub: 'Mail · 312 readers', meta: 'Mon 08:00' },
  { title: 'Rotate logs', sub: 'Storage · 7 files', meta: '05:15' },
];

export const tile: ComponentDoc = {
  id: 'tile',
  name: 'Tile',
  exports: ['Tile', 'DashGrid'],
  summary:
    'The container of a dense dashboard: a hairline surface box with an optional header (icon, title, meta, action and an Open link), laid out by a 12-column DashGrid whose tiles pick a span.',
  importLine: "import { DashGrid, Tile } from '@nish/ui';",
  controls: [
    { key: 'title', label: 'Title', type: 'text' },
    { key: 'meta', label: 'Meta', type: 'text' },
    { key: 'icon', label: 'Icon', type: 'boolean' },
    { key: 'open', label: 'Open link', type: 'boolean' },
    { key: 'flush', label: 'Flush', type: 'boolean' },
  ],
  initial: { title: 'Orders', meta: 'Last 10 days', icon: true, open: true, flush: false },
  render: (a) => (
    <Tile
      title={String(a.title) || undefined}
      meta={String(a.meta) || undefined}
      icon={a.icon ? <ChartIcon /> : undefined}
      openHref={a.open ? '#/components/tile' : undefined}
      flush={!!a.flush}
      className="w-full max-w-sm"
    >
      <p className="text-2xl font-semibold tabular-nums text-th-hi">1,284</p>
      <Sparkline values={ORDERS} label="Orders, last 10 days, 42 to 68" fill className="mt-2 w-full" />
    </Tile>
  ),
  code: (a) =>
    jsx(
      'Tile',
      {
        title: a.title || undefined,
        meta: a.meta || undefined,
        icon: a.icon ? '{<ChartIcon />}' : undefined,
        openHref: a.open ? '#/orders' : undefined,
        flush: a.flush,
      },
      '…',
    ),
  stories: [
    {
      id: 'widths',
      name: 'Dashboard at three widths',
      note: 'One tile of every span. One column on phones, 6 columns from 768px and 12 from 1280px; dense packing fills the holes a wide tile leaves. Resize the window to see the three layouts.',
      wide: true,
      render: () => (
        <DashGrid className="w-full">
          {SPANS.map((span) => (
            <Tile key={span} span={span} title={`span="${span}"`} meta={SPAN_NOTE[span]} titleAs="h3">
              <div className="h-12 rounded-md bg-th-elevated" />
            </Tile>
          ))}
          <Tile span="s" title="Uptime" icon={<ShieldIcon />} meta="30 days" titleAs="h3">
            <p className="text-xl font-semibold tabular-nums text-th-ok">99.97%</p>
          </Tile>
          <Tile span="m" title="Build time" icon={<RefreshIcon />} meta="seconds" titleAs="h3">
            <Sparkline values={[84, 81, 88, 79, 76, 74, 77, 72]} label="Build time, last 8 builds, 72 to 88 seconds" className="w-full" />
          </Tile>
        </DashGrid>
      ),
    },
    {
      id: 'flush',
      name: 'Flush list',
      note: 'flush drops the side and bottom padding, so ListRow rows with iconTile and divider run edge to edge.',
      render: () => (
        <Tile title="Job queue" icon={<LayersIcon />} meta={`${QUEUE.length} waiting`} flush titleAs="h3" className="w-full max-w-md">
          <ul>
            {QUEUE.map((q) => (
              <ListRow key={q.title} icon={<InboxIcon />} iconTile divider dense title={q.title} subtitle={q.sub} meta={q.meta} />
            ))}
          </ul>
        </Tile>
      ),
    },
    {
      id: 'open',
      name: 'Open link',
      note: 'openHref adds a quiet Open link to the full page (through safeUrl); onOpen makes it a button. openLabel changes its text.',
      render: () => (
        <div className="grid w-full max-w-md gap-3">
          <Tile title="Alerts" icon={<BellIcon />} meta="3 new" openHref="#/components/tile" titleAs="h3">
            <p className="text-sm text-th-hi2">Disk on the build runner is 91% full.</p>
          </Tile>
          <Tile title="Orders" icon={<ChartIcon />} openLabel="See all" onOpen={() => undefined} titleAs="h3">
            <p className="text-sm text-th-hi2">1,284 this week.</p>
          </Tile>
        </div>
      ),
    },
  ],
  usage: `import { DashGrid, Tile } from '@nish/ui';

<DashGrid>
  <Tile title="Orders" icon={<ChartIcon />} meta="Today" openHref="#/orders" span="m">
    <OrdersChart />
  </Tile>
  <Tile title="Job queue" flush span="l">
    <ul>{jobs.map((j) => <ListRow key={j.id} title={j.name} iconTile divider dense />)}</ul>
  </Tile>
</DashGrid>`,
  guidelines: [
    'Put every widget of a dashboard in a Tile and every Tile in a DashGrid; pick the span from what the content needs, not from the screen.',
    'Use flush for lists and tables that run edge to edge, with ListRow divider for the hairlines.',
    'Keep the header to a short title and one quiet meta; the Open link goes to the page that owns the data.',
    'Spacing follows --nish-dash-gap and --nish-dash-pad, so the density setting changes every dashboard at once.',
    'Use titleAs="h3" when the page already has an h2 above the grid.',
    'For markup that cannot use the components (a server-rendered page), tileClass(span) and dashGridClass() return the same classes.',
  ],
};

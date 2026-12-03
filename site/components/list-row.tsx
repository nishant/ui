import { Badge, Card, ListRow, Switch } from '../../src';
import { BellIcon, ChartIcon, InboxIcon, LayersIcon, RefreshIcon, SettingsIcon } from '../lib/icons';
import { jsx } from '../lib/jsx';
import type { ComponentDoc } from './types';

// --- ListRow --------------------------------------------------------------------------------

function Rows({ dense = false }: { dense?: boolean }) {
  return (
    <ul className="m-0 w-full list-none rounded-xl border border-th-line bg-th-surface p-1">
      <ListRow dense={dense} icon={<ChartIcon size={20} />} title="Portfolio" subtitle="Positions, orders and performance" meta="$48,210" href="#/components/list-row" />
      <ListRow dense={dense} icon={<BellIcon size={20} />} title="Alerts" subtitle="3 price alerts are armed" meta="Today" onClick={() => undefined} active />
      <ListRow dense={dense} icon={<SettingsIcon size={20} />} title="Settings" trailing={<Badge tone="info">New</Badge>} onClick={() => undefined} />
    </ul>
  );
}

const PRESETS = {
  link: { title: 'Portfolio', subtitle: 'Positions, orders and performance', meta: '$48,210', href: '#/components/list-row' },
} as const;

export const listRow: ComponentDoc = {
  id: 'list-row',
  name: 'ListRow',
  exports: ['ListRow'],
  summary:
    'The row every settings list, inbox and menu page writes by hand: icon, title, subtitle, a right-aligned meta, a trailing control and a chevron, where the whole row is the link or button. 52px tall (44px dense), with a hover and active tint.',
  importLine: "import { ListRow } from '@nish/ui';",
  controls: [
    { key: 'kind', label: 'Acts as', type: 'select', options: ['link', 'button', 'external'] },
    { key: 'subtitle', label: 'Subtitle', type: 'boolean' },
    { key: 'meta', label: 'Meta', type: 'boolean' },
    { key: 'icon', label: 'Icon', type: 'boolean' },
    { key: 'dense', label: 'Dense', type: 'boolean' },
    { key: 'iconTile', label: 'Icon tile', type: 'boolean' },
    { key: 'active', label: 'Active', type: 'boolean' },
    { key: 'danger', label: 'Danger tone', type: 'boolean' },
  ],
  initial: { kind: 'link', subtitle: true, meta: true, icon: true, dense: false, iconTile: false, active: false, danger: false },
  render: (a) => (
    <ul className="m-0 w-full max-w-md list-none rounded-xl border border-th-line bg-th-surface p-1">
      <ListRow
        icon={a.icon ? <ChartIcon size={20} /> : undefined}
        title={a.danger ? 'Delete account' : PRESETS.link.title}
        subtitle={a.subtitle ? PRESETS.link.subtitle : undefined}
        meta={a.meta ? PRESETS.link.meta : undefined}
        href={a.kind === 'button' ? undefined : a.kind === 'external' ? 'https://nish.software' : PRESETS.link.href}
        external={a.kind === 'external'}
        onClick={a.kind === 'button' ? () => undefined : undefined}
        dense={!!a.dense}
        iconTile={!!a.iconTile}
        active={!!a.active}
        tone={a.danger ? 'danger' : undefined}
      />
    </ul>
  ),
  code: (a) =>
    jsx('ListRow', {
      icon: a.icon ? '{<ChartIcon />}' : undefined,
      title: a.danger ? 'Delete account' : 'Portfolio',
      subtitle: a.subtitle ? 'Positions, orders and performance' : undefined,
      meta: a.meta ? '$48,210' : undefined,
      href: a.kind === 'button' ? undefined : a.kind === 'external' ? 'https://nish.software' : '/portfolio',
      external: a.kind === 'external' ? true : undefined,
      onClick: a.kind === 'button' ? '{open}' : undefined,
      dense: a.dense ? true : undefined,
      iconTile: a.iconTile ? true : undefined,
      active: a.active ? true : undefined,
      tone: a.danger ? 'danger' : undefined,
    }),
  html: {
    height: 330,
    code: `<ul class="nish-list" style="max-width:26rem">
  <li><a class="nish-list-row" href="#" aria-current="true">
    <span class="nish-list-text">
      <span class="nish-list-title">Backups</span>
      <span class="nish-list-subtitle">Last run 2h ago</span>
    </span>
    <span class="nish-list-meta">12 GB</span>
    <svg class="nish-list-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
  </a></li>
  <li><a class="nish-list-row" href="#">
    <span class="nish-list-text">
      <span class="nish-list-title">Mods</span>
      <span class="nish-list-subtitle">14 installed</span>
    </span>
    <svg class="nish-list-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
  </a></li>
  <li><button type="button" class="nish-list-row nish-list-row--danger nish-list-row--dense">
    <span class="nish-list-text"><span class="nish-list-title">Delete world</span></span>
  </button></li>
</ul>`,
  },
  stories: [
    { id: 'list', name: 'A list', render: () => <Rows /> },
    { id: 'dense', name: 'Dense', render: () => <Rows dense /> },
    {
      id: 'tile-rows',
      name: 'Dense rows in a tile',
      note: 'iconTile sets each icon in a small elevated tile; divider draws a hairline between rows. For lists inside a dashboard card.',
      render: () => (
        <Card padding="sm" className="w-full max-w-md">
          <p className="px-3 pb-1 text-sm font-semibold text-th-hi">Recent orders</p>
          <ul className="m-0 list-none p-0">
            <ListRow dense iconTile divider icon={<InboxIcon />} title="Order 1042" subtitle="2 items, shipped" meta="$84.20" href="#/components/list-row" />
            <ListRow dense iconTile divider icon={<RefreshIcon />} title="Order 1041" subtitle="Refund pending" meta="$19.00" href="#/components/list-row" />
            <ListRow dense iconTile divider icon={<LayersIcon />} title="Order 1040" subtitle="5 items, delivered" meta="$212.75" href="#/components/list-row" />
          </ul>
        </Card>
      ),
    },
    {
      id: 'trailing',
      name: 'With a trailing control',
      note: 'A row with no href or onClick is plain, so a Switch can sit in it as the trailing control.',
      render: () => (
        <ul className="m-0 w-full list-none rounded-xl border border-th-line bg-th-surface p-1">
          <ListRow as="li" icon={<BellIcon size={20} />} title="Price alerts" subtitle="Notify me when a target is hit" trailing={<Switch aria-label="Price alerts" checked onCheckedChange={() => undefined} />} />
          <ListRow as="li" title="Delete all data" tone="danger" onClick={() => undefined} />
        </ul>
      ),
    },
    {
      id: 'compact-chevron',
      name: 'Compact and chevron',
      note: 'compact tightens the row for dense widgets. chevron shows the arrow on a button row too (it is on by default only for a link).',
      render: () => (
        <ul className="m-0 w-full list-none rounded-xl border border-th-line bg-th-surface p-1">
          <ListRow compact icon={<ChartIcon size={20} />} title="Compact row" subtitle="Smaller text, 44px tall" meta="3" href="/portfolio" />
          <ListRow icon={<BellIcon size={20} />} title="Button row with a chevron" subtitle="chevron on an onClick row" onClick={() => undefined} chevron />
        </ul>
      ),
    },
    {
      id: 'title-lines',
      name: 'Two-line titles',
      note: 'titleLines={2} lets a long title wrap to two lines before it is cut off. The default, 1, truncates.',
      render: () => (
        <ul className="m-0 w-full list-none rounded-xl border border-th-line bg-th-surface p-1">
          <ListRow icon={<ChartIcon size={20} />} title="A long title that would otherwise be cut off after a single line of text, however wide the row" subtitle="titleLines 1 (default)" onClick={() => undefined} />
          <ListRow
            icon={<ChartIcon size={20} />}
            title="A long title that would otherwise be cut off after a single line of text, however wide the row"
            titleLines={2}
            subtitle="titleLines 2"
            onClick={() => undefined}
          />
        </ul>
      ),
    },
    {
      id: 'external',
      name: 'External link',
      render: () => (
        <ul className="m-0 w-full list-none rounded-xl border border-th-line bg-th-surface p-1">
          <ListRow icon={<ChartIcon size={20} />} title="Open the status page" subtitle="status.nish.software" href="https://status.nish.software" external />
        </ul>
      ),
    },
  ],
  usage: `import { ListRow } from '@nish/ui';

<ul>
  <ListRow icon={<GearIcon />} title="Settings" subtitle="Account and preferences" href="/settings" />
  <ListRow icon={<BellIcon />} title="Notifications" meta="On" onClick={openNotifications} />
  <ListRow title="Delete account" tone="danger" onClick={confirmDelete} />
</ul>`,
  guidelines: [
    'Use as="div" when the row is not inside a <ul> or <ol>.',
    'With a client-side router, pass href plus an onClick that calls event.preventDefault() and navigates, so the row stays a real link (open in new tab, copy address) and the router handles the transition. Keep onClick alone for actions that are not navigation.',
    'href goes through safeUrl: a javascript: or data: URL makes the row a plain row (or the button, when onClick is also given), never a link.',
    'ref and any li attribute (id, data-*, aria-*) go on the wrapper; className goes on the row inside it, where the link or button is. The chevron flips under dir="rtl".',
    'Do not put a second button inside a row that is itself a link or button. Trailing is for non-interactive badges or a Switch in a plain row.',
    'In a card or dashboard tile, use dense iconTile divider: 44px rows, each icon in a 28px tile, and a hairline above every row but the first.',
    'Titles truncate (or wrap to two lines with titleLines={2}, as MediaRow does); subtitles clamp to two lines. Keep meta to a short value such as a date or an amount.',
  ],
};

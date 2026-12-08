import { useState } from 'react';
import { DashEditControls, DashEditGrid, type DashCatalogItem, type DashLayout, type DashWidget } from '../../src/components/dash-edit';
import { ListRow } from '../../src/components/data';
import { Sparkline } from '../../src/components/display';
import { Drawer } from '../../src/components/drawer';
import { BellIcon, ChartIcon, InboxIcon, LayersIcon, RefreshIcon, SearchIcon, ShieldIcon } from '../lib/icons';
import type { ComponentDoc } from './types';

// --- DashEditGrid and DashEditControls ----------------------------------------------

const JOBS = [
  { title: 'Nightly backup', meta: '03:30' },
  { title: 'Rebuild search index', meta: '04:00' },
  { title: 'Rotate logs', meta: '05:15' },
];

const WIDGETS: DashWidget[] = [
  {
    id: 'orders',
    title: 'Orders',
    icon: <ChartIcon />,
    span: 'm',
    meta: 'Last 10 days',
    openHref: '#/components/dash-edit',
    render: () => (
      <>
        <p className="text-2xl font-semibold tabular-nums text-th-hi">1,284</p>
        <Sparkline values={[42, 47, 45, 51, 56, 53, 61, 64, 60, 68]} label="Orders, last 10 days, 42 to 68" fill className="mt-2 w-full" />
      </>
    ),
  },
  {
    id: 'uptime',
    title: 'Uptime',
    icon: <ShieldIcon />,
    span: 's',
    meta: '30 days',
    render: () => <p className="text-xl font-semibold tabular-nums text-th-ok">99.97%</p>,
  },
  {
    id: 'builds',
    title: 'Build time',
    icon: <RefreshIcon />,
    span: 'm',
    meta: 'seconds',
    render: () => <Sparkline values={[84, 81, 88, 79, 76, 74, 77, 72]} label="Build time, last 8 builds, 72 to 88 seconds" className="w-full" />,
  },
  {
    id: 'jobs',
    title: 'Job queue',
    icon: <LayersIcon />,
    span: 'l',
    meta: `${JOBS.length} waiting`,
    render: () => (
      <ul className="-mx-3">
        {JOBS.map((j) => (
          <ListRow key={j.title} icon={<InboxIcon />} iconTile divider dense title={j.title} meta={j.meta} />
        ))}
      </ul>
    ),
  },
  {
    id: 'alerts',
    title: 'Alerts',
    icon: <BellIcon />,
    span: 's',
    meta: '1 new',
    render: () => <p className="text-sm text-th-hi2">Disk on the build runner is 91% full.</p>,
  },
  {
    id: 'searches',
    title: 'Top searches',
    icon: <SearchIcon />,
    span: 'm',
    render: () => <p className="text-sm text-th-hi2">desk lamp, standing desk, monitor arm</p>,
  },
];

const CATALOG: DashCatalogItem[] = [
  { id: 'weather', title: 'Weather', note: 'Needs a location' },
  { id: 'revenue', title: 'Revenue', note: 'Needs a connected store' },
];

/** The same widgets with sizes the user can pick and a settings drawer on two of them. */
function sizedWidgets(openSettings: (title: string) => void): DashWidget[] {
  return WIDGETS.map((w) => {
    if (w.id === 'orders') return { ...w, sizes: ['m', 'l', 'full'], onSettings: () => openSettings(w.title) };
    if (w.id === 'uptime') return { ...w, sizes: ['s', 'm'] };
    if (w.id === 'jobs') return { ...w, sizes: ['l', 'full'], onSettings: () => openSettings(w.title) };
    return w;
  });
}

function EditableDashboard({
  catalog = CATALOG,
  startEditing = false,
  sized = false,
}: {
  catalog?: DashCatalogItem[];
  startEditing?: boolean;
  sized?: boolean;
}) {
  const [layout, setLayout] = useState<DashLayout>({ order: [], hidden: ['searches'] });
  const [editing, setEditing] = useState(startEditing);
  const [addOpen, setAddOpen] = useState(false);
  const [settingsFor, setSettingsFor] = useState<string | null>(null);
  const widgets = sized ? sizedWidgets(setSettingsFor) : WIDGETS;
  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-th-hi">Store overview</h3>
        <DashEditControls editing={editing} onEditingChange={setEditing} onAdd={() => setAddOpen(true)} />
      </div>
      <DashEditGrid
        widgets={widgets}
        layout={layout}
        onLayoutChange={setLayout}
        editing={editing}
        addOpen={addOpen}
        onAddOpenChange={setAddOpen}
        catalog={catalog}
      />
      {sized ? (
        <Drawer
          open={settingsFor !== null}
          onOpenChange={(open) => !open && setSettingsFor(null)}
          title={settingsFor ? `${settingsFor} settings` : 'Settings'}
          size="sm"
        >
          <p className="text-sm text-th-hi2">Your app draws the widget&rsquo;s settings here: a range, a filter, a data source.</p>
        </Drawer>
      ) : null}
    </div>
  );
}

export const dashEdit: ComponentDoc = {
  id: 'dash-edit',
  name: 'DashEditGrid',
  exports: ['DashEditGrid', 'DashEditControls'],
  summary:
    'A dashboard the user can rearrange: tiles in a saved order, with an edit mode to drag them, move them with arrow buttons or hide them, and a drawer that brings hidden widgets back.',
  importLine: "import { DashEditControls, DashEditGrid } from '@nish/ui';",
  controls: [{ key: 'editing', label: 'Start in edit mode', type: 'boolean' }],
  initial: { editing: false },
  render: (a) => <EditableDashboard key={String(!!a.editing)} startEditing={!!a.editing} />,
  code: () => `const [layout, setLayout] = useState<DashLayout>({ order: [], hidden: [] });
const [editing, setEditing] = useState(false);
const [addOpen, setAddOpen] = useState(false);

<DashEditControls editing={editing} onEditingChange={setEditing} onAdd={() => setAddOpen(true)} />
<DashEditGrid
  widgets={widgets}
  layout={layout}
  onLayoutChange={setLayout}
  editing={editing}
  addOpen={addOpen}
  onAddOpenChange={setAddOpen}
/>`,
  stories: [
    {
      id: 'working',
      name: 'Six widgets',
      note: 'Edit layout, then drag a tile (mouse) or use its arrows, hide one, and bring it back from Add widget. Top searches starts hidden; the drawer also lists two widgets that are not available yet. Sizes follow the screen.',
      wide: true,
      render: () => <EditableDashboard />,
    },
    {
      id: 'editing',
      name: 'Edit mode',
      note: 'The hint sits above the grid, every tile gets a dashed outline, a grip handle and three buttons, and the tile bodies are inert. The first tile cannot move earlier and the last cannot move later.',
      wide: true,
      render: () => <EditableDashboard startEditing />,
    },
    {
      id: 'sizes',
      name: 'Sizes and settings',
      note: 'Orders, Uptime and Job queue list sizes, so edit mode adds a size button that cycles through them (768px and up; below that the grid is one column). Orders and Job queue also have onSettings, which adds a gear button that opens your own drawer. On a touch screen, drag a tile by its grip handle.',
      wide: true,
      render: () => <EditableDashboard sized startEditing />,
    },
    {
      id: 'all-shown',
      name: 'Nothing to add',
      note: 'With no hidden widgets and no catalog, the add drawer says every widget is on the dashboard. Hide a tile first to see it listed.',
      wide: true,
      render: () => <EditableDashboard catalog={[]} startEditing />,
    },
  ],
  api: {
    functions: ['resolveLayout', 'moveInLayout', 'dropInLayout', 'hideInLayout', 'showInLayout', 'sizeInLayout', 'spanOf'],
    interfaces: ['DashWidget', 'DashLayout', 'DashCatalogItem', 'DashSpanSource'],
  },
  usage: `import { DashEditControls, DashEditGrid, type DashLayout, type DashWidget } from '@nish/ui';

const widgets: DashWidget[] = [
  { id: 'orders', title: 'Orders', span: 'm', openHref: '#/orders', render: () => <OrdersChart /> },
  { id: 'jobs', title: 'Job queue', span: 'l', render: () => <JobList /> },
  // sizes adds a size button in edit mode; onSettings adds a gear that opens your settings.
  { id: 'feed', title: 'Feed', span: 'm', sizes: ['m', 'l', 'full'], onSettings: () => openFeedSettings(), render: () => <Feed /> },
];

function Overview() {
  const [layout, setLayout] = useSavedLayout(); // { order: string[]; hidden: string[]; sizes?: Record<string, TileSpan> }
  const [editing, setEditing] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  return (
    <>
      <DashEditControls editing={editing} onEditingChange={setEditing} onAdd={() => setAddOpen(true)} />
      <DashEditGrid
        widgets={widgets}
        layout={layout}
        onLayoutChange={setLayout}
        editing={editing}
        addOpen={addOpen}
        onAddOpenChange={setAddOpen}
      />
    </>
  );
}

// On the server, repair a saved layout against today's widgets:
const { visible, hidden } = resolveLayout(widgets.map((w) => w.id), saved);
const span = spanOf(widgets[0], saved); // the size a widget draws at`,
  guidelines: [
    'Save the layout as it comes from onLayoutChange; it holds only known ids, and resolveLayout repairs an old one (removed widgets drop out, new ones show at the end).',
    'Give every widget a stable id and a short title: the title names the move and hide buttons for screen readers.',
    'Sizes come from each widget’s span and follow the screen. List sizes on a widget to let the user pick one in edit mode; the pick is saved in layout.sizes and ignored if it is not in that widget’s sizes any more.',
    'Give a widget onSettings when it has options (a range, a filter); the gear button only shows in edit mode, so open your own dialog or drawer from it.',
    'Drag the whole tile with a mouse, or the grip handle on a touch screen; the arrow buttons do the same job for keyboards and screen readers, at 44px on touch.',
    'List widgets that are coming later in catalog with a note saying why they cannot be added yet.',
  ],
};

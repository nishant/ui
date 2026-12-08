import { HeatGrid } from '../../src';
import { NishProvider } from '../../src/components/provider';
import { num } from '../../src/format';
import { jsx } from '../lib/jsx';
import type { ComponentDoc } from './types';

// --- HeatGrid -------------------------------------------------------------------------------

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HOURS = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, '0'));
// Invented average busy hours per weekday and hour.
const BUSY: (number | null)[][] = DAYS.map((_, d) =>
  HOURS.map((_, h) => {
    if (d >= 5) return h >= 10 && h <= 13 ? 0.2 : 0;
    if (h < 7 || h > 19) return 0;
    const peak = Math.max(0, 1 - Math.abs(h - (d % 2 ? 11 : 14)) / 5);
    return Math.round(peak * 100 * (0.6 + ((d * 7 + h) % 5) / 10)) / 100;
  }),
);
const GAPS = BUSY.map((row, r) => row.map((v, c) => (r === 2 && c > 15 ? null : v)));
const hrs = (v: number) => `${num(v)} h`;

export const heatGrid: ComponentDoc = {
  id: 'heat-grid',
  name: 'HeatGrid',
  exports: ['HeatGrid'],
  summary:
    'A grid of cells in five steps of one hue: busy hours by weekday and hour, activity by day. Hover, tap or arrow keys select a cell and show "<row> <col>: <value>" under the grid; on touch screens that line has 44px Previous and Next buttons that step through the cells. Null cells are hatched, the legend shows the lowest and highest value, and a hidden table carries every value.',
  importLine: "import { HeatGrid } from '@nish/ui';",
  controls: [
    { key: 'range', label: 'Hours', type: 'select', options: ['all', '06-21'] },
    { key: 'colTicks', label: 'Labels', type: 'select', options: ['auto', 'all', 'every3'] },
    { key: 'tone', label: 'Tone', type: 'select', options: ['chart-1', 'chart-2', 'chart-4', 'accent'] },
    { key: 'legend', label: 'Legend', type: 'boolean' },
    { key: 'state', label: 'State', type: 'select', options: ['data', 'loading', 'empty'] },
  ],
  initial: { range: '06-21', colTicks: 'auto', tone: 'chart-1', legend: true, state: 'data' },
  render: (a) => {
    const empty = a.state === 'empty';
    return (
      <div className="w-full min-w-0">
        <HeatGrid
          label="When you are busy, last 90 days"
          rows={empty ? [] : DAYS}
          cols={empty ? [] : HOURS}
          values={empty ? [] : BUSY}
          colRange={a.range === 'all' ? undefined : [6, 21]}
          colTicks={a.colTicks === 'auto' ? undefined : (a.colTicks as 'all')}
          tone={a.tone as 'chart-1'}
          legend={a.legend as boolean}
          valueFormat={hrs}
          loading={a.state === 'loading'}
          empty="No meetings in this range."
        />
      </div>
    );
  },
  code: (a) =>
    jsx('HeatGrid', {
      label: 'When you are busy, last 90 days',
      rows: "{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']}",
      cols: '{hours}',
      values: '{busy}',
      colRange: a.range === 'all' ? undefined : '{[6, 21]}',
      colTicks: a.colTicks === 'auto' ? undefined : a.colTicks,
      tone: a.tone === 'chart-1' ? undefined : a.tone,
      legend: a.legend ? undefined : false,
      valueFormat: '{(v) => `${v} h`}',
      loading: a.state === 'loading' ? true : undefined,
    }),
  stories: [
    {
      id: 'gaps',
      name: 'Cells with no data',
      note: 'null is "no data" and is hatched, which reads differently from a zero.',
      render: () => (
        <div className="w-full min-w-0">
          <HeatGrid label="Busy hours" rows={DAYS} cols={HOURS} values={GAPS} colRange={[8, 20]} valueFormat={hrs} />
        </div>
      ),
    },
    {
      id: 'rtl',
      name: 'Right to left',
      render: () => (
        <NishProvider dir="rtl" locale="ar-EG">
          <div className="w-full min-w-0" dir="rtl">
            <HeatGrid label="Busy hours" rows={DAYS} cols={HOURS} values={BUSY} colRange={[8, 18]} tone="chart-2" />
          </div>
        </NishProvider>
      ),
    },
  ],
  usage: `import { HeatGrid, useNarrow } from '@nish/ui';

const narrow = useNarrow();
<HeatGrid
  label="When you are busy, last 90 days"
  rows={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']}
  cols={hours}
  values={busy}
  colRange={narrow ? [6, 21] : undefined}
  valueFormat={(v) => \`\${v.toFixed(1)} h\`}
/>`,
  guidelines: [
    'values has one array per row, each as long as cols; anything else throws.',
    'Cells are at least 20px. On a phone show fewer columns with colRange (06:00 to 22:00) rather than shrinking them; the grid scrolls sideways inside itself if it still does not fit.',
    'The steps are relative to the highest shown value; zero gets the faintest step and null is hatched.',
    'Pass valueFormat so the readout, the legend and the table share units.',
    "Always pass label, the grid's accessible name.",
  ],
};

import { StackedBarChart, type StackedBarSeries } from '../../src';
import { NishProvider } from '../../src/components/provider';
import { num } from '../../src/format';
import { jsx } from '../lib/jsx';
import type { ComponentDoc } from './types';

// --- StackedBarChart ------------------------------------------------------------------------

const DAYS14 = ['Nov 24', 'Nov 25', 'Nov 26', 'Nov 27', 'Nov 28', 'Nov 29', 'Nov 30', 'Dec 1', 'Dec 2', 'Dec 3', 'Dec 4', 'Dec 5', 'Dec 6', 'Dec 7'];
const RECEIVED = [42, 51, 38, 47, 55, 21, 18, 49, 61, 44, 52, 39, 24, 31];
const SENT = [6, 9, 4, 11, 7, 1, 0, 8, 12, 5, 9, 6, 2, 3];
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const MEETINGS: StackedBarSeries[] = [
  { label: '1:1', values: [1, 0.5, 1, 0.5, 0] },
  { label: 'Team', values: [1.5, 1, 2, 1, 0.5] },
  { label: 'External', values: [0, 2, 0.5, 1.5, 0] },
  { label: 'Focus', values: [2, 1, 2, 0, 3] },
  { label: 'Other', values: [0.5, 0, 0.5, 1, 0.5] },
];

type Mode = 'data' | 'loading' | 'empty';

const mail = (days: number): StackedBarSeries[] => [
  { label: 'Received', values: RECEIVED.slice(-days) },
  { label: 'Sent', values: SENT.slice(-days) },
];
const hours = (v: number) => `${num(v)} h`;

export const stackedBarChart: ComponentDoc = {
  id: 'stacked-bar-chart',
  name: 'StackedBarChart',
  exports: ['StackedBarChart'],
  summary:
    'Bars stacked per bucket for up to five series in the chart colors, from zero: mail received and sent per day, meeting hours by kind. Each series is labelled directly above the plot with its total. Hover, tap or Left/Right keys select a bucket and show every value and the total under the chart; touch screens print each total above its bar when bars are at least 26px wide. A hidden table carries the data for screen readers.',
  importLine: "import { StackedBarChart } from '@nish/ui';",
  controls: [
    { key: 'days', label: 'Days', type: 'select', options: ['7', '14'] },
    { key: 'mode', label: 'State', type: 'select', options: ['data', 'loading', 'empty'] },
    { key: 'height', label: 'Height', type: 'number', min: 100, max: 300 },
    { key: 'showValues', label: 'Values', type: 'select', options: ['auto', 'always'] },
    { key: 'xTicks', label: 'Labels', type: 'select', options: ['ends', 'all'] },
  ],
  initial: { days: '14', mode: 'data', height: 160, showValues: 'auto', xTicks: 'ends' },
  render: (a) => {
    const mode = a.mode as Mode;
    const days = Number(a.days);
    return (
      <div className="w-full min-w-0">
        <StackedBarChart
          label={`Mail volume, last ${days} days`}
          buckets={mode === 'empty' ? [] : DAYS14.slice(-days)}
          series={mail(days)}
          loading={mode === 'loading'}
          empty="No mail in this range."
          height={Number(a.height)}
          showValues={a.showValues as 'auto'}
          xTicks={a.xTicks as 'ends'}
        />
      </div>
    );
  },
  code: (a) =>
    jsx('StackedBarChart', {
      label: `Mail volume, last ${a.days} days`,
      buckets: '{days}',
      series: "{[{ label: 'Received', values: received }, { label: 'Sent', values: sent }]}",
      loading: a.mode === 'loading' ? true : undefined,
      height: Number(a.height) === 160 ? undefined : Number(a.height),
      showValues: a.showValues === 'auto' ? undefined : a.showValues,
      xTicks: a.xTicks === 'ends' ? undefined : a.xTicks,
    }),
  stories: [
    {
      id: 'five',
      name: 'Five series, all labels',
      note: 'Five is the most it takes; a sixth throws. Fold small kinds into "Other" first.',
      render: () => (
        <div className="w-full min-w-0">
          <StackedBarChart label="Meeting hours this week" buckets={WEEK} series={MEETINGS} xTicks="all" valueFormat={hours} />
        </div>
      ),
    },
    {
      id: 'week',
      name: 'A week, totals always shown',
      render: () => (
        <div className="w-full min-w-0">
          <StackedBarChart label="Mail volume, last 7 days" buckets={DAYS14.slice(-7)} series={mail(7)} showValues="always" height={180} />
        </div>
      ),
    },
    {
      id: 'zero',
      name: 'Days with nothing',
      note: 'A bucket whose total is zero keeps a 2px stub so the day is not lost. Negative and missing values count as zero.',
      render: () => (
        <div className="w-full min-w-0">
          <StackedBarChart
            label="Mail volume"
            buckets={['Sat', 'Sun', 'Mon']}
            series={[
              { label: 'Received', values: [0, 0, 14] },
              { label: 'Sent', values: [0, 0, 3] },
            ]}
            xTicks="all"
          />
        </div>
      ),
    },
    {
      id: 'rtl',
      name: 'Right to left',
      note: 'Under dir="rtl" the first bar is at the right and the arrow keys follow.',
      render: () => (
        <NishProvider dir="rtl" locale="de-DE">
          <div className="w-full min-w-0">
            <StackedBarChart label="Mail volume" buckets={WEEK} series={[{ label: 'Empfangen', values: [12, 18, 9, 22, 15] }, { label: 'Gesendet', values: [3, 2, 4, 6, 1] }]} xTicks="all" />
          </div>
        </NishProvider>
      ),
    },
  ],
  usage: `import { StackedBarChart } from '@nish/ui';

<StackedBarChart
  label="Mail volume, last 14 days"
  buckets={days.map((d) => d.label)}
  series={[
    { label: 'Received', values: days.map((d) => d.received) },
    { label: 'Sent', values: days.map((d) => d.sent) },
  ]}
/>`,
  guidelines: [
    'At most five series (STACKED_BAR_MAX_SERIES); a sixth throws. Order them so the largest or most important sits at the bottom, where it is easiest to compare.',
    'Keep to roughly 7 to 14 buckets on a phone. With more, aggregate or use LineChart.',
    'Every series needs a short label: it is the direct label above the plot, the readout and the table header.',
    'Pass valueFormat so the totals, the readout and the table all show the same units.',
    'loading shows a skeleton of the same height; with no buckets or no series the empty text shows (the noData string unless you pass empty).',
    "Always pass label, the chart's accessible name. The Total string is chartTotal.",
  ],
  api: { functions: [], interfaces: ['StackedBarSeries'] },
};

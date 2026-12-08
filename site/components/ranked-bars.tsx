import { useState } from 'react';
import { RankedBars, type RankedBarsItem } from '../../src';
import { NishProvider } from '../../src/components/provider';
import { num } from '../../src/format';
import { jsx } from '../lib/jsx';
import type { ComponentDoc } from './types';

// --- RankedBars -----------------------------------------------------------------------------

const PEOPLE: RankedBarsItem[] = [
  { id: 'robin', label: 'Robin Park', value: 14.5, detail: '18 meetings' },
  { id: 'sam', label: 'Sam Rivera', value: 9, detail: '11 meetings' },
  { id: 'alex', label: 'Alex Chen, Product Design and Research', value: 9, detail: '7 meetings' },
  { id: 'jo', label: 'Jo Okafor', value: 6.5, detail: '9 meetings' },
  { id: 'lee', label: 'Lee Martin', value: 4, detail: '4 meetings' },
  { id: 'kai', label: 'Kai Novak', value: 2.5, detail: '3 meetings' },
  { id: 'max', label: 'Max Weber', value: 0, detail: 'Declined every meeting' },
];
const hrs = (v: number) => `${num(v)} h`;

function Selectable() {
  const [picked, setPicked] = useState('Pick a row.');
  return (
    <div className="flex w-full min-w-0 flex-col gap-2">
      <RankedBars label="Who you meet with most" items={PEOPLE} max={5} valueFormat={hrs} onSelect={(id) => setPicked(`Opened ${id}`)} />
      <p className="text-sm text-th-hi2" aria-live="polite">
        {picked}
      </p>
    </div>
  );
}

export const rankedBars: ComponentDoc = {
  id: 'ranked-bars',
  name: 'RankedBars',
  exports: ['RankedBars'],
  summary:
    'A ranked list of horizontal bars from zero: who you meet with most, top senders, busiest repos. The label sits above its bar (truncated, with the full text in its title), the value at the end and an optional detail line under it. Sorted largest first unless the items are already sorted. Rows become 44px buttons with onSelect. The form to use instead of a pie.',
  importLine: "import { RankedBars } from '@nish/ui';",
  controls: [
    { key: 'max', label: 'Rows', type: 'number', min: 1, max: 10 },
    { key: 'tone', label: 'Tone', type: 'select', options: ['chart-1', 'chart-2', 'chart-3', 'accent'] },
    { key: 'sorted', label: 'Already sorted', type: 'boolean' },
    { key: 'state', label: 'State', type: 'select', options: ['data', 'loading', 'empty'] },
  ],
  initial: { max: 10, tone: 'chart-1', sorted: false, state: 'data' },
  render: (a) => (
    <div className="w-full min-w-0">
      <RankedBars
        label="Who you meet with most, last 90 days"
        items={a.state === 'empty' ? [] : PEOPLE}
        max={Number(a.max)}
        tone={a.tone as 'chart-1'}
        sorted={a.sorted as boolean}
        valueFormat={hrs}
        loading={a.state === 'loading'}
        empty="No meetings in this range."
      />
    </div>
  ),
  code: (a) =>
    jsx('RankedBars', {
      label: 'Who you meet with most, last 90 days',
      items: '{people}',
      max: Number(a.max) === 10 ? undefined : Number(a.max),
      tone: a.tone === 'chart-1' ? undefined : a.tone,
      sorted: a.sorted ? true : undefined,
      valueFormat: '{(v) => `${v} h`}',
      loading: a.state === 'loading' ? true : undefined,
    }),
  stories: [
    { id: 'select', name: 'Selectable rows', note: 'With onSelect each row is a 44px button that passes its id.', render: () => <Selectable /> },
    {
      id: 'rtl',
      name: 'Right to left',
      note: 'Bars grow from the start edge, so they mirror.',
      render: () => (
        <NishProvider dir="rtl" locale="ar-EG">
          <div className="w-full min-w-0" dir="rtl">
            <RankedBars label="People" items={PEOPLE.slice(0, 4)} tone="chart-3" />
          </div>
        </NishProvider>
      ),
    },
  ],
  usage: `import { RankedBars } from '@nish/ui';

<RankedBars
  label="Who you meet with most, last 90 days"
  items={people.map((p) => ({ id: p.id, label: p.name, value: p.hours, detail: \`\${p.meetings} meetings\` }))}
  valueFormat={(v) => \`\${v} h\`}
  onSelect={openPerson}
/>`,
  guidelines: [
    'Use it instead of a pie or donut: lengths from a shared zero are easy to compare.',
    'Ties keep their input order; negative and non-finite values draw as zero.',
    'Keep labels short; long ones truncate and keep the full text in a title.',
    'Ten rows at most by default (max). Fold the rest into an "Other" row if the total matters.',
  ],
  api: { functions: [], interfaces: ['RankedBarsItem'] },
};

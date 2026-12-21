import { AgendaList, CalendarMark, WeekCalendar, type CalendarItem, type CalendarMarkIcon, type CalendarMarkTone } from '../../src';
import { addDays } from '../../src/components/calendar-classes';
import { zonedTime } from '../../src/components/calendar-items';
import { jsx } from '../lib/jsx';
import { DEMO_TZ, demoWeekStart } from './calendar-demo';
import { Row } from './shared';
import type { ComponentDoc } from './types';

// --- CalendarMark ----------------------------------------------------------------------------

const ICONS: CalendarMarkIcon[] = ['alert', 'timer', 'clock', 'car', 'info'];
const TONES: CalendarMarkTone[] = ['warn', 'loss', 'info', 'accent', 'neutral'];

/** An invented afternoon: a drive before a meeting that overlaps another one and leaves little time after. */
function afternoon(): CalendarItem[] {
  const day = addDays(demoWeekStart(), 2);
  const at = (t: string) => zonedTime(day, t, DEMO_TZ);
  return [
    { id: 'drive', title: 'Drive', start: at('13:30'), end: at('14:00'), tone: 'chart-8', hatched: true, meta: 'Leave by 1:30' },
    {
      id: 'visit',
      title: 'Site visit',
      start: at('14:00'),
      end: at('15:00'),
      meta: '500 Main St',
      marks: [{ label: 'Overlaps' }, { label: 'Tight', icon: 'timer' }],
    },
    { id: 'call', title: 'Vendor call', start: at('14:30'), end: at('15:00'), tone: 'chart-3', marks: [{ label: 'Overlaps' }] },
    { id: 'pickup', title: 'School pickup', start: at('15:15'), end: at('15:45'), tone: 'chart-5', marks: [{ label: 'Tight', icon: 'timer' }] },
  ];
}

export const calendarMark: ComponentDoc = {
  id: 'calendar-mark',
  name: 'CalendarMark',
  exports: ['CalendarMark'],
  summary:
    'A small chip with an icon and a word for a flag on a calendar item ("Overlaps", "Tight"), in a Badge tone. WeekCalendar, AgendaList and MonthCalendar draw an item\'s marks with it: icon and word in the agenda, the icon alone in the grid and month cells, where the word goes to screen readers and the hover title. An item with hatched: true draws diagonal stripes in its tone, for time that is planned but is not an event, such as a drive.',
  importLine: "import { CalendarMark, type CalendarItem } from '@nish/ui';",
  controls: [
    { key: 'label', label: 'Label', type: 'text' },
    { key: 'icon', label: 'Icon', type: 'select', options: ICONS },
    { key: 'tone', label: 'Tone', type: 'select', options: TONES },
    { key: 'compact', label: 'Compact', type: 'boolean' },
  ],
  initial: { label: 'Overlaps', icon: 'alert', tone: 'warn', compact: false },
  render: (a) => <CalendarMark mark={{ label: String(a.label), icon: a.icon as CalendarMarkIcon, tone: a.tone as CalendarMarkTone }} compact={!!a.compact} />,
  code: (a) =>
    jsx('CalendarMark', {
      mark: `{{ label: '${String(a.label).replace(/'/g, "\\'")}'${a.icon === 'alert' ? '' : `, icon: '${a.icon}'`}${a.tone === 'warn' ? '' : `, tone: '${a.tone}'`} }}`,
      compact: a.compact ? true : undefined,
    }),
  stories: [
    {
      id: 'set',
      name: 'Icons and tones',
      note: 'Full chips and compact ones. Hover a compact chip for its word.',
      render: () => (
        <div className="flex flex-col gap-3">
          <Row>
            <CalendarMark mark={{ label: 'Overlaps' }} />
            <CalendarMark mark={{ label: 'Tight', icon: 'timer' }} />
            <CalendarMark mark={{ label: 'Starts soon', icon: 'clock', tone: 'info' }} />
            <CalendarMark mark={{ label: 'Drive', icon: 'car', tone: 'neutral' }} />
            <CalendarMark mark={{ label: 'Clash', tone: 'loss' }} />
          </Row>
          <Row>
            <CalendarMark mark={{ label: 'Overlaps' }} compact />
            <CalendarMark mark={{ label: 'Tight', icon: 'timer' }} compact />
            <CalendarMark mark={{ label: 'Starts soon', icon: 'clock', tone: 'info' }} compact />
            <CalendarMark mark={{ label: 'Drive', icon: 'car', tone: 'neutral' }} compact />
          </Row>
        </div>
      ),
    },
    {
      id: 'agenda',
      name: 'In an agenda',
      note: 'The marks lead the meta line as chips; the drive is hatched.',
      wide: true,
      render: () => {
        const day = addDays(demoWeekStart(), 2);
        return (
          <div className="w-full min-w-0">
            <AgendaList label="Wednesday" items={afternoon()} from={day} to={day} timeZone={DEMO_TZ} onItemClick={() => {}} />
          </div>
        );
      },
    },
    {
      id: 'grid',
      name: 'In a day grid',
      note: 'Icons lead the title, so they survive a cut-short block; the hatched drive sits before the visit.',
      wide: true,
      render: () => (
        <div className="w-full min-w-0">
          <WeekCalendar label="Wednesday" items={afternoon()} start={addDays(demoWeekStart(), 2)} days={1} timeZone={DEMO_TZ} mode="grid" scrollToHour={13} onItemClick={() => {}} />
        </div>
      ),
    },
  ],
  usage: `import { CalendarMark, WeekCalendar, type CalendarItem } from '@nish/ui';

const items: CalendarItem[] = [
  { id: 'drive', title: 'Drive', start, end: visitStart, tone: 'chart-8', hatched: true },
  { id: 'visit', title: 'Site visit', start: visitStart, end, marks: [{ label: 'Overlaps' }, { label: 'Tight', icon: 'timer' }] },
];

<WeekCalendar label="Today" items={items} start={today} days={1} timeZone={tz} />

// The same chip beside the event, on its own page:
<CalendarMark mark={{ label: 'Overlaps' }} />`,
  guidelines: [
    'A mark is one or two words. The views draw at most three per item; the words are always read to screen readers.',
    'Color is never the only signal: every mark has an icon and a word, and a hatched block has stripes, not just a tint.',
    'Use hatched for time that is not an event (a drive, a buffer); tentative still means a dashed outline.',
    'Use CalendarMark on an event page or card too, so a mark looks the same everywhere.',
  ],
  html: {
    height: 90,
    code: `<span class="nish-badge nish-badge--warn">
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/></svg>
  Overlaps
</span>
<span class="nish-badge nish-badge--warn">
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="10" x2="14" y1="2" y2="2"/><line x1="12" x2="15" y1="14" y2="11"/><circle cx="12" cy="14" r="8"/></svg>
  Tight
</span>`,
  },
  api: { functions: ['calendarHatch'], interfaces: ['CalendarItemMark'] },
};

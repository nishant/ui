import { useState } from 'react';
import { WeekCalendar } from '../../src';
import { NishProvider } from '../../src/components/provider';
import { jsx } from '../lib/jsx';
import { addDays } from '../../src/components/calendar-classes';
import { DEMO_TZ, demoWeek, demoWeekStart } from './calendar-demo';
import type { ComponentDoc } from './types';

// --- WeekCalendar ---------------------------------------------------------------------------

type Mode = 'data' | 'loading' | 'empty';

function Clicks() {
  const [last, setLast] = useState('Click an item or an empty slot.');
  return (
    <div className="flex w-full min-w-0 flex-col gap-2">
      <WeekCalendar
        label="This week"
        items={demoWeek()}
        start={demoWeekStart()}
        days={3}
        timeZone={DEMO_TZ}
        mode="grid"
        onItemClick={(id) => setLast(`Opened ${id}`)}
        onSlotClick={(date, time) => setLast(`New item on ${date} at ${time}`)}
      />
      <p className="text-sm text-th-hi2" aria-live="polite">
        {last}
      </p>
    </div>
  );
}

export const weekCalendar: ComponentDoc = {
  id: 'week-calendar',
  name: 'WeekCalendar',
  exports: ['WeekCalendar'],
  summary:
    'One to seven days as an hour grid: a sticky day header, an all-day row, timed items placed by wall-clock time in a given IANA time zone, overlapping items side by side in up to three columns, and a now line on today. An hour is 48px with a mouse and 88px on touch, so a 30-minute item is a 44px target. Below 768px it shows the same days as an AgendaList.',
  importLine: "import { WeekCalendar, type CalendarItem } from '@nish/ui';",
  controls: [
    { key: 'days', label: 'Days', type: 'select', options: ['7', '5', '3', '1'] },
    { key: 'mode', label: 'Mode', type: 'select', options: ['auto', 'grid', 'agenda'] },
    { key: 'hourCycle', label: 'Clock', type: 'select', options: ['locale', '12', '24'] },
    { key: 'slotMinutes', label: 'Slot', type: 'select', options: ['15', '30', '60'] },
    { key: 'state', label: 'State', type: 'select', options: ['data', 'loading', 'empty'] },
  ],
  initial: { days: '7', mode: 'auto', hourCycle: 'locale', slotMinutes: '30', state: 'data' },
  render: (a) => {
    const state = a.state as Mode;
    return (
      <div className="w-full min-w-0">
        <WeekCalendar
          label="This week"
          items={state === 'empty' ? [] : demoWeek()}
          start={demoWeekStart()}
          days={Number(a.days) as 7}
          timeZone={DEMO_TZ}
          hourCycle={a.hourCycle === 'locale' ? undefined : (Number(a.hourCycle) as 12)}
          slotMinutes={Number(a.slotMinutes) as 30}
          mode={a.mode as 'auto'}
          loading={state === 'loading'}
          empty="Nothing on your calendar this week."
        />
      </div>
    );
  },
  code: (a) =>
    jsx('WeekCalendar', {
      label: 'This week',
      items: '{items}',
      start: '2026-12-07',
      days: a.days === '7' ? undefined : Number(a.days),
      timeZone: 'America/Chicago',
      hourCycle: a.hourCycle === 'locale' ? undefined : Number(a.hourCycle),
      slotMinutes: a.slotMinutes === '30' ? undefined : Number(a.slotMinutes),
      mode: a.mode === 'auto' ? undefined : a.mode,
      loading: a.state === 'loading' ? true : undefined,
      onItemClick: '{(id) => open(id)}',
      onSlotClick: '{(date, time) => newItem(date, time)}',
    }),
  stories: [
    {
      id: 'clicks',
      name: 'Item and slot clicks',
      note: 'onItemClick gets the id; onSlotClick gets the day and the wall-clock time rounded down to slotMinutes. Arrow keys move between items in time order.',
      wide: true,
      render: () => <Clicks />,
    },
    {
      id: 'day',
      name: 'One day, crowded',
      note: 'Four overlapping items: two columns of items and a "+2 more" list in the third. Items shorter than 30 minutes draw at the 30-minute height.',
      render: () => (
        <div className="w-full min-w-0">
          <WeekCalendar label="One day" items={demoWeek()} start={addDays(demoWeekStart(), 2)} days={1} timeZone={DEMO_TZ} mode="grid" scrollToHour={12} />
        </div>
      ),
    },
    {
      id: 'rtl',
      name: 'Right to left, 24-hour clock',
      note: 'Columns, the hour gutter and the arrow keys follow the direction.',
      render: () => (
        <NishProvider dir="rtl" locale="ar-EG">
          <div className="w-full min-w-0" dir="rtl">
            <WeekCalendar label="الأسبوع" items={demoWeek()} start={demoWeekStart()} days={3} timeZone={DEMO_TZ} hourCycle={24} mode="grid" />
          </div>
        </NishProvider>
      ),
    },
  ],
  usage: `import { WeekCalendar, zonedTime, type CalendarItem } from '@nish/ui';

const tz = 'America/Chicago';
const items: CalendarItem[] = [
  { id: 'a', title: 'Design review', start: zonedTime('2026-12-08', '10:00', tz), end: zonedTime('2026-12-08', '11:00', tz), meta: 'Room 4' },
  { id: 'b', title: 'Trip', allDay: true, startDate: '2026-12-11', endDate: '2026-12-14', start: zonedTime('2026-12-11', '00:00', tz), end: zonedTime('2026-12-14', '00:00', tz) },
];

<WeekCalendar label="This week" items={items} start="2026-12-07" timeZone={tz} onItemClick={open} onSlotClick={newItem} />`,
  guidelines: [
    'Times are epoch milliseconds drawn in timeZone with Intl; all-day items use startDate and an exclusive endDate. zonedTime turns a wall-clock day and time into an instant.',
    'Days use wall-clock hours: a DST day still shows 24 rows, and items in the repeated hour show side by side.',
    'Timed items of 24 hours or more sit in the all-day row with the all-day items; an item crossing midnight is split over both days.',
    'Color is never the only signal: tentative items have a dashed outline, declined ones are struck through and faded, and both say so to screen readers.',
    'mode="auto" switches to an AgendaList below 768px. Pass mode="grid" with days={1} for a phone day view.',
    'The grid scrolls inside itself (at most 70% of the viewport) and opens at scrollToHour.',
  ],
  api: { functions: ['zonedTime', 'zonedDate', 'calendarItemDays'], interfaces: ['CalendarItem'] },
};

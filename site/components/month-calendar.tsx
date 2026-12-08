import { useState } from 'react';
import { AgendaList, MonthCalendar } from '../../src';
import { monthOf } from '../../src/components/calendar-classes';
import { NishProvider } from '../../src/components/provider';
import { jsx } from '../lib/jsx';
import { DEMO_TZ, demoMonth, demoToday } from './calendar-demo';
import type { ComponentDoc } from './types';

// --- MonthCalendar --------------------------------------------------------------------------

function MonthWithDay({ maxPerDay, weekStartsOn, loading }: { maxPerDay: number; weekStartsOn?: 0 | 1; loading?: boolean }) {
  const [month, setMonth] = useState(monthOf(demoToday()));
  const [day, setDay] = useState(demoToday());
  const items = demoMonth();
  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <MonthCalendar
        label="Month"
        month={month}
        items={items}
        timeZone={DEMO_TZ}
        weekStartsOn={weekStartsOn}
        selected={day}
        onSelectDate={setDay}
        onMonthChange={setMonth}
        onItemClick={() => {}}
        maxPerDay={maxPerDay}
        loading={loading}
      />
      <AgendaList label="Picked day" items={items} from={day} to={day} timeZone={DEMO_TZ} showEmptyDays />
    </div>
  );
}

export const monthCalendar: ComponentDoc = {
  id: 'month-calendar',
  name: 'MonthCalendar',
  exports: ['MonthCalendar'],
  summary:
    'A 6-week month with calendar items on each day. At 768px and up a day shows up to maxPerDay chips, then "+n more", which selects the day; below 768px it shows up to three dots and a count, and the whole 44px day selects it. Previous, Today and Next are 44px buttons; arrow keys move between days and Page Up and Page Down change month.',
  importLine: "import { MonthCalendar } from '@nish/ui';",
  controls: [
    { key: 'maxPerDay', label: 'Chips a day', type: 'number', min: 1, max: 6 },
    { key: 'weekStartsOn', label: 'Week starts', type: 'select', options: ['locale', '0', '1'] },
    { key: 'loading', label: 'Loading', type: 'boolean' },
  ],
  initial: { maxPerDay: 3, weekStartsOn: 'locale', loading: false },
  render: (a) => (
    <MonthWithDay
      maxPerDay={Number(a.maxPerDay)}
      weekStartsOn={a.weekStartsOn === 'locale' ? undefined : (Number(a.weekStartsOn) as 0)}
      loading={a.loading as boolean}
    />
  ),
  code: (a) =>
    jsx('MonthCalendar', {
      label: 'Month',
      month: '{month}',
      items: '{items}',
      timeZone: 'America/Chicago',
      weekStartsOn: a.weekStartsOn === 'locale' ? undefined : Number(a.weekStartsOn),
      selected: '{day}',
      onSelectDate: '{setDay}',
      onMonthChange: '{setMonth}',
      onItemClick: '{(id) => open(id)}',
      maxPerDay: Number(a.maxPerDay) === 3 ? undefined : Number(a.maxPerDay),
      loading: a.loading ? true : undefined,
    }),
  stories: [
    {
      id: 'rtl',
      name: 'Right to left, Monday first',
      render: () => (
        <NishProvider dir="rtl" locale="ar-EG">
          <div className="w-full min-w-0" dir="rtl">
            <MonthCalendar label="شهر" month={monthOf(demoToday())} items={demoMonth()} timeZone={DEMO_TZ} weekStartsOn={1} />
          </div>
        </NishProvider>
      ),
      wide: true,
    },
  ],
  usage: `import { AgendaList, MonthCalendar } from '@nish/ui';

const [month, setMonth] = useState('2026-12');
const [day, setDay] = useState('2026-12-08');

<MonthCalendar label="December" month={month} items={items} timeZone={tz} selected={day} onSelectDate={setDay} onMonthChange={setMonth} onItemClick={open} />
<AgendaList label="Picked day" items={items} from={day} to={day} timeZone={tz} />`,
  guidelines: [
    'Controlled: the app keeps month and selected and moves them in onMonthChange and onSelectDate.',
    'Pair it with an AgendaList of the picked day: below 768px the month shows only dots and counts.',
    'On a touch screen 768px and wider the whole day is one button and the chips only show, so every target stays 44px.',
    'An all-day item shows on every day it covers, across month boundaries.',
  ],
};

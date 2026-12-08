import { AgendaList } from '../../src';
import { addDays } from '../../src/components/calendar-classes';
import { NishProvider } from '../../src/components/provider';
import { jsx } from '../lib/jsx';
import { DEMO_TZ, demoToday, demoWeek, demoWeekStart } from './calendar-demo';
import type { ComponentDoc } from './types';

// --- AgendaList -----------------------------------------------------------------------------

type Mode = 'data' | 'loading' | 'empty';

export const agendaList: ComponentDoc = {
  id: 'agenda-list',
  name: 'AgendaList',
  exports: ['AgendaList'],
  summary:
    'Calendar items as a list of days: sticky headers (Today, Tomorrow, then the weekday and date), 44px rows with the time range or All day, a tone bar, the title and a meta line, and a now marker between rows on today. A multi-day item shows on every day it covers with "Day 2 of 3". The phone view of WeekCalendar.',
  importLine: "import { AgendaList } from '@nish/ui';",
  controls: [
    { key: 'showEmptyDays', label: 'Empty days', type: 'boolean' },
    { key: 'clickable', label: 'Clickable rows', type: 'boolean' },
    { key: 'hourCycle', label: 'Clock', type: 'select', options: ['locale', '12', '24'] },
    { key: 'state', label: 'State', type: 'select', options: ['data', 'loading', 'empty'] },
  ],
  initial: { showEmptyDays: false, clickable: true, hourCycle: 'locale', state: 'data' },
  render: (a) => {
    const state = a.state as Mode;
    return (
      <div className="max-h-[32rem] w-full min-w-0 overflow-y-auto">
        <AgendaList
          label="Next two weeks"
          items={state === 'empty' ? [] : demoWeek()}
          from={demoWeekStart()}
          to={addDays(demoWeekStart(), 13)}
          timeZone={DEMO_TZ}
          hourCycle={a.hourCycle === 'locale' ? undefined : (Number(a.hourCycle) as 12)}
          showEmptyDays={a.showEmptyDays as boolean}
          onItemClick={a.clickable ? () => {} : undefined}
          loading={state === 'loading'}
          empty="Nothing on your calendar in these two weeks."
        />
      </div>
    );
  },
  code: (a) =>
    jsx('AgendaList', {
      label: 'Next two weeks',
      items: '{items}',
      from: '2026-12-07',
      to: '2026-12-20',
      timeZone: 'America/Chicago',
      hourCycle: a.hourCycle === 'locale' ? undefined : Number(a.hourCycle),
      showEmptyDays: a.showEmptyDays ? true : undefined,
      onItemClick: a.clickable ? '{(id) => open(id)}' : undefined,
      loading: a.state === 'loading' ? true : undefined,
      empty: 'Nothing on your calendar in these two weeks.',
    }),
  stories: [
    {
      id: 'today',
      name: 'Just today',
      note: 'Today always shows, with "Nothing" (or emptyDay) when it is free.',
      render: () => (
        <div className="w-full min-w-0">
          <AgendaList label="Today" items={demoWeek()} from={demoToday()} to={demoToday()} timeZone={DEMO_TZ} onItemClick={() => {}} />
        </div>
      ),
    },
    {
      id: 'rtl',
      name: 'Right to left',
      render: () => (
        <NishProvider dir="rtl" locale="ar-EG">
          <div className="max-h-80 w-full min-w-0 overflow-y-auto" dir="rtl">
            <AgendaList label="جدول" items={demoWeek()} from={demoWeekStart()} to={addDays(demoWeekStart(), 6)} timeZone={DEMO_TZ} />
          </div>
        </NishProvider>
      ),
    },
  ],
  usage: `import { AgendaList } from '@nish/ui';

<div className="max-h-[70vh] overflow-y-auto">
  <AgendaList label="Next two weeks" items={items} from="2026-12-07" to="2026-12-20" timeZone="America/Chicago" onItemClick={open} />
</div>`,
  guidelines: [
    'The day headers stick to the nearest scrolling ancestor, so put the list in a scrolling box or let the page scroll.',
    'from and to are both included. Days with nothing are skipped unless showEmptyDays; today always shows.',
    'With no item in the range the empty text shows instead (the calendarNothing string unless you pass empty).',
    'Rows are buttons only with onItemClick; each is at least 44px tall.',
    'Times, Today and Tomorrow follow timeZone; pass now in tests and screenshots so they do not move.',
  ],
};

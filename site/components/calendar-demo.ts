// Invented sample items for the calendar docs pages, placed around today in the browser's time zone so the
// pages always show a live week.
import { addDays, isoToday, startOfWeek } from '../../src/components/calendar-classes';
import { zonedTime, type CalendarItem } from '../../src';

export const DEMO_TZ: string = /* @__PURE__ */ (() => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
})();

export const demoToday = (): string => isoToday();
export const demoWeekStart = (): string => startOfWeek(isoToday(), 1);

const at = (date: string, time: string) => zonedTime(date, time, DEMO_TZ);

function timed(id: string, day: number, from: string, to: string, title: string, extra: Partial<CalendarItem> = {}): CalendarItem {
  const date = addDays(demoWeekStart(), day);
  const end = to < from ? addDays(date, 1) : date;
  return { id, title, start: at(date, from), end: at(end, to), ...extra };
}

function allDay(id: string, day: number, days: number, title: string, extra: Partial<CalendarItem> = {}): CalendarItem {
  const startDate = addDays(demoWeekStart(), day);
  const endDate = addDays(startDate, days);
  return { id, title, allDay: true, startDate, endDate, start: at(startDate, '00:00'), end: at(endDate, '00:00'), ...extra };
}

/** A busy, invented week: a daily standup, overlapping meetings with marks, a hatched drive, a trip, a declined and a tentative item. */
export function demoWeek(): CalendarItem[] {
  const items: CalendarItem[] = [];
  for (let d = 0; d < 5; d++) items.push(timed(`standup-${d}`, d, '09:15', '09:30', 'Standup', { tone: 'chart-2', meta: 'Team' }));
  items.push(
    timed('drive', 0, '09:35', '10:00', 'Drive', { tone: 'chart-8', hatched: true }),
    timed('review', 0, '10:00', '11:00', 'Design review', { meta: 'Room 4', marks: [{ label: 'Overlaps' }] }),
    timed('one', 0, '10:30', '11:00', '1:1 with Robin', { tone: 'chart-3', marks: [{ label: 'Overlaps' }, { label: 'Tight', icon: 'timer' }] }),
    timed('lunch', 1, '12:30', '13:30', 'Lunch with Sam', { tone: 'chart-4', status: 'tentative', meta: 'Cafe on 3rd' }),
    timed('plan', 1, '14:00', '15:30', 'Quarterly planning with a very long title that has to truncate', { meta: 'Board room' }),
    timed('dentist', 2, '08:00', '08:45', 'Dentist', { tone: 'chart-5' }),
    timed('sync-a', 2, '13:00', '14:00', 'Vendor sync', { tone: 'chart-3' }),
    timed('sync-b', 2, '13:00', '13:30', 'Hiring loop', { tone: 'chart-6' }),
    timed('sync-c', 2, '13:15', '14:15', 'Budget', { tone: 'chart-7' }),
    timed('sync-d', 2, '13:15', '14:00', 'Office hours', { tone: 'chart-8' }),
    timed('gym', 3, '18:00', '19:00', 'Gym', { tone: 'chart-5', status: 'declined' }),
    timed('deploy', 3, '22:00', '01:00', 'Late deploy window', { tone: 'chart-6' }),
    timed('demo', 4, '15:00', '16:00', 'Demo day', { meta: 'Online' }),
    allDay('trip', 4, 3, 'Trip to the coast', { tone: 'chart-4' }),
    allDay('holiday', 0, 1, 'Team offsite', { tone: 'chart-7' }),
  );
  return items;
}

/** The week plus a few items in the weeks around it, for the month view. */
export function demoMonth(): CalendarItem[] {
  return [
    ...demoWeek(),
    timed('m1', -6, '10:00', '11:00', 'Book club', { tone: 'chart-3' }),
    timed('m2', -3, '19:00', '21:00', 'Dinner', { tone: 'chart-4' }),
    timed('m3', 9, '09:00', '10:00', 'Planning', { tone: 'chart-2' }),
    timed('m4', 10, '16:00', '17:00', 'Retro', { tone: 'chart-2' }),
    allDay('m5', 12, 2, 'Conference', { tone: 'chart-6' }),
  ];
}

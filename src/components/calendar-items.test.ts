import { describe, expect, it } from 'vitest';
import {
  calendarDays,
  calendarItemDays,
  formatCalendarTime,
  isTimeZone,
  itemsOnDay,
  layoutDay,
  minuteText,
  zonedDate,
  zonedMinutes,
  zonedTime,
  type CalendarItem,
} from './calendar-items';

const NY = 'America/New_York';
const at = (date: string, time: string, tz = NY) => zonedTime(date, time, tz);
const item = (id: string, date: string, from: string, to: string, extra: Partial<CalendarItem> = {}): CalendarItem => ({
  id,
  title: id,
  start: at(date, from),
  end: at(date, to),
  ...extra,
});

describe('zoned time', () => {
  it('reads wall-clock days and minutes in a zone', () => {
    const t = Date.UTC(2026, 11, 8, 3, 30); // 22:30 the day before in New York
    expect(zonedDate(t, NY)).toBe('2026-12-07');
    expect(zonedMinutes(t, NY)).toBe(22 * 60 + 30);
    expect(zonedDate(t, 'UTC')).toBe('2026-12-08');
  });

  it('turns a wall-clock time into an instant and back', () => {
    const t = zonedTime('2026-12-08', '09:15', NY);
    expect(t).toBe(Date.UTC(2026, 11, 8, 14, 15));
    expect(zonedTime('2026-07-01', '09:15', NY)).toBe(Date.UTC(2026, 6, 1, 13, 15));
    expect(zonedTime('2026-12-08', '00:00', 'Asia/Kolkata')).toBe(Date.UTC(2026, 11, 7, 18, 30));
  });

  it('moves a time in the skipped hour forward and takes the first of a repeated one', () => {
    // 2026-03-08: 02:00 jumps to 03:00 in New York.
    const skipped = zonedTime('2026-03-08', '02:30', NY);
    expect(zonedMinutes(skipped, NY)).toBe(3 * 60 + 30);
    // 2026-11-01: 01:00-02:00 happens twice; the first is EDT (UTC-4).
    expect(zonedTime('2026-11-01', '01:30', NY)).toBe(Date.UTC(2026, 10, 1, 5, 30));
  });

  it('rejects bad input and knows real zones', () => {
    expect(zonedTime('2026-02-30', '09:00', NY)).toBeNaN();
    expect(zonedTime('2026-02-03', '25:00', NY)).toBeNaN();
    expect(isTimeZone(NY)).toBe(true);
    expect(isTimeZone('Mars/Olympus')).toBe(false);
    // An unknown zone reads as UTC instead of throwing.
    expect(zonedDate(Date.UTC(2026, 0, 1, 1), 'Mars/Olympus')).toBe('2026-01-01');
  });

  it('formats times with the requested clock', () => {
    const t = Date.UTC(2026, 11, 8, 20, 5);
    expect(formatCalendarTime(t, 'UTC', 'en-US', 24)).toBe('20:05');
    expect(formatCalendarTime(t, 'UTC', 'en-US', 12)).toMatch(/^8:05\sPM$/);
    expect(minuteText(9 * 60 + 5)).toBe('09:05');
  });
});

describe('days an item covers', () => {
  it('lists every day in a range and caps it', () => {
    expect(calendarDays('2026-12-30', '2027-01-02')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
    expect(calendarDays('2026-01-01', '2030-01-01')).toHaveLength(1000);
    expect(calendarDays('bad', '2026-01-01')).toEqual([]);
  });

  it('uses the exclusive end date of an all-day item, across a month boundary', () => {
    const trip: CalendarItem = { id: 't', title: 'Trip', start: 0, end: 0, allDay: true, startDate: '2026-11-29', endDate: '2026-12-02' };
    expect(calendarItemDays(trip, NY)).toEqual({ first: '2026-11-29', last: '2026-12-01' });
    const entries = itemsOnDay([trip], '2026-12-01', NY);
    expect(entries[0]).toMatchObject({ dayIndex: 3, dayCount: 3, allDayLike: true });
  });

  it('splits an item that crosses midnight over two days', () => {
    const late: CalendarItem = { id: 'l', title: 'Late', start: at('2026-12-08', '22:00'), end: at('2026-12-09', '02:00') };
    expect(calendarItemDays(late, NY)).toEqual({ first: '2026-12-08', last: '2026-12-09' });
    const [d1] = itemsOnDay([late], '2026-12-08', NY);
    const [d2] = itemsOnDay([late], '2026-12-09', NY);
    expect([d1!.startMin, d1!.endMin]).toEqual([22 * 60, 1440]);
    expect([d2!.startMin, d2!.endMin]).toEqual([0, 120]);
    expect(d2!.dayIndex).toBe(2);
  });

  it('ends an item at its end instant: one ending at midnight covers one day', () => {
    const it1 = item('a', '2026-12-08', '23:00', '23:30');
    const toMidnight: CalendarItem = { id: 'm', title: 'm', start: at('2026-12-08', '23:00'), end: at('2026-12-09', '00:00') };
    expect(calendarItemDays(it1, NY).last).toBe('2026-12-08');
    expect(calendarItemDays(toMidnight, NY)).toEqual({ first: '2026-12-08', last: '2026-12-08' });
    expect(itemsOnDay([toMidnight], '2026-12-08', NY)[0]!.endMin).toBe(1440);
  });

  it('keeps 24 wall-clock hours on DST days in both directions', () => {
    // Spring forward: 01:30 to 03:30 is one real hour; it draws from 01:30 to 03:30.
    const spring: CalendarItem = { id: 's', title: 's', start: at('2026-03-08', '01:30'), end: at('2026-03-08', '03:30') };
    expect(spring.end - spring.start).toBe(3_600_000);
    expect(itemsOnDay([spring], '2026-03-08', NY)[0]).toMatchObject({ startMin: 90, endMin: 210 });
    // Fall back: 01:30 EDT to 01:15 EST lasts 45 minutes but ends earlier on the wall clock.
    const fall: CalendarItem = { id: 'f', title: 'f', start: Date.UTC(2026, 10, 1, 5, 30), end: Date.UTC(2026, 10, 1, 6, 15) };
    expect(itemsOnDay([fall], '2026-11-01', NY)[0]).toMatchObject({ startMin: 90, endMin: 135 });
    // Both 01:30s: the repeated hour shows both items, side by side.
    const again: CalendarItem = { id: 'g', title: 'g', start: Date.UTC(2026, 10, 1, 6, 30), end: Date.UTC(2026, 10, 1, 7, 0) };
    const { placed } = layoutDay(itemsOnDay([fall, again], '2026-11-01', NY));
    expect(placed.map((p) => p.cols)).toEqual([2, 2]);
  });

  it('puts timed items of 24 hours or more in the all-day row', () => {
    const long: CalendarItem = { id: 'x', title: 'x', start: at('2026-12-08', '09:00'), end: at('2026-12-09', '09:00') };
    expect(itemsOnDay([long], '2026-12-08', NY)[0]!.allDayLike).toBe(true);
  });
});

describe('layoutDay', () => {
  it('places overlapping items side by side and lone ones full width', () => {
    const entries = itemsOnDay(
      [item('a', '2026-12-08', '09:00', '10:00'), item('b', '2026-12-08', '09:30', '10:30'), item('c', '2026-12-08', '11:00', '11:30')],
      '2026-12-08',
      NY,
    );
    const { placed, more } = layoutDay(entries);
    expect(more).toEqual([]);
    const by = Object.fromEntries(placed.map((p) => [p.entry.item.id, [p.col, p.cols]]));
    expect(by).toEqual({ a: [0, 2], b: [1, 2], c: [0, 1] });
  });

  it('draws a short item at the 30-minute height', () => {
    const { placed } = layoutDay(itemsOnDay([item('q', '2026-12-08', '09:00', '09:10')], '2026-12-08', NY));
    expect(placed[0]!.bottom - placed[0]!.top).toBe(30);
    const { placed: last } = layoutDay(itemsOnDay([item('z', '2026-12-08', '23:50', '23:55')], '2026-12-08', NY));
    expect([last[0]!.top, last[0]!.bottom]).toEqual([1410, 1440]);
  });

  it('folds a group of 6 overlapping items into two columns and a "+4 more" block', () => {
    const six = Array.from({ length: 6 }, (_, i) => item(`m${i}`, '2026-12-08', '10:00', '11:00'));
    const { placed, more } = layoutDay(itemsOnDay(six, '2026-12-08', NY));
    expect(placed).toHaveLength(2);
    expect(placed.every((p) => p.cols === 3)).toBe(true);
    expect(more).toHaveLength(1);
    expect(more[0]).toMatchObject({ col: 2, cols: 3, top: 600, bottom: 660 });
    expect(more[0]!.entries).toHaveLength(4);
  });

  it('keeps three overlapping items as three columns', () => {
    const three = Array.from({ length: 3 }, (_, i) => item(`t${i}`, '2026-12-08', '10:00', '11:00'));
    const { placed, more } = layoutDay(itemsOnDay(three, '2026-12-08', NY));
    expect(placed.map((p) => p.col)).toEqual([0, 1, 2]);
    expect(more).toEqual([]);
  });
});

// Pure helpers for WeekCalendar, AgendaList and MonthCalendar: the shared CalendarItem type, wall-clock
// times in an IANA time zone through Intl, the days an item covers and the overlap layout of one day.
// No React.

import { addDays, parseIso } from './calendar-classes';
import type { ChartTone } from './charts';

/** How an item is drawn besides its color: 'tentative' has a dashed outline, 'declined' is struck through and faded. */
export type CalendarItemStatus = 'confirmed' | 'tentative' | 'declined';

/** One item on a calendar view. */
export interface CalendarItem {
  /** Passed back to `onItemClick`. Unique within the list. */
  id: string;
  /** Shown as text, never HTML. */
  title: string;
  /** Start in epoch ms. For an all-day item, the start of `startDate` in the view's time zone. */
  start: number;
  /** End in epoch ms (exclusive). For an all-day item, the start of `endDate` in the view's time zone. */
  end: number;
  /** All-day items are placed by `startDate` and `endDate`, not by `start` and `end`. */
  allDay?: boolean;
  /** First day of an all-day item (YYYY-MM-DD). */
  startDate?: string;
  /** The day after the last day of an all-day item (YYYY-MM-DD, exclusive). */
  endDate?: string;
  /** Default 'chart-1'. Color is never the only signal: tentative and declined also change the shape. */
  tone?: ChartTone;
  /** 'tentative' draws a dashed outline; 'declined' a struck-through, faded item. Default 'confirmed'. */
  status?: CalendarItemStatus;
  /** One plain-text line under the title (a place, a calendar name). Never HTML. */
  meta?: string;
  /** Chips with an icon that lead the item: icon and word in the agenda, icon only in the grid and month views (the word
   *  still goes to screen readers). At most 3 are drawn. */
  marks?: CalendarItemMark[];
  /** Draws the block with diagonal stripes in its tone: time that is planned but is not an event (a drive, a buffer). */
  hatched?: boolean;
}

/** The icon a calendar mark draws: alert (a warning triangle), timer, clock, car or info. */
export type CalendarMarkIcon = 'alert' | 'timer' | 'clock' | 'car' | 'info';

/** A mark's tone: the matching Badge tone, its color on its own soft tint. */
export type CalendarMarkTone = 'warn' | 'loss' | 'info' | 'accent' | 'neutral';

/** A short flag on a calendar item ("Overlaps", "Tight"): a chip with an icon and a word. */
export interface CalendarItemMark {
  /** One or two words. Shown in the chip where it fits and always read to screen readers. Plain text. */
  label: string;
  /** Default 'alert'. */
  icon?: CalendarMarkIcon;
  /** Default 'warn'. */
  tone?: CalendarMarkTone;
}

/** The most marks an item draws. */
export const CALENDAR_MAX_MARKS = 3;

/** The marks an item draws: at most CALENDAR_MAX_MARKS, blank labels dropped. */
export function calendarMarks(item: Pick<CalendarItem, 'marks'>): CalendarItemMark[] {
  const out: CalendarItemMark[] = [];
  for (const m of item.marks ?? []) {
    if (out.length >= CALENDAR_MAX_MARKS) break;
    if (m && typeof m.label === 'string' && m.label.trim() !== '') out.push(m);
  }
  return out;
}

/** The CSS background of a hatched block: 45-degree stripes of a color at `strong`% and `weak`% over the surface. */
export function calendarHatch(color: string, strong = 30, weak = 8): string {
  const a = `color-mix(in srgb, ${color} ${strong}%, var(--nish-surface))`;
  const b = `color-mix(in srgb, ${color} ${weak}%, var(--nish-surface))`;
  return `repeating-linear-gradient(135deg, ${a} 0 5px, ${b} 5px 10px)`;
}

const MINUTE = 60_000;
const DAY = 86_400_000;

/** The CSS color of a chart tone. */
export function calendarToneColor(tone: ChartTone | undefined): string {
  const t = tone ?? 'chart-1';
  if (t === 'ok') return 'var(--nish-ok-fill)';
  if (t === 'loss') return 'var(--nish-loss-fill)';
  if (t === 'accent') return 'var(--nish-accent)';
  return `var(--nish-${t})`;
}

const partFormatters = new Map<string, Intl.DateTimeFormat | null>();

function partsFormatter(timeZone: string): Intl.DateTimeFormat | null {
  let f = partFormatters.get(timeZone);
  if (f === undefined) {
    try {
      f = new Intl.DateTimeFormat('en-US', {
        timeZone,
        hourCycle: 'h23',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      f = null;
    }
    partFormatters.set(timeZone, f);
  }
  return f;
}

/** True when Intl knows the IANA time zone name. */
export function isTimeZone(timeZone: string): boolean {
  return typeof timeZone === 'string' && timeZone !== '' && partsFormatter(timeZone) !== null;
}

interface WallClock {
  y: number;
  m: number;
  d: number;
  h: number;
  mi: number;
}

function wallClock(ms: number, timeZone: string): WallClock {
  const f = partsFormatter(timeZone) ?? partsFormatter('UTC')!;
  const out: WallClock = { y: 1970, m: 1, d: 1, h: 0, mi: 0 };
  for (const p of f.formatToParts(ms)) {
    if (p.type === 'year') out.y = Number(p.value);
    else if (p.type === 'month') out.m = Number(p.value);
    else if (p.type === 'day') out.d = Number(p.value);
    else if (p.type === 'hour') out.h = Number(p.value) % 24;
    else if (p.type === 'minute') out.mi = Number(p.value);
  }
  return out;
}

const pad = (n: number, w = 2) => String(n).padStart(w, '0');

/** The calendar day (YYYY-MM-DD) an instant falls on in a time zone. An unknown zone reads as UTC. */
export function zonedDate(ms: number, timeZone: string): string {
  const w = wallClock(ms, timeZone);
  return `${pad(w.y, 4)}-${pad(w.m)}-${pad(w.d)}`;
}

/** Minutes after wall-clock midnight (0 to 1439) of an instant in a time zone. */
export function zonedMinutes(ms: number, timeZone: string): number {
  const w = wallClock(ms, timeZone);
  return w.h * 60 + w.mi;
}

/** The zone's offset from UTC at an instant, in ms (positive east of Greenwich). */
function offsetAt(ms: number, timeZone: string): number {
  const t = Math.floor(ms / MINUTE) * MINUTE;
  const w = wallClock(t, timeZone);
  const asUtc = new Date(0);
  asUtc.setUTCFullYear(w.y, w.m - 1, w.d);
  asUtc.setUTCHours(w.h, w.mi, 0, 0);
  return asUtc.getTime() - t;
}

/** The instant (epoch ms) of a wall-clock day and time (HH:mm, default 00:00) in a time zone. A time in the hour a
 *  DST change skips moves forward by the gap (02:30 on a spring-forward night is 03:30); a repeated time is the
 *  first of the two. NaN for a bad date or time. */
export function zonedTime(date: string, time: string, timeZone: string): number {
  const p = parseIso(date);
  const tm = /^(\d{2}):(\d{2})$/.exec(time || '00:00');
  if (!p || !tm || Number(tm[1]) > 23 || Number(tm[2]) > 59) return NaN;
  const naive = new Date(0);
  naive.setUTCFullYear(p.y, p.m - 1, p.d);
  naive.setUTCHours(Number(tm[1]), Number(tm[2]), 0, 0);
  const guess = naive.getTime();
  const before = offsetAt(guess - DAY, timeZone);
  const after = offsetAt(guess + DAY, timeZone);
  const a = guess - before;
  const b = guess - after;
  const wants = `${date} ${pad(Number(tm[1]))}:${pad(Number(tm[2]))}`;
  const shows = (t: number) => `${zonedDate(t, timeZone)} ${pad(Math.floor(zonedMinutes(t, timeZone) / 60))}:${pad(zonedMinutes(t, timeZone) % 60)}`;
  const hitA = shows(a) === wants;
  const hitB = shows(b) === wants;
  if (hitA && hitB) return Math.min(a, b);
  if (hitA) return a;
  if (hitB) return b;
  // In a gap: the offset before the change carries the time past it.
  return a;
}

/** Every day from `from` to `to`, both included (at most 1,000 days). */
export function calendarDays(from: string, to: string): string[] {
  const out: string[] = [];
  if (!parseIso(from) || !parseIso(to)) return out;
  for (let d = from; d <= to && out.length < 1000; d = addDays(d, 1)) out.push(d);
  return out;
}

/** True for an all-day item, or a timed one that lasts 24 hours or more: both sit in the all-day row. */
export function isAllDayLike(item: CalendarItem): boolean {
  return !!item.allDay || item.end - item.start >= DAY;
}

/** The first and last day (YYYY-MM-DD) an item covers in a time zone. */
export function calendarItemDays(item: CalendarItem, timeZone: string): { first: string; last: string } {
  if (item.allDay && parseIso(item.startDate)) {
    const first = item.startDate!;
    const end = parseIso(item.endDate) ? item.endDate! : addDays(first, 1);
    const last = end > first ? addDays(end, -1) : first;
    return { first, last };
  }
  const first = zonedDate(item.start, timeZone);
  const last = item.end > item.start ? zonedDate(item.end - 1, timeZone) : first;
  return { first, last: last < first ? first : last };
}

/** Whole days between two YYYY-MM-DD days. */
function dayDiff(a: string, b: string): number {
  const pa = parseIso(a);
  const pb = parseIso(b);
  if (!pa || !pb) return 0;
  return Math.round((Date.UTC(pb.y, pb.m - 1, pb.d) - Date.UTC(pa.y, pa.m - 1, pa.d)) / DAY);
}

/** An item as it shows on one day. */
export interface CalendarDayEntry {
  item: CalendarItem;
  /** 1-based day of the item this entry is (Day 2 of 3). */
  dayIndex: number;
  /** How many days the item covers. */
  dayCount: number;
  /** True when it sits in the all-day row (all day, or 24 hours or more). */
  allDayLike: boolean;
  /** The item starts on this day. */
  startsToday: boolean;
  /** The item ends on this day. */
  endsToday: boolean;
  /** Wall-clock minute it starts on this day (0 when it started before). */
  startMin: number;
  /** Wall-clock minute it ends on this day (1440 when it goes on past midnight). */
  endMin: number;
}

/** Every item that covers `date`, as day entries: all-day ones first, then by start, longer first, then title. */
export function itemsOnDay(items: readonly CalendarItem[], date: string, timeZone: string): CalendarDayEntry[] {
  const out: CalendarDayEntry[] = [];
  for (const item of items) {
    const { first, last } = calendarItemDays(item, timeZone);
    if (date < first || date > last) continue;
    const allDayLike = isAllDayLike(item);
    const startsToday = date === first;
    const endsToday = date === last;
    let startMin = 0;
    let endMin = 1440;
    if (!allDayLike) {
      if (startsToday) startMin = zonedMinutes(item.start, timeZone);
      if (endsToday) {
        const endDay = item.end > item.start ? zonedDate(item.end, timeZone) : date;
        endMin = endDay > date ? 1440 : zonedMinutes(item.end, timeZone);
        // A DST fall-back can put the wall-clock end before the start; keep the real length.
        if (startsToday && endMin <= startMin) endMin = Math.min(1440, startMin + Math.max(0, Math.round((item.end - item.start) / MINUTE)));
      }
    }
    out.push({ item, dayIndex: dayDiff(first, date) + 1, dayCount: dayDiff(first, last) + 1, allDayLike, startsToday, endsToday, startMin, endMin });
  }
  return out.sort(
    (a, b) =>
      Number(b.allDayLike) - Number(a.allDayLike) ||
      a.startMin - b.startMin ||
      a.item.start - b.item.start ||
      b.endMin - b.startMin - (a.endMin - a.startMin) ||
      a.item.title.localeCompare(b.item.title),
  );
}

/** A timed entry placed in a day column. top and bottom are minutes after midnight. */
export interface PlacedEntry {
  entry: CalendarDayEntry;
  top: number;
  bottom: number;
  col: number;
  cols: number;
}

/** The overflow of a group with more overlapping items than columns: one block in the last column. */
export interface MoreBlock {
  entries: CalendarDayEntry[];
  top: number;
  bottom: number;
  col: number;
  cols: number;
}

/** Lays out one day's timed entries side by side. Each is at least `minMinutes` tall; a group that needs more than
 *  `maxColumns` columns keeps `maxColumns - 1` columns of items and turns the last one into a "+n more" block. */
export function layoutDay(entries: readonly CalendarDayEntry[], minMinutes = 30, maxColumns = 3): { placed: PlacedEntry[]; more: MoreBlock[] } {
  const timed = entries
    .filter((e) => !e.allDayLike)
    .map((e) => {
      const bottom = Math.min(1440, Math.max(e.endMin, e.startMin + minMinutes));
      const top = Math.max(0, Math.min(e.startMin, bottom - minMinutes));
      return { entry: e, top, bottom };
    })
    .sort((a, b) => a.top - b.top || b.bottom - a.bottom);
  const placed: PlacedEntry[] = [];
  const more: MoreBlock[] = [];
  let i = 0;
  while (i < timed.length) {
    const group: { entry: CalendarDayEntry; top: number; bottom: number; col: number }[] = [];
    const colEnds: number[] = [];
    let groupEnd = -1;
    while (i < timed.length && (group.length === 0 || timed[i]!.top < groupEnd)) {
      const t = timed[i]!;
      let col = colEnds.findIndex((end) => end <= t.top);
      if (col < 0) {
        col = colEnds.length;
        colEnds.push(t.bottom);
      } else colEnds[col] = t.bottom;
      group.push({ ...t, col });
      groupEnd = Math.max(groupEnd, t.bottom);
      i++;
    }
    const cols = colEnds.length;
    if (cols <= maxColumns) {
      for (const g of group) placed.push({ entry: g.entry, top: g.top, bottom: g.bottom, col: g.col, cols });
    } else {
      const keep = Math.max(1, maxColumns - 1);
      const hidden = group.filter((g) => g.col >= keep);
      for (const g of group) if (g.col < keep) placed.push({ entry: g.entry, top: g.top, bottom: g.bottom, col: g.col, cols: keep + 1 });
      more.push({
        entries: hidden.map((g) => g.entry),
        top: Math.min(...hidden.map((g) => g.top)),
        bottom: Math.max(...hidden.map((g) => g.bottom)),
        col: keep,
        cols: keep + 1,
      });
    }
  }
  return { placed, more };
}

const timeFormatters = new Map<string, Intl.DateTimeFormat>();

/** A time of day in a zone and locale (9:30 AM, 09:30). hourCycle 12 or 24 overrides the locale's habit. */
export function formatCalendarTime(ms: number, timeZone: string, locale: string, hourCycle?: 12 | 24): string {
  const key = `${timeZone}|${locale}|${hourCycle ?? ''}`;
  let f = timeFormatters.get(key);
  if (!f) {
    const opts: Intl.DateTimeFormatOptions = { timeZone: isTimeZone(timeZone) ? timeZone : 'UTC', hour: 'numeric', minute: '2-digit' };
    if (hourCycle) opts.hourCycle = hourCycle === 12 ? 'h12' : 'h23';
    f = new Intl.DateTimeFormat(locale, opts);
    timeFormatters.set(key, f);
  }
  return f.format(ms);
}

const dayFormatters = new Map<string, Intl.DateTimeFormat>();

/** A day (YYYY-MM-DD) in a locale with the given fields, read as a plain date (no zone shift). */
export function formatCalendarDay(date: string, locale: string, opts: Intl.DateTimeFormatOptions): string {
  const p = parseIso(date);
  if (!p) return '';
  const key = `${locale}|${JSON.stringify(opts)}`;
  let f = dayFormatters.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(locale, { ...opts, timeZone: 'UTC' });
    dayFormatters.set(key, f);
  }
  const t = new Date(0);
  t.setUTCFullYear(p.y, p.m - 1, p.d);
  return f.format(t);
}

/** HH:mm of a minute after midnight. */
export function minuteText(min: number): string {
  const m = Math.max(0, Math.min(1439, Math.floor(min)));
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

'use client';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { cn } from '../cn';
import { getDefaultLocale } from '../format';
import { AgendaList, ToneBar } from './agenda-list';
import { addDays, resolveLocale, startOfWeek, type WeekDay } from './calendar-classes';
import {
  calendarHatch,
  calendarMarks,
  calendarToneColor,
  formatCalendarDay,
  formatCalendarTime,
  itemsOnDay,
  layoutDay,
  minuteText,
  zonedDate,
  zonedMinutes,
  type CalendarDayEntry,
  type CalendarItem,
} from './calendar-items';
import { CalendarMark } from './calendar-mark';
import { useCalendarNow } from './calendar-now';
import { isRtl } from './client';
import { mergeRefs } from './data-classes';
import { Skeleton } from './feedback';
import { useMediaQuery, useNarrow } from './hooks';
import { useNishContext, useStrings } from './provider';
import { CALENDAR_VIEW_STRINGS } from './strings';

export interface WeekCalendarProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** The items to draw. Timed items under 24 hours go in the hour grid; all-day and longer ones in the all-day row. */
  items: CalendarItem[];
  /** The first day shown (YYYY-MM-DD). */
  start: string;
  /** How many days to show from `start`. Default 7. */
  days?: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  /** The IANA time zone times are drawn in, e.g. "America/Chicago". */
  timeZone: string;
  /** Locale of the times and day names. Default: the provider's locale, else the browser's. */
  locale?: string;
  /** 12 or 24 forces the clock; default the locale's habit. */
  hourCycle?: 12 | 24;
  /** With 7 days, moves `start` back to this weekday (0 is Sunday). Default: `start` as given. */
  weekStartsOn?: WeekDay;
  /** The current time in epoch ms, for the now line and today's header. Default: the clock, once a minute. */
  now?: number;
  /** The hour the grid opens scrolled to. Default 8. */
  scrollToHour?: number;
  /** What a click on an empty slot rounds down to. Default 30. */
  slotMinutes?: 15 | 30 | 60;
  /** Called with an item's id when it is clicked or opened with Enter. */
  onItemClick?: (id: string) => void;
  /** Called with the day (YYYY-MM-DD) and wall-clock time (HH:mm) of a click on an empty slot. */
  onSlotClick?: (date: string, time: string) => void;
  /** 'grid' always draws the hour grid, 'agenda' an AgendaList of the same days; 'auto' (default) the agenda below 768px. */
  mode?: 'auto' | 'grid' | 'agenda';
  /** Accessible name of the calendar. */
  label: string;
  /** Show a skeleton instead. */
  loading?: boolean;
  /** Shown by the agenda when no item falls in the days. Default: the calendarNothing string. */
  empty?: ReactNode;
  /** Merged onto the root's classes. */
  className?: string;
  /** The root div. */
  ref?: Ref<HTMLDivElement>;
}

const ALL_DAY_ROWS = 2;

/** One to seven days as an hour grid: a sticky day header, an all-day row (two rows, then +n), timed items placed
 *  by wall-clock time with overlapping ones side by side in up to three columns (past that the last column is a
 *  "+n more" list), and a now line on today. An hour is 48px with a mouse and 88px on touch; shorter items draw at
 *  the 30-minute height, and on touch every timed item is at least 44px tall. A DST day still shows 24 rows. Arrow keys move
 *  between items in time order and Enter opens one. Below 768px (mode 'auto') it renders an AgendaList instead. */
export function WeekCalendar({
  items,
  start: startProp,
  days = 7,
  timeZone,
  locale,
  hourCycle,
  weekStartsOn,
  now: nowProp,
  scrollToHour = 8,
  slotMinutes = 30,
  onItemClick,
  onSlotClick,
  mode = 'auto',
  label,
  loading,
  empty,
  className,
  ref,
  ...rest
}: WeekCalendarProps) {
  const t = useStrings(CALENDAR_VIEW_STRINGS);
  const config = useNishContext();
  const loc = resolveLocale(locale ?? config.locale ?? getDefaultLocale());
  const narrow = useNarrow();
  const coarse = useMediaQuery('(pointer: coarse)');
  const now = useCalendarNow(nowProp);
  const hourH = coarse ? 88 : 48;
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const setRoot = useMemo(() => mergeRefs(rootRef, ref), [ref]);
  const [allDayOpen, setAllDayOpen] = useState(false);
  const [openMore, setOpenMore] = useState<string | null>(null);
  const agenda = mode === 'agenda' || (mode === 'auto' && narrow);

  const start = days === 7 && weekStartsOn !== undefined ? startOfWeek(startProp, weekStartsOn) : startProp;
  const dates = Array.from({ length: Math.max(1, Math.min(7, days)) }, (_, i) => addDays(start, i));

  useEffect(() => {
    if (agenda || loading) return;
    const el = scrollRef.current;
    if (el) el.scrollTop = Math.max(0, Math.max(0, Math.min(24, scrollToHour)) * hourH - 10);
  }, [agenda, loading, hourH, scrollToHour, start]);

  if (agenda) {
    return (
      <AgendaList
        {...rest}
        ref={ref}
        items={items}
        from={dates[0]!}
        to={dates[dates.length - 1]!}
        timeZone={timeZone}
        locale={loc}
        hourCycle={hourCycle}
        now={nowProp}
        onItemClick={onItemClick}
        label={label}
        loading={loading}
        empty={empty}
        className={className}
        data-mode="agenda"
      />
    );
  }

  if (loading) return <Skeleton className={cn('h-96 w-full rounded-xl', className)} />;

  const time = (ms: number) => formatCalendarTime(ms, timeZone, loc, hourCycle);
  const today = now != null ? zonedDate(now, timeZone) : null;
  const columns = dates.map((date) => {
    const entries = itemsOnDay(items, date, timeZone);
    const allDay = entries.filter((e) => e.allDayLike);
    return { date, allDay, ...layoutDay(entries, 30, 3) };
  });
  const anyAllDay = columns.some((c) => c.allDay.length > 0);
  const maxAllDay = Math.max(0, ...columns.map((c) => c.allDay.length));

  // Focus order: by day, all-day items first, then by time.
  let order = 0;
  const orderOf = new Map<string, number>();
  for (const c of columns) {
    for (const e of c.allDay) orderOf.set(`${c.date}|a|${e.item.id}`, order++);
    for (const p of [...c.placed].sort((a, b) => a.top - b.top || a.col - b.col)) orderOf.set(`${c.date}|t|${p.entry.item.id}`, order++);
  }

  const itemLabel = (e: CalendarDayEntry) => {
    const { item } = e;
    const when = e.allDayLike || (!e.startsToday && !e.endsToday) ? t.calendarAllDay : `${e.startsToday ? time(item.start) : ''} – ${e.endsToday ? time(item.end) : ''}`.trim();
    const parts = [item.title, ...calendarMarks(item).map((m) => m.label), when];
    if (e.dayCount > 1) parts.push(t.calendarDayOf(e.dayIndex, e.dayCount));
    if (item.meta) parts.push(item.meta);
    if (item.status === 'tentative') parts.push(t.calendarTentative);
    if (item.status === 'declined') parts.push(t.calendarDeclined);
    return parts.join(', ');
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape' && openMore) {
      setOpenMore(null);
      return;
    }
    const target = e.target as HTMLElement;
    const idx = target.getAttribute?.('data-order');
    if (idx == null) return;
    let step = 0;
    if (e.key === 'ArrowDown') step = 1;
    else if (e.key === 'ArrowUp') step = -1;
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') step = (e.key === 'ArrowRight' ? 1 : -1) * (isRtl(e.currentTarget) ? -1 : 1);
    if (!step) return;
    const next = rootRef.current?.querySelector<HTMLElement>(`[data-order="${Number(idx) + step}"]`);
    if (next) {
      e.preventDefault();
      next.focus();
    }
  };

  const onColumnClick = (date: string) => (e: MouseEvent<HTMLDivElement>) => {
    if (!onSlotClick || e.target !== e.currentTarget) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const minutes = ((e.clientY - rect.top) / hourH) * 60;
    onSlotClick(date, minuteText(Math.floor(minutes / slotMinutes) * slotMinutes));
  };

  const itemButtonClass =
    'cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-th-accent forced-colors:border forced-colors:border-[color:CanvasText] forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-[Highlight]';
  const fill = (e: CalendarDayEntry) => {
    const color = calendarToneColor(e.item.tone);
    const tentative = e.item.status === 'tentative';
    const declined = e.item.status === 'declined';
    return {
      background: tentative
        ? 'var(--nish-surface)'
        : e.item.hatched
          ? calendarHatch(color, declined ? 12 : 30, declined ? 4 : 8)
          : `color-mix(in srgb, ${color} ${declined ? 8 : 22}%, var(--nish-surface))`,
      borderColor: color,
    };
  };
  const markIcons = (item: CalendarItem) => {
    const marks = calendarMarks(item);
    return marks.length === 0 ? null : (
      <span className="flex shrink-0 items-center gap-0.5" data-marks="">
        {marks.map((m, j) => (
          <CalendarMark key={j} mark={m} compact />
        ))}
      </span>
    );
  };

  const gutter = 'w-12 shrink-0 pointer-coarse:w-11';

  return (
    <div
      {...rest}
      ref={setRoot}
      role="group"
      aria-label={label}
      data-mode="grid"
      data-days={dates.length}
      className={cn('w-full min-w-0 overflow-hidden rounded-xl border border-th-line bg-th-surface', className)}
      onKeyDown={onKey}
    >
      <div ref={scrollRef} className="relative max-h-[min(70vh,40rem)] overflow-x-hidden overflow-y-auto overscroll-contain" data-scroll="">
        <div className="sticky top-0 z-[var(--nish-z-sticky,20)] border-b border-th-line bg-th-surface">
          <div className="flex">
            <div className={gutter} />
            {dates.map((date) => {
              const isToday = date === today;
              return (
                <div key={date} className="flex min-w-0 flex-1 flex-col items-center py-1.5" data-date={date} data-today={isToday ? '' : undefined}>
                  <span className="truncate text-2xs font-medium uppercase text-th-hi3">{formatCalendarDay(date, loc, { weekday: 'short' })}</span>
                  <span
                    className={cn(
                      'flex size-7 items-center justify-center rounded-full text-sm font-semibold tabular-nums text-th-hi',
                      isToday && 'bg-th-accent text-th-on-accent forced-colors:bg-[color:Highlight] forced-colors:text-[color:HighlightText]',
                    )}
                    aria-current={isToday ? 'date' : undefined}
                  >
                    {formatCalendarDay(date, loc, { day: 'numeric' })}
                  </span>
                  <span className="sr-only">{formatCalendarDay(date, loc, { weekday: 'long', month: 'long', day: 'numeric' })}</span>
                </div>
              );
            })}
          </div>
          {anyAllDay && (
            <div className="flex border-t border-th-line" data-allday="">
              <div className={cn(gutter, 'flex items-start justify-end pe-1.5 pt-1 text-2xs text-th-hi3')}>{t.calendarAllDay}</div>
              {columns.map((c) => {
                const visible = allDayOpen ? c.allDay : c.allDay.slice(0, maxAllDay > ALL_DAY_ROWS ? ALL_DAY_ROWS - 1 : ALL_DAY_ROWS);
                const hidden = c.allDay.length - visible.length;
                return (
                  <div key={c.date} className="flex min-w-0 flex-1 flex-col gap-0.5 border-s border-th-line p-0.5">
                    {visible.map((e) => (
                      <button
                        key={e.item.id}
                        type="button"
                        data-order={orderOf.get(`${c.date}|a|${e.item.id}`)}
                        data-item={e.item.id}
                        data-status={e.item.status ?? 'confirmed'}
                        data-hatched={e.item.hatched ? '' : undefined}
                        aria-label={itemLabel(e)}
                        onClick={() => onItemClick?.(e.item.id)}
                        className={cn(
                          'flex h-6 min-w-0 items-center gap-1 rounded-md border-s-[3px] px-1 text-start text-xs text-th-hi pointer-coarse:h-11',
                          e.item.status === 'tentative' && 'border border-dashed',
                          e.item.status === 'declined' && 'text-th-hi2 line-through',
                          itemButtonClass,
                        )}
                        style={fill(e)}
                      >
                        {markIcons(e.item)}
                        <span className="truncate">{e.item.title}</span>
                      </button>
                    ))}
                    {(hidden > 0 || (allDayOpen && maxAllDay > ALL_DAY_ROWS && c.allDay.length === maxAllDay)) && (
                      <button
                        type="button"
                        aria-expanded={allDayOpen}
                        onClick={() => setAllDayOpen((o) => !o)}
                        className={cn(
                          'flex h-6 items-center rounded-md px-1 text-start text-xs font-medium text-th-hi2 hover:bg-th-elevated pointer-coarse:h-11',
                          itemButtonClass,
                        )}
                      >
                        {allDayOpen ? t.calendarShowLess : t.calendarMore(hidden)}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <div className="flex" style={{ height: 24 * hourH }}>
          <div className={cn(gutter, 'relative')} aria-hidden="true">
            {Array.from({ length: 23 }, (_, i) => i + 1).map((h) => (
              <span
                key={h}
                className="absolute end-1.5 -translate-y-1/2 text-2xs tabular-nums text-th-hi3"
                style={{ top: h * hourH }}
              >
                {formatCalendarTime(Date.UTC(2026, 0, 1, h), 'UTC', loc, hourCycle).replace(/:00(?=\D|$)/, '')}
              </span>
            ))}
          </div>
          {columns.map((c) => {
            const isToday = c.date === today;
            const nowMin = isToday && now != null ? zonedMinutes(now, timeZone) : null;
            return (
              <div
                key={c.date}
                data-date={c.date}
                data-column=""
                className={cn('relative min-w-0 flex-1 border-s border-th-line', onSlotClick && 'cursor-cell')}
                onClick={onColumnClick(c.date)}
              >
                {Array.from({ length: 23 }, (_, i) => (
                  <div key={i} aria-hidden="true" className="pointer-events-none absolute inset-x-0 border-t border-th-line" style={{ top: (i + 1) * hourH }} />
                ))}
                {c.placed.map((p) => {
                  const e = p.entry;
                  // A touch target is never under 44px, even for a 30-minute (or shorter) item.
                  const h = Math.max(((p.bottom - p.top) / 60) * hourH - 2, coarse ? 44 : 0);
                  const two = h >= 40;
                  return (
                    <button
                      key={`${e.item.id}`}
                      type="button"
                      data-order={orderOf.get(`${c.date}|t|${e.item.id}`)}
                      data-item={e.item.id}
                      data-status={e.item.status ?? 'confirmed'}
                      data-hatched={e.item.hatched ? '' : undefined}
                      aria-label={itemLabel(e)}
                      onClick={() => onItemClick?.(e.item.id)}
                      className={cn(
                        'absolute flex flex-col overflow-hidden rounded-md border-s-[3px] px-1 py-0.5 text-start text-xs leading-4 text-th-hi',
                        e.item.status === 'tentative' && 'border border-dashed',
                        e.item.status === 'declined' && 'text-th-hi2',
                        itemButtonClass,
                      )}
                      style={{
                        ...fill(e),
                        top: (p.top / 60) * hourH + 1,
                        height: h,
                        insetInlineStart: `calc(${(p.col / p.cols) * 100}% + 1px)`,
                        width: `calc(${100 / p.cols}% - 2px)`,
                      }}
                    >
                      <span className="flex min-w-0 items-center gap-0.5">
                        {markIcons(e.item)}
                        <span className={cn('truncate font-medium', e.item.status === 'declined' && 'line-through')}>{e.item.title}</span>
                      </span>
                      {two && (
                        <span className="truncate text-th-hi2">
                          {e.startsToday ? time(e.item.start) : '…'}
                          {e.item.meta ? ` · ${e.item.meta}` : ''}
                        </span>
                      )}
                    </button>
                  );
                })}
                {c.more.map((m) => {
                  const key = `${c.date}|${m.top}`;
                  const open = openMore === key;
                  return (
                    <div
                      key={key}
                      className="absolute"
                      style={{
                        top: (m.top / 60) * hourH + 1,
                        minHeight: Math.max(((m.bottom - m.top) / 60) * hourH - 2, coarse ? 44 : 0),
                        insetInlineStart: `calc(${(m.col / m.cols) * 100}% + 1px)`,
                        width: `calc(${100 / m.cols}% - 2px)`,
                      }}
                    >
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() => setOpenMore(open ? null : key)}
                        className={cn(
                          'flex h-full min-h-6 w-full items-start justify-center rounded-md bg-th-elevated px-0.5 py-0.5 text-xs font-medium text-th-hi2 pointer-coarse:min-h-11',
                          itemButtonClass,
                        )}
                        style={{ minHeight: Math.max(((m.bottom - m.top) / 60) * hourH - 2, coarse ? 44 : 0) }}
                      >
                        {t.calendarMore(m.entries.length)}
                      </button>
                      {open && (
                        <ul className="absolute end-0 top-full z-[var(--nish-z-dropdown,40)] mt-1 w-48 max-w-[80vw] rounded-lg border border-th-line bg-th-elevated p-1 shadow-lg">
                          {m.entries.map((e) => (
                            <li key={e.item.id}>
                              <button
                                type="button"
                                data-item={e.item.id}
                                aria-label={itemLabel(e)}
                                onClick={() => {
                                  setOpenMore(null);
                                  onItemClick?.(e.item.id);
                                }}
                                className={cn('flex min-h-9 w-full items-center gap-2 rounded-md px-2 text-start text-xs text-th-hi hover:bg-th-overlay pointer-coarse:min-h-11', itemButtonClass)}
                              >
                                <ToneBar item={e.item} className="h-4 self-center" />
                                {markIcons(e.item)}
                                <span className="min-w-0 flex-1 truncate">{e.item.title}</span>
                                <span className="shrink-0 tabular-nums text-th-hi3">{e.startsToday ? time(e.item.start) : ''}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
                {nowMin != null && (
                  <div aria-hidden="true" data-now="" className="pointer-events-none absolute inset-x-0 z-[1] flex items-center" style={{ top: (nowMin / 60) * hourH - 1 }}>
                    <span className="size-2 -translate-x-1/2 rounded-full bg-th-loss rtl:translate-x-1/2 forced-colors:bg-[color:Highlight]" />
                    <span className="h-0.5 flex-1 bg-th-loss forced-colors:bg-[color:Highlight]" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

'use client';
import { useMemo, useRef, useState, type ComponentPropsWithoutRef, type KeyboardEvent, type ReactNode, type Ref } from 'react';
import { cn } from '../cn';
import { getDefaultLocale } from '../format';
import { addDays, calendarKeyTarget, firstOfMonth, fullDate, monthOf, monthTitle, parseMonth, resolveLocale, shiftMonth, startOfWeek, weekStartFor, weekdayNames, type WeekDay } from './calendar-classes';
import { CalendarMark } from './calendar-mark';
import { calendarDays, calendarHatch, calendarItemDays, calendarMarks, calendarToneColor, formatCalendarDay, isAllDayLike, zonedDate, type CalendarItem } from './calendar-items';
import { useCalendarNow } from './calendar-now';
import { isRtl, useIsoLayoutEffect } from './client';
import { mergeRefs } from './data-classes';
import { Skeleton } from './feedback';
import { useMediaQuery, useNarrow } from './hooks';
import { ChevronLeftIcon, ChevronRightIcon } from './icons';
import { Button, IconButton } from './primitives';
import { useNishContext, useStrings } from './provider';
import { CALENDAR_VIEW_STRINGS, PICKER_STRINGS } from './strings';

/** Today in a zone, read when a button is pressed. */
function clockDay(timeZone: string): string {
  return zonedDate(Date.now(), timeZone);
}

export interface MonthCalendarProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** The month shown (YYYY-MM). */
  month: string;
  /** The items to place. Each shows on every day it covers. */
  items: CalendarItem[];
  /** The IANA time zone days are read in, e.g. "America/Chicago". */
  timeZone: string;
  /** Locale of the month title and day names. Default: the provider's locale, else the browser's. */
  locale?: string;
  /** First column (0 is Sunday). Default: the locale's first day of the week. */
  weekStartsOn?: WeekDay;
  /** The picked day (YYYY-MM-DD), drawn selected. */
  selected?: string | null;
  /** Called with a day when it is tapped, picked with the keyboard, or its "+n more" is used. */
  onSelectDate?: (date: string) => void;
  /** Called with an item's id when its chip is clicked (pointer screens 768px and wider). */
  onItemClick?: (id: string) => void;
  /** Called with the month to show (YYYY-MM) by Previous, Today, Next, Page Up and Page Down. */
  onMonthChange?: (month: string) => void;
  /** Chips per day on wide screens before "+n more". Default 3. */
  maxPerDay?: number;
  /** The current time in epoch ms, for today's mark and the Today button. Default: the clock. */
  now?: number;
  /** Accessible name of the grid. */
  label: string;
  /** Show a skeleton instead. */
  loading?: boolean;
  /** Merged onto the root's classes. */
  className?: string;
  /** The root div. */
  ref?: Ref<HTMLDivElement>;
}

/** A 6-week month with the items on each day. At 768px and up each day shows up to `maxPerDay` chips, then "+n
 *  more", which selects the day; on a touch screen the whole day is one button and the chips only show. Below
 *  768px each day shows up to three dots and a count, and a tap selects it; cells are at least 44px tall.
 *  Previous, Today and Next are 44px; arrow keys move between days, Page Up and Page Down change month. */
export function MonthCalendar({
  month,
  items,
  timeZone,
  locale,
  weekStartsOn,
  selected = null,
  onSelectDate,
  onItemClick,
  onMonthChange,
  maxPerDay = 3,
  now: nowProp,
  label,
  loading,
  className,
  ref,
  ...rest
}: MonthCalendarProps) {
  const t = useStrings(CALENDAR_VIEW_STRINGS, PICKER_STRINGS);
  const config = useNishContext();
  const loc = resolveLocale(locale ?? config.locale ?? getDefaultLocale());
  const ws: WeekDay = weekStartsOn ?? weekStartFor(loc);
  const narrow = useNarrow();
  const coarse = useMediaQuery('(pointer: coarse)');
  const now = useCalendarNow(nowProp);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const setRoot = useMemo(() => mergeRefs(rootRef, ref), [ref]);
  const [focused, setFocused] = useState<string | null>(null);
  const focusPending = useRef(false);

  useIsoLayoutEffect(() => {
    if (!focusPending.current || !focused) return;
    focusPending.current = false;
    rootRef.current?.querySelector<HTMLElement>(`[data-date="${focused}"]`)?.focus();
  });

  if (loading) return <Skeleton className={cn('h-96 w-full rounded-xl', className)} />;

  const today = now != null ? zonedDate(now, timeZone) : null;
  const valid = parseMonth(month) ? month : monthOf(today ?? '1970-01-01');
  const gridStart = startOfWeek(firstOfMonth(valid), ws);
  const days = calendarDays(gridStart, addDays(gridStart, 41));
  const gridEnd = days[days.length - 1]!;

  const byDay = new Map<string, CalendarItem[]>();
  for (const item of items) {
    const span = calendarItemDays(item, timeZone);
    if (span.last < gridStart || span.first > gridEnd) continue;
    const from = span.first < gridStart ? gridStart : span.first;
    const to = span.last > gridEnd ? gridEnd : span.last;
    for (const d of calendarDays(from, to)) {
      const list = byDay.get(d);
      if (list) list.push(item);
      else byDay.set(d, [item]);
    }
  }
  for (const list of byDay.values()) list.sort((a, b) => Number(isAllDayLike(b)) - Number(isAllDayLike(a)) || a.start - b.start || a.title.localeCompare(b.title));

  const inMonth = (d: string) => monthOf(d) === valid;
  const tabStop = focused && days.includes(focused) ? focused : selected && days.includes(selected) && inMonth(selected) ? selected : today && inMonth(today) ? today : firstOfMonth(valid);
  const chips = !narrow;
  const chipButtons = chips && !coarse;
  const names = weekdayNames(loc, ws);

  const go = (m: string) => onMonthChange?.(m);

  const onGridKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const from = (e.target as HTMLElement).closest?.('[data-date]')?.getAttribute('data-date') ?? tabStop;
    const target = calendarKeyTarget(e.key, e.shiftKey, from, ws, isRtl(e.currentTarget));
    if (!target) return;
    e.preventDefault();
    setFocused(target);
    focusPending.current = true;
    if (monthOf(target) !== valid) go(monthOf(target));
  };

  const onRootKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if ((e.key === 'PageUp' || e.key === 'PageDown') && !(e.target as HTMLElement).closest?.('[data-date]')) {
      e.preventDefault();
      go(shiftMonth(valid, e.key === 'PageUp' ? -1 : 1));
    }
  };

  const cellBase = 'flex min-w-0 flex-col rounded-lg text-start outline-none focus-visible:ring-2 focus-visible:ring-th-accent forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-[Highlight]';
  const navBtn = 'min-h-11 min-w-11';

  return (
    <div {...rest} ref={setRoot} data-month={valid} className={cn('flex w-full min-w-0 flex-col gap-2', className)} onKeyDown={onRootKey}>
      <div className="flex flex-wrap items-center gap-1">
        <h2 className="flex-[1_0_auto] px-1 text-base font-semibold text-th-hi" aria-live="polite">
          {monthTitle(valid, loc)}
        </h2>
        <div className="flex items-center gap-1">
        <IconButton label={t.previousMonth} className={navBtn} onClick={() => go(shiftMonth(valid, -1))}>
          <ChevronLeftIcon className="rtl:-scale-x-100" />
        </IconButton>
        <Button
          variant="secondary"
          className={navBtn}
          onClick={() => {
            const d = today ?? clockDay(timeZone);
            go(monthOf(d));
            onSelectDate?.(d);
          }}
        >
          {t.calendarToday}
        </Button>
        <IconButton label={t.nextMonth} className={navBtn} onClick={() => go(shiftMonth(valid, 1))}>
          <ChevronRightIcon className="rtl:-scale-x-100" />
        </IconButton>
        </div>
      </div>
      <div role="grid" aria-label={label} className="w-full min-w-0 overflow-hidden rounded-xl border border-th-line bg-th-surface" onKeyDown={onGridKey}>
        <div role="row" className="grid grid-cols-7 border-b border-th-line">
          {names.map((n) => (
            <div key={n.long} role="columnheader" aria-label={n.long} className="truncate py-1.5 text-center text-2xs font-medium uppercase text-th-hi3">
              {n.short}
            </div>
          ))}
        </div>
        {[0, 1, 2, 3, 4, 5].map((r) => (
          <div key={r} role="row" className={cn('grid grid-cols-7', r < 5 && 'border-b border-th-line')}>
            {days.slice(r * 7, r * 7 + 7).map((date, c) => {
              const list = byDay.get(date) ?? [];
              const isToday = date === today;
              const isSel = date === selected;
              const outside = !inMonth(date);
              const dayName = t.calendarDayItems(fullDate(date, loc), list.length);
              const num = (
                <span
                  className={cn(
                    'flex size-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums',
                    outside ? 'text-th-hi3' : 'text-th-hi',
                    isToday && 'bg-th-accent text-th-on-accent forced-colors:bg-[color:Highlight] forced-colors:text-[color:HighlightText]',
                  )}
                >
                  {formatCalendarDay(date, loc, { day: 'numeric' })}
                </span>
              );
              const cellClass = cn('relative min-w-0', c > 0 && 'border-s border-th-line', outside && 'bg-th-bg/40', isSel && 'bg-th-accent-soft');
              const common = {
                'data-date': date,
                tabIndex: date === tabStop ? 0 : -1,
                'aria-current': isToday ? ('date' as const) : undefined,
                onFocus: () => setFocused(date),
              };
              const selectBtn = (content: ReactNode, cls: string) => (
                <button type="button" {...common} aria-label={dayName} aria-pressed={isSel} onClick={() => onSelectDate?.(date)} className={cn(cellBase, cls)}>
                  {content}
                </button>
              );
              if (!chips) {
                return (
                  <div key={date} role="gridcell" aria-selected={isSel} className={cellClass}>
                    {selectBtn(
                      <>
                        {num}
                        {list.length > 0 && (
                          <span className="mt-0.5 flex items-center gap-0.5" aria-hidden="true">
                            {list.slice(0, 3).map((it) => (
                              <span
                                key={it.id}
                                className={cn('size-1.5 rounded-full forced-colors:bg-[color:CanvasText]', it.status === 'tentative' && 'border border-current bg-transparent')}
                                style={it.status === 'tentative' ? { color: calendarToneColor(it.tone) } : { background: calendarToneColor(it.tone) }}
                              />
                            ))}
                            {list.length > 1 && <span className="ms-0.5 text-2xs leading-none tabular-nums text-th-hi3">{list.length}</span>}
                          </span>
                        )}
                      </>,
                      'min-h-12 w-full items-center p-1',
                    )}
                  </div>
                );
              }
              const shown = list.length > maxPerDay ? list.slice(0, Math.max(0, maxPerDay - 1)) : list;
              const extra = list.length - shown.length;
              const chip = (it: CalendarItem) => {
                const declined = it.status === 'declined';
                const tentative = it.status === 'tentative';
                const color = calendarToneColor(it.tone);
                const cls = cn(
                  'flex min-w-0 items-center gap-1 rounded px-1 text-start text-2xs leading-none text-th-hi',
                  tentative ? 'border border-dashed' : '',
                  it.hatched && !tentative && 'border border-solid',
                  declined && 'text-th-hi2 line-through',
                );
                const style = tentative
                  ? { borderColor: color }
                  : it.hatched
                    ? { borderColor: color, background: calendarHatch(color, declined ? 12 : 30, declined ? 4 : 8) }
                    : { background: `color-mix(in srgb, ${color} ${declined ? 8 : 22}%, var(--nish-surface))` };
                const marks = calendarMarks(it);
                const body = (
                  <>
                    {marks.map((mk, j) => (
                      <CalendarMark key={j} mark={mk} compact />
                    ))}
                    <span className="truncate">{it.title}</span>
                  </>
                );
                return chipButtons ? (
                  <button
                    key={it.id}
                    type="button"
                    data-item={it.id}
                    data-hatched={it.hatched ? '' : undefined}
                    onClick={() => onItemClick?.(it.id)}
                    className={cn(cls, 'h-6 cursor-pointer outline-none hover:brightness-95 focus-visible:ring-2 focus-visible:ring-th-accent forced-colors:border forced-colors:border-[color:CanvasText]')}
                    style={style}
                  >
                    {body}
                  </button>
                ) : (
                  <span key={it.id} data-item={it.id} className={cn(cls, 'h-5')} style={style}>
                    {body}
                  </span>
                );
              };
              const moreText = extra > 0 ? t.calendarMore(extra) : null;
              if (!chipButtons) {
                return (
                  <div key={date} role="gridcell" aria-selected={isSel} className={cellClass}>
                    {selectBtn(
                      <>
                        {num}
                        <span className="mt-0.5 flex w-full min-w-0 flex-col gap-0.5" aria-hidden="true">
                          {shown.map(chip)}
                          {moreText && <span className="px-1 text-2xs font-medium text-th-hi2">{moreText}</span>}
                        </span>
                      </>,
                      'min-h-24 w-full gap-0 p-1',
                    )}
                  </div>
                );
              }
              return (
                <div key={date} role="gridcell" aria-selected={isSel} className={cn(cellClass, 'flex min-h-28 flex-col gap-0.5 p-1')}>
                  {selectBtn(num, 'w-fit rounded-full')}
                  {shown.map(chip)}
                  {moreText && (
                    <button
                      type="button"
                      onClick={() => onSelectDate?.(date)}
                      className="flex h-6 items-center rounded px-1 text-start text-2xs font-medium text-th-hi2 outline-none hover:bg-th-elevated focus-visible:ring-2 focus-visible:ring-th-accent"
                    >
                      {moreText}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

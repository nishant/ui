'use client';
import { useId, type ComponentPropsWithoutRef, type ReactNode, type Ref } from 'react';
import { cn } from '../cn';
import { getDefaultLocale } from '../format';
import { addDays, resolveLocale } from './calendar-classes';
import {
  calendarDays,
  calendarMarks,
  calendarToneColor,
  formatCalendarDay,
  formatCalendarTime,
  itemsOnDay,
  zonedDate,
  type CalendarDayEntry,
  type CalendarItem,
} from './calendar-items';
import { CalendarMark } from './calendar-mark';
import { useCalendarNow } from './calendar-now';
import { Skeleton } from './feedback';
import { useNishContext, useStrings } from './provider';
import { CALENDAR_VIEW_STRINGS } from './strings';

export interface AgendaListProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** The items to list. Each shows on every day it covers. */
  items: CalendarItem[];
  /** The first day to list (YYYY-MM-DD). */
  from: string;
  /** The last day to list (YYYY-MM-DD, included). */
  to: string;
  /** The IANA time zone times and days are read in, e.g. "America/Chicago". */
  timeZone: string;
  /** Locale of the times and day names. Default: the provider's locale, else the browser's. */
  locale?: string;
  /** 12 or 24 forces the clock; default the locale's habit. */
  hourCycle?: 12 | 24;
  /** The current time in epoch ms: picks Today and Tomorrow and draws the now marker. Default: the clock, once a minute. */
  now?: number;
  /** Makes each row a button; gets the item's id. */
  onItemClick?: (id: string) => void;
  /** Also list days with nothing on them. Default false; today always shows. */
  showEmptyDays?: boolean;
  /** Shown on a listed day with no items. Default: the calendarNothing string ("Nothing"). */
  emptyDay?: ReactNode;
  /** Accessible name of the list. */
  label: string;
  /** Show a skeleton instead. */
  loading?: boolean;
  /** Shown when no item falls in the range. Default: the calendarNothing string. */
  empty?: ReactNode;
  /** Merged onto the root's classes. */
  className?: string;
  /** The root div. */
  ref?: Ref<HTMLDivElement>;
}

/** @internal A tone bar that also shows the status by shape. */
export function ToneBar({ item, className }: { item: CalendarItem; className?: string }) {
  const color = calendarToneColor(item.tone);
  const tentative = item.status === 'tentative';
  const hatched = !!item.hatched && !tentative;
  return (
    <span
      aria-hidden="true"
      data-hatched={hatched ? '' : undefined}
      className={cn(
        'w-1 shrink-0 self-stretch rounded-full forced-colors:bg-[color:CanvasText]',
        tentative && 'border-2 border-dashed bg-transparent forced-colors:bg-transparent forced-colors:border-[color:CanvasText]',
        hatched && 'w-1.5',
        item.status === 'declined' && 'opacity-50',
        className,
      )}
      style={tentative ? { borderColor: color } : hatched ? { background: `repeating-linear-gradient(135deg, ${color} 0 3px, transparent 3px 6px)`, boxShadow: `inset 0 0 0 1px ${color}` } : { background: color }}
    />
  );
}

/** Days with sticky headers (Today, Tomorrow, then the weekday and date) and a row per item: its time range (or
 *  All day), a tone bar, the title and a meta line. Rows are 44px. A multi-day item shows on every day it covers
 *  with "Day 2 of 3"; today gets a now marker between rows. Tentative items have a dashed bar, declined ones are
 *  struck through and faded. The headers stick to the nearest scrolling ancestor. */
export function AgendaList({
  items,
  from,
  to,
  timeZone,
  locale,
  hourCycle,
  now: nowProp,
  onItemClick,
  showEmptyDays = false,
  emptyDay,
  label,
  loading,
  empty,
  className,
  ref,
  ...rest
}: AgendaListProps) {
  const t = useStrings(CALENDAR_VIEW_STRINGS);
  const config = useNishContext();
  const loc = resolveLocale(locale ?? config.locale ?? getDefaultLocale());
  const now = useCalendarNow(nowProp);
  const baseId = useId();

  if (loading) {
    return (
      <div {...rest} ref={ref} role="group" aria-busy="true" aria-label={label} className={cn('flex w-full flex-col gap-2', className)}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-11 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  const today = now != null ? zonedDate(now, timeZone) : null;
  const tomorrow = today ? addDays(today, 1) : null;
  const time = (ms: number) => formatCalendarTime(ms, timeZone, loc, hourCycle);
  const days = calendarDays(from, to).map((date) => ({ date, entries: itemsOnDay(items, date, timeZone) }));
  const total = days.reduce((n, d) => n + d.entries.length, 0);

  if (total === 0) {
    return (
      <div
        {...rest}
        ref={ref}
        role="group"
        aria-label={label}
        className={cn('flex min-h-24 w-full items-center justify-center rounded-xl text-sm text-th-hi3', className)}
      >
        {empty ?? t.calendarNothing}
      </div>
    );
  }

  const shown = days.filter((d) => d.entries.length > 0 || showEmptyDays || d.date === today);

  const timeText = (e: CalendarDayEntry): ReactNode => {
    if (e.allDayLike || (!e.startsToday && !e.endsToday)) return t.calendarAllDay;
    if (e.startsToday && e.endsToday) {
      return (
        <>
          <span className="block">{time(e.item.start)}</span>
          <span className="block text-th-hi3">{time(e.item.end)}</span>
        </>
      );
    }
    if (e.startsToday) return <span className="block">{time(e.item.start)} –</span>;
    return <span className="block">– {time(e.item.end)}</span>;
  };

  const nowMarker = (key: string) => (
    <li key={key} data-now="" className="relative flex h-3 items-center" aria-label={now != null ? t.calendarNow(time(now)) : undefined}>
      <span aria-hidden="true" className="absolute start-0 size-2 -translate-x-1/2 rounded-full bg-th-loss rtl:translate-x-1/2 forced-colors:bg-[color:Highlight]" />
      <span aria-hidden="true" className="h-0.5 w-full bg-th-loss forced-colors:bg-[color:Highlight]" />
    </li>
  );

  return (
    <div {...rest} ref={ref} role="group" aria-label={label} className={cn('w-full min-w-0', className)}>
      {shown.map(({ date, entries }) => {
        const headId = `${baseId}-${date}`;
        const head = date === today ? t.calendarToday : date === tomorrow ? t.calendarTomorrow : formatCalendarDay(date, loc, { weekday: 'long' });
        const sub = formatCalendarDay(date, loc, { month: 'short', day: 'numeric' });
        const isToday = date === today;
        let nowAt = -1;
        if (isToday && now != null) {
          nowAt = entries.findIndex((e) => !e.allDayLike && e.startsToday && e.item.start > now);
          if (nowAt < 0) nowAt = entries.length;
        }
        return (
          <section key={date} aria-labelledby={headId} data-date={date} data-today={isToday ? '' : undefined}>
            <h3
              id={headId}
              className="sticky top-0 z-[var(--nish-z-sticky,1)] flex items-baseline gap-2 border-b border-th-line bg-th-surface px-1 py-1.5 text-sm font-semibold text-th-hi"
            >
              <span className={cn(isToday && 'text-th-accent')}>{head}</span>
              <span className="text-xs font-normal text-th-hi3">{sub}</span>
            </h3>
            <ul className="py-1">
              {entries.length === 0 && (
                <>
                  {isToday && nowAt >= 0 && nowMarker('now')}
                  <li className="flex min-h-11 items-center px-1 text-sm text-th-hi3">{emptyDay ?? t.calendarNothing}</li>
                </>
              )}
              {entries.map((e, i) => {
                const { item } = e;
                const declined = item.status === 'declined';
                const note = item.status === 'tentative' ? t.calendarTentative : declined ? t.calendarDeclined : null;
                const span = e.dayCount > 1 ? t.calendarDayOf(e.dayIndex, e.dayCount) : null;
                const metaLine = [item.meta, span].filter(Boolean).join(' · ');
                const marks = calendarMarks(item);
                const body = (
                  <>
                    <span className="w-[4.75rem] shrink-0 text-xs leading-5 tabular-nums text-th-hi2">{timeText(e)}</span>
                    <ToneBar item={item} />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className={cn('truncate text-sm font-medium', declined ? 'text-th-hi2 line-through' : 'text-th-hi')}>{item.title}</span>
                      {marks.length > 0 ? (
                        <span className="flex min-w-0 items-center gap-1 text-xs text-th-hi3" data-marks="">
                          {marks.map((m, j) => (
                            <CalendarMark key={j} mark={m} />
                          ))}
                          {metaLine && <span className="min-w-0 truncate">{metaLine}</span>}
                        </span>
                      ) : (
                        metaLine && <span className="truncate text-xs text-th-hi3">{metaLine}</span>
                      )}
                      {note && <span className="sr-only">{note}</span>}
                    </span>
                  </>
                );
                const rowClass = 'flex min-h-11 w-full items-start gap-2.5 rounded-lg px-1 py-1.5 text-start';
                return [
                  i === nowAt ? nowMarker(`now-${i}`) : null,
                  <li key={`${item.id}-${i}`} data-item={item.id} data-status={item.status ?? 'confirmed'}>
                    {onItemClick ? (
                      <button
                        type="button"
                        className={cn(
                          rowClass,
                          'cursor-pointer outline-none hover:bg-th-elevated focus-visible:ring-2 focus-visible:ring-th-accent forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-[Highlight]',
                        )}
                        onClick={() => onItemClick(item.id)}
                      >
                        {body}
                      </button>
                    ) : (
                      <div className={rowClass}>{body}</div>
                    )}
                  </li>,
                ];
              })}
              {entries.length > 0 && nowAt === entries.length && nowMarker('now-end')}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

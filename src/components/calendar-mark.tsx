import type { ComponentPropsWithoutRef, Ref } from 'react';
import { cn } from '../cn';
import type { CalendarItemMark, CalendarMarkIcon, CalendarMarkTone } from './calendar-items';
import { AlertTriangleIcon, CarIcon, ClockIcon, InfoIcon, TimerIcon } from './icons';

const ICONS: Record<CalendarMarkIcon, typeof AlertTriangleIcon> = {
  alert: AlertTriangleIcon,
  timer: TimerIcon,
  clock: ClockIcon,
  car: CarIcon,
  info: InfoIcon,
};

// Badge's xs recipe and tones, inlined so the calendar views do not pull in every primitive's classes.
const TONE: Record<CalendarMarkTone, string> = {
  warn: 'border-th-warn/30 bg-th-warn-soft text-th-warn',
  loss: 'border-th-loss/30 bg-th-loss-soft text-th-loss',
  info: 'border-th-info/30 bg-th-info-soft text-th-info',
  accent: 'border-th-accent/30 bg-th-accent-soft text-th-accent',
  neutral: 'border-th-line bg-th-elevated text-th-hi2',
};

export interface CalendarMarkProps extends Omit<ComponentPropsWithoutRef<'span'>, 'children'> {
  /** The mark: a word, an icon (default 'alert') and a tone (default 'warn'). */
  mark: CalendarItemMark;
  /** Icon only, in a round chip; the word stays for screen readers and as the hover title. For grid cells where a word does not fit. */
  compact?: boolean;
  /** Merged onto the chip's classes. */
  className?: string;
  /** The chip. */
  ref?: Ref<HTMLSpanElement>;
}

/** A calendar mark: a small chip with an icon and a word ("Overlaps", "Tight") in a Badge tone. The views draw an item's
 *  `marks` with it; use it beside an event too (a details page, a card), so the mark looks the same everywhere. */
export function CalendarMark({ mark, compact = false, className, ref, ...rest }: CalendarMarkProps) {
  const Icon = ICONS[mark.icon ?? 'alert'] ?? AlertTriangleIcon;
  const tone = mark.tone ?? 'warn';
  return (
    <span
      ref={ref}
      data-mark={mark.icon ?? 'alert'}
      data-tone={tone}
      title={compact ? mark.label : undefined}
      {...rest}
      className={cn(
        'inline-flex shrink-0 items-center whitespace-nowrap rounded-full border font-medium forced-colors:border-[color:CanvasText]',
        compact ? 'size-4 justify-center' : 'gap-1 px-1.5 text-3xs leading-4',
        TONE[tone] ?? TONE.warn,
        className,
      )}
    >
      <Icon size={compact ? 10 : 11} className="shrink-0" />
      {compact ? <span className="sr-only">{mark.label}</span> : mark.label}
    </span>
  );
}

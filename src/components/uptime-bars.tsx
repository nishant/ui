import { type ComponentPropsWithoutRef, type CSSProperties, type Ref } from 'react';
import { cn } from '../cn';
import { FORCED_MARK, warnDev } from './display-classes';

// =====================================================================================
// UptimeBars
// =====================================================================================

/** One period (usually a day) in an UptimeBars row. */
export type UptimeBarState = 'up' | 'degraded' | 'down' | 'none';

export interface UptimeBarsProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'role'> {
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
  /** One state per period, oldest first, 1 to 120. More than 120 keeps the last 120. */
  values: readonly UptimeBarState[];
  /** Accessible name, e.g. "trackers.example.com, last 90 days". The counts are added to it. */
  label: string;
  /** Shown under the first bar, e.g. "90 days ago". */
  startLabel?: string;
  /** Shown under the last bar, e.g. "Today". */
  endLabel?: string;
  /** Height of the bars in px. Default 28, minimum 16. */
  height?: number;
}

/** The most bars a row draws; older values are dropped. */
const MAX_BARS = 120;
const DEFAULT_HEIGHT = 28;
const MIN_HEIGHT = 16;

const STATE_WORD: Record<UptimeBarState, string> = { up: 'up', degraded: 'degraded', down: 'down', none: 'no data' };

// Full literal class names, so Tailwind's scanner finds every one. Color is never the only
// signal: each state also has its own shape (see BAR_SHAPE).
const BAR_FILL: Record<UptimeBarState, string> = {
  up: cn('bg-th-ok-fill', FORCED_MARK),
  degraded: cn('bg-th-warn-fill', FORCED_MARK),
  down: cn('bg-th-loss-fill', FORCED_MARK),
  none: 'bg-th-ghost forced-colors:forced-color-adjust-none forced-colors:bg-[GrayText]',
};

// up: full height. degraded: two thirds. down: full height split by a 3px transparent band
// across the middle, a shape that survives a 2px-wide bar at 360px (a notch shrinks to a
// speck there, and loss and ok fills have nearly the same luminance). none: one quarter.
// The band is two rectangles in one polygon; the zero-width edges at x=0 leave the band empty.
const SPLIT_TOP = 'calc(50% - 1.5px)';
const SPLIT_BOTTOM = 'calc(50% + 1.5px)';
const BAR_SHAPE: Record<UptimeBarState, CSSProperties> = {
  up: { height: '100%' },
  degraded: { height: '66.667%' },
  down: {
    height: '100%',
    clipPath: `polygon(0 0, 100% 0, 100% ${SPLIT_TOP}, 0 ${SPLIT_TOP}, 0 ${SPLIT_BOTTOM}, 100% ${SPLIT_BOTTOM}, 100% 100%, 0 100%)`,
  },
  none: { height: '25%' },
};

function barHeight(height: number | undefined): number {
  if (height === undefined || !Number.isFinite(height)) return DEFAULT_HEIGHT;
  return Math.max(MIN_HEIGHT, height);
}

/** A row of thin bars, one per period (a day), colored and shaped by state: the 90-day
 *  uptime strip of a status page. It is one image to assistive tech, named
 *  `<label>: <n> up, <n> degraded, <n> down, <n> no data`; the bars are not focusable, and
 *  each has a `Day <i>: <state>` title for pointer hover. Bars share the width (at least 2px
 *  each with a 1px gap, so 90 bars need 269px); if the row is narrower still, the oldest
 *  bars are cut off, never today's. */
export function UptimeBars({
  values,
  label,
  startLabel,
  endLabel,
  height,
  className,
  ref,
  ...rest
}: UptimeBarsProps) {
  if (values.length > MAX_BARS) {
    warnDev(`UptimeBars: got ${values.length} values; only the last ${MAX_BARS} are drawn.`);
  }
  const shown = values.length > MAX_BARS ? values.slice(values.length - MAX_BARS) : values;
  const counts: Record<UptimeBarState, number> = { up: 0, degraded: 0, down: 0, none: 0 };
  for (const v of shown) counts[v] = (counts[v] ?? 0) + 1;
  const name = `${label}: ${counts.up} up, ${counts.degraded} degraded, ${counts.down} down, ${counts.none} no data`;
  const px = barHeight(height);
  const hasEnds = shown.length > 0 && (startLabel !== undefined || endLabel !== undefined);

  return (
    <div
      {...rest}
      ref={ref}
      role="img"
      aria-label={name}
      data-count={shown.length}
      className={cn('w-full min-w-0', className)}
    >
      {shown.length > 0 ? (
        <div
          data-uptime-row=""
          className="flex w-full items-end justify-end gap-px overflow-hidden"
          style={{ height: `${px}px` }}
        >
          {shown.map((state, i) => (
            <span
              key={i}
              data-state={state}
              title={`Day ${i + 1}: ${STATE_WORD[state]}`}
              className={cn('block min-w-[2px] flex-1 basis-0 rounded-[1px]', BAR_FILL[state])}
              style={BAR_SHAPE[state]}
            />
          ))}
        </div>
      ) : null}
      {hasEnds ? (
        <div aria-hidden="true" className="mt-1 flex items-start justify-between gap-3 text-xs text-th-hi3">
          <span className="min-w-0 [overflow-wrap:anywhere]">{startLabel}</span>
          <span className="min-w-0 text-end [overflow-wrap:anywhere]">{endLabel}</span>
        </div>
      ) : null}
    </div>
  );
}

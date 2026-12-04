'use client';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { cn } from '../cn';
import { isRtl } from './client';
import { mergeRefs } from './data-classes';

/** The color of a SwipeRow action: positive (done, archive), neutral (move, mark read) or warning (snooze, later). */
export type SwipeActionTone = 'positive' | 'neutral' | 'warning';

/** One side of a SwipeRow: what shows behind the row and what runs when it is swiped past the threshold. */
export interface SwipeAction {
  /** The word shown once the swipe passes the threshold ("Done", "Snooze"). */
  label: string;
  /** Icon shown behind the row from the first pixel of the swipe. */
  icon: ReactNode;
  /** Role color of the revealed area: positive, neutral or warning. */
  tone: SwipeActionTone;
  /** Runs once when the row is released past the threshold. */
  onAction: () => void;
}

export interface SwipeRowProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** The row itself. It moves with the finger; the action shows in the space it leaves. */
  children: ReactNode;
  /** Revealed by a swipe toward the end (right in LTR, left in RTL). */
  start?: SwipeAction;
  /** Revealed by a swipe toward the start (left in LTR, right in RTL). */
  end?: SwipeAction;
  /** The row does not move. */
  disabled?: boolean;
  /** Fraction of the row's width a swipe must pass to run the action. The threshold is the larger of this and 96px. Default 0.35. */
  threshold?: number;
  /** Called once when a horizontal swipe starts (after the first 10px), for example to close another open row. */
  onSwipeStart?: () => void;
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
}

/** Movement before a touch counts as a swipe or a scroll. */
const SLOP = 10;
/** The threshold never drops below this, so a narrow row still needs a deliberate swipe. */
const MIN_THRESHOLD = 96;
const SPRING_MS = 240;

type Side = 'start' | 'end';

interface Drag {
  pointerId: number;
  startX: number;
  startY: number;
  rtl: boolean;
  phase: 'pending' | 'active' | 'cancelled';
}

const TONE: Record<SwipeActionTone, { idle: string; armed: string }> = {
  positive: { idle: 'bg-th-ok-soft text-th-ok', armed: 'bg-th-ok-fill text-th-on-ok' },
  neutral: { idle: 'bg-th-info-soft text-th-info', armed: 'bg-th-info-fill text-th-on-info' },
  warning: { idle: 'bg-th-warn-soft text-th-warn', armed: 'bg-th-warn-fill text-th-on-warn' },
};

const SPRING = 'duration-[240ms] ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none';

/**
 * A list row that reveals an action when swiped sideways on a touch screen: Done to one side,
 * Snooze to the other. Touch and pen only (a mouse does nothing), vertical scrolling wins in the
 * first 10px, and a release past the threshold runs the action once. The row adds no keyboard
 * handling: the app must offer the same actions as buttons.
 */
export function SwipeRow({
  children,
  start,
  end,
  disabled = false,
  threshold = 0.35,
  onSwipeStart,
  className,
  ref,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onClickCapture,
  ...rest
}: SwipeRowProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const pointers = useRef(new Set<number>());
  const swiped = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const swipedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [view, setView] = useState<{ side: Side | null; armed: boolean }>({ side: null, armed: false });
  const viewRef = useRef(view);
  const mergedRef = useMemo(() => mergeRefs(rootRef, ref), [ref]);
  const enabled = !disabled && !!(start || end);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      clearTimeout(swipedTimer.current);
    },
    [],
  );

  const show = (side: Side | null, armed: boolean) => {
    if (viewRef.current.side === side && viewRef.current.armed === armed) return;
    viewRef.current = { side, armed };
    setView(viewRef.current);
  };

  const place = (dx: number) => {
    const root = rootRef.current;
    const content = contentRef.current;
    if (!root || !content) return;
    content.style.transform = dx === 0 ? '' : `translateX(${dx}px)`;
    root.style.setProperty('--nish-swipe-x', `${Math.abs(dx)}px`);
  };

  const limitFor = (width: number) => Math.max(width * threshold, MIN_THRESHOLD);

  /** The physical offset for a pointer at clientX, clamped to the sides that have an action. */
  const offsetFor = (d: Drag, clientX: number, width: number) => {
    let logical = (clientX - d.startX) * (d.rtl ? -1 : 1);
    if ((logical > 0 && !start) || (logical < 0 && !end)) logical = 0;
    logical = Math.max(-width, Math.min(width, logical));
    return { logical, physical: d.rtl ? -logical : logical };
  };

  const springBack = () => {
    const root = rootRef.current;
    clearTimeout(timer.current);
    if (!root) return;
    root.setAttribute('data-springing', '');
    root.setAttribute('data-state', 'idle');
    show(viewRef.current.side, false);
    place(0);
    timer.current = setTimeout(() => {
      root.removeAttribute('data-springing');
      root.style.removeProperty('--nish-swipe-x');
      show(null, false);
    }, SPRING_MS + 20);
  };

  const handleDown = (e: PointerEvent<HTMLDivElement>) => {
    onPointerDown?.(e);
    // A new gesture: a touch or pen swipe that springs back fires no click, so the flag from
    // the last swipe must not swallow this tap.
    swiped.current = false;
    if (!enabled || e.pointerType === 'mouse') return;
    pointers.current.add(e.pointerId);
    if (drag.current) {
      // A second finger: this is a pinch or a stray touch, not a swipe.
      const wasActive = drag.current.phase === 'active';
      drag.current.phase = 'cancelled';
      if (wasActive) springBack();
      return;
    }
    if (pointers.current.size > 1) return;
    clearTimeout(timer.current);
    rootRef.current?.removeAttribute('data-springing');
    drag.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      rtl: isRtl(e.currentTarget),
      phase: 'pending',
    };
  };

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(e);
    const d = drag.current;
    const root = rootRef.current;
    if (!d || !root || d.pointerId !== e.pointerId || d.phase === 'cancelled') return;
    if (d.phase === 'pending') {
      const ax = Math.abs(e.clientX - d.startX);
      const ay = Math.abs(e.clientY - d.startY);
      if (Math.max(ax, ay) < SLOP) return;
      if (ay >= ax) {
        d.phase = 'cancelled';
        return;
      }
      d.phase = 'active';
      root.setAttribute('data-state', 'swiping');
      try {
        root.setPointerCapture(e.pointerId);
      } catch {
        // The pointer is already gone; the up or cancel event ends the gesture.
      }
      onSwipeStart?.();
    }
    const width = root.offsetWidth || 1;
    const { logical, physical } = offsetFor(d, e.clientX, width);
    place(physical);
    show(logical > 0 ? 'start' : logical < 0 ? 'end' : null, Math.abs(logical) >= limitFor(width));
  };

  const finish = (e: PointerEvent<HTMLDivElement>, release: boolean) => {
    pointers.current.delete(e.pointerId);
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) {
      if (pointers.current.size === 0 && d?.phase === 'cancelled') drag.current = null;
      return;
    }
    if (d.phase === 'cancelled' && pointers.current.size > 0) return;
    drag.current = null;
    if (d.phase !== 'active') return;
    // Swallow only a click fired by this same gesture: it arrives right after the up, before
    // the next task runs.
    swiped.current = true;
    clearTimeout(swipedTimer.current);
    swipedTimer.current = setTimeout(() => {
      swiped.current = false;
    }, 0);
    const root = rootRef.current;
    const width = root?.offsetWidth || 1;
    const { logical } = offsetFor(d, e.clientX, width);
    const action = logical > 0 ? start : end;
    springBack();
    if (release && action && Math.abs(logical) >= limitFor(width)) action.onAction();
  };

  const handleUp = (e: PointerEvent<HTMLDivElement>) => {
    onPointerUp?.(e);
    finish(e, true);
  };

  const handleCancel = (e: PointerEvent<HTMLDivElement>) => {
    onPointerCancel?.(e);
    finish(e, false);
  };

  // A swipe that ends over a link or button inside the row must not also click it.
  const handleClickCapture = (e: MouseEvent<HTMLDivElement>) => {
    if (swiped.current) {
      swiped.current = false;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    onClickCapture?.(e);
  };

  if (!enabled) {
    return (
      <div
        ref={mergedRef}
        data-state="idle"
        data-disabled={disabled ? '' : undefined}
        className={cn('relative', className)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onClickCapture={onClickCapture}
        {...rest}
      >
        {children}
      </div>
    );
  }

  const action = view.side === 'start' ? start : view.side === 'end' ? end : undefined;
  return (
    <div
      ref={mergedRef}
      data-state="idle"
      className={cn('group/swipe relative touch-pan-y overflow-hidden', className)}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerCancel={handleCancel}
      onClickCapture={handleClickCapture}
      {...rest}
    >
      {action ? (
        <div
          aria-hidden="true"
          data-swipe-action={view.side}
          data-armed={view.armed ? '' : undefined}
          className={cn(
            'absolute inset-y-0 flex w-[var(--nish-swipe-x,0px)] items-center gap-2 overflow-hidden whitespace-nowrap px-4 text-sm font-medium',
            'transition-colors group-data-[springing]/swipe:transition-[width,background-color] motion-reduce:transition-none',
            SPRING,
            view.side === 'start' ? 'start-0 justify-start' : 'end-0 justify-end',
            view.armed ? TONE[action.tone].armed : TONE[action.tone].idle,
            view.armed && 'forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]',
          )}
        >
          {view.side === 'end' && view.armed ? <span data-swipe-label="">{action.label}</span> : null}
          <span className="flex shrink-0 items-center">{action.icon}</span>
          {view.side === 'start' && view.armed ? <span data-swipe-label="">{action.label}</span> : null}
        </div>
      ) : null}
      <div
        ref={contentRef}
        data-swipe-content=""
        className={cn('relative group-data-[state=swiping]/swipe:will-change-transform group-data-[springing]/swipe:transition-transform', SPRING)}
      >
        {children}
      </div>
    </div>
  );
}

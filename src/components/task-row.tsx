'use client';
import { useEffect, useState, type ComponentPropsWithoutRef, type ReactNode, type Ref } from 'react';
import { cn } from '../cn';
import { LoaderIcon } from './icons';
import { Badge } from './primitives';
import { Progress } from './progress';
import { useStrings } from './provider';
import { CHAT_STRINGS } from './strings';
import { formatElapsed, taskStateTone, type TaskRowState } from './task-row-classes';

export { formatElapsed, taskStateTone } from './task-row-classes';
export type { TaskRowState } from './task-row-classes';

export interface TaskRowProps extends Omit<ComponentPropsWithoutRef<'div'>, 'title' | 'children' | 'onClick'> {
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
  /** A 16px icon at the start. */
  icon?: ReactNode;
  /** What the task is ("Mail sync"). */
  title: ReactNode;
  /** A quieter line, truncated to one line ("12,400 of 30,000 messages"). */
  detail?: ReactNode;
  /** running, queued, waiting, done or failed: the state pill. */
  state: TaskRowState;
  /** Epoch ms when it started; with no endedAt, the elapsed time ticks once a second while running. */
  startedAt?: number | null;
  /** Epoch ms when it ended; the elapsed time is endedAt - startedAt. */
  endedAt?: number | null;
  /** The clock (epoch ms). Default: the browser's clock, read after mount and once a second while running, so the
   *  server and the first client render show no ticking time. */
  now?: number;
  /** 0 to 1: a progress bar under the row. null or omitted: no bar (a running task shows a spinner instead). */
  progress?: number | null;
  /** Makes the row a link. */
  href?: string;
  /** Makes the row a button (ignored with href). */
  onClick?: () => void;
}

/** One background task in a list: an icon, the title, a truncated detail, a state pill, the elapsed time (`2m
 *  14s`, ticking once a second while running) and a progress bar when `progress` is a number. A running task with
 *  no progress shows a spinner (still under reduced motion). 44px or taller; a link with `href`, a button with
 *  `onClick`. The root carries `data-state`. */
export function TaskRow({ icon, title, detail, state, startedAt, endedAt, now, progress, href, onClick, className, ref, ...rest }: TaskRowProps) {
  const strings = useStrings(CHAT_STRINGS);
  const [clock, setClock] = useState<number | undefined>(undefined);
  const running = state === 'running';
  const ticking = running && now === undefined && typeof startedAt === 'number' && endedAt == null;
  useEffect(() => {
    if (!ticking) return;
    const tick = () => setClock(Date.now());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [ticking]);
  const end = endedAt ?? now ?? (ticking ? clock : undefined);
  const elapsed = typeof startedAt === 'number' && typeof end === 'number' ? formatElapsed(end - startedAt) : null;
  const stateLabel =
    state === 'running'
      ? strings.chatTaskRunning
      : state === 'queued'
        ? strings.chatTaskQueued
        : state === 'waiting'
          ? strings.chatTaskWaiting
          : state === 'done'
            ? strings.chatTaskDone
            : strings.chatTaskFailed;
  const hasProgress = typeof progress === 'number' && Number.isFinite(progress);
  const titleText = typeof title === 'string' ? title : '';

  const row = (
    <span className="flex min-w-0 items-center gap-3">
      {icon != null ? (
        <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-md bg-th-elevated text-th-hi3 [&>svg]:size-4">
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-th-hi">{title}</span>
        {detail != null ? <span className="block truncate text-xs text-th-hi3">{detail}</span> : null}
      </span>
      <span className="flex shrink-0 items-center gap-2">
        {running && !hasProgress ? (
          <LoaderIcon size={14} aria-hidden="true" data-task-spinner="" className="animate-spin text-th-accent motion-reduce:animate-none" />
        ) : null}
        {elapsed ? <span className="text-xs tabular-nums text-th-hi3">{elapsed}</span> : null}
        <Badge tone={taskStateTone(state)} size="xs">
          {stateLabel}
        </Badge>
      </span>
    </span>
  );

  const rowClass = 'flex min-h-11 w-full min-w-0 flex-col justify-center px-3 py-2 text-start';
  const interactive =
    'rounded-lg transition-colors hover:bg-th-elevated focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-th-accent';
  return (
    <div ref={ref} data-state={state} className={cn('min-w-0', className)} {...rest}>
      {href ? (
        <a href={href} className={cn(rowClass, interactive)}>
          {row}
        </a>
      ) : onClick ? (
        <button type="button" onClick={onClick} className={cn(rowClass, interactive)}>
          {row}
        </button>
      ) : (
        <div className={rowClass}>{row}</div>
      )}
      {hasProgress ? (
        <Progress
          value={Math.min(1, Math.max(0, progress)) * 100}
          size="xs"
          tone={state === 'failed' ? 'loss' : 'accent'}
          aria-label={strings.chatTaskProgress(titleText || stateLabel)}
          className={cn('-mt-1 px-3 pb-2', icon != null && 'ps-14')}
        />
      ) : null}
    </div>
  );
}

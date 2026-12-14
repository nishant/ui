'use client';
import { useRef, useState, type ComponentPropsWithoutRef, type ReactNode, type Ref } from 'react';
import { cn } from '../cn';
import { useIsoLayoutEffect } from './client';
import { MusicIcon, PauseIcon, PlayIcon, RepeatIcon, ShuffleIcon, SkipBackIcon, SkipForwardIcon } from './icons';
import { MediaThumb } from './media';
import { IconButton } from './primitives';
import { Progress } from './progress';
import { useStrings } from './provider';
import { Slider } from './slider';
import { PLAYER_STRINGS } from './strings';

// What plays now: cover, title, a position that moves between reads, and the transport buttons.
// It holds no player: the app passes what its player last said and handles the presses.

export type NowPlayingRepeat = 'off' | 'all' | 'one';

export interface NowPlayingProps extends Omit<ComponentPropsWithoutRef<'div'>, 'title' | 'children'> {
  /** The track or episode. Wraps to two lines; one line when `compact`. Pass a link to make it one. */
  title: ReactNode;
  /** The line under the title: the artist or show. */
  subtitle?: ReactNode;
  /** A third, quieter line: the album. Not shown when `compact`. */
  detail?: ReactNode;
  /** The cover. Relative and http(s) URLs load; anything else shows the fallback. */
  artUrl?: string;
  /** Alternative text for the cover. Empty by default: the title already names it. */
  artAlt?: string;
  /** Shown when there is no cover. Default: a music note. */
  fallback?: ReactNode;
  /** Whether it plays now. The position moves by itself while true. */
  playing: boolean;
  /** The position in ms at the last read. Null or omitted hides the position. */
  positionMs?: number | null;
  /** When `positionMs` was read (`Date.now()` in this browser). Default: when the prop changed. Pass it, so a read that answers the same position twice is taken as new. */
  positionAt?: number;
  /** The length in ms. Null or omitted hides the position. */
  durationMs?: number | null;
  /** Called with the chosen position in ms. Without it the position is a plain bar. */
  onSeek?: (positionMs: number) => void;
  /** Called by the play and pause button. Without it there is no such button. */
  onTogglePlay?: () => void;
  /** Called by the previous button. Without it there is no such button. */
  onPrevious?: () => void;
  /** Called by the next button. Without it there is no such button. */
  onNext?: () => void;
  /** Whether shuffle is on. */
  shuffle?: boolean;
  /** Called with the new state. Without it there is no shuffle button. */
  onShuffleChange?: (on: boolean) => void;
  /** The repeat mode. Default 'off'. */
  repeat?: NowPlayingRepeat;
  /** Called with the next mode: off, all, one, off. Without it there is no repeat button. */
  onRepeatChange?: (mode: NowPlayingRepeat) => void;
  /** Turns off every control, for a device that takes no commands. */
  disabled?: boolean;
  /** A control or text for where it plays: a device picker button. */
  device?: ReactNode;
  /** More controls at the end of the bottom line: like, open in the app. */
  actions?: ReactNode;
  /** One row for a widget: a small cover, the title, play and next, and a thin bar. */
  compact?: boolean;
  /** The wrapper element. */
  ref?: Ref<HTMLDivElement>;
}

const NEXT_REPEAT: Record<NowPlayingRepeat, NowPlayingRepeat> = { off: 'all', all: 'one', one: 'off' };

/** 65 -> "1:05", 3665 -> "1:01:05". */
function clock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

const usable = (n: number | null | undefined): n is number => typeof n === 'number' && Number.isFinite(n);

/** The position in whole seconds, moving while `playing`. The first render is the position as given. */
function usePosition(positionMs: number, positionAt: number | undefined, durationMs: number, playing: boolean): [number, (ms: number) => void] {
  const at = (ms: number) => Math.floor(Math.min(Math.max(ms, 0), durationMs) / 1000);
  const [seconds, setSeconds] = useState(() => at(positionMs));
  const base = useRef<{ ms: number; at: number; playing: boolean } | null>(null);
  const now = () => {
    const b = base.current;
    if (!b) return positionMs;
    return b.ms + (b.playing ? Math.max(0, Date.now() - b.at) : 0);
  };
  // Play or pause with no new read: keep what is shown and go on (or stop) from there.
  useIsoLayoutEffect(() => {
    if (base.current) base.current = { ms: now(), at: Date.now(), playing };
  }, [playing]);
  // A new read wins over both.
  useIsoLayoutEffect(() => {
    base.current = { ms: positionMs, at: positionAt ?? Date.now(), playing };
    setSeconds(at(now()));
  }, [positionMs, positionAt, durationMs]);
  useIsoLayoutEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setSeconds(at(now())), 500);
    return () => clearInterval(id);
  }, [playing, positionMs, positionAt, durationMs]);
  const jump = (ms: number) => {
    base.current = { ms, at: Date.now(), playing };
    setSeconds(at(ms));
  };
  return [seconds, jump];
}

function Position({
  positionMs,
  positionAt,
  durationMs,
  playing,
  onSeek,
  disabled,
  compact,
}: Pick<NowPlayingProps, 'positionAt' | 'playing' | 'onSeek' | 'disabled' | 'compact'> & { positionMs: number; durationMs: number }) {
  const t = useStrings(PLAYER_STRINGS);
  const [live, jump] = usePosition(positionMs, positionAt, durationMs, playing);
  // The thumb under a finger wins over the clock and over a new read until it is let go.
  const [drag, setDrag] = useState<number | null>(null);
  const total = Math.floor(durationMs / 1000);
  const shown = drag ?? live;
  const say = (v: number) => t.playerPositionOf(clock(v), clock(total));
  if (compact || !onSeek) {
    return (
      <div className="grid gap-1">
        <Progress value={Math.min(shown, total)} max={total} size="xs" aria-label={t.playerPosition} formatValue={say} />
        {compact ? null : <Times shown={shown} total={total} />}
      </div>
    );
  }
  return (
    <div className="grid">
      <Slider
        aria-label={t.playerPosition}
        // The track lines up with the times under it.
        className="-mx-2.5 w-auto"
        min={0}
        max={total}
        value={Math.min(shown, total)}
        disabled={disabled}
        formatValue={say}
        onValueChange={setDrag}
        onValueCommit={(v) => {
          if (drag === null && v === live) return;
          jump(v * 1000);
          setDrag(null);
          onSeek(v * 1000);
        }}
      />
      <Times shown={shown} total={total} />
    </div>
  );
}

function Times({ shown, total }: { shown: number; total: number }) {
  return (
    <div aria-hidden="true" className="flex justify-between text-xs tabular-nums text-th-hi3">
      <span>{clock(shown)}</span>
      <span>{clock(total)}</span>
    </div>
  );
}

/** What plays now: the cover, the title, a position that moves between reads, and play, skip, shuffle and repeat. */
export function NowPlaying({
  title,
  subtitle,
  detail,
  artUrl,
  artAlt,
  fallback,
  playing,
  positionMs,
  positionAt,
  durationMs,
  onSeek,
  onTogglePlay,
  onPrevious,
  onNext,
  shuffle = false,
  onShuffleChange,
  repeat = 'off',
  onRepeatChange,
  disabled = false,
  device,
  actions,
  compact = false,
  className,
  ref,
  ...rest
}: NowPlayingProps) {
  const t = useStrings(PLAYER_STRINGS);
  const position =
    usable(positionMs) && usable(durationMs) && durationMs >= 1000 ? (
      <Position
        positionMs={positionMs}
        positionAt={positionAt}
        durationMs={durationMs}
        playing={playing}
        onSeek={onSeek}
        disabled={disabled}
        compact={compact}
      />
    ) : null;
  const root = {
    role: 'group',
    'aria-label': t.player,
    'data-state': playing ? 'playing' : 'paused',
    'data-disabled': disabled ? '' : undefined,
    ...rest,
    ref,
  } as const;
  const toggle = onTogglePlay ? (
    <IconButton
      label={playing ? t.playerPause : t.playerPlay}
      variant={compact ? 'ghost' : 'soft'}
      disabled={disabled}
      onClick={onTogglePlay}
      className={compact ? 'size-11' : 'size-12 rounded-full'}
    >
      {playing ? <PauseIcon size={compact ? 18 : 22} /> : <PlayIcon size={compact ? 18 : 22} />}
    </IconButton>
  ) : null;
  const next = onNext ? (
    <IconButton label={t.playerNext} disabled={disabled} onClick={onNext} className="size-11">
      <SkipForwardIcon size={compact ? 18 : 20} className="rtl:-scale-x-100" />
    </IconButton>
  ) : null;

  if (compact) {
    return (
      <div {...root} className={cn('grid w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-1.5', className)}>
        <div className="flex min-w-0 items-center gap-2.5">
          <MediaThumb src={artUrl} alt={artAlt} shape="square" size="md" fallback={fallback ?? <MusicIcon size={20} />} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium text-th-hi"><bdi>{title}</bdi></div>
            {subtitle ? <div className="truncate text-xs text-th-hi2"><bdi>{subtitle}</bdi></div> : null}
          </div>
          {toggle || next ? (
            <div className="flex shrink-0 items-center">
              {toggle}
              {next}
            </div>
          ) : null}
        </div>
        {position}
        {device || actions ? (
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">{device}</div>
            {actions ? <div className="flex shrink-0 items-center gap-1">{actions}</div> : null}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div {...root} className={cn('grid w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-3', className)}>
      <div className="flex min-w-0 items-center gap-4">
        <MediaThumb
          src={artUrl}
          alt={artAlt}
          shape="square"
          fallback={fallback ?? <MusicIcon className="size-8!" />}
          className="size-24 min-[480px]:size-32"
        />
        <div className="grid min-w-0 flex-1 gap-0.5">
          <div className="line-clamp-2 text-lg font-semibold text-th-hi wrap-anywhere"><bdi>{title}</bdi></div>
          {subtitle ? <div className="line-clamp-2 text-sm text-th-hi2 wrap-anywhere"><bdi>{subtitle}</bdi></div> : null}
          {detail ? <div className="truncate text-xs text-th-hi3"><bdi>{detail}</bdi></div> : null}
        </div>
      </div>
      {position}
      {toggle || next || onPrevious || onShuffleChange || onRepeatChange ? (
        <div className="mx-auto flex w-full max-w-xs items-center justify-evenly">
          {onShuffleChange ? (
            <IconButton label={t.playerShuffle} active={shuffle} disabled={disabled} onClick={() => onShuffleChange(!shuffle)} className="size-11">
              <ShuffleIcon size={18} />
            </IconButton>
          ) : null}
          {onPrevious ? (
            <IconButton label={t.playerPrevious} disabled={disabled} onClick={onPrevious} className="size-11">
              <SkipBackIcon size={20} className="rtl:-scale-x-100" />
            </IconButton>
          ) : null}
          {toggle}
          {next}
          {onRepeatChange ? (
            <IconButton
              label={t.playerRepeat(repeat)}
              active={repeat !== 'off'}
              disabled={disabled}
              onClick={() => onRepeatChange(NEXT_REPEAT[repeat])}
              className="size-11"
            >
              <RepeatIcon one={repeat === 'one'} size={18} />
            </IconButton>
          ) : null}
        </div>
      ) : null}
      {device || actions ? (
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">{device}</div>
          {actions ? <div className="flex shrink-0 items-center gap-1">{actions}</div> : null}
        </div>
      ) : null}
    </div>
  );
}

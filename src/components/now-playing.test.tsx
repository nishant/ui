import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NowPlaying, type NowPlayingProps } from './now-playing';
import { NishProvider } from './provider';

const T0 = 1_800_000_000_000;
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const base: NowPlayingProps = { title: 'Song', playing: true, positionMs: 10_000, durationMs: 200_000 };
const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const bar = () => screen.getByRole('progressbar').getAttribute('aria-valuetext');
const thumb = () => screen.getByRole('slider');

describe('NowPlaying position', () => {
  it('moves while playing and stops at the end', () => {
    render(<NowPlaying {...base} />);
    expect(bar()).toBe('0:10 of 3:20');
    tick(5000);
    expect(bar()).toBe('0:15 of 3:20');
    tick(600_000);
    expect(bar()).toBe('3:20 of 3:20');
  });
  it('stands still while paused', () => {
    render(<NowPlaying {...base} playing={false} />);
    tick(60_000);
    expect(bar()).toBe('0:10 of 3:20');
  });
  it('pausing with no new read keeps the place, and playing goes on from it', () => {
    const { rerender } = render(<NowPlaying {...base} />);
    tick(5000);
    rerender(<NowPlaying {...base} playing={false} />);
    tick(30_000);
    expect(bar()).toBe('0:15 of 3:20');
    rerender(<NowPlaying {...base} />);
    tick(2000);
    expect(bar()).toBe('0:17 of 3:20');
  });
  it('a read that answers the same position again is new when positionAt says so', () => {
    const { rerender } = render(<NowPlaying {...base} positionAt={T0} />);
    tick(5000);
    rerender(<NowPlaying {...base} positionAt={T0 + 5000} />);
    expect(bar()).toBe('0:10 of 3:20');
  });
  it('counts the time since positionAt, and never a time ahead of now', () => {
    const { rerender } = render(<NowPlaying {...base} positionAt={T0 - 3000} />);
    expect(bar()).toBe('0:13 of 3:20');
    rerender(<NowPlaying {...base} positionAt={T0 + 60_000} />);
    expect(bar()).toBe('0:10 of 3:20');
  });
  it('shows hours', () => {
    render(<NowPlaying {...base} positionMs={3_665_000} durationMs={7_200_000} playing={false} />);
    expect(bar()).toBe('1:01:05 of 2:00:00');
  });
  it.each([
    [null, 1000],
    [1000, null],
    [Number.NaN, 5000],
    [0, 0],
  ])('has no position for %s of %s', (positionMs, durationMs) => {
    render(<NowPlaying {...base} positionMs={positionMs} durationMs={durationMs} onSeek={() => undefined} />);
    expect(screen.queryByRole('slider')).toBeNull();
    expect(screen.queryByRole('progressbar')).toBeNull();
  });
  it('leaves no timer behind', () => {
    const { unmount } = render(<NowPlaying {...base} />);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('NowPlaying seek', () => {
  it('a key press seeks once and the position goes on from there', () => {
    const onSeek = vi.fn();
    render(<NowPlaying {...base} onSeek={onSeek} />);
    expect(thumb().getAttribute('aria-label')).toBe('Position');
    fireEvent.keyDown(thumb(), { key: 'PageUp' });
    expect(onSeek).toHaveBeenCalledTimes(1);
    expect(onSeek).toHaveBeenCalledWith(20_000);
    tick(2000);
    expect(thumb().getAttribute('aria-valuetext')).toBe('0:22 of 3:20');
  });
  it('a drag seeks only when let go, and a new read does not pull the thumb away', () => {
    const onSeek = vi.fn();
    const { container, rerender } = render(<NowPlaying {...base} onSeek={onSeek} />);
    const track = thumb().parentElement!;
    track.getBoundingClientRect = () => ({ left: 0, width: 200, right: 200, top: 0, bottom: 6, height: 6, x: 0, y: 0, toJSON: () => ({}) });
    const slider = track.parentElement!;
    fireEvent.pointerDown(slider, { button: 0, clientX: 100, pointerId: 1 });
    rerender(<NowPlaying {...base} positionMs={12_000} onSeek={onSeek} />);
    tick(1000);
    expect(thumb().getAttribute('aria-valuenow')).toBe('100');
    expect(onSeek).not.toHaveBeenCalled();
    fireEvent.pointerMove(slider, { clientX: 150, pointerId: 1 });
    fireEvent.pointerUp(slider, { clientX: 150, pointerId: 1 });
    expect(onSeek.mock.calls).toEqual([[150_000]]);
    expect(container.textContent).toContain('2:30');
  });
  it('disabled takes no keys', () => {
    const onSeek = vi.fn();
    render(<NowPlaying {...base} onSeek={onSeek} disabled />);
    fireEvent.keyDown(thumb(), { key: 'ArrowRight' });
    expect(onSeek).not.toHaveBeenCalled();
  });
});

describe('NowPlaying controls', () => {
  it('shows only the buttons it has handlers for', () => {
    render(<NowPlaying {...base} />);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });
  it('calls each handler', () => {
    const f = { onTogglePlay: vi.fn(), onPrevious: vi.fn(), onNext: vi.fn(), onShuffleChange: vi.fn(), onRepeatChange: vi.fn() };
    const { rerender } = render(<NowPlaying {...base} {...f} />);
    for (const name of ['Pause', 'Previous', 'Next', 'Shuffle', 'Repeat: off']) fireEvent.click(screen.getByRole('button', { name }));
    expect(f.onTogglePlay).toHaveBeenCalledTimes(1);
    expect(f.onPrevious).toHaveBeenCalledTimes(1);
    expect(f.onNext).toHaveBeenCalledTimes(1);
    expect(f.onShuffleChange).toHaveBeenCalledWith(true);
    expect(f.onRepeatChange).toHaveBeenLastCalledWith('all');
    rerender(<NowPlaying {...base} {...f} playing={false} shuffle repeat="all" />);
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Shuffle' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Repeat: all' }));
    expect(f.onRepeatChange).toHaveBeenLastCalledWith('one');
    rerender(<NowPlaying {...base} {...f} repeat="one" />);
    fireEvent.click(screen.getByRole('button', { name: 'Repeat: this one' }));
    expect(f.onRepeatChange).toHaveBeenLastCalledWith('off');
  });
  it('disabled turns every button off', () => {
    const f = () => undefined;
    render(<NowPlaying {...base} disabled onTogglePlay={f} onPrevious={f} onNext={f} onShuffleChange={f} onRepeatChange={f} />);
    for (const b of screen.getAllByRole('button')) expect((b as HTMLButtonElement).disabled).toBe(true);
  });
  it('compact keeps play and next, with a plain bar', () => {
    const f = () => undefined;
    render(<NowPlaying {...base} compact detail="Album" onSeek={f} onTogglePlay={f} onPrevious={f} onNext={f} onShuffleChange={f} />);
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Pause', 'Next']);
    expect(screen.queryByRole('slider')).toBeNull();
    expect(bar()).toBe('0:10 of 3:20');
    expect(screen.queryByText('Album')).toBeNull();
  });
});

describe('NowPlaying root', () => {
  it('is a named group with ref, className, rest and state', () => {
    const ref = createRef<HTMLDivElement>();
    render(<NowPlaying {...base} ref={ref} className="extra gap-8" data-x="1" device="Desk" actions={<b>Like</b>} artUrl="javascript:alert(1)" />);
    const g = screen.getByRole('group', { name: 'Player' });
    expect(ref.current).toBe(g);
    expect(g.className).toContain('extra');
    expect(g.className).not.toContain('gap-3');
    expect(g.dataset.x).toBe('1');
    expect(g.dataset.state).toBe('playing');
    expect(g.querySelector('img')).toBeNull();
    expect(screen.getByText('Desk')).toBeTruthy();
    expect(screen.getByText('Like')).toBeTruthy();
  });
  it('takes its words from the provider', () => {
    render(
      <NishProvider strings={{ player: 'Lecteur', playerPause: 'Pauser', playerPositionOf: (a, b) => `${a} sur ${b}` }}>
        <NowPlaying {...base} onTogglePlay={() => undefined} />
      </NishProvider>,
    );
    expect(screen.getByRole('group', { name: 'Lecteur' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pauser' })).toBeTruthy();
    expect(bar()).toBe('0:10 sur 3:20');
  });
});

import { createRef } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SwipeRow, type SwipeAction } from './swipe-row';

const rtl = vi.hoisted(() => ({ on: false }));
vi.mock('./client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./client')>()),
  isRtl: () => rtl.on,
}));

const WIDTH = 400; // threshold: max(0.35 * 400, 96) = 140px
const realWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');

beforeEach(() => {
  rtl.on = false;
  vi.useFakeTimers();
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => WIDTH });
});

afterEach(() => {
  vi.useRealTimers();
  if (realWidth) Object.defineProperty(HTMLElement.prototype, 'offsetWidth', realWidth);
});

const touch = { pointerType: 'touch', pointerId: 1 };

function setup(props: Partial<Parameters<typeof SwipeRow>[0]> = {}) {
  const done = vi.fn();
  const snooze = vi.fn();
  const start: SwipeAction = { label: 'Done', icon: <svg data-testid="done-icon" />, tone: 'positive', onAction: done };
  const end: SwipeAction = { label: 'Snooze', icon: <svg data-testid="snooze-icon" />, tone: 'warning', onAction: snooze };
  const utils = render(
    <SwipeRow data-testid="row" start={start} end={end} {...props}>
      <button type="button">Package out for delivery</button>
    </SwipeRow>,
  );
  const row = screen.getByTestId('row');
  const content = row.querySelector<HTMLElement>('[data-swipe-content]')!;
  return { ...utils, row, content, done, snooze };
}

/** Down at x=0, then moves to each x, then up (or cancel) at the last x. */
function swipe(row: HTMLElement, xs: number[], opts: { pointerId?: number; pointerType?: string; y?: number; end?: 'up' | 'cancel' } = {}) {
  const p = { pointerType: opts.pointerType ?? 'touch', pointerId: opts.pointerId ?? 1 };
  fireEvent.pointerDown(row, { ...p, clientX: 0, clientY: 0 });
  for (const x of xs) fireEvent.pointerMove(row, { ...p, clientX: x, clientY: opts.y ?? 0 });
  const last = xs[xs.length - 1] ?? 0;
  if (opts.end === 'cancel') fireEvent.pointerCancel(row, { ...p, clientX: last, clientY: 0 });
  else fireEvent.pointerUp(row, { ...p, clientX: last, clientY: 0 });
}

describe('SwipeRow', () => {
  it('passes ref, className and rest to the root and renders the children', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <SwipeRow ref={ref} className="extra" id="r1" data-x="y" aria-label="Row" start={{ label: 'Done', icon: null, tone: 'positive', onAction: () => {} }}>
        <span>Build failed</span>
      </SwipeRow>,
    );
    expect(ref.current?.id).toBe('r1');
    expect(ref.current?.className).toContain('extra');
    expect(ref.current?.className).toContain('touch-pan-y');
    expect(ref.current?.getAttribute('data-x')).toBe('y');
    expect(ref.current?.getAttribute('aria-label')).toBe('Row');
    expect(screen.getByText('Build failed')).toBeTruthy();
  });

  it('shows the action under the threshold without the label, and fills and labels it past the threshold', () => {
    const { row, content } = setup();
    fireEvent.pointerDown(row, { ...touch, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(row, { ...touch, clientX: 60, clientY: 0 });
    expect(content.style.transform).toBe('translateX(60px)');
    expect(row.getAttribute('data-state')).toBe('swiping');
    let layer = row.querySelector('[data-swipe-action]')!;
    expect(layer.getAttribute('data-swipe-action')).toBe('start');
    expect(layer.getAttribute('aria-hidden')).toBe('true');
    expect(layer.hasAttribute('data-armed')).toBe(false);
    expect(layer.className).toContain('bg-th-ok-soft');
    expect(screen.queryByText('Done')).toBeNull();
    expect(row.style.getPropertyValue('--nish-swipe-x')).toBe('60px');

    fireEvent.pointerMove(row, { ...touch, clientX: 150, clientY: 0 });
    layer = row.querySelector('[data-swipe-action]')!;
    expect(layer.hasAttribute('data-armed')).toBe(true);
    expect(layer.className).toContain('bg-th-ok-fill');
    expect(layer.className).toContain('text-th-on-ok');
    expect(screen.getByText('Done')).toBeTruthy();
  });

  it('runs the start action once when released past 35% of the width', () => {
    const { row, done, snooze } = setup();
    swipe(row, [20, 100, 150]);
    expect(done).toHaveBeenCalledTimes(1);
    expect(snooze).not.toHaveBeenCalled();
  });

  it('runs the end action on a swipe toward the start', () => {
    const { row, done, snooze } = setup();
    swipe(row, [-20, -100, -150]);
    expect(snooze).toHaveBeenCalledTimes(1);
    expect(done).not.toHaveBeenCalled();
  });

  it('springs back without running anything below the threshold', () => {
    const { row, content, done } = setup();
    swipe(row, [20, 130]);
    expect(done).not.toHaveBeenCalled();
    expect(content.style.transform).toBe('');
    expect(row.hasAttribute('data-springing')).toBe(true);
    expect(row.getAttribute('data-state')).toBe('idle');
    act(() => vi.advanceTimersByTime(300));
    expect(row.hasAttribute('data-springing')).toBe(false);
    expect(row.querySelector('[data-swipe-action]')).toBeNull();
  });

  it('uses 96px as the threshold on a narrow row', () => {
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => 200 });
    const { row, done } = setup();
    swipe(row, [20, 80]); // 40% of 200px but under 96px
    expect(done).not.toHaveBeenCalled();
    swipe(row, [20, 100]);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('honors a custom threshold fraction', () => {
    const { row, done } = setup({ threshold: 0.5 });
    swipe(row, [20, 150]);
    expect(done).not.toHaveBeenCalled();
    swipe(row, [20, 210]);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('fires once even when a cancel follows the up', () => {
    const { row, done } = setup();
    fireEvent.pointerDown(row, { ...touch, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(row, { ...touch, clientX: 200, clientY: 0 });
    fireEvent.pointerUp(row, { ...touch, clientX: 200, clientY: 0 });
    fireEvent.pointerCancel(row, { ...touch, clientX: 200, clientY: 0 });
    fireEvent.pointerUp(row, { ...touch, clientX: 200, clientY: 0 });
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('cancels when vertical movement wins in the first 10px', () => {
    const onSwipeStart = vi.fn();
    const { row, content, done } = setup({ onSwipeStart });
    fireEvent.pointerDown(row, { ...touch, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(row, { ...touch, clientX: 6, clientY: 9 });
    fireEvent.pointerMove(row, { ...touch, clientX: 8, clientY: 12 });
    fireEvent.pointerMove(row, { ...touch, clientX: 200, clientY: 14 });
    fireEvent.pointerUp(row, { ...touch, clientX: 200, clientY: 14 });
    expect(content.style.transform).toBe('');
    expect(done).not.toHaveBeenCalled();
    expect(row.querySelector('[data-swipe-action]')).toBeNull();
    expect(onSwipeStart).not.toHaveBeenCalled();
  });

  it('calls onSwipeStart once when a horizontal swipe starts', () => {
    const onSwipeStart = vi.fn();
    const { row } = setup({ onSwipeStart });
    fireEvent.pointerDown(row, { ...touch, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(row, { ...touch, clientX: 5, clientY: 0 });
    expect(onSwipeStart).not.toHaveBeenCalled();
    fireEvent.pointerMove(row, { ...touch, clientX: 12, clientY: 2 });
    fireEvent.pointerMove(row, { ...touch, clientX: 40, clientY: 2 });
    expect(onSwipeStart).toHaveBeenCalledTimes(1);
  });

  it('ignores the mouse', () => {
    const { row, content, done } = setup();
    swipe(row, [50, 200], { pointerType: 'mouse' });
    expect(content.style.transform).toBe('');
    expect(done).not.toHaveBeenCalled();
  });

  it('accepts a pen', () => {
    const { row, done } = setup();
    swipe(row, [50, 200], { pointerType: 'pen' });
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('a pointer cancel springs back and runs nothing', () => {
    const { row, content, done } = setup();
    swipe(row, [50, 200], { end: 'cancel' });
    expect(done).not.toHaveBeenCalled();
    expect(content.style.transform).toBe('');
    expect(row.hasAttribute('data-springing')).toBe(true);
  });

  it('a second finger cancels the swipe until every finger lifts', () => {
    const { row, content, done } = setup();
    fireEvent.pointerDown(row, { ...touch, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(row, { ...touch, clientX: 60, clientY: 0 });
    fireEvent.pointerDown(row, { pointerType: 'touch', pointerId: 2, clientX: 100, clientY: 0 });
    expect(content.style.transform).toBe('');
    fireEvent.pointerMove(row, { ...touch, clientX: 250, clientY: 0 });
    expect(content.style.transform).toBe('');
    fireEvent.pointerUp(row, { ...touch, clientX: 250, clientY: 0 });
    fireEvent.pointerUp(row, { pointerType: 'touch', pointerId: 2, clientX: 100, clientY: 0 });
    expect(done).not.toHaveBeenCalled();
    // A fresh one-finger swipe works again.
    swipe(row, [50, 200]);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('a multi-touch start (two fingers down before moving) cancels', () => {
    const { row, content, done } = setup();
    fireEvent.pointerDown(row, { ...touch, clientX: 0, clientY: 0 });
    fireEvent.pointerDown(row, { pointerType: 'touch', pointerId: 2, clientX: 30, clientY: 0 });
    fireEvent.pointerMove(row, { ...touch, clientX: 200, clientY: 0 });
    fireEvent.pointerUp(row, { ...touch, clientX: 200, clientY: 0 });
    fireEvent.pointerUp(row, { pointerType: 'touch', pointerId: 2, clientX: 30, clientY: 0 });
    expect(content.style.transform).toBe('');
    expect(done).not.toHaveBeenCalled();
  });

  it('does not move toward a side with no action', () => {
    const done = vi.fn();
    render(
      <SwipeRow data-testid="row" start={{ label: 'Done', icon: null, tone: 'positive', onAction: done }}>
        row
      </SwipeRow>,
    );
    const row = screen.getByTestId('row');
    const content = row.querySelector<HTMLElement>('[data-swipe-content]')!;
    fireEvent.pointerDown(row, { ...touch, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(row, { ...touch, clientX: -200, clientY: 0 });
    expect(content.style.transform).toBe('');
    expect(row.querySelector('[data-swipe-action]')).toBeNull();
    fireEvent.pointerUp(row, { ...touch, clientX: -200, clientY: 0 });
    expect(done).not.toHaveBeenCalled();
  });

  it('a row with neither action renders the children only, with no gesture', () => {
    const onSwipeStart = vi.fn();
    render(
      <SwipeRow data-testid="row" onSwipeStart={onSwipeStart}>
        <span>Build failed</span>
      </SwipeRow>,
    );
    const row = screen.getByTestId('row');
    expect(row.querySelector('[data-swipe-content]')).toBeNull();
    expect(row.className).not.toContain('touch-pan-y');
    swipe(row, [50, 200]);
    expect(onSwipeStart).not.toHaveBeenCalled();
    expect(row.textContent).toBe('Build failed');
  });

  it('a disabled row does not move', () => {
    const { row, done } = setup({ disabled: true });
    expect(row.hasAttribute('data-disabled')).toBe(true);
    fireEvent.pointerDown(row, { ...touch, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(row, { ...touch, clientX: 200, clientY: 0 });
    expect(row.querySelector('[data-swipe-content]')).toBeNull();
    expect(row.querySelector('[data-swipe-action]')).toBeNull();
    fireEvent.pointerUp(row, { ...touch, clientX: 200, clientY: 0 });
    expect(done).not.toHaveBeenCalled();
  });

  it('swaps sides in RTL: a swipe to the left runs the start action', () => {
    rtl.on = true;
    const { row, content, done, snooze } = setup();
    fireEvent.pointerDown(row, { ...touch, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(row, { ...touch, clientX: -60, clientY: 0 });
    expect(content.style.transform).toBe('translateX(-60px)');
    const layer = row.querySelector('[data-swipe-action]')!;
    expect(layer.getAttribute('data-swipe-action')).toBe('start');
    expect(layer.className).toContain('start-0');
    fireEvent.pointerMove(row, { ...touch, clientX: -200, clientY: 0 });
    fireEvent.pointerUp(row, { ...touch, clientX: -200, clientY: 0 });
    expect(done).toHaveBeenCalledTimes(1);
    expect(snooze).not.toHaveBeenCalled();

    swipe(row, [20, 200]);
    expect(snooze).toHaveBeenCalledTimes(1);
  });

  it('uses the tone tokens for the end side and logical end placement', () => {
    const { row } = setup();
    fireEvent.pointerDown(row, { ...touch, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(row, { ...touch, clientX: -50, clientY: 0 });
    const layer = row.querySelector('[data-swipe-action]')!;
    expect(layer.className).toContain('end-0');
    expect(layer.className).toContain('bg-th-warn-soft');
    fireEvent.pointerMove(row, { ...touch, clientX: -200, clientY: 0 });
    expect(row.querySelector('[data-swipe-action]')!.className).toContain('bg-th-warn-fill');
    expect(screen.getByText('Snooze')).toBeTruthy();
  });

  it('uses no spring with prefers-reduced-motion', () => {
    const { content } = setup();
    expect(content.className).toContain('motion-reduce:transition-none');
    expect(content.className).toContain('group-data-[springing]/swipe:transition-transform');
  });

  it('swallows the click that ends a swipe but not a plain tap', () => {
    const onClick = vi.fn();
    render(
      <SwipeRow data-testid="row" start={{ label: 'Done', icon: null, tone: 'neutral', onAction: () => {} }}>
        <button type="button" onClick={onClick}>
          Open
        </button>
      </SwipeRow>,
    );
    const row = screen.getByTestId('row');
    const button = screen.getByRole('button', { name: 'Open' });
    swipe(row, [50, 80]);
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not swallow the next tap after a swipe that fired no click', () => {
    const onClick = vi.fn();
    render(
      <SwipeRow data-testid="row" start={{ label: 'Done', icon: null, tone: 'neutral', onAction: () => {} }}>
        <button type="button" onClick={onClick}>
          Open
        </button>
      </SwipeRow>,
    );
    const row = screen.getByTestId('row');
    const button = screen.getByRole('button', { name: 'Open' });
    // A touch swipe below the threshold springs back; touch with pointer capture fires no click.
    swipe(row, [50, 80]);
    // The next real tap: down, up, click.
    fireEvent.pointerDown(button, { ...touch, clientX: 10, clientY: 0 });
    fireEvent.pointerUp(button, { ...touch, clientX: 10, clientY: 0 });
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('clears the swallow flag after the swipe gesture ends even with no new pointerdown', () => {
    const onClick = vi.fn();
    render(
      <SwipeRow data-testid="row" start={{ label: 'Done', icon: null, tone: 'neutral', onAction: () => {} }}>
        <button type="button" onClick={onClick}>
          Open
        </button>
      </SwipeRow>,
    );
    const row = screen.getByTestId('row');
    const button = screen.getByRole('button', { name: 'Open' });
    swipe(row, [50, 80]);
    act(() => {
      vi.advanceTimersByTime(0);
    });
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('calls the pointer handlers passed in props', () => {
    const onPointerDown = vi.fn();
    const onPointerUp = vi.fn();
    const { row } = setup({ onPointerDown, onPointerUp });
    swipe(row, [10]);
    expect(onPointerDown).toHaveBeenCalledTimes(1);
    expect(onPointerUp).toHaveBeenCalledTimes(1);
  });
});

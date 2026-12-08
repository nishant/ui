import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatElapsed, taskStateTone, TaskRow } from './task-row';
import { NishProvider } from './provider';

const T0 = 1_700_000_000_000;

afterEach(() => {
  vi.useRealTimers();
});

describe('formatElapsed', () => {
  it('reads seconds, minutes and seconds, or hours and minutes', () => {
    expect(formatElapsed(0)).toBe('0s');
    expect(formatElapsed(59_000)).toBe('59s');
    expect(formatElapsed(59_999)).toBe('59s');
    expect(formatElapsed(134_000)).toBe('2m 14s');
    expect(formatElapsed(3_780_000)).toBe('1h 3m');
    expect(formatElapsed(-5)).toBe('0s');
    expect(formatElapsed(Number.NaN)).toBe('0s');
  });

  it('maps states to badge tones', () => {
    expect(taskStateTone('running')).toBe('accent');
    expect(taskStateTone('queued')).toBe('neutral');
    expect(taskStateTone('waiting')).toBe('warn');
    expect(taskStateTone('done')).toBe('ok');
    expect(taskStateTone('failed')).toBe('loss');
  });
});

describe('TaskRow', () => {
  it('shows the title, detail, state pill and a fixed elapsed time; ref, className and rest pass through', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <TaskRow ref={ref} className="x" data-x="1" title="Mail sync" detail="12 of 30" state="done" startedAt={T0} endedAt={T0 + 134_000} />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(ref.current).toBe(root);
    expect(root.className).toContain('x');
    expect(root.getAttribute('data-x')).toBe('1');
    expect(root.getAttribute('data-state')).toBe('done');
    expect(screen.getByText('Mail sync')).toBeTruthy();
    expect(screen.getByText('12 of 30')).toBeTruthy();
    expect(screen.getByText('Done')).toBeTruthy();
    expect(screen.getByText('2m 14s')).toBeTruthy();
    expect(container.querySelector('[data-task-spinner]')).toBeNull();
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  it('a running task with no progress shows a spinner and ticks once a second after mount', () => {
    vi.useFakeTimers();
    vi.setSystemTime(T0 + 5_000);
    const { container } = render(<TaskRow title="Backfill" state="running" startedAt={T0} />);
    expect(container.querySelector('[data-task-spinner]')!.getAttribute('class')).toContain('motion-reduce:animate-none');
    act(() => vi.advanceTimersByTime(0));
    expect(screen.getByText('5s')).toBeTruthy();
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText('6s')).toBeTruthy();
    expect(screen.getByText('Running')).toBeTruthy();
  });

  it('does not tick on the server or for a finished task', () => {
    const html = renderToString(<TaskRow title="Backfill" state="running" startedAt={T0} />);
    expect(html).not.toMatch(/\d+s</);
    vi.useFakeTimers();
    const spy = vi.spyOn(window, 'setInterval');
    render(<TaskRow title="Sync" state="failed" startedAt={T0} endedAt={T0 + 3_000} />);
    expect(spy).not.toHaveBeenCalled();
    expect(screen.getByText('Failed')).toBeTruthy();
    expect(screen.getByText('3s')).toBeTruthy();
  });

  it('shows a progress bar when progress is a number (clamped), with now from the caller', () => {
    render(<TaskRow title="Mail backfill" state="running" startedAt={T0} now={T0 + 61_000} progress={1.4} />);
    const bar = screen.getByRole('progressbar', { name: 'Mail backfill progress' });
    expect(bar.getAttribute('aria-valuenow')).toBe('100');
    expect(screen.getByText('1m 1s')).toBeTruthy();
    expect(document.querySelector('[data-task-spinner]')).toBeNull();
  });

  it('is a link with href and a button with onClick; queued and waiting pills', () => {
    const click = vi.fn();
    const { rerender } = render(<TaskRow title="Session" state="waiting" href="#/s/1" />);
    expect(screen.getByRole('link').getAttribute('href')).toBe('#/s/1');
    expect(screen.getByText('Waiting')).toBeTruthy();
    rerender(<TaskRow title="Session" state="queued" onClick={click} />);
    fireEvent.click(screen.getByRole('button'));
    expect(click).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Queued')).toBeTruthy();
    expect(screen.getByRole('button').className).toContain('min-h-11');
  });

  it('takes strings from the provider', () => {
    render(
      <NishProvider strings={{ chatTaskRunning: 'Läuft' }}>
        <TaskRow title="Sync" state="running" />
      </NishProvider>,
    );
    expect(screen.getByText('Läuft')).toBeTruthy();
  });
});

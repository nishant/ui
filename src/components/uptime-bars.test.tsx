import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UptimeBars, type UptimeBarState } from './uptime-bars';

afterEach(() => {
  vi.restoreAllMocks();
});

const bars = (root: HTMLElement) => Array.from(root.querySelectorAll<HTMLElement>('[data-state]'));

describe('UptimeBars', () => {
  it('is one image named by the label and the counts', () => {
    render(<UptimeBars label="trackers.example.com, last 90 days" values={['up', 'up', 'degraded', 'down', 'none', 'none', 'none']} />);
    const img = screen.getByRole('img');
    expect(img.getAttribute('aria-label')).toBe('trackers.example.com, last 90 days: 2 up, 1 degraded, 1 down, 3 no data');
  });

  it('draws one bar per value, oldest first, with a Day title each', () => {
    render(<UptimeBars label="Site" values={['down', 'up', 'none', 'degraded']} />);
    const list = bars(screen.getByRole('img'));
    expect(list.map((b) => b.dataset.state)).toEqual(['down', 'up', 'none', 'degraded']);
    expect(list.map((b) => b.title)).toEqual(['Day 1: down', 'Day 2: up', 'Day 3: no data', 'Day 4: degraded']);
    for (const b of list) {
      expect(b.tabIndex).toBe(-1);
      expect(b.getAttribute('tabindex')).toBeNull();
    }
  });

  it('shapes each state so color is not the only signal', () => {
    render(<UptimeBars label="Site" values={['up', 'degraded', 'down', 'none']} />);
    const [up, degraded, down, none] = bars(screen.getByRole('img'));
    expect(up!.style.height).toBe('100%');
    expect(up!.style.clipPath).toBe('');
    expect(degraded!.style.height).toBe('66.667%');
    expect(down!.style.height).toBe('100%');
    expect(down!.style.clipPath).toContain('polygon');
    // A 3px band across the middle, so down stays distinct from up even on a 2px-wide bar.
    expect(down!.style.clipPath).toContain('calc(50% - 1.5px)');
    expect(down!.style.clipPath).toContain('calc(50% + 1.5px)');
    expect(none!.style.height).toBe('25%');
  });

  it('colors each state from the status roles and keeps them visible in forced colors', () => {
    render(<UptimeBars label="Site" values={['up', 'degraded', 'down', 'none']} />);
    const [up, degraded, down, none] = bars(screen.getByRole('img'));
    expect(up!.className).toContain('bg-th-ok-fill');
    expect(degraded!.className).toContain('bg-th-warn-fill');
    expect(down!.className).toContain('bg-th-loss-fill');
    expect(none!.className).toContain('bg-th-ghost');
    for (const b of [up!, degraded!, down!, none!]) expect(b.className).toContain('forced-colors:');
    for (const b of [up!, degraded!, down!, none!]) expect(b.className).toContain('min-w-[2px]');
  });

  it('sets the row height, default 28 and never below 16', () => {
    const { rerender, container } = render(<UptimeBars label="Site" values={['up']} />);
    const row = () => container.querySelector<HTMLElement>('[data-uptime-row]')!;
    expect(row().style.height).toBe('28px');
    rerender(<UptimeBars label="Site" values={['up']} height={40} />);
    expect(row().style.height).toBe('40px');
    rerender(<UptimeBars label="Site" values={['up']} height={4} />);
    expect(row().style.height).toBe('16px');
    rerender(<UptimeBars label="Site" values={['up']} height={Number.NaN} />);
    expect(row().style.height).toBe('28px');
  });

  it('keeps only the last 120 values and warns once in development', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const values: UptimeBarState[] = ['down', ...Array.from({ length: 120 }, () => 'up' as const)];
    render(<UptimeBars label="Site" values={values} />);
    const img = screen.getByRole('img');
    const list = bars(img);
    expect(list).toHaveLength(120);
    expect(list.every((b) => b.dataset.state === 'up')).toBe(true);
    expect(img.getAttribute('aria-label')).toBe('Site: 120 up, 0 degraded, 0 down, 0 no data');
    expect(img.dataset.count).toBe('120');
    expect(list[0]!.title).toBe('Day 1: up');
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('draws exactly 120 values without dropping any', () => {
    const values: UptimeBarState[] = ['down', ...Array.from({ length: 119 }, () => 'up' as const)];
    render(<UptimeBars label="Site" values={values} />);
    const list = bars(screen.getByRole('img'));
    expect(list).toHaveLength(120);
    expect(list[0]!.dataset.state).toBe('down');
  });

  it('renders only the label for no values', () => {
    render(<UptimeBars label="Site" values={[]} startLabel="90 days ago" endLabel="Today" />);
    const img = screen.getByRole('img');
    expect(img.getAttribute('aria-label')).toBe('Site: 0 up, 0 degraded, 0 down, 0 no data');
    expect(img.children).toHaveLength(0);
    expect(img.textContent).toBe('');
  });

  it('draws a single value', () => {
    render(<UptimeBars label="Site" values={['degraded']} />);
    expect(bars(screen.getByRole('img'))).toHaveLength(1);
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('Site: 0 up, 1 degraded, 0 down, 0 no data');
  });

  it('shows the end labels under the row, hidden from assistive tech', () => {
    render(<UptimeBars label="Site" values={['up', 'up']} startLabel="90 days ago" endLabel="Today" />);
    const ends = screen.getByText('90 days ago').parentElement!;
    expect(ends.getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByText('Today')).toBeTruthy();
  });

  it('shows one end label alone', () => {
    render(<UptimeBars label="Site" values={['up']} endLabel="Today" />);
    expect(screen.getByText('Today')).toBeTruthy();
  });

  it('leaves the end labels out when none is given', () => {
    const { container } = render(<UptimeBars label="Site" values={['up']} />);
    expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
  });

  it('takes a ref, merges className and passes the rest to the root', () => {
    const ref = createRef<HTMLDivElement>();
    render(<UptimeBars ref={ref} label="Site" values={['up']} className="mt-4" id="bars" data-testid="root" />);
    const root = screen.getByTestId('root');
    expect(ref.current).toBe(root);
    expect(root.id).toBe('bars');
    expect(root.className).toContain('mt-4');
    expect(root.className).toContain('w-full');
    expect(root.getAttribute('role')).toBe('img');
  });

  it('cuts off the oldest bars, not today, when the row is too narrow', () => {
    const { container } = render(<UptimeBars label="Site" values={['up', 'down']} />);
    const row = container.querySelector<HTMLElement>('[data-uptime-row]')!;
    expect(row.className).toContain('overflow-hidden');
    expect(row.className).toContain('justify-end');
  });
});

import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { zonedTime, type CalendarItem } from './calendar-items';
import { NishProvider } from './provider';
import { WeekCalendar } from './week-calendar';

const TZ = 'America/New_York';
const at = (d: string, t: string) => zonedTime(d, t, TZ);
const NOW = at('2026-12-08', '10:30');

const media = (coarse: boolean, narrow = false) => {
  window.matchMedia = ((q: string) => ({
    matches: (q.includes('coarse') && coarse) || (q.includes('max-width') && narrow),
    media: q,
    addEventListener() {},
    removeEventListener() {},
  })) as never;
};
beforeEach(() => media(false));
afterEach(() => vi.restoreAllMocks());

const ITEMS: CalendarItem[] = [
  { id: 'a', title: 'Design review', start: at('2026-12-08', '09:00'), end: at('2026-12-08', '10:00'), meta: 'Room 4' },
  { id: 'b', title: 'Short call', start: at('2026-12-08', '11:00'), end: at('2026-12-08', '11:10') },
  { id: 'late', title: 'Late deploy', start: at('2026-12-09', '22:00'), end: at('2026-12-10', '02:00') },
  { id: 'trip', title: 'Trip', start: 0, end: 0, allDay: true, startDate: '2026-12-07', endDate: '2026-12-10' },
];

const btn = (c: HTMLElement, id: string) => c.querySelector(`[data-column] [data-item="${id}"]`) as HTMLElement;

describe('WeekCalendar', () => {
  it('draws timed items by wall-clock time with 48px hours on a fine pointer', () => {
    const { container } = render(<WeekCalendar label="Week" items={ITEMS} start="2026-12-07" timeZone={TZ} locale="en-US" now={NOW} mode="grid" />);
    const a = btn(container, 'a');
    expect(a.style.top).toBe(`${9 * 48 + 1}px`);
    expect(a.style.height).toBe(`${48 - 2}px`);
    // A 10-minute item is drawn at the 30-minute height.
    expect(btn(container, 'b').style.height).toBe(`${24 - 2}px`);
    expect(screen.getByRole('group', { name: 'Week' }).getAttribute('data-days')).toBe('7');
  });

  it('uses 88px hours on touch and draws every timed item at least 44px tall', () => {
    media(true);
    const { container } = render(<WeekCalendar label="Week" items={ITEMS} start="2026-12-07" timeZone={TZ} locale="en-US" now={NOW} mode="grid" />);
    // A 10-minute item would be 42px at the 30-minute height; touch raises it to 44px.
    expect(btn(container, 'b').style.height).toBe('44px');
    expect(btn(container, 'a').style.top).toBe(`${9 * 88 + 1}px`);
    expect(btn(container, 'a').style.height).toBe(`${88 - 2}px`);
  });

  it('splits an item crossing midnight over both days', () => {
    const { container } = render(<WeekCalendar label="Week" items={ITEMS} start="2026-12-07" timeZone={TZ} locale="en-US" now={NOW} mode="grid" />);
    const parts = [...container.querySelectorAll('[data-column] [data-item="late"]')] as HTMLElement[];
    expect(parts.map((p) => p.closest('[data-column]')!.getAttribute('data-date'))).toEqual(['2026-12-09', '2026-12-10']);
    expect(parts[1]!.style.top).toBe('1px');
  });

  it('puts all-day items in the all-day row on each day they cover', () => {
    const { container } = render(<WeekCalendar label="Week" items={ITEMS} start="2026-12-07" timeZone={TZ} locale="en-US" now={NOW} mode="grid" />);
    expect(container.querySelectorAll('[data-allday] [data-item="trip"]')).toHaveLength(3);
  });

  it('shows two all-day rows, then +n, and opens them all', () => {
    const many: CalendarItem[] = Array.from({ length: 4 }, (_, i) => ({ id: `d${i}`, title: `Day ${i}`, start: 0, end: 0, allDay: true, startDate: '2026-12-08', endDate: '2026-12-09' }));
    const { container } = render(<WeekCalendar label="Week" items={many} start="2026-12-08" days={1} timeZone={TZ} locale="en-US" now={NOW} mode="grid" />);
    expect(container.querySelectorAll('[data-allday] [data-item]')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: '+3 more' }));
    expect(container.querySelectorAll('[data-allday] [data-item]')).toHaveLength(4);
    expect(screen.getByRole('button', { name: 'Show less' }).getAttribute('aria-expanded')).toBe('true');
  });

  it('folds 6 overlapping items into two columns and a +4 more list', () => {
    const six: CalendarItem[] = Array.from({ length: 6 }, (_, i) => ({ id: `m${i}`, title: `Meeting ${i}`, start: at('2026-12-08', '14:00'), end: at('2026-12-08', '15:00') }));
    const onItemClick = vi.fn();
    const { container } = render(<WeekCalendar label="Week" items={six} start="2026-12-08" days={1} timeZone={TZ} locale="en-US" now={NOW} mode="grid" onItemClick={onItemClick} />);
    expect(container.querySelectorAll('[data-column] button[data-order]')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: '+4 more' }));
    fireEvent.click(screen.getByRole('button', { name: /^Meeting 5/ }));
    expect(onItemClick).toHaveBeenCalledWith('m5');
  });

  it('draws the now line on today only', () => {
    const { container } = render(<WeekCalendar label="Week" items={ITEMS} start="2026-12-07" timeZone={TZ} locale="en-US" now={NOW} mode="grid" />);
    const line = container.querySelector('[data-now]') as HTMLElement;
    expect(line.closest('[data-column]')!.getAttribute('data-date')).toBe('2026-12-08');
    expect(line.style.top).toBe(`${10.5 * 48 - 1}px`);
    expect(container.querySelector('[data-today] [aria-current="date"]')).toBeTruthy();
  });

  it('reports a slot click as the day and a rounded wall-clock time', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ top: 0, left: 0, right: 100, bottom: 1152, width: 100, height: 1152, x: 0, y: 0, toJSON: () => ({}) });
    const onSlotClick = vi.fn();
    const { container } = render(<WeekCalendar label="Week" items={[]} start="2026-12-08" days={1} timeZone={TZ} locale="en-US" now={NOW} mode="grid" onSlotClick={onSlotClick} />);
    fireEvent.click(container.querySelector('[data-column]')!, { clientY: 14 * 48 + 40 });
    expect(onSlotClick).toHaveBeenCalledWith('2026-12-08', '14:30');
  });

  it('moves between items in time order with the arrow keys and opens with click', () => {
    const onItemClick = vi.fn();
    const { container } = render(<WeekCalendar label="Week" items={ITEMS} start="2026-12-07" timeZone={TZ} locale="en-US" now={NOW} mode="grid" onItemClick={onItemClick} />);
    const a = btn(container, 'a');
    a.focus();
    fireEvent.keyDown(a, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(btn(container, 'b'));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(a);
    fireEvent.click(a);
    expect(onItemClick).toHaveBeenCalledWith('a');
  });

  it('swaps Left and Right in right-to-left layouts', () => {
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({ direction: 'rtl' } as CSSStyleDeclaration);
    const { container } = render(
      <div dir="rtl">
        <WeekCalendar label="Week" items={ITEMS} start="2026-12-07" timeZone={TZ} locale="en-US" now={NOW} mode="grid" />
      </div>,
    );
    const a = btn(container, 'a');
    a.focus();
    fireEvent.keyDown(a, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(btn(container, 'b'));
  });

  it('names items with their time, meta and status', () => {
    const items: CalendarItem[] = [{ ...ITEMS[0]!, status: 'tentative' }];
    render(<WeekCalendar label="Week" items={items} start="2026-12-08" days={1} timeZone={TZ} locale="en-US" hourCycle={24} now={NOW} mode="grid" />);
    expect(screen.getByRole('button', { name: 'Design review, 09:00 – 10:00, Room 4, Tentative' })).toBeTruthy();
  });

  it('renders an AgendaList below 768px in auto mode, and on request', () => {
    media(false, true);
    const { container, rerender } = render(<WeekCalendar label="Week" items={ITEMS} start="2026-12-07" timeZone={TZ} locale="en-US" now={NOW} />);
    expect(container.firstElementChild!.getAttribute('data-mode')).toBe('agenda');
    media(false, false);
    rerender(<WeekCalendar label="Week" items={ITEMS} start="2026-12-07" timeZone={TZ} locale="en-US" now={NOW} mode="agenda" />);
    expect(container.querySelectorAll('section').length).toBeGreaterThan(0);
  });

  it('snaps a 7-day week to weekStartsOn, 0 and 1', () => {
    const { container, rerender } = render(<WeekCalendar label="Week" items={[]} start="2026-12-09" weekStartsOn={0} timeZone={TZ} now={NOW} mode="grid" />);
    expect(container.querySelector('[data-column]')!.getAttribute('data-date')).toBe('2026-12-06');
    rerender(<WeekCalendar label="Week" items={[]} start="2026-12-09" weekStartsOn={1} timeZone={TZ} now={NOW} mode="grid" />);
    expect(container.querySelector('[data-column]')!.getAttribute('data-date')).toBe('2026-12-07');
  });

  it('shows 24 rows on a DST day', () => {
    const { container } = render(<WeekCalendar label="Week" items={[]} start="2026-03-08" days={1} timeZone={TZ} now={NOW} mode="grid" />);
    expect(container.querySelectorAll('[data-column] > div[aria-hidden]')).toHaveLength(23);
  });

  it('takes a ref, className, rest props and provider strings', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <NishProvider strings={{ calendarAllDay: 'Ganztägig' }}>
        <WeekCalendar ref={ref} className="extra" data-x="1" label="Week" items={ITEMS} start="2026-12-07" timeZone={TZ} now={NOW} mode="grid" />
      </NishProvider>,
    );
    expect(ref.current!.className).toContain('extra');
    expect(ref.current!.getAttribute('data-x')).toBe('1');
    expect(ref.current!.textContent).toContain('Ganztägig');
  });
});

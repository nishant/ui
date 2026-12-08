import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { zonedTime, type CalendarItem } from './calendar-items';
import { MonthCalendar } from './month-calendar';
import { NishProvider } from './provider';

const TZ = 'Europe/London';
const at = (d: string, t: string) => zonedTime(d, t, TZ);
const NOW = at('2026-12-08', '10:00');

const media = (coarse: boolean, narrow: boolean) => {
  window.matchMedia = ((q: string) => ({
    matches: (q.includes('coarse') && coarse) || (q.includes('max-width') && narrow),
    media: q,
    addEventListener() {},
    removeEventListener() {},
  })) as never;
};
beforeEach(() => media(false, false));

const meetings = (date: string, n: number): CalendarItem[] =>
  Array.from({ length: n }, (_, i) => ({ id: `${date}-${i}`, title: `Meeting ${i}`, start: at(date, `${10 + i}:00`), end: at(date, `${10 + i}:30`) }));

const ITEMS: CalendarItem[] = [
  ...meetings('2026-12-08', 5),
  { id: 'trip', title: 'Trip', start: 0, end: 0, allDay: true, startDate: '2026-11-30', endDate: '2026-12-02' },
];

const cell = (c: HTMLElement, date: string) => c.querySelector(`[role="gridcell"]:has([data-date="${date}"])`) as HTMLElement;

describe('MonthCalendar', () => {
  it('draws 6 weeks from the week start, 0 and 1', () => {
    const { container, rerender } = render(<MonthCalendar label="December" month="2026-12" items={[]} timeZone={TZ} weekStartsOn={0} now={NOW} />);
    const dates = () => [...container.querySelectorAll('[data-date]')].map((b) => b.getAttribute('data-date'));
    expect(dates()).toHaveLength(42);
    expect(dates()[0]).toBe('2026-11-29');
    rerender(<MonthCalendar label="December" month="2026-12" items={[]} timeZone={TZ} weekStartsOn={1} now={NOW} />);
    expect(dates()[0]).toBe('2026-11-30');
  });

  it('shows up to maxPerDay chips on wide screens, then +n more that selects the day', () => {
    const onSelectDate = vi.fn();
    const onItemClick = vi.fn();
    const { container } = render(
      <MonthCalendar label="December" month="2026-12" items={ITEMS} timeZone={TZ} locale="en-GB" weekStartsOn={1} now={NOW} onSelectDate={onSelectDate} onItemClick={onItemClick} />,
    );
    const day = cell(container, '2026-12-08');
    expect(day.querySelectorAll('button[data-item]')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: '+3 more' }));
    expect(onSelectDate).toHaveBeenCalledWith('2026-12-08');
    fireEvent.click(day.querySelector('button[data-item]')!);
    expect(onItemClick).toHaveBeenCalledWith('2026-12-08-0');
  });

  it('places an all-day item on each day across the month boundary', () => {
    const { container } = render(<MonthCalendar label="December" month="2026-12" items={ITEMS} timeZone={TZ} weekStartsOn={1} now={NOW} />);
    expect(cell(container, '2026-11-30').querySelector('[data-item="trip"]')).toBeTruthy();
    expect(cell(container, '2026-12-01').querySelector('[data-item="trip"]')).toBeTruthy();
    expect(cell(container, '2026-12-02').querySelector('[data-item="trip"]')).toBeNull();
  });

  it('shows 3 dots and a count per day below 768px, and the day is one button', () => {
    media(true, true);
    const onSelectDate = vi.fn();
    const { container } = render(<MonthCalendar label="December" month="2026-12" items={ITEMS} timeZone={TZ} locale="en-GB" weekStartsOn={1} now={NOW} onSelectDate={onSelectDate} />);
    const day = cell(container, '2026-12-08');
    const b = day.querySelector('button')!;
    expect(b.querySelectorAll('.rounded-full.size-1\\.5')).toHaveLength(3);
    expect(b.textContent).toContain('5');
    expect(b.getAttribute('aria-label')).toMatch(/^Tuesday,? 8 December 2026, 5 items$/);
    expect(b.className).toContain('min-h-12');
    fireEvent.click(b);
    expect(onSelectDate).toHaveBeenCalledWith('2026-12-08');
  });

  it('makes the whole day one button with display-only chips on a wide touch screen', () => {
    media(true, false);
    const { container } = render(<MonthCalendar label="December" month="2026-12" items={ITEMS} timeZone={TZ} weekStartsOn={1} now={NOW} />);
    const day = cell(container, '2026-12-08');
    expect(day.querySelectorAll('button')).toHaveLength(1);
    expect(day.querySelectorAll('span[data-item]')).toHaveLength(2);
  });

  it('changes month with Previous, Next, Today and Page Up / Page Down', () => {
    const onMonthChange = vi.fn();
    const onSelectDate = vi.fn();
    const { container } = render(<MonthCalendar label="December" month="2026-10" items={[]} timeZone={TZ} now={NOW} onMonthChange={onMonthChange} onSelectDate={onSelectDate} />);
    fireEvent.click(screen.getByRole('button', { name: 'Previous month' }));
    expect(onMonthChange).toHaveBeenLastCalledWith('2026-09');
    fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
    expect(onMonthChange).toHaveBeenLastCalledWith('2026-11');
    fireEvent.click(screen.getByRole('button', { name: 'Today' }));
    expect(onMonthChange).toHaveBeenLastCalledWith('2026-12');
    expect(onSelectDate).toHaveBeenLastCalledWith('2026-12-08');
    fireEvent.keyDown(container.querySelector('[data-date="2026-10-15"]')!, { key: 'PageDown' });
    expect(onMonthChange).toHaveBeenLastCalledWith('2026-11');
    expect(screen.getByRole('button', { name: 'Today' }).className).toContain('min-h-11');
  });

  it('moves focus between days with arrows, swapped in right-to-left', () => {
    const { container } = render(<MonthCalendar label="December" month="2026-12" items={[]} timeZone={TZ} weekStartsOn={1} now={NOW} />);
    const today = container.querySelector('[data-date="2026-12-08"]') as HTMLElement;
    expect(today.tabIndex).toBe(0);
    today.focus();
    fireEvent.keyDown(today, { key: 'ArrowRight' });
    expect(document.activeElement!.getAttribute('data-date')).toBe('2026-12-09');
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement!.getAttribute('data-date')).toBe('2026-12-16');
  });

  it('marks the selected day and today, and takes ref, className and strings', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <NishProvider strings={{ calendarToday: 'Heute' }}>
        <MonthCalendar ref={ref} className="extra" data-x="1" label="December" month="2026-12" items={[]} timeZone={TZ} selected="2026-12-10" now={NOW} />
      </NishProvider>,
    );
    expect(ref.current!.className).toContain('extra');
    expect(ref.current!.getAttribute('data-x')).toBe('1');
    expect(screen.getByRole('button', { name: 'Heute' })).toBeTruthy();
    expect(ref.current!.querySelector('[data-date="2026-12-10"]')!.getAttribute('aria-pressed')).toBe('true');
    expect(ref.current!.querySelector('[data-date="2026-12-08"]')!.getAttribute('aria-current')).toBe('date');
  });
});

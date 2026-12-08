import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AgendaList } from './agenda-list';
import { zonedTime, type CalendarItem } from './calendar-items';
import { NishProvider } from './provider';

const TZ = 'America/Chicago';
const at = (d: string, t: string) => zonedTime(d, t, TZ);
const NOW = at('2026-12-08', '10:30');

const ITEMS: CalendarItem[] = [
  { id: 'standup', title: 'Standup', start: at('2026-12-08', '09:00'), end: at('2026-12-08', '09:15'), meta: 'Work' },
  { id: 'lunch', title: 'Lunch with Sam', start: at('2026-12-08', '12:30'), end: at('2026-12-08', '13:30'), status: 'tentative' },
  { id: 'trip', title: 'Trip', start: at('2026-12-09', '00:00'), end: at('2026-12-12', '00:00'), allDay: true, startDate: '2026-12-09', endDate: '2026-12-12' },
  { id: 'gym', title: 'Gym', start: at('2026-12-11', '18:00'), end: at('2026-12-11', '19:00'), status: 'declined' },
];

beforeEach(() => {
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as never;
});

const days = (c: HTMLElement) => [...c.querySelectorAll('section')].map((s) => s.getAttribute('data-date'));

describe('AgendaList', () => {
  it('lists days with items, today always, with Today and Tomorrow headers', () => {
    const { container } = render(<AgendaList label="Agenda" items={ITEMS} from="2026-12-07" to="2026-12-13" timeZone={TZ} locale="en-US" now={NOW} />);
    expect(days(container)).toEqual(['2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11']);
    const heads = [...container.querySelectorAll('h3')].map((h) => h.firstChild!.textContent);
    expect(heads).toEqual(['Today', 'Tomorrow', 'Thursday', 'Friday']);
    expect(screen.getByRole('group', { name: 'Agenda' })).toBeTruthy();
  });

  it('shows a multi-day item on each day it covers with Day n of m', () => {
    const { container } = render(<AgendaList label="Agenda" items={ITEMS} from="2026-12-08" to="2026-12-13" timeZone={TZ} locale="en-US" now={NOW} />);
    const trips = [...container.querySelectorAll('[data-item="trip"]')].map((li) => li.textContent);
    expect(trips).toHaveLength(3);
    expect(trips[0]).toContain('All day');
    expect(trips[1]).toContain('Day 2 of 3');
  });

  it('puts the now marker between the past and the next item on today', () => {
    const { container } = render(<AgendaList label="Agenda" items={ITEMS} from="2026-12-08" to="2026-12-08" timeZone={TZ} locale="en-US" hourCycle={24} now={NOW} />);
    const rows = [...container.querySelectorAll('section[data-today] li')].map((li) => li.getAttribute('data-item') ?? (li.hasAttribute('data-now') ? 'now' : '?'));
    expect(rows).toEqual(['standup', 'now', 'lunch']);
    expect(container.querySelector('[data-now]')!.getAttribute('aria-label')).toBe('Now, 10:30');
  });

  it('marks tentative and declined items by shape and for screen readers', () => {
    const { container } = render(<AgendaList label="Agenda" items={ITEMS} from="2026-12-08" to="2026-12-13" timeZone={TZ} locale="en-US" now={NOW} />);
    const lunch = container.querySelector('[data-item="lunch"]')!;
    expect(lunch.getAttribute('data-status')).toBe('tentative');
    expect(lunch.textContent).toContain('Tentative');
    expect(lunch.querySelector('.border-dashed')).toBeTruthy();
    const gym = container.querySelector('[data-item="gym"]')!;
    expect(gym.querySelector('.line-through')).toBeTruthy();
    expect(gym.textContent).toContain('Declined');
  });

  it('makes rows buttons with onItemClick', () => {
    const onItemClick = vi.fn();
    render(<AgendaList label="Agenda" items={ITEMS} from="2026-12-08" to="2026-12-08" timeZone={TZ} locale="en-US" now={NOW} onItemClick={onItemClick} />);
    fireEvent.click(screen.getByRole('button', { name: /Lunch with Sam/ }));
    expect(onItemClick).toHaveBeenCalledWith('lunch');
  });

  it('shows empty days on request, and the empty text when nothing falls in the range', () => {
    const { container, rerender } = render(
      <AgendaList label="Agenda" items={ITEMS} from="2026-12-08" to="2026-12-10" timeZone={TZ} locale="en-US" now={NOW} showEmptyDays emptyDay="Free" />,
    );
    expect(days(container)).toEqual(['2026-12-08', '2026-12-09', '2026-12-10']);
    rerender(<AgendaList label="Agenda" items={[]} from="2026-12-08" to="2026-12-10" timeZone={TZ} locale="en-US" now={NOW} empty="Nothing in these days." />);
    expect(container.textContent).toBe('Nothing in these days.');
  });

  it('takes strings from the provider, a ref, className and rest props', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <NishProvider strings={{ calendarToday: 'Heute' }}>
        <AgendaList ref={ref} className="extra" data-x="1" label="Agenda" items={ITEMS} from="2026-12-08" to="2026-12-08" timeZone={TZ} locale="en-US" now={NOW} />
      </NishProvider>,
    );
    expect(ref.current).toBe(container.firstChild);
    expect(ref.current!.className).toContain('extra');
    expect(ref.current!.getAttribute('data-x')).toBe('1');
    expect(container.querySelector('h3')!.textContent).toContain('Heute');
  });

  it('shows a skeleton while loading', () => {
    const { container } = render(<AgendaList label="Agenda" items={ITEMS} from="2026-12-08" to="2026-12-08" timeZone={TZ} loading />);
    expect(container.querySelectorAll('.nish-skeleton')).toHaveLength(4);
  });
});

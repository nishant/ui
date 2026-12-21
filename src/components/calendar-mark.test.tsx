import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { AgendaList } from './agenda-list';
import { calendarHatch, calendarMarks, zonedTime, type CalendarItem } from './calendar-items';
import { CalendarMark } from './calendar-mark';
import { MonthCalendar } from './month-calendar';
import { WeekCalendar } from './week-calendar';

const TZ = 'America/Chicago';
const at = (d: string, t: string) => zonedTime(d, t, TZ);
const NOW = at('2026-12-08', '08:00');

const ITEMS: CalendarItem[] = [
  {
    id: 'review',
    title: 'Design review',
    start: at('2026-12-08', '10:00'),
    end: at('2026-12-08', '11:00'),
    meta: 'Room 4',
    marks: [{ label: 'Overlaps' }, { label: 'Tight', icon: 'timer' }],
  },
  { id: 'drive', title: 'Drive', start: at('2026-12-08', '09:30'), end: at('2026-12-08', '10:00'), hatched: true, tone: 'chart-8' },
];

beforeEach(() => {
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as never;
});

describe('CalendarMark', () => {
  it('draws the icon and the word, or the icon with the word for screen readers and the title', () => {
    const { container, rerender } = render(<CalendarMark mark={{ label: 'Tight', icon: 'timer', tone: 'info' }} />);
    const chip = container.firstElementChild as HTMLElement;
    expect(chip.textContent).toBe('Tight');
    expect(chip.querySelector('svg')).toBeTruthy();
    expect(chip.dataset.mark).toBe('timer');
    expect(chip.className).toContain('text-th-info');
    rerender(<CalendarMark mark={{ label: 'Overlaps' }} compact />);
    const compact = container.firstElementChild as HTMLElement;
    expect(compact.getAttribute('title')).toBe('Overlaps');
    expect(compact.querySelector('.sr-only')?.textContent).toBe('Overlaps');
    expect(compact.className).toContain('text-th-warn');
  });

  it('keeps at most three marks and drops blank labels', () => {
    const marks = calendarMarks({ marks: [{ label: ' ' }, { label: 'a' }, { label: 'b' }, { label: 'c' }, { label: 'd' }] });
    expect(marks.map((m) => m.label)).toEqual(['a', 'b', 'c']);
    expect(calendarMarks({})).toEqual([]);
  });

  it('builds a striped background from a color', () => {
    expect(calendarHatch('var(--nish-chart-1)')).toMatch(/^repeating-linear-gradient\(135deg/);
  });
});

describe('marks and hatching in the views', () => {
  it('AgendaList leads the meta line with the chips', () => {
    const { container } = render(<AgendaList label="Agenda" items={ITEMS} from="2026-12-08" to="2026-12-08" timeZone={TZ} locale="en-US" now={NOW} />);
    const row = container.querySelector('[data-item="review"]')!;
    const line = row.querySelector('[data-marks]')!;
    expect(line.textContent).toBe('OverlapsTightRoom 4');
    expect(container.querySelector('[data-item="drive"] [data-hatched]')).toBeTruthy();
  });

  it('WeekCalendar draws icon chips before the title, says the words, and hatches the block', () => {
    const { container } = render(<WeekCalendar label="Week" items={ITEMS} start="2026-12-08" days={1} timeZone={TZ} locale="en-US" now={NOW} mode="grid" />);
    const review = container.querySelector('button[data-item="review"]')!;
    expect(review.querySelectorAll('[data-marks] [data-mark]')).toHaveLength(2);
    expect(review.getAttribute('aria-label')).toContain('Design review, Overlaps, Tight');
    const drive = container.querySelector<HTMLElement>('button[data-item="drive"]')!;
    expect(drive.hasAttribute('data-hatched')).toBe(true);
  });

  it('MonthCalendar chips carry the icon with the word for screen readers', () => {
    window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as never;
    const { container } = render(<MonthCalendar label="Month" items={ITEMS} month="2026-12" timeZone={TZ} locale="en-US" now={NOW} />);
    const chip = container.querySelector('button[data-item="review"]')!;
    expect(chip.querySelectorAll('[data-mark]')).toHaveLength(2);
    expect(chip.textContent).toContain('Overlaps');
    expect(container.querySelector('button[data-item="drive"]')!.hasAttribute('data-hatched')).toBe(true);
  });
});

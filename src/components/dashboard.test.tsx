import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DashGrid, Delta, KpiStrip, Tile } from './dashboard';
import type { KpiItem } from './dashboard';
import { TILE_SPAN, dashGridClass, deltaTone, tileClass } from './dashboard-classes';
import { NishProvider } from './provider';

afterEach(cleanup);

const classes = (el: Element) => el.getAttribute('class')!.split(/\s+/);

describe('Tile', () => {
  it('renders the header only with a title or an action', () => {
    const { container, rerender } = render(<Tile>Body</Tile>);
    expect(container.querySelector('header')).toBeNull();
    rerender(<Tile title="Orders">Body</Tile>);
    expect(screen.getByRole('heading', { level: 2, name: 'Orders' })).toBeTruthy();
    rerender(<Tile action={<button type="button">Menu</button>}>Body</Tile>);
    expect(container.querySelector('header')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Menu' })).toBeTruthy();
  });

  it('renders icon, meta and titleAs', () => {
    const { container } = render(
      <Tile title="Uptime" icon={<svg data-testid="ic" />} meta="30 days" titleAs="h3">
        x
      </Tile>,
    );
    expect(screen.getByRole('heading', { level: 3, name: 'Uptime' }).className).toContain('truncate');
    expect(screen.getByTestId('ic').parentElement!.getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByText('30 days').className).toContain('tabular-nums');
    expect(container.querySelector('header')!.className).toContain('min-h-10');
  });

  it('shows an Open link through safeUrl, and a button with onOpen', () => {
    const { rerender } = render(<Tile title="Orders" openHref="/orders">x</Tile>);
    const link = screen.getByRole('link', { name: 'Open' });
    expect(link.getAttribute('href')).toBe('/orders');
    expect(classes(link)).toContain('pointer-coarse:min-h-11');

    rerender(<Tile title="Orders" openHref="javascript:alert(1)">x</Tile>);
    expect(screen.queryByRole('link')).toBeNull();

    const onOpen = vi.fn();
    rerender(<Tile title="Orders" onOpen={onOpen} openLabel="See all">x</Tile>);
    fireEvent.click(screen.getByRole('button', { name: 'See all' }));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('maps spans to classes, with m by default', () => {
    expect(TILE_SPAN).toEqual({
      s: 'md:col-span-3 xl:col-span-3',
      m: 'md:col-span-3 xl:col-span-4',
      l: 'md:col-span-6 xl:col-span-6',
      xl: 'md:col-span-6 xl:col-span-8',
      full: 'md:col-span-6 xl:col-span-12',
    });
    const { container, rerender } = render(<Tile>x</Tile>);
    expect(classes(container.firstElementChild!)).toEqual(expect.arrayContaining(['md:col-span-3', 'xl:col-span-4']));
    for (const span of ['s', 'l', 'xl', 'full'] as const) {
      rerender(<Tile span={span}>x</Tile>);
      for (const c of TILE_SPAN[span].split(' ')) expect(classes(container.firstElementChild!)).toContain(c);
    }
    expect(tileClass('full')).toContain('border-th-line');
    expect(tileClass('full')).not.toContain('shadow');
  });

  it('pads the body unless flush', () => {
    const { container, rerender } = render(<Tile>x</Tile>);
    expect(container.querySelector('section > div')!.className).toContain('px-(--nish-dash-pad)');
    rerender(<Tile flush>x</Tile>);
    const body = container.querySelector('section > div')!;
    expect(body.className).toContain('pt-1');
    expect(body.className).not.toContain('px-(--nish-dash-pad)');
  });

  it('forwards ref, className and rest to the section', () => {
    const ref = createRef<HTMLElement>();
    render(<Tile ref={ref} className="extra" data-x="1" title="T">x</Tile>);
    expect(ref.current!.tagName).toBe('SECTION');
    expect(ref.current!.className).toContain('extra');
    expect(ref.current!.getAttribute('data-x')).toBe('1');
  });

  it('takes the Open text from the strings provider', () => {
    render(
      <NishProvider strings={{ tileOpen: 'Ouvrir' }}>
        <Tile title="T" openHref="/t">x</Tile>
      </NishProvider>,
    );
    expect(screen.getByRole('link', { name: 'Ouvrir' })).toBeTruthy();
  });
});

describe('DashGrid', () => {
  it('has the grid classes, ref, className and rest', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(<DashGrid ref={ref} className="extra" data-x="1"><Tile>a</Tile></DashGrid>);
    const el = container.firstElementChild!;
    expect(ref.current).toBe(el);
    for (const c of ['grid', 'grid-flow-row-dense', 'grid-cols-1', 'gap-(--nish-dash-gap)', 'md:grid-cols-6', 'xl:grid-cols-12', 'extra']) {
      expect(classes(el)).toContain(c);
    }
    expect(el.getAttribute('data-x')).toBe('1');
    expect(dashGridClass()).toBe('grid grid-flow-row-dense grid-cols-1 gap-(--nish-dash-gap) md:grid-cols-6 xl:grid-cols-12');
  });
});

describe('Delta', () => {
  it('signs the number and says the direction in words', () => {
    const { container, rerender } = render(<Delta value={4.2} suffix="%" />);
    expect(container.textContent).toBe('up +4.2%');
    expect(container.querySelector('.sr-only')!.textContent).toBe('up ');
    rerender(<Delta value={-3} />);
    expect(container.textContent).toBe('down −3');
    rerender(<Delta value={0} />);
    expect(container.textContent).toBe('no change 0');
    rerender(<Delta value={Number.NaN} />);
    expect(container.textContent).toBe('no change ');
  });

  it('colors by sign and invert', () => {
    const { container, rerender } = render(<Delta value={2} />);
    expect(classes(container.firstElementChild!)).toContain('text-th-ok');
    rerender(<Delta value={-2} />);
    expect(classes(container.firstElementChild!)).toContain('text-th-loss');
    rerender(<Delta value={2} invert />);
    expect(classes(container.firstElementChild!)).toContain('text-th-loss');
    rerender(<Delta value={-2} invert />);
    expect(classes(container.firstElementChild!)).toContain('text-th-ok');
    rerender(<Delta value={0} invert />);
    expect(classes(container.firstElementChild!)).toContain('text-th-hi3');
    expect(deltaTone(Number.NaN)).toBe('text-th-hi3');
    expect(deltaTone(Number.POSITIVE_INFINITY)).toBe('text-th-hi3');
  });

  it('hides the arrow from assistive tech', () => {
    const { container } = render(<Delta value={1} />);
    expect(container.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('forwards ref, className and rest', () => {
    const ref = createRef<HTMLSpanElement>();
    render(<Delta ref={ref} value={1} className="extra" data-x="1" />);
    expect(ref.current!.tagName).toBe('SPAN');
    expect(ref.current!.className).toContain('extra');
    expect(ref.current!.getAttribute('data-x')).toBe('1');
  });
});

const make = (n: number): KpiItem[] => Array.from({ length: n }, (_, i) => ({ label: `Metric ${i + 1}`, value: String(i * 10) }));

describe('KpiStrip', () => {
  it('renders nothing for an empty list', () => {
    const { container } = render(<KpiStrip items={[]} />);
    expect(container.innerHTML).toBe('');
  });

  it('picks 2, 3, then 4 or 6 columns by count', () => {
    const { container, rerender } = render(<KpiStrip items={make(4)} />);
    const grid = () => classes(container.firstElementChild!.firstElementChild!);
    expect(grid()).toEqual(expect.arrayContaining(['grid-cols-2', 'sm:grid-cols-3', 'lg:grid-cols-4', '-mb-px', '-me-px']));
    rerender(<KpiStrip items={make(5)} />);
    expect(grid()).toContain('lg:grid-cols-4');
    rerender(<KpiStrip items={make(6)} />);
    expect(grid()).toContain('lg:grid-cols-6');
    expect(grid()).not.toContain('lg:grid-cols-4');
    rerender(<KpiStrip items={make(7)} />);
    expect(grid()).toContain('lg:grid-cols-6');
  });

  it('draws hairlines with cell borders on a rounded frame', () => {
    const { container } = render(<KpiStrip items={make(3)} label="Numbers" />);
    const frame = container.firstElementChild!;
    expect(frame.getAttribute('role')).toBe('group');
    expect(frame.getAttribute('aria-label')).toBe('Numbers');
    expect(classes(frame)).toEqual(expect.arrayContaining(['overflow-hidden', 'rounded-lg', 'border', 'border-th-line']));
    for (const cell of Array.from(frame.firstElementChild!.children)) {
      expect(classes(cell)).toEqual(expect.arrayContaining(['border-b', 'border-e', 'border-th-line', 'bg-th-surface']));
    }
  });

  it('makes link cells through safeUrl and button cells with onClick', () => {
    const onClick = vi.fn();
    render(
      <KpiStrip
        items={[
          { label: 'Orders', value: '12', href: '/orders' },
          { label: 'Bad', value: '1', href: 'javascript:alert(1)' },
          { label: 'Refunds', value: '3', onClick },
        ]}
      />,
    );
    expect(screen.getByRole('link').getAttribute('href')).toBe('/orders');
    expect(screen.getAllByRole('link')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('labels the sparkline and hides it on phones', () => {
    render(<KpiStrip items={[{ label: 'Uptime', value: '99.9%', spark: [1, 2, 3] }]} />);
    const spark = screen.getByRole('img', { name: 'Uptime trend' });
    expect(classes(spark)).toEqual(expect.arrayContaining(['hidden', 'sm:block']));
    expect(spark.getAttribute('width')).toBe('64');
    expect(spark.getAttribute('height')).toBe('24');
  });

  it('colors the value by tone and shows delta and sub', () => {
    render(
      <KpiStrip
        items={[
          { label: 'A', value: 'va' },
          { label: 'B', value: 'vb', tone: 'ok' },
          { label: 'C', value: 'vc', tone: 'warn' },
          { label: 'D', value: 'vd', tone: 'loss', delta: { value: -2, suffix: '%' }, sub: 'this week' },
        ]}
      />,
    );
    expect(screen.getByText('va').className).toContain('text-th-hi');
    expect(screen.getByText('vb').className).toContain('text-th-ok');
    expect(screen.getByText('vc').className).toContain('text-th-warn');
    expect(screen.getByText('vd').className).toContain('text-th-loss');
    expect(screen.getByText('vd').className).toContain('truncate');
    expect(screen.getByText('this week')).toBeTruthy();
    expect(screen.getByText('down')).toBeTruthy();
  });

  it('forwards ref, className and rest', () => {
    const ref = createRef<HTMLDivElement>();
    render(<KpiStrip ref={ref} items={make(2)} className="extra" data-x="1" />);
    expect(ref.current!.className).toContain('extra');
    expect(ref.current!.getAttribute('data-x')).toBe('1');
  });
});

describe('server render', () => {
  it('renders every dashboard component to a string', () => {
    const html = renderToString(
      <DashGrid>
        <Tile title="Orders" openHref="/orders" span="l">
          <KpiStrip items={[{ label: 'Orders', value: '12', delta: { value: 3 }, spark: [1, 2, 3] }]} label="Numbers" />
        </Tile>
        <Tile>
          <Delta value={-1} suffix="%" />
        </Tile>
      </DashGrid>,
    );
    expect(html).toContain('Orders');
    expect(html).toContain('href="/orders"');
    expect(html).toContain('Orders trend');
    expect(html).toContain('−1');
  });
});

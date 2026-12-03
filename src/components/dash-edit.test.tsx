import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { createRef, useEffect, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DashEditControls, DashEditGrid } from './dash-edit';
import type { DashCatalogItem, DashLayout, DashWidget } from './dash-edit';

afterEach(cleanup);

const WIDGETS: DashWidget[] = [
  { id: 'orders', title: 'Orders', meta: 'Today', openHref: '/orders', render: () => <a href="/o/1">Order 1</a> },
  { id: 'uptime', title: 'Uptime', span: 's', render: () => <p>99.9%</p> },
  { id: 'builds', title: 'Build time', span: 'l', render: () => <p>72 s</p> },
];

const CATALOG: DashCatalogItem[] = [{ id: 'weather', title: 'Weather', note: 'Needs a location' }];

function setup(over: Partial<Parameters<typeof DashEditGrid>[0]> = {}) {
  const onLayoutChange = vi.fn();
  const onAddOpenChange = vi.fn();
  const utils = render(
    <DashEditGrid
      widgets={WIDGETS}
      layout={{ order: [], hidden: [] }}
      onLayoutChange={onLayoutChange}
      editing={false}
      addOpen={false}
      onAddOpenChange={onAddOpenChange}
      {...over}
    />,
  );
  return { ...utils, onLayoutChange, onAddOpenChange };
}

/** A controlled harness, so moves land and the live region and focus can be checked. */
function Harness({ initial = { order: [], hidden: [] } as DashLayout, addOpen = false, catalog = CATALOG }) {
  const [layout, setLayout] = useState(initial);
  const [editing, setEditing] = useState(true);
  const [open, setOpen] = useState(addOpen);
  return (
    <>
      <DashEditControls editing={editing} onEditingChange={setEditing} onAdd={() => setOpen(true)} />
      <DashEditGrid
        widgets={WIDGETS}
        layout={layout}
        onLayoutChange={setLayout}
        editing={editing}
        addOpen={open}
        onAddOpenChange={setOpen}
        catalog={catalog}
      />
      <output data-testid="layout">{JSON.stringify(layout)}</output>
    </>
  );
}

const titles = (c: HTMLElement) => Array.from(c.querySelectorAll('h2')).map((h) => h.textContent);
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent;

describe('DashEditGrid', () => {
  it('not editing: tiles in layout order with meta and open control, no edit buttons, no hint', () => {
    const { container } = setup({ layout: { order: ['builds', 'orders'], hidden: ['uptime'] } });
    expect(titles(container)).toEqual(['Build time', 'Orders']);
    expect(screen.getByText('Today')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Open' }).getAttribute('href')).toBe('/orders');
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByText(/Drag tiles/)).toBeNull();
    expect(container.querySelector('[draggable="true"]')).toBeNull();
    expect(container.querySelector('[inert]')).toBeNull();
  });

  it('editing: hint, labelled buttons, first and last arrows disabled, inert dimmed bodies', () => {
    const { container } = setup({ editing: true });
    expect(screen.getByText('Drag tiles to reorder them, or use the arrows. Sizes follow the screen.').className).toContain('bg-th-accent-soft');
    expect((screen.getByRole('button', { name: 'Move Orders earlier' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Move Orders later' }) as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByRole('button', { name: 'Move Build time later' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Hide Uptime' })).toBeTruthy();
    expect(screen.queryByText('Today')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Open' })).toBeNull();
    const cells = container.querySelectorAll('[draggable="true"]');
    expect(cells).toHaveLength(3);
    expect(cells[1].className).toContain('md:col-span-3 xl:col-span-3');
    expect(cells[0].className).toContain('outline-dashed');
    const body = container.querySelector('[inert]')!;
    expect(body.className).toContain('pointer-events-none');
    expect(body.className).toContain('opacity-70');
  });

  it('keeps each widget mounted, with its state, when edit mode turns on and off', () => {
    let mounts = 0;
    function Counter() {
      const [n, setN] = useState(0);
      useEffect(() => {
        mounts++;
      }, []);
      return (
        <button type="button" onClick={() => setN((v) => v + 1)}>
          Count {n}
        </button>
      );
    }
    const widgets: DashWidget[] = [{ id: 'count', title: 'Counter', render: () => <Counter /> }];
    const props = { widgets, layout: { order: [], hidden: [] }, onLayoutChange: () => {}, addOpen: false, onAddOpenChange: () => {} };
    const { rerender, container } = render(<DashEditGrid {...props} editing={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Count 0' }));
    expect(screen.getByRole('button', { name: 'Count 1' })).toBeTruthy();
    rerender(<DashEditGrid {...props} editing />);
    expect(container.querySelector('[inert]')?.textContent).toBe('Count 1');
    rerender(<DashEditGrid {...props} editing={false} />);
    expect(screen.getByRole('button', { name: 'Count 1' })).toBeTruthy();
    expect(container.querySelector('[inert]')).toBeNull();
    expect(mounts).toBe(1);
  });

  it('arrows and hide call onLayoutChange with a normalized layout', () => {
    const { onLayoutChange } = setup({ editing: true, layout: { order: ['gone', 'uptime'], hidden: [] } });
    fireEvent.click(screen.getByRole('button', { name: 'Move Orders earlier' }));
    expect(onLayoutChange).toHaveBeenLastCalledWith({ order: ['orders', 'uptime', 'builds'], hidden: [] });
    fireEvent.click(screen.getByRole('button', { name: 'Move Uptime later' }));
    expect(onLayoutChange).toHaveBeenLastCalledWith({ order: ['orders', 'uptime', 'builds'], hidden: [] });
    fireEvent.click(screen.getByRole('button', { name: 'Hide Build time' }));
    expect(onLayoutChange).toHaveBeenLastCalledWith({ order: ['uptime', 'orders'], hidden: ['builds'] });
    expect(onLayoutChange).toHaveBeenCalledTimes(3);
  });

  it('announces moves in a polite live region, and nothing for hide', () => {
    const { container } = render(<Harness />);
    expect(live(container)).toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'Move Orders later' }));
    expect(titles(container)).toEqual(['Uptime', 'Orders', 'Build time']);
    expect(live(container)).toBe('Orders moved to position 2 of 3');
    fireEvent.click(screen.getByRole('button', { name: 'Hide Uptime' }));
    expect(live(container)).toBe('');
  });

  it('keeps focus on the moved tile, falling back to its other arrow at an end', () => {
    render(<Harness />);
    const later = screen.getByRole('button', { name: 'Move Uptime later' });
    later.focus();
    fireEvent.click(later);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Move Uptime earlier' }));
    const earlier = screen.getByRole('button', { name: 'Move Build time earlier' });
    earlier.focus();
    fireEvent.click(earlier);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Move Build time later' }));
  });

  it('drag and drop moves the dragged tile before the target', () => {
    const { container } = render(<Harness />);
    const cell = (id: string) => container.querySelector(`[data-widget="${id}"]`)!;
    const data: Record<string, string> = {};
    const dataTransfer = {
      setData: vi.fn((k: string, v: string) => (data[k] = v)),
      getData: vi.fn((k: string) => data[k] ?? ''),
      effectAllowed: '',
      dropEffect: '',
    };
    fireEvent.dragStart(cell('builds'), { dataTransfer });
    expect(dataTransfer.setData).toHaveBeenCalledWith('text/plain', 'builds');
    expect(cell('builds').className).toContain('opacity-40');
    expect(fireEvent.dragOver(cell('orders'), { dataTransfer })).toBe(false);
    fireEvent.drop(cell('orders'), { dataTransfer });
    fireEvent.dragEnd(cell('builds'), { dataTransfer });
    expect(titles(container)).toEqual(['Build time', 'Orders', 'Uptime']);
    expect(live(container)).toBe('Build time moved to position 1 of 3');
    expect(cell('builds').className).not.toContain('opacity-40');
  });

  it('ignores drops when not editing and drops of unknown ids', () => {
    const { container, onLayoutChange, rerender } = setup();
    const target = container.querySelector('[data-widget="orders"]')!;
    fireEvent.drop(target, { dataTransfer: { getData: () => 'builds' } });
    expect(onLayoutChange).not.toHaveBeenCalled();
    rerender(
      <DashEditGrid widgets={WIDGETS} layout={{ order: [], hidden: [] }} onLayoutChange={onLayoutChange} editing addOpen={false} onAddOpenChange={() => {}} />,
    );
    fireEvent.drop(target, { dataTransfer: { getData: () => 'other' } });
    expect(onLayoutChange).not.toHaveBeenCalled();
  });

  it('the add drawer lists hidden widgets and the catalog; Add shows a widget', () => {
    render(<Harness initial={{ order: [], hidden: ['uptime'] }} addOpen />);
    const dialog = screen.getByRole('dialog', { name: 'Add a widget' });
    expect(within(dialog).getByText('Hidden widgets and widgets that are not available yet')).toBeTruthy();
    expect(within(dialog).getByText('Uptime')).toBeTruthy();
    expect(within(dialog).getByText('Hidden')).toBeTruthy();
    expect(within(dialog).getByText('Needs a location')).toBeTruthy();
    const adds = within(dialog).getAllByRole('button', { name: 'Add' }) as HTMLButtonElement[];
    expect(adds.map((b) => b.disabled)).toEqual([false, true]);
    fireEvent.click(adds[0]);
    expect(JSON.parse(screen.getByTestId('layout').textContent!)).toEqual({ order: ['orders', 'builds', 'uptime'], hidden: [] });
    expect(within(dialog).queryByText('Hidden')).toBeNull();
  });

  it('the add drawer shows the empty state when nothing is hidden or waiting', () => {
    render(<Harness addOpen catalog={[]} />);
    expect(within(screen.getByRole('dialog')).getByText('Every widget is on the dashboard.')).toBeTruthy();
  });

  it('puts ref, className and rest on the root, and renders on the server', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = setup({ ref, className: 'mt-4', id: 'dash' });
    expect(ref.current).toBe(container.firstElementChild);
    expect(ref.current!.className).toContain('mt-4');
    expect(ref.current!.id).toBe('dash');
    const html = renderToString(
      <DashEditGrid widgets={WIDGETS} layout={{ order: [], hidden: [] }} onLayoutChange={() => {}} editing addOpen={false} onAddOpenChange={() => {}} />,
    );
    expect(html).toContain('Move Orders earlier');
  });
});

describe('DashEditControls', () => {
  it('switches between Edit layout and Add widget plus Done', () => {
    const onEditingChange = vi.fn();
    const onAdd = vi.fn();
    const { rerender } = render(<DashEditControls editing={false} onEditingChange={onEditingChange} onAdd={onAdd} />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit layout' }));
    expect(onEditingChange).toHaveBeenLastCalledWith(true);
    expect(screen.queryByRole('button', { name: 'Done' })).toBeNull();
    rerender(<DashEditControls editing onEditingChange={onEditingChange} onAdd={onAdd} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add widget' }));
    expect(onAdd).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(onEditingChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByRole('button', { name: 'Edit layout' })).toBeNull();
  });

  it('opens the drawer through the harness', () => {
    render(<Harness />);
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Add widget' }));
    });
    expect(screen.getByRole('dialog', { name: 'Add a widget' })).toBeTruthy();
  });

  it('puts ref, className and rest on the root', () => {
    const ref = createRef<HTMLDivElement>();
    render(<DashEditControls ref={ref} className="ms-auto" data-x="1" editing={false} onEditingChange={() => {}} onAdd={() => {}} />);
    expect(ref.current!.className).toContain('ms-auto');
    expect(ref.current!.getAttribute('data-x')).toBe('1');
  });
});

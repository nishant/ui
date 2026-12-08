import { describe, expect, it } from 'vitest';
import {
  dashEditCellClass,
  dropInLayout,
  hideInLayout,
  moveInLayout,
  nextSpan,
  resolveLayout,
  sameLayout,
  showInLayout,
  sizeInLayout,
  spanOf,
} from './dash-edit-classes';

const IDS = ['a', 'b', 'c', 'd'];

describe('resolveLayout', () => {
  it('keeps the saved order, drops unknown ids and appends new widgets in widget order', () => {
    expect(resolveLayout(IDS, { order: ['c', 'x', 'a'], hidden: ['y'] })).toEqual({ visible: ['c', 'a', 'b', 'd'], hidden: [] });
  });

  it('takes hidden ids out of the order and keeps only known hidden ids', () => {
    expect(resolveLayout(IDS, { order: ['b', 'a', 'c'], hidden: ['a', 'gone', 'd'] })).toEqual({ visible: ['b', 'c'], hidden: ['a', 'd'] });
  });

  it('drops duplicates', () => {
    expect(resolveLayout(IDS, { order: ['b', 'b', 'a'], hidden: ['c', 'c'] })).toEqual({ visible: ['b', 'a', 'd'], hidden: ['c'] });
  });

  it('starts from widget order for an empty or broken layout', () => {
    expect(resolveLayout(IDS, { order: [], hidden: [] }).visible).toEqual(IDS);
    expect(resolveLayout(IDS, {} as never).visible).toEqual(IDS);
  });
});

describe('moveInLayout', () => {
  const layout = { order: ['a', 'b', 'c', 'd'], hidden: [] };

  it('swaps with the neighbor', () => {
    expect(moveInLayout(IDS, layout, 'b', -1).order).toEqual(['b', 'a', 'c', 'd']);
    expect(moveInLayout(IDS, layout, 'b', 1).order).toEqual(['a', 'c', 'b', 'd']);
  });

  it('changes nothing at the ends', () => {
    expect(moveInLayout(IDS, layout, 'a', -1)).toEqual(layout);
    expect(moveInLayout(IDS, layout, 'd', 1)).toEqual(layout);
  });

  it('skips hidden widgets and returns a normalized layout', () => {
    expect(moveInLayout(IDS, { order: ['a', 'b', 'c', 'x'], hidden: ['b'] }, 'c', -1)).toEqual({ order: ['c', 'a', 'd'], hidden: ['b'] });
  });

  it('ignores an unknown or hidden id', () => {
    expect(moveInLayout(IDS, { order: ['a', 'b'], hidden: ['c'] }, 'c', -1)).toEqual({ order: ['a', 'b', 'd'], hidden: ['c'] });
    expect(moveInLayout(IDS, layout, 'zz', 1)).toEqual(layout);
  });
});

describe('dropInLayout', () => {
  const layout = { order: ['a', 'b', 'c', 'd'], hidden: [] };

  it('puts the dragged widget just before the target', () => {
    expect(dropInLayout(IDS, layout, 'd', 'b').order).toEqual(['a', 'd', 'b', 'c']);
    expect(dropInLayout(IDS, layout, 'a', 'c').order).toEqual(['b', 'a', 'c', 'd']);
  });

  it('changes nothing on itself or with an unknown or hidden id', () => {
    expect(dropInLayout(IDS, layout, 'b', 'b')).toEqual(layout);
    expect(dropInLayout(IDS, layout, 'zz', 'b')).toEqual(layout);
    expect(dropInLayout(IDS, { order: IDS, hidden: ['c'] }, 'c', 'a')).toEqual({ order: ['a', 'b', 'd'], hidden: ['c'] });
  });
});

describe('hideInLayout and showInLayout', () => {
  it('hide moves the id to the end of hidden; show appends it to the order', () => {
    const hidden = hideInLayout(IDS, { order: IDS, hidden: ['d'] }, 'b');
    expect(hidden).toEqual({ order: ['a', 'c'], hidden: ['d', 'b'] });
    expect(showInLayout(IDS, hidden, 'b')).toEqual({ order: ['a', 'c', 'b'], hidden: ['d'] });
  });

  it('ignore ids that are not in the matching list', () => {
    expect(hideInLayout(IDS, { order: IDS, hidden: [] }, 'zz')).toEqual({ order: IDS, hidden: [] });
    expect(showInLayout(IDS, { order: IDS, hidden: [] }, 'a')).toEqual({ order: IDS, hidden: [] });
  });
});

describe('internals', () => {
  it('sameLayout compares both lists in order', () => {
    expect(sameLayout({ order: ['a'], hidden: ['b'] }, { order: ['a'], hidden: ['b'] })).toBe(true);
    expect(sameLayout({ order: ['a', 'c'], hidden: [] }, { order: ['c', 'a'], hidden: [] })).toBe(false);
  });

  it('the cell class carries the span, the editing outline and the drag fade', () => {
    expect(dashEditCellClass('l', false, false)).toContain('md:col-span-6 xl:col-span-6');
    expect(dashEditCellClass('m', false, true)).not.toContain('opacity-40');
    const editing = dashEditCellClass('m', true, true);
    expect(editing).toContain('outline-dashed');
    expect(editing).toContain('opacity-40');
  });
});

describe('sizes', () => {
  const sized = { order: ['a', 'b', 'c', 'd'], hidden: [], sizes: { a: 'l' as const, gone: 'xl' as const } };

  it('spanOf takes the chosen span only when the widget allows it', () => {
    expect(spanOf({ id: 'a', span: 's', sizes: ['s', 'l'] }, sized)).toBe('l');
    expect(spanOf({ id: 'a', span: 's', sizes: ['s', 'm'] }, sized)).toBe('s');
    expect(spanOf({ id: 'a', span: 's' }, sized)).toBe('s');
    expect(spanOf({ id: 'b', sizes: ['s', 'l'] }, sized)).toBe('m');
    expect(spanOf({ id: 'b' }, undefined)).toBe('m');
    expect(spanOf({ id: 'toString', sizes: ['s', 'l'] }, { order: [], hidden: [], sizes: {} })).toBe('m');
  });

  it('sizeInLayout sets a span, drops unknown ids and ignores unknown widgets or spans', () => {
    expect(sizeInLayout(IDS, { order: [], hidden: [] }, 'b', 'xl')).toEqual({ order: IDS, hidden: [], sizes: { b: 'xl' } });
    expect(sizeInLayout(IDS, sized, 'b', 's')).toEqual({ order: IDS, hidden: [], sizes: { a: 'l', b: 's' } });
    expect(sizeInLayout(IDS, { order: [], hidden: [] }, 'x', 'l')).toEqual({ order: IDS, hidden: [] });
    expect(sizeInLayout(IDS, { order: [], hidden: [] }, 'a', 'huge' as never)).toEqual({ order: IDS, hidden: [] });
  });

  it('move, drop, hide and show carry sizes, without unknown ids', () => {
    const keep = { a: 'l' };
    expect(moveInLayout(IDS, sized, 'b', -1).sizes).toEqual(keep);
    expect(moveInLayout(IDS, sized, 'a', -1).sizes).toEqual(keep);
    expect(dropInLayout(IDS, sized, 'd', 'a').sizes).toEqual(keep);
    expect(dropInLayout(IDS, sized, 'a', 'a').sizes).toEqual(keep);
    const hid = hideInLayout(IDS, sized, 'a');
    expect(hid).toEqual({ order: ['b', 'c', 'd'], hidden: ['a'], sizes: keep });
    expect(showInLayout(IDS, hid, 'a')).toEqual({ order: ['b', 'c', 'd', 'a'], hidden: [], sizes: keep });
  });

  it('a layout without sizes stays { order, hidden }', () => {
    const plain = { order: ['a', 'b', 'c', 'd'], hidden: [] };
    for (const out of [
      moveInLayout(IDS, plain, 'b', 1),
      dropInLayout(IDS, plain, 'd', 'a'),
      hideInLayout(IDS, plain, 'a'),
      showInLayout(IDS, { order: [], hidden: ['a'] }, 'a'),
      moveInLayout(IDS, { ...plain, sizes: { gone: 'l' } }, 'b', 1),
    ]) {
      expect(Object.keys(out).sort()).toEqual(['hidden', 'order']);
    }
  });

  it('sameLayout compares sizes, with a missing map equal to an empty one', () => {
    const base = { order: ['a'], hidden: [] };
    expect(sameLayout(base, { ...base, sizes: {} })).toBe(true);
    expect(sameLayout({ ...base, sizes: { a: 'l' } }, { ...base, sizes: { a: 'l' } })).toBe(true);
    expect(sameLayout({ ...base, sizes: { a: 'l' } }, { ...base, sizes: { a: 's' } })).toBe(false);
    expect(sameLayout({ ...base, sizes: { a: 'l' } }, base)).toBe(false);
    expect(sameLayout({ ...base, sizes: { a: 'l' } }, { ...base, sizes: { b: 'l' } })).toBe(false);
  });

  it('nextSpan cycles and wraps', () => {
    expect(nextSpan(['s', 'm', 'l'], 's')).toBe('m');
    expect(nextSpan(['s', 'm', 'l'], 'l')).toBe('s');
    expect(nextSpan(['m', 'full'], 'xl')).toBe('m');
  });

  it('the drop target gets a solid accent outline', () => {
    const cls = dashEditCellClass('m', true, false, true);
    expect(cls).toContain('outline-solid');
    expect(cls).not.toContain('outline-dashed');
    expect(dashEditCellClass('m', false, false, true)).not.toContain('outline-solid');
  });
});

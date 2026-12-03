import { describe, expect, it } from 'vitest';
import {
  dashEditCellClass,
  dropInLayout,
  hideInLayout,
  moveInLayout,
  resolveLayout,
  sameLayout,
  showInLayout,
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

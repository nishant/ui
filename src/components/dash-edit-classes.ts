// Layout helpers and class recipes for dash-edit.tsx (DashEditGrid, DashEditControls). No
// directive and no React runtime import, so server code can store and repair a saved layout.
import { cn } from '../cn';
import { TILE_SPAN, type TileSpan } from './dashboard-classes';

/** A saved dashboard layout: the order of the visible widgets and the ids the user hid. Ids
 *  that are in neither list are new widgets and show at the end. */
export interface DashLayout {
  /** Widget ids in the order they show. */
  order: string[];
  /** Widget ids the user hid; they wait in the add drawer. */
  hidden: string[];
}

function unique(ids: string[], keep: (id: string) => boolean): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of ids) {
    if (typeof id !== 'string' || seen.has(id) || !keep(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

/** Splits the known widget ids into what shows and what is hidden. `visible` is
 *  `layout.order` kept to known, not hidden ids, then every known id in neither list, in the
 *  order of `ids`. `hidden` is `layout.hidden` kept to known ids. Duplicates and unknown ids
 *  are dropped. */
export function resolveLayout(ids: string[], layout: DashLayout): { visible: string[]; hidden: string[] } {
  const known = new Set(ids);
  const hidden = unique(Array.isArray(layout?.hidden) ? layout.hidden : [], (id) => known.has(id));
  const hiddenSet = new Set(hidden);
  const ordered = unique(Array.isArray(layout?.order) ? layout.order : [], (id) => known.has(id) && !hiddenSet.has(id));
  const placed = new Set(ordered);
  const visible = [...ordered, ...unique(ids, (id) => !placed.has(id) && !hiddenSet.has(id))];
  return { visible, hidden };
}

function normalized(ids: string[], layout: DashLayout): DashLayout {
  const { visible, hidden } = resolveLayout(ids, layout);
  return { order: visible, hidden };
}

/** Swaps a visible widget with its neighbor: `dir` -1 moves it earlier, 1 later. At either
 *  end, or for an id that is not visible, the layout comes back normalized and unchanged. */
export function moveInLayout(ids: string[], layout: DashLayout, id: string, dir: -1 | 1): DashLayout {
  const { order, hidden } = normalized(ids, layout);
  const i = order.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= order.length) return { order, hidden };
  const next = order.slice();
  next[i] = order[j];
  next[j] = id;
  return { order: next, hidden };
}

/** Moves the dragged widget to just before the target widget. Dropping on itself, or with an
 *  id that is not visible, returns the layout normalized and unchanged. */
export function dropInLayout(ids: string[], layout: DashLayout, dragId: string, targetId: string): DashLayout {
  const { order, hidden } = normalized(ids, layout);
  if (dragId === targetId || !order.includes(dragId) || !order.includes(targetId)) return { order, hidden };
  const without = order.filter((x) => x !== dragId);
  without.splice(without.indexOf(targetId), 0, dragId);
  return { order: without, hidden };
}

/** Hides a visible widget: it leaves the order and goes to the end of `hidden`. */
export function hideInLayout(ids: string[], layout: DashLayout, id: string): DashLayout {
  const { order, hidden } = normalized(ids, layout);
  if (!order.includes(id)) return { order, hidden };
  return { order: order.filter((x) => x !== id), hidden: [...hidden, id] };
}

/** Shows a hidden widget again, at the end of the order. */
export function showInLayout(ids: string[], layout: DashLayout, id: string): DashLayout {
  const { order, hidden } = normalized(ids, layout);
  if (!hidden.includes(id)) return { order, hidden };
  return { order: [...order, id], hidden: hidden.filter((x) => x !== id) };
}

/** @internal True when two layouts hold the same ids in the same order. */
export function sameLayout(a: DashLayout, b: DashLayout): boolean {
  const eq = (x: string[], y: string[]) => x.length === y.length && x.every((v, i) => v === y[i]);
  return eq(a.order, b.order) && eq(a.hidden, b.hidden);
}

/** @internal The hint above the grid while editing. */
export const DASH_EDIT_HINT_CLASS = 'rounded-md bg-th-accent-soft px-3 py-2 text-sm text-th-hi2';

/** @internal The wrapper around each tile: the tile's column span, and while editing a dashed
 *  accent outline (faded while it is the one being dragged). */
export function dashEditCellClass(span: TileSpan, editing: boolean, dragging: boolean): string {
  return cn(
    'relative flex min-w-0',
    TILE_SPAN[span],
    editing && 'cursor-grab rounded-lg outline-2 outline-offset-2 outline-dashed outline-th-accent/50',
    editing && dragging && 'opacity-40',
  );
}

/** @internal The tile body while editing: not focusable or clickable, and dimmed. */
export const DASH_EDIT_BODY_CLASS = 'pointer-events-none select-none opacity-70';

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
  /** The span the user chose per widget id (from the size button in edit mode). A span that is
   *  not in that widget's `sizes` is ignored. Left out when nobody changed a size. */
  sizes?: Record<string, TileSpan>;
}

/** The sizes a widget can take, in the order the size button cycles through them. */
export const TILE_SPANS: readonly TileSpan[] = ['s', 'm', 'l', 'xl', 'full'];

/** The part of a widget the span helpers read (a DashWidget fits). */
export interface DashSpanSource {
  /** The widget's id. */
  id: string;
  /** Its default span. Default 'm'. */
  span?: TileSpan;
  /** The spans the user may choose from. */
  sizes?: readonly TileSpan[];
}

/** The span a widget draws at: `layout.sizes[id]` when it is one of the widget's `sizes`, else
 *  `widget.span`, else 'm'. */
export function spanOf(widget: DashSpanSource, layout: DashLayout | undefined): TileSpan {
  const chosen = layout?.sizes && Object.prototype.hasOwnProperty.call(layout.sizes, widget.id) ? layout.sizes[widget.id] : undefined;
  if (chosen && widget.sizes?.includes(chosen)) return chosen;
  return widget.span ?? 'm';
}

/** @internal The span after `current` in `sizes`, wrapping to the first. With `current` not in
 *  the list, the first size. */
export function nextSpan(sizes: readonly TileSpan[], current: TileSpan): TileSpan {
  const i = sizes.indexOf(current);
  return sizes[(i + 1) % sizes.length] ?? current;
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

function cleanSizes(known: Set<string>, sizes: unknown): Record<string, TileSpan> | undefined {
  if (!sizes || typeof sizes !== 'object') return undefined;
  const out: Record<string, TileSpan> = {};
  let any = false;
  for (const [id, span] of Object.entries(sizes as Record<string, unknown>)) {
    if (!known.has(id) || !(TILE_SPANS as readonly unknown[]).includes(span)) continue;
    out[id] = span as TileSpan;
    any = true;
  }
  return any ? out : undefined;
}

/** Builds a layout, adding `sizes` only when it has entries, so a layout without sizes stays
 *  `{ order, hidden }`. */
function withSizes(order: string[], hidden: string[], sizes: Record<string, TileSpan> | undefined): DashLayout {
  return sizes ? { order, hidden, sizes } : { order, hidden };
}

/** @internal The layout kept to known ids, with new widgets placed at the end of the order. */
export function normalizeLayout(ids: string[], layout: DashLayout): DashLayout {
  return normalized(ids, layout);
}

function normalized(ids: string[], layout: DashLayout): DashLayout {
  const { visible, hidden } = resolveLayout(ids, layout);
  return withSizes(visible, hidden, cleanSizes(new Set(ids), layout?.sizes));
}

/** Swaps a visible widget with its neighbor: `dir` -1 moves it earlier, 1 later. At either
 *  end, or for an id that is not visible, the layout comes back normalized and unchanged. */
export function moveInLayout(ids: string[], layout: DashLayout, id: string, dir: -1 | 1): DashLayout {
  const base = normalized(ids, layout);
  const { order, hidden } = base;
  const i = order.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= order.length) return base;
  const next = order.slice();
  next[i] = order[j];
  next[j] = id;
  return withSizes(next, hidden, base.sizes);
}

/** Moves the dragged widget to just before the target widget. Dropping on itself, or with an
 *  id that is not visible, returns the layout normalized and unchanged. */
export function dropInLayout(ids: string[], layout: DashLayout, dragId: string, targetId: string): DashLayout {
  const base = normalized(ids, layout);
  const { order, hidden } = base;
  if (dragId === targetId || !order.includes(dragId) || !order.includes(targetId)) return base;
  const without = order.filter((x) => x !== dragId);
  without.splice(without.indexOf(targetId), 0, dragId);
  return withSizes(without, hidden, base.sizes);
}

/** Hides a visible widget: it leaves the order and goes to the end of `hidden`. */
export function hideInLayout(ids: string[], layout: DashLayout, id: string): DashLayout {
  const base = normalized(ids, layout);
  const { order, hidden } = base;
  if (!order.includes(id)) return base;
  return withSizes(
    order.filter((x) => x !== id),
    [...hidden, id],
    base.sizes,
  );
}

/** Shows a hidden widget again, at the end of the order. */
export function showInLayout(ids: string[], layout: DashLayout, id: string): DashLayout {
  const base = normalized(ids, layout);
  const { order, hidden } = base;
  if (!hidden.includes(id)) return base;
  return withSizes(
    [...order, id],
    hidden.filter((x) => x !== id),
    base.sizes,
  );
}

/** Sets the span the user chose for a widget. The layout comes back normalized; an unknown id,
 *  or a span that is not a TileSpan, changes nothing else. */
export function sizeInLayout(ids: string[], layout: DashLayout, id: string, span: TileSpan): DashLayout {
  const base = normalized(ids, layout);
  if (!ids.includes(id) || !TILE_SPANS.includes(span)) return base;
  return withSizes(base.order, base.hidden, { ...base.sizes, [id]: span });
}

/** @internal True when two layouts hold the same ids in the same order and the same sizes (a
 *  missing `sizes` equals an empty one). */
export function sameLayout(a: DashLayout, b: DashLayout): boolean {
  const eq = (x: string[], y: string[]) => x.length === y.length && x.every((v, i) => v === y[i]);
  const sa = a.sizes ?? {};
  const sb = b.sizes ?? {};
  const ka = Object.keys(sa);
  const sizesEq = ka.length === Object.keys(sb).length && ka.every((k) => Object.prototype.hasOwnProperty.call(sb, k) && sa[k] === sb[k]);
  return eq(a.order, b.order) && eq(a.hidden, b.hidden) && sizesEq;
}

/** @internal The hint above the grid while editing. */
export const DASH_EDIT_HINT_CLASS = 'rounded-md bg-th-accent-soft px-3 py-2 text-sm text-th-hi2';

/** @internal The wrapper around each tile: the tile's column span, and while editing a dashed
 *  accent outline (faded while it is the one being dragged). */
export function dashEditCellClass(span: TileSpan, editing: boolean, dragging: boolean, dropTarget = false): string {
  return cn(
    'relative flex min-w-0',
    TILE_SPAN[span],
    editing && 'cursor-grab rounded-lg outline-2 outline-offset-2 outline-dashed outline-th-accent/50',
    // The title keeps 5rem while editing, so a narrow tile wraps its buttons instead of hiding it.
    editing && '[&_header>:is(h2,h3)]:min-w-20',
    editing && dragging && 'opacity-40',
    editing && dropTarget && 'outline-solid outline-th-accent forced-colors:outline-[Highlight]',
  );
}

/** @internal The row of edit buttons in a tile header: wraps onto a second line when the tile
 *  is too narrow for them and the title. */
export const DASH_EDIT_ACTIONS_CLASS = 'flex min-w-0 flex-wrap items-center justify-end gap-0.5';

/** @internal The touch drag handle, first in a tile's edit buttons: 44px on a coarse pointer, no
 *  browser panning while it is held. Keyboard and screen readers use the move buttons. */
export const DASH_EDIT_GRIP_CLASS =
  'inline-flex size-7 shrink-0 cursor-grab touch-none select-none items-center justify-center rounded-lg text-th-hi3 active:cursor-grabbing pointer-coarse:size-11';

/** @internal The size button: hidden below 768px, where the grid is one column. */
export const DASH_EDIT_SIZE_CLASS = 'max-md:hidden';

/** @internal The tile body while editing: not focusable or clickable, and dimmed. */
export const DASH_EDIT_BODY_CLASS = 'pointer-events-none select-none opacity-70';

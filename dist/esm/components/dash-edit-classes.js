// src/components/dash-edit-classes.ts
import { cn } from "../cn.js";
import { TILE_SPAN } from "./dashboard-classes.js";
var TILE_SPANS = ["s", "m", "l", "xl", "full"];
function spanOf(widget, layout) {
  const chosen = layout?.sizes && Object.prototype.hasOwnProperty.call(layout.sizes, widget.id) ? layout.sizes[widget.id] : void 0;
  if (chosen && widget.sizes?.includes(chosen)) return chosen;
  return widget.span ?? "m";
}
function nextSpan(sizes, current) {
  const i = sizes.indexOf(current);
  return sizes[(i + 1) % sizes.length] ?? current;
}
function unique(ids, keep) {
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const id of ids) {
    if (typeof id !== "string" || seen.has(id) || !keep(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}
function resolveLayout(ids, layout) {
  const known = new Set(ids);
  const hidden = unique(Array.isArray(layout?.hidden) ? layout.hidden : [], (id) => known.has(id));
  const hiddenSet = new Set(hidden);
  const ordered = unique(Array.isArray(layout?.order) ? layout.order : [], (id) => known.has(id) && !hiddenSet.has(id));
  const placed = new Set(ordered);
  const visible = [...ordered, ...unique(ids, (id) => !placed.has(id) && !hiddenSet.has(id))];
  return { visible, hidden };
}
function cleanSizes(known, sizes) {
  if (!sizes || typeof sizes !== "object") return void 0;
  const out = {};
  let any = false;
  for (const [id, span] of Object.entries(sizes)) {
    if (!known.has(id) || !TILE_SPANS.includes(span)) continue;
    out[id] = span;
    any = true;
  }
  return any ? out : void 0;
}
function withSizes(order, hidden, sizes) {
  return sizes ? { order, hidden, sizes } : { order, hidden };
}
function normalizeLayout(ids, layout) {
  return normalized(ids, layout);
}
function normalized(ids, layout) {
  const { visible, hidden } = resolveLayout(ids, layout);
  return withSizes(visible, hidden, cleanSizes(new Set(ids), layout?.sizes));
}
function moveInLayout(ids, layout, id, dir) {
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
function dropInLayout(ids, layout, dragId, targetId) {
  const base = normalized(ids, layout);
  const { order, hidden } = base;
  if (dragId === targetId || !order.includes(dragId) || !order.includes(targetId)) return base;
  const without = order.filter((x) => x !== dragId);
  without.splice(without.indexOf(targetId), 0, dragId);
  return withSizes(without, hidden, base.sizes);
}
function hideInLayout(ids, layout, id) {
  const base = normalized(ids, layout);
  const { order, hidden } = base;
  if (!order.includes(id)) return base;
  return withSizes(
    order.filter((x) => x !== id),
    [...hidden, id],
    base.sizes
  );
}
function showInLayout(ids, layout, id) {
  const base = normalized(ids, layout);
  const { order, hidden } = base;
  if (!hidden.includes(id)) return base;
  return withSizes(
    [...order, id],
    hidden.filter((x) => x !== id),
    base.sizes
  );
}
function sizeInLayout(ids, layout, id, span) {
  const base = normalized(ids, layout);
  if (!ids.includes(id) || !TILE_SPANS.includes(span)) return base;
  return withSizes(base.order, base.hidden, { ...base.sizes, [id]: span });
}
function sameLayout(a, b) {
  const eq = (x, y) => x.length === y.length && x.every((v, i) => v === y[i]);
  const sa = a.sizes ?? {};
  const sb = b.sizes ?? {};
  const ka = Object.keys(sa);
  const sizesEq = ka.length === Object.keys(sb).length && ka.every((k) => Object.prototype.hasOwnProperty.call(sb, k) && sa[k] === sb[k]);
  return eq(a.order, b.order) && eq(a.hidden, b.hidden) && sizesEq;
}
var DASH_EDIT_HINT_CLASS = "rounded-md bg-th-accent-soft px-3 py-2 text-sm text-th-hi2";
function dashEditCellClass(span, editing, dragging, dropTarget = false) {
  return cn(
    "relative flex min-w-0",
    TILE_SPAN[span],
    editing && "cursor-grab rounded-lg outline-2 outline-offset-2 outline-dashed outline-th-accent/50",
    // The title keeps 5rem while editing, so a narrow tile wraps its buttons instead of hiding it.
    editing && "[&_header>:is(h2,h3)]:min-w-20",
    editing && dragging && "opacity-40",
    editing && dropTarget && "outline-solid outline-th-accent forced-colors:outline-[Highlight]"
  );
}
var DASH_EDIT_ACTIONS_CLASS = "flex min-w-0 flex-wrap items-center justify-end gap-0.5";
var DASH_EDIT_GRIP_CLASS = "inline-flex size-7 shrink-0 cursor-grab touch-none select-none items-center justify-center rounded-lg text-th-hi3 active:cursor-grabbing pointer-coarse:size-11";
var DASH_EDIT_SIZE_CLASS = "max-md:hidden";
var DASH_EDIT_BODY_CLASS = "pointer-events-none select-none opacity-70";
export {
  DASH_EDIT_ACTIONS_CLASS,
  DASH_EDIT_BODY_CLASS,
  DASH_EDIT_GRIP_CLASS,
  DASH_EDIT_HINT_CLASS,
  DASH_EDIT_SIZE_CLASS,
  TILE_SPANS,
  dashEditCellClass,
  dropInLayout,
  hideInLayout,
  moveInLayout,
  nextSpan,
  normalizeLayout,
  resolveLayout,
  sameLayout,
  showInLayout,
  sizeInLayout,
  spanOf
};

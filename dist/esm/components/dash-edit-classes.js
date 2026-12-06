// src/components/dash-edit-classes.ts
import { cn } from "../cn.js";
import { TILE_SPAN } from "./dashboard-classes.js";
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
function normalized(ids, layout) {
  const { visible, hidden } = resolveLayout(ids, layout);
  return { order: visible, hidden };
}
function moveInLayout(ids, layout, id, dir) {
  const { order, hidden } = normalized(ids, layout);
  const i = order.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= order.length) return { order, hidden };
  const next = order.slice();
  next[i] = order[j];
  next[j] = id;
  return { order: next, hidden };
}
function dropInLayout(ids, layout, dragId, targetId) {
  const { order, hidden } = normalized(ids, layout);
  if (dragId === targetId || !order.includes(dragId) || !order.includes(targetId)) return { order, hidden };
  const without = order.filter((x) => x !== dragId);
  without.splice(without.indexOf(targetId), 0, dragId);
  return { order: without, hidden };
}
function hideInLayout(ids, layout, id) {
  const { order, hidden } = normalized(ids, layout);
  if (!order.includes(id)) return { order, hidden };
  return { order: order.filter((x) => x !== id), hidden: [...hidden, id] };
}
function showInLayout(ids, layout, id) {
  const { order, hidden } = normalized(ids, layout);
  if (!hidden.includes(id)) return { order, hidden };
  return { order: [...order, id], hidden: hidden.filter((x) => x !== id) };
}
function sameLayout(a, b) {
  const eq = (x, y) => x.length === y.length && x.every((v, i) => v === y[i]);
  return eq(a.order, b.order) && eq(a.hidden, b.hidden);
}
var DASH_EDIT_HINT_CLASS = "rounded-md bg-th-accent-soft px-3 py-2 text-sm text-th-hi2";
function dashEditCellClass(span, editing, dragging) {
  return cn(
    "relative flex min-w-0",
    TILE_SPAN[span],
    editing && "cursor-grab rounded-lg outline-2 outline-offset-2 outline-dashed outline-th-accent/50",
    editing && dragging && "opacity-40"
  );
}
var DASH_EDIT_BODY_CLASS = "pointer-events-none select-none opacity-70";
export {
  DASH_EDIT_BODY_CLASS,
  DASH_EDIT_HINT_CLASS,
  dashEditCellClass,
  dropInLayout,
  hideInLayout,
  moveInLayout,
  resolveLayout,
  sameLayout,
  showInLayout
};

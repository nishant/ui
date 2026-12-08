// src/components/dashboard-classes.ts
import { cn } from "../cn.js";
var TILE_SPAN = {
  s: "md:col-span-3 xl:col-span-3",
  m: "md:col-span-3 xl:col-span-4",
  l: "md:col-span-6 xl:col-span-6",
  xl: "md:col-span-6 xl:col-span-8",
  full: "md:col-span-6 xl:col-span-12"
};
function tileClass(span = "m", className) {
  return cn("flex min-w-0 flex-col overflow-hidden rounded-lg border border-th-line bg-th-surface", TILE_SPAN[span], className);
}
function dashGridClass(className) {
  return cn("grid grid-flow-row-dense grid-cols-1 gap-(--nish-dash-gap) md:grid-cols-6 xl:grid-cols-12", className);
}
function deltaTone(value, invert = false) {
  if (!Number.isFinite(value) || value === 0) return "text-th-hi3";
  const good = invert ? value < 0 : value > 0;
  return good ? "text-th-ok" : "text-th-loss";
}
function kpiColsClass(count) {
  return cn("grid grid-cols-2 sm:grid-cols-3", count >= 6 ? "lg:grid-cols-6" : "lg:grid-cols-4");
}
var KPI_TONE = {
  ok: "text-th-ok",
  warn: "text-th-warn",
  loss: "text-th-loss",
  none: "text-th-hi"
};
export {
  KPI_TONE,
  TILE_SPAN,
  dashGridClass,
  deltaTone,
  kpiColsClass,
  tileClass
};

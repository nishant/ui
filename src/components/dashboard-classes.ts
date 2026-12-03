// Class recipes for dashboard.tsx (Tile, DashGrid, KpiStrip, Delta). No directive and no
// React runtime import, so server code can import this file.
import { cn } from '../cn';

/** How wide a Tile is in a DashGrid: one column on phones, then a share of 6 columns from
 *  768px and of 12 from 1280px. */
export type TileSpan = 's' | 'm' | 'l' | 'xl' | 'full';

/** The column span classes for each TileSpan. */
export const TILE_SPAN: Record<TileSpan, string> = {
  s: 'md:col-span-3 xl:col-span-3',
  m: 'md:col-span-3 xl:col-span-4',
  l: 'md:col-span-6 xl:col-span-6',
  xl: 'md:col-span-6 xl:col-span-8',
  full: 'md:col-span-6 xl:col-span-12',
};

/** The Tile root's classes: a hairline surface box with no shadow, spanning `span` columns. */
export function tileClass(span: TileSpan = 'm', className?: string): string {
  return cn('flex min-w-0 flex-col overflow-hidden rounded-lg border border-th-line bg-th-surface', TILE_SPAN[span], className);
}

/** The DashGrid classes: one column, then 6 from 768px and 12 from 1280px, packed densely. */
export function dashGridClass(className?: string): string {
  return cn('grid grid-flow-row-dense grid-cols-1 gap-(--nish-dash-gap) md:grid-cols-6 xl:grid-cols-12', className);
}

/** @internal The text color of a Delta: ok when the change is good, loss when it is bad,
 *  hi3 for no change (or a value that is not a number). `invert` makes a fall the good
 *  direction (costs, latency, errors). */
export function deltaTone(value: number, invert = false): 'text-th-ok' | 'text-th-loss' | 'text-th-hi3' {
  if (!Number.isFinite(value) || value === 0) return 'text-th-hi3';
  const good = invert ? value < 0 : value > 0;
  return good ? 'text-th-ok' : 'text-th-loss';
}

/** @internal KpiStrip grid columns: 2, then 3 from 640px, then 4 (or 6 with six or more
 *  items) from 1024px. */
export function kpiColsClass(count: number): string {
  return cn('grid grid-cols-2 sm:grid-cols-3', count >= 6 ? 'lg:grid-cols-6' : 'lg:grid-cols-4');
}

/** @internal KpiStrip value colors by tone. */
export const KPI_TONE: Record<'ok' | 'warn' | 'loss' | 'none', string> = {
  ok: 'text-th-ok',
  warn: 'text-th-warn',
  loss: 'text-th-loss',
  none: 'text-th-hi',
};

'use client';
import type { ComponentPropsWithoutRef, ReactNode, Ref } from 'react';
import { cn } from '../cn';
import { safeUrl } from '../url';
import { KPI_TONE, dashGridClass, deltaTone, kpiColsClass, tileClass } from './dashboard-classes';
import type { TileSpan } from './dashboard-classes';
import { Sparkline } from './display';
import { ArrowDownRightIcon, ArrowUpRightIcon, ChevronRightIcon, MinusIcon } from './icons';
import { useStrings } from './provider';
import { DASH_STRINGS } from './strings';

export type { TileSpan } from './dashboard-classes';

// =====================================================================================
// Tile, DashGrid
// =====================================================================================

export interface TileProps extends Omit<ComponentPropsWithoutRef<'section'>, 'title'> {
  /** The `section` element. */
  ref?: Ref<HTMLElement>;
  /** The heading in the header row; truncates on one line. */
  title?: ReactNode;
  /** A small icon before the title (16px, decorative). */
  icon?: ReactNode;
  /** A quiet detail at the end of the header: a count, a time. */
  meta?: ReactNode;
  /** A control in the header, after the meta (a menu, a filter). */
  action?: ReactNode;
  /** Shows an "Open" link in the header to the full page. Passed through `safeUrl`: a
   *  `javascript:` URL renders no link. */
  openHref?: string;
  /** Shows an "Open" button in the header when there is no `openHref`. */
  onOpen?: () => void;
  /** The text of the open link or button. Default "Open". */
  openLabel?: string;
  /** How many grid columns the tile takes inside a DashGrid. Default 'm'. */
  span?: TileSpan;
  /** No side or bottom padding in the body: for lists and tables that run edge to edge. */
  flush?: boolean;
  /** The title's heading level. Default 'h2'. */
  titleAs?: 'h2' | 'h3';
}

/** The one container of a dense dashboard: a hairline surface box with an optional header
 *  (icon, title, meta, action and an "Open" link). The header renders only with a title or
 *  an action. Padding follows `--nish-dash-pad`. */
export function Tile({
  title,
  icon,
  meta,
  action,
  openHref,
  onOpen,
  openLabel,
  span = 'm',
  flush = false,
  titleAs = 'h2',
  className,
  children,
  ref,
  ...rest
}: TileProps) {
  const strings = useStrings(DASH_STRINGS);
  const Heading = titleAs;
  const href = openHref === undefined ? null : safeUrl(openHref);
  const openClass =
    '-me-1 inline-flex min-h-8 shrink-0 items-center rounded px-1 text-xs text-th-hi3 hover:text-th-accent pointer-coarse:min-h-11';
  const openBody = (
    <>
      {openLabel ?? strings.tileOpen}
      <ChevronRightIcon size={14} className="rtl:rotate-180" />
    </>
  );
  const open = href ? (
    <a href={href} className={openClass}>
      {openBody}
    </a>
  ) : onOpen ? (
    <button type="button" onClick={onOpen} className={openClass}>
      {openBody}
    </button>
  ) : null;
  const hasHeader = (title !== undefined && title !== null && title !== false && title !== '') || !!action;
  return (
    <section ref={ref} className={tileClass(span, className)} {...rest}>
      {hasHeader ? (
        <header className="flex min-h-10 items-center gap-2 px-3 pt-2">
          {icon ? (
            <span className="shrink-0 text-th-hi3 [&>svg]:size-4" aria-hidden="true">
              {icon}
            </span>
          ) : null}
          <Heading className="min-w-0 flex-1 truncate text-sm font-semibold text-th-hi">{title}</Heading>
          {meta !== undefined && meta !== null ? <span className="shrink-0 text-xs tabular-nums text-th-hi3">{meta}</span> : null}
          {action}
          {open}
        </header>
      ) : null}
      <div className={cn('min-w-0 flex-1', flush ? 'pt-1' : 'px-(--nish-dash-pad) pb-(--nish-dash-pad) pt-2')}>{children}</div>
    </section>
  );
}

export interface DashGridProps extends ComponentPropsWithoutRef<'div'> {
  /** The grid element. */
  ref?: Ref<HTMLDivElement>;
}

/** A responsive dashboard grid: one column on phones, 6 from 768px, 12 from 1280px. Tiles
 *  pick a `span` and rows pack densely. The gap follows `--nish-dash-gap`. */
export function DashGrid({ className, ref, ...rest }: DashGridProps) {
  return <div ref={ref} className={dashGridClass(className)} {...rest} />;
}

// =====================================================================================
// Delta
// =====================================================================================

export interface DeltaProps extends Omit<ComponentPropsWithoutRef<'span'>, 'children'> {
  /** The `span` element. */
  ref?: Ref<HTMLSpanElement>;
  /** The signed change. Positive shows +, negative shows −; zero (or NaN) reads as no change. */
  value: number;
  /** Written after the number: "%", " pts", " ms". */
  suffix?: string;
  /** A fall is good (costs, latency, errors): negative turns ok and positive turns loss. */
  invert?: boolean;
}

/** A signed change with an arrow, colored by whether it is good, and the direction in words
 *  for screen readers. */
export function Delta({ value, suffix = '', invert = false, className, ref, ...rest }: DeltaProps) {
  const strings = useStrings(DASH_STRINGS);
  const finite = Number.isFinite(value);
  const dir = !finite || value === 0 ? 0 : value > 0 ? 1 : -1;
  const Icon = dir === 0 ? MinusIcon : dir > 0 ? ArrowUpRightIcon : ArrowDownRightIcon;
  const word = dir === 0 ? strings.deltaFlat : dir > 0 ? strings.deltaUp : strings.deltaDown;
  return (
    <span
      ref={ref}
      className={cn('inline-flex items-center gap-0.5 text-xs font-medium tabular-nums', deltaTone(value, invert), className)}
      {...rest}
    >
      <Icon size={12} className="shrink-0" />
      <span className="sr-only">{`${word} `}</span>
      {finite ? <span>{`${dir > 0 ? '+' : dir < 0 ? '−' : ''}${Math.abs(value)}${suffix}`}</span> : null}
    </span>
  );
}

// =====================================================================================
// KpiStrip
// =====================================================================================

export interface KpiItem {
  /** What the number is: "Orders", "Uptime". Also the cell's key, so keep it unique. */
  label: string;
  /** The number, already formatted. */
  value: ReactNode;
  /** A small icon before the label (decorative). */
  icon?: ReactNode;
  /** A change shown under the value (see Delta). */
  delta?: { value: number; suffix?: string; invert?: boolean };
  /** A quiet detail beside the delta: a period, a unit. */
  sub?: ReactNode;
  /** A trend drawn beside the value from 640px; hidden on phones. */
  spark?: number[];
  /** Colors the value: ok, warn or loss. */
  tone?: 'ok' | 'warn' | 'loss';
  /** Makes the cell a link. Passed through `safeUrl`: an unsafe URL makes a plain cell. */
  href?: string;
  /** Makes the cell a button (when there is no safe `href`). */
  onClick?: () => void;
}

export interface KpiStripProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
  /** The metrics, in reading order. An empty list renders nothing. */
  items: KpiItem[];
  /** Names the group for screen readers ("Today's numbers"). */
  label?: string;
}

/** A strip of compact metrics in one hairline frame: 2 columns on phones, 3 from 640px and
 *  4 (6 with six or more items) from 1024px. A short last row leaves no colored holes. */
export function KpiStrip({ items, label, className, ref, ...rest }: KpiStripProps) {
  const strings = useStrings(DASH_STRINGS);
  if (items.length === 0) return null;
  return (
    <div
      ref={ref}
      role="group"
      aria-label={label}
      className={cn('min-w-0 overflow-hidden rounded-lg border border-th-line bg-th-surface', className)}
      {...rest}
    >
      <div className={cn('-mb-px -me-px', kpiColsClass(items.length))}>
        {items.map((k, i) => {
          const body = (
            <>
              <span className="flex min-w-0 items-center gap-1.5 text-xs text-th-hi3">
                {k.icon ? (
                  <span className="shrink-0 [&>svg]:size-3.5" aria-hidden="true">
                    {k.icon}
                  </span>
                ) : null}
                <span className="truncate">{k.label}</span>
              </span>
              <span className="mt-1 flex items-end justify-between gap-2">
                <span className="block min-w-0">
                  <span className={cn('block truncate text-xl font-semibold leading-tight tabular-nums', KPI_TONE[k.tone ?? 'none'])}>
                    {k.value}
                  </span>
                  {k.delta || k.sub ? (
                    <span className="flex min-w-0 items-center gap-1.5 text-xs text-th-hi3">
                      {k.delta ? <Delta {...k.delta} /> : null}
                      {k.sub ? <span className="truncate">{k.sub}</span> : null}
                    </span>
                  ) : null}
                </span>
                {k.spark ? (
                  <Sparkline
                    values={k.spark}
                    label={strings.kpiTrend(k.label)}
                    width={64}
                    height={24}
                    fill
                    className="hidden shrink-0 sm:block"
                  />
                ) : null}
              </span>
            </>
          );
          const cell = 'block min-w-0 border-b border-e border-th-line bg-th-surface px-3 py-2.5 text-start';
          const interactive =
            'transition-colors hover:bg-th-elevated focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-th-accent';
          const href = k.href === undefined ? null : safeUrl(k.href);
          const key = `${i}:${k.label}`;
          if (href) {
            return (
              <a key={key} href={href} className={cn(cell, interactive)}>
                {body}
              </a>
            );
          }
          if (k.onClick) {
            return (
              <button key={key} type="button" onClick={k.onClick} className={cn(cell, 'w-full', interactive)}>
                {body}
              </button>
            );
          }
          return (
            <div key={key} className={cell}>
              {body}
            </div>
          );
        })}
      </div>
    </div>
  );
}

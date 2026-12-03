'use client';
import { useEffect, useRef, useState, type ComponentPropsWithoutRef, type DragEvent, type ReactNode, type Ref } from 'react';
import { cn } from '../cn';
import { DashGrid, Tile } from './dashboard';
import type { TileSpan } from './dashboard-classes';
import {
  DASH_EDIT_BODY_CLASS,
  DASH_EDIT_HINT_CLASS,
  dashEditCellClass,
  dropInLayout,
  hideInLayout,
  moveInLayout,
  resolveLayout,
  sameLayout,
  showInLayout,
} from './dash-edit-classes';
import type { DashLayout } from './dash-edit-classes';
import { ListRow } from './data';
import { Drawer } from './drawer';
import { EmptyState } from './feedback';
import { ArrowDownIcon, ArrowUpIcon, EyeOffIcon, LayoutGridIcon, PlusIcon } from './icons';
import { Button, IconButton } from './primitives';
import { useStrings } from './provider';
import { DASH_STRINGS } from './strings';

export type { DashLayout } from './dash-edit-classes';

// =====================================================================================
// DashEditGrid
// =====================================================================================

export interface DashWidget {
  /** A stable id; the saved layout refers to widgets by it. */
  id: string;
  /** The tile title; also names the edit buttons ("Move Orders earlier"). */
  title: string;
  /** A small icon before the title, and in the add drawer. */
  icon?: ReactNode;
  /** How many grid columns the tile takes. Default 'm'. */
  span?: TileSpan;
  /** A quiet detail in the tile header (hidden while editing). */
  meta?: ReactNode;
  /** The tile's Open link (hidden while editing). */
  openHref?: string;
  /** The tile's Open button when there is no `openHref` (hidden while editing). */
  onOpen?: () => void;
  /** Draws the tile body. */
  render: () => ReactNode;
}

export interface DashCatalogItem {
  /** A stable id. */
  id: string;
  /** The widget's name. */
  title: string;
  /** A small icon in its row. */
  icon?: ReactNode;
  /** Why it cannot be added yet ("Needs a connected account"). */
  note: string;
}

export interface DashEditGridProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
  /** Every widget the dashboard can show, in their default order. */
  widgets: DashWidget[];
  /** The saved order and hidden ids. Unknown ids are ignored and new widgets show at the end. */
  layout: DashLayout;
  /** Called with the next layout (normalized: only known ids) after a move, drop, hide or show. */
  onLayoutChange(next: DashLayout): void;
  /** Edit mode: tiles show move and hide buttons, can be dragged, and their bodies are inert. */
  editing: boolean;
  /** Whether the add drawer is open. */
  addOpen: boolean;
  /** Called when the add drawer asks to open or close. */
  onAddOpenChange(open: boolean): void;
  /** Widgets that cannot be added yet, listed in the add drawer with a disabled Add button. */
  catalog?: DashCatalogItem[];
}

/** A dashboard the user can rearrange: a DashGrid of Tiles in the saved order. In edit mode
 *  each tile can be dragged (pointer devices) or moved with arrow buttons, and hidden; the
 *  add drawer brings hidden widgets back. Moves are announced to screen readers. */
export function DashEditGrid({
  widgets,
  layout,
  onLayoutChange,
  editing,
  addOpen,
  onAddOpenChange,
  catalog = [],
  className,
  ref,
  ...rest
}: DashEditGridProps) {
  const strings = useStrings(DASH_STRINGS);
  const ids = widgets.map((w) => w.id);
  const byId = new Map(widgets.map((w) => [w.id, w]));
  const { visible, hidden } = resolveLayout(ids, layout);
  const [dragId, setDragId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  // Edit buttons by `${id}\u0000${kind}`, so focus can follow a tile after it moves or hides.
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const pendingFocus = useRef<{ id: string; kind: 'up' | 'down' | 'hide' } | null>(null);

  const setButton = (key: string) => (el: HTMLButtonElement | null) => {
    if (el) buttons.current.set(key, el);
    else buttons.current.delete(key);
  };

  const order = visible.join('\u0000');
  useEffect(() => {
    const want = pendingFocus.current;
    if (!want) return;
    pendingFocus.current = null;
    const get = (kind: string) => buttons.current.get(`${want.id}\u0000${kind}`);
    const el = get(want.kind);
    const target = el && !el.disabled ? el : (get(want.kind === 'up' ? 'down' : 'up') ?? get('hide'));
    if (target && !target.disabled) target.focus();
  }, [order]);

  const apply = (next: DashLayout, moved?: string) => {
    if (sameLayout(next, { order: visible, hidden })) {
      pendingFocus.current = null;
      return;
    }
    onLayoutChange(next);
    const w = moved ? byId.get(moved) : undefined;
    setAnnouncement(w ? strings.dashMoved(w.title, next.order.indexOf(w.id) + 1, next.order.length) : '');
  };

  const move = (id: string, dir: -1 | 1) => {
    pendingFocus.current = { id, kind: dir < 0 ? 'up' : 'down' };
    apply(moveInLayout(ids, layout, id, dir), id);
  };

  const hide = (id: string) => {
    const at = visible.indexOf(id);
    const rest = visible.filter((x) => x !== id);
    const next = rest[Math.min(at, rest.length - 1)];
    pendingFocus.current = next ? { id: next, kind: 'hide' } : null;
    apply(hideInLayout(ids, layout, id));
  };

  const onDragStart = (id: string) => (e: DragEvent<HTMLDivElement>) => {
    if (!editing) return;
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', id);
    }
    setDragId(id);
  };
  const onDragOver = (e: DragEvent<HTMLDivElement>) => {
    if (!editing) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
  };
  const onDrop = (target: string) => (e: DragEvent<HTMLDivElement>) => {
    if (!editing) return;
    e.preventDefault();
    const source = e.dataTransfer?.getData('text/plain') || dragId;
    setDragId(null);
    if (!source || source === target || !byId.has(source)) return;
    apply(dropInLayout(ids, layout, source, target), source);
  };

  const hiddenWidgets = hidden.map((id) => byId.get(id)!);
  const iconSize = 16;

  return (
    <div ref={ref} className={cn('flex min-w-0 flex-col gap-(--nish-dash-gap)', className)} {...rest}>
      {editing ? <p className={DASH_EDIT_HINT_CLASS}>{strings.dashEditHint}</p> : null}
      <DashGrid>
        {visible.map((id, i) => {
          const w = byId.get(id)!;
          const span = w.span ?? 'm';
          return (
            <div
              key={id}
              data-widget={id}
              className={dashEditCellClass(span, editing, dragId === id)}
              draggable={editing || undefined}
              onDragStart={onDragStart(id)}
              onDragEnd={() => setDragId(null)}
              onDragOver={onDragOver}
              onDrop={onDrop(id)}
            >
              <Tile
                className="flex-1"
                span={span}
                title={w.title}
                icon={w.icon}
                meta={editing ? undefined : w.meta}
                openHref={editing ? undefined : w.openHref}
                onOpen={editing ? undefined : w.onOpen}
                action={
                  editing ? (
                    <span className="flex shrink-0 gap-0.5">
                      <IconButton
                        ref={setButton(`${id}\u0000up`)}
                        size="sm"
                        label={strings.dashMoveEarlier(w.title)}
                        disabled={i === 0}
                        onClick={() => move(id, -1)}
                      >
                        <ArrowUpIcon size={iconSize} />
                      </IconButton>
                      <IconButton
                        ref={setButton(`${id}\u0000down`)}
                        size="sm"
                        label={strings.dashMoveLater(w.title)}
                        disabled={i === visible.length - 1}
                        onClick={() => move(id, 1)}
                      >
                        <ArrowDownIcon size={iconSize} />
                      </IconButton>
                      <IconButton ref={setButton(`${id}\u0000hide`)} size="sm" label={strings.dashHide(w.title)} onClick={() => hide(id)}>
                        <EyeOffIcon size={iconSize} />
                      </IconButton>
                    </span>
                  ) : undefined
                }
              >
                {/* The same wrapper in both modes, so toggling edit never remounts the widget body. */}
                <div inert={editing || undefined} className={editing ? DASH_EDIT_BODY_CLASS : 'contents'}>
                  {w.render()}
                </div>
              </Tile>
            </div>
          );
        })}
      </DashGrid>
      <div className="sr-only" aria-live="polite">
        {announcement}
      </div>
      <Drawer open={addOpen} onOpenChange={onAddOpenChange} title={strings.dashAddTitle} subtitle={strings.dashAddSubtitle} size="sm">
        {hiddenWidgets.length === 0 && catalog.length === 0 ? (
          <EmptyState compact title={strings.dashAllShown} />
        ) : (
          <ul className="-mx-3">
            {hiddenWidgets.map((w) => (
              <ListRow
                key={`hidden:${w.id}`}
                icon={w.icon}
                iconTile
                divider
                title={w.title}
                subtitle={strings.dashHidden}
                trailing={
                  <Button size="sm" onClick={() => apply(showInLayout(ids, layout, w.id))}>
                    {strings.dashShow}
                  </Button>
                }
              />
            ))}
            {catalog.map((c) => (
              <ListRow
                key={`catalog:${c.id}`}
                icon={c.icon}
                iconTile
                divider
                title={c.title}
                subtitle={c.note}
                trailing={
                  <Button size="sm" variant="ghost" disabled>
                    {strings.dashShow}
                  </Button>
                }
              />
            ))}
          </ul>
        )}
      </Drawer>
    </div>
  );
}

// =====================================================================================
// DashEditControls
// =====================================================================================

export interface DashEditControlsProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
  /** Edit mode: shows Add widget and Done instead of Edit layout. */
  editing: boolean;
  /** Called with true from Edit layout and false from Done. */
  onEditingChange(editing: boolean): void;
  /** Called from Add widget: open the add drawer here. */
  onAdd(): void;
}

/** The buttons that drive a DashEditGrid: Edit layout, then Add widget and Done while editing. */
export function DashEditControls({ editing, onEditingChange, onAdd, className, ref, ...rest }: DashEditControlsProps) {
  const strings = useStrings(DASH_STRINGS);
  return (
    <div ref={ref} className={cn('flex flex-wrap items-center gap-2', className)} {...rest}>
      {editing ? (
        <>
          <Button variant="secondary" icon={<PlusIcon />} onClick={onAdd}>
            {strings.dashAddWidget}
          </Button>
          <Button variant="primary" onClick={() => onEditingChange(false)}>
            {strings.dashDone}
          </Button>
        </>
      ) : (
        <Button variant="secondary" icon={<LayoutGridIcon />} onClick={() => onEditingChange(true)}>
          {strings.dashEditLayout}
        </Button>
      )}
    </div>
  );
}

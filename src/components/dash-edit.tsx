'use client';
import {
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { cn } from '../cn';
import { DashGrid, Tile } from './dashboard';
import type { TileSpan } from './dashboard-classes';
import {
  DASH_EDIT_ACTIONS_CLASS,
  DASH_EDIT_BODY_CLASS,
  DASH_EDIT_GRIP_CLASS,
  DASH_EDIT_HINT_CLASS,
  DASH_EDIT_SIZE_CLASS,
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
  spanOf,
} from './dash-edit-classes';
import type { DashLayout } from './dash-edit-classes';
import { ListRow } from './data';
import { Drawer } from './drawer';
import { EmptyState } from './feedback';
import { ArrowDownIcon, ArrowUpIcon, EyeOffIcon, GripVerticalIcon, LayoutGridIcon, Maximize2Icon, PlusIcon, SettingsIcon } from './icons';
import { Button, IconButton } from './primitives';
import { useStrings } from './provider';
import { DASH_STRINGS } from './strings';

export type { DashLayout, DashSpanSource } from './dash-edit-classes';
export { spanOf, sizeInLayout } from './dash-edit-classes';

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
  /** How many grid columns the tile takes. Default 'm'. The user's pick in `layout.sizes` wins
   *  when it is one of `sizes`. */
  span?: TileSpan;
  /** The spans the user may pick from, in the order the size button cycles through them. With
   *  two or more, edit mode shows a size button (768px and up; the grid is one column below). */
  sizes?: TileSpan[];
  /** Opens this widget's settings (your own dialog or drawer). Edit mode then shows a Settings
   *  button on the tile. */
  onSettings?: () => void;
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
  /** The saved order, hidden ids and chosen sizes. Unknown ids are ignored and new widgets show
   *  at the end. */
  layout: DashLayout;
  /** Called with the next layout (normalized: only known ids) after a move, drop, hide, show or
   *  size change. */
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
 *  each tile can be dragged (the whole tile with a mouse, its grip handle on touch), moved with
 *  arrow buttons, resized (widgets with `sizes`), opened in its settings (`onSettings`) and
 *  hidden; the add drawer brings hidden widgets back. Moves and size changes are announced to
 *  screen readers. */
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
  const [dropId, setDropId] = useState<string | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  // The touch or pen drag in progress: the widget it started on and the pointer that holds it.
  const touchDrag = useRef<{ id: string; pointer: number } | null>(null);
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

  const apply = (next: DashLayout, moved?: string, message?: string) => {
    if (sameLayout(next, normalizeLayout(ids, layout))) {
      pendingFocus.current = null;
      return;
    }
    onLayoutChange(next);
    const w = moved ? byId.get(moved) : undefined;
    setAnnouncement(message ?? (w ? strings.dashMoved(w.title, next.order.indexOf(w.id) + 1, next.order.length) : ''));
  };

  const resize = (w: DashWidget) => {
    const sizes = w.sizes ?? [];
    const span = nextSpan(sizes, spanOf(w, layout));
    apply(sizeInLayout(ids, layout, w.id, span), w.id, strings.dashSizeChanged(w.title, strings.dashSizeName(span)));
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

  // Touch and pen drag from the grip handle (HTML5 drag-and-drop does not start from touch).
  const cellAt = (x: number, y: number): string | null => {
    const el = typeof document.elementFromPoint === 'function' ? document.elementFromPoint(x, y) : null;
    const cell = el?.closest<HTMLElement>('[data-widget]');
    if (!cell || !gridRef.current || cell.parentElement !== gridRef.current) return null;
    const id = cell.getAttribute('data-widget');
    return id && byId.has(id) ? id : null;
  };
  const endTouchDrag = () => {
    touchDrag.current = null;
    setDragId(null);
    setDropId(null);
  };
  const onGripDown = (id: string) => (e: ReactPointerEvent<HTMLSpanElement>) => {
    if (!editing || e.pointerType === 'mouse') return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Capture can fail for a pointer that already ended; the drag still works without it.
    }
    touchDrag.current = { id, pointer: e.pointerId };
    setDragId(id);
    setDropId(null);
  };
  const onGripMove = (e: ReactPointerEvent<HTMLSpanElement>) => {
    const drag = touchDrag.current;
    if (!drag || drag.pointer !== e.pointerId) return;
    const target = cellAt(e.clientX, e.clientY);
    setDropId(target && target !== drag.id ? target : null);
  };
  const onGripUp = (e: ReactPointerEvent<HTMLSpanElement>) => {
    const drag = touchDrag.current;
    if (!drag || drag.pointer !== e.pointerId) return;
    const target = cellAt(e.clientX, e.clientY);
    endTouchDrag();
    if (!target || target === drag.id) return;
    apply(dropInLayout(ids, layout, drag.id, target), drag.id);
  };
  const onGripCancel = (e: ReactPointerEvent<HTMLSpanElement>) => {
    if (touchDrag.current?.pointer === e.pointerId) endTouchDrag();
  };

  const hiddenWidgets = hidden.map((id) => byId.get(id)!);
  const iconSize = 16;

  return (
    <div ref={ref} className={cn('flex min-w-0 flex-col gap-(--nish-dash-gap)', className)} {...rest}>
      {editing ? <p className={DASH_EDIT_HINT_CLASS}>{strings.dashEditHint}</p> : null}
      <DashGrid ref={gridRef}>
        {visible.map((id, i) => {
          const w = byId.get(id)!;
          const span = spanOf(w, layout);
          const canResize = (w.sizes?.length ?? 0) >= 2;
          const isDrop = editing && dropId === id;
          return (
            <div
              key={id}
              data-widget={id}
              data-drop-target={isDrop || undefined}
              className={dashEditCellClass(span, editing, dragId === id, isDrop)}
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
                    <span className={DASH_EDIT_ACTIONS_CLASS}>
                      <span
                        aria-hidden="true"
                        data-grip=""
                        className={DASH_EDIT_GRIP_CLASS}
                        onPointerDown={onGripDown(id)}
                        onPointerMove={onGripMove}
                        onPointerUp={onGripUp}
                        onPointerCancel={onGripCancel}
                      >
                        <GripVerticalIcon size={iconSize} />
                      </span>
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
                      {canResize ? (
                        <IconButton
                          ref={setButton(`${id}\u0000size`)}
                          size="sm"
                          className={DASH_EDIT_SIZE_CLASS}
                          label={strings.dashSize(w.title, strings.dashSizeName(span))}
                          onClick={() => resize(w)}
                        >
                          <Maximize2Icon size={iconSize} />
                        </IconButton>
                      ) : null}
                      {w.onSettings ? (
                        <IconButton size="sm" label={strings.dashSettings(w.title)} onClick={() => w.onSettings?.()}>
                          <SettingsIcon size={iconSize} />
                        </IconButton>
                      ) : null}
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

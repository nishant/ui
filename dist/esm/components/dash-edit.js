"use client";

// src/components/dash-edit.tsx
import {
  useEffect,
  useRef,
  useState
} from "react";
import { cn } from "../cn.js";
import { DashGrid, Tile } from "./dashboard.js";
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
  spanOf
} from "./dash-edit-classes.js";
import { ListRow } from "./data.js";
import { Drawer } from "./drawer.js";
import { EmptyState } from "./feedback.js";
import { ArrowDownIcon, ArrowUpIcon, EyeOffIcon, GripVerticalIcon, LayoutGridIcon, Maximize2Icon, PlusIcon, SettingsIcon } from "./icons.js";
import { Button, IconButton } from "./primitives.js";
import { useStrings } from "./provider.js";
import { DASH_STRINGS } from "./strings.js";
import { spanOf as spanOf2, sizeInLayout as sizeInLayout2 } from "./dash-edit-classes.js";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
function DashEditGrid({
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
}) {
  const strings = useStrings(DASH_STRINGS);
  const ids = widgets.map((w) => w.id);
  const byId = new Map(widgets.map((w) => [w.id, w]));
  const { visible, hidden } = resolveLayout(ids, layout);
  const [dragId, setDragId] = useState(null);
  const [dropId, setDropId] = useState(null);
  const gridRef = useRef(null);
  const touchDrag = useRef(null);
  const [announcement, setAnnouncement] = useState("");
  const buttons = useRef(/* @__PURE__ */ new Map());
  const pendingFocus = useRef(null);
  const setButton = (key) => (el) => {
    if (el) buttons.current.set(key, el);
    else buttons.current.delete(key);
  };
  const order = visible.join("\0");
  useEffect(() => {
    const want = pendingFocus.current;
    if (!want) return;
    pendingFocus.current = null;
    const get = (kind) => buttons.current.get(`${want.id}\0${kind}`);
    const el = get(want.kind);
    const target = el && !el.disabled ? el : get(want.kind === "up" ? "down" : "up") ?? get("hide");
    if (target && !target.disabled) target.focus();
  }, [order]);
  const apply = (next, moved, message) => {
    if (sameLayout(next, normalizeLayout(ids, layout))) {
      pendingFocus.current = null;
      return;
    }
    onLayoutChange(next);
    const w = moved ? byId.get(moved) : void 0;
    setAnnouncement(message ?? (w ? strings.dashMoved(w.title, next.order.indexOf(w.id) + 1, next.order.length) : ""));
  };
  const resize = (w) => {
    const sizes = w.sizes ?? [];
    const span = nextSpan(sizes, spanOf(w, layout));
    apply(sizeInLayout(ids, layout, w.id, span), w.id, strings.dashSizeChanged(w.title, strings.dashSizeName(span)));
  };
  const move = (id, dir) => {
    pendingFocus.current = { id, kind: dir < 0 ? "up" : "down" };
    apply(moveInLayout(ids, layout, id, dir), id);
  };
  const hide = (id) => {
    const at = visible.indexOf(id);
    const rest2 = visible.filter((x) => x !== id);
    const next = rest2[Math.min(at, rest2.length - 1)];
    pendingFocus.current = next ? { id: next, kind: "hide" } : null;
    apply(hideInLayout(ids, layout, id));
  };
  const onDragStart = (id) => (e) => {
    if (!editing) return;
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", id);
    }
    setDragId(id);
  };
  const onDragOver = (e) => {
    if (!editing) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
  };
  const onDrop = (target) => (e) => {
    if (!editing) return;
    e.preventDefault();
    const source = e.dataTransfer?.getData("text/plain") || dragId;
    setDragId(null);
    if (!source || source === target || !byId.has(source)) return;
    apply(dropInLayout(ids, layout, source, target), source);
  };
  const cellAt = (x, y) => {
    const el = typeof document.elementFromPoint === "function" ? document.elementFromPoint(x, y) : null;
    const cell = el?.closest("[data-widget]");
    if (!cell || !gridRef.current || cell.parentElement !== gridRef.current) return null;
    const id = cell.getAttribute("data-widget");
    return id && byId.has(id) ? id : null;
  };
  const endTouchDrag = () => {
    touchDrag.current = null;
    setDragId(null);
    setDropId(null);
  };
  const onGripDown = (id) => (e) => {
    if (!editing || e.pointerType === "mouse") return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
    }
    touchDrag.current = { id, pointer: e.pointerId };
    setDragId(id);
    setDropId(null);
  };
  const onGripMove = (e) => {
    const drag = touchDrag.current;
    if (!drag || drag.pointer !== e.pointerId) return;
    const target = cellAt(e.clientX, e.clientY);
    setDropId(target && target !== drag.id ? target : null);
  };
  const onGripUp = (e) => {
    const drag = touchDrag.current;
    if (!drag || drag.pointer !== e.pointerId) return;
    const target = cellAt(e.clientX, e.clientY);
    endTouchDrag();
    if (!target || target === drag.id) return;
    apply(dropInLayout(ids, layout, drag.id, target), drag.id);
  };
  const onGripCancel = (e) => {
    if (touchDrag.current?.pointer === e.pointerId) endTouchDrag();
  };
  const hiddenWidgets = hidden.map((id) => byId.get(id));
  const iconSize = 16;
  return /* @__PURE__ */ jsxs("div", { ref, className: cn("flex min-w-0 flex-col gap-(--nish-dash-gap)", className), ...rest, children: [
    editing ? /* @__PURE__ */ jsx("p", { className: DASH_EDIT_HINT_CLASS, children: strings.dashEditHint }) : null,
    /* @__PURE__ */ jsx(DashGrid, { ref: gridRef, children: visible.map((id, i) => {
      const w = byId.get(id);
      const span = spanOf(w, layout);
      const canResize = (w.sizes?.length ?? 0) >= 2;
      const isDrop = editing && dropId === id;
      return /* @__PURE__ */ jsx(
        "div",
        {
          "data-widget": id,
          "data-drop-target": isDrop || void 0,
          className: dashEditCellClass(span, editing, dragId === id, isDrop),
          draggable: editing || void 0,
          onDragStart: onDragStart(id),
          onDragEnd: () => setDragId(null),
          onDragOver,
          onDrop: onDrop(id),
          children: /* @__PURE__ */ jsx(
            Tile,
            {
              className: "flex-1",
              span,
              title: w.title,
              icon: w.icon,
              meta: editing ? void 0 : w.meta,
              openHref: editing ? void 0 : w.openHref,
              onOpen: editing ? void 0 : w.onOpen,
              action: editing ? /* @__PURE__ */ jsxs("span", { className: DASH_EDIT_ACTIONS_CLASS, children: [
                /* @__PURE__ */ jsx(
                  "span",
                  {
                    "aria-hidden": "true",
                    "data-grip": "",
                    className: DASH_EDIT_GRIP_CLASS,
                    onPointerDown: onGripDown(id),
                    onPointerMove: onGripMove,
                    onPointerUp: onGripUp,
                    onPointerCancel: onGripCancel,
                    children: /* @__PURE__ */ jsx(GripVerticalIcon, { size: iconSize })
                  }
                ),
                /* @__PURE__ */ jsx(
                  IconButton,
                  {
                    ref: setButton(`${id}\0up`),
                    size: "sm",
                    label: strings.dashMoveEarlier(w.title),
                    disabled: i === 0,
                    onClick: () => move(id, -1),
                    children: /* @__PURE__ */ jsx(ArrowUpIcon, { size: iconSize })
                  }
                ),
                /* @__PURE__ */ jsx(
                  IconButton,
                  {
                    ref: setButton(`${id}\0down`),
                    size: "sm",
                    label: strings.dashMoveLater(w.title),
                    disabled: i === visible.length - 1,
                    onClick: () => move(id, 1),
                    children: /* @__PURE__ */ jsx(ArrowDownIcon, { size: iconSize })
                  }
                ),
                canResize ? /* @__PURE__ */ jsx(
                  IconButton,
                  {
                    ref: setButton(`${id}\0size`),
                    size: "sm",
                    className: DASH_EDIT_SIZE_CLASS,
                    label: strings.dashSize(w.title, strings.dashSizeName(span)),
                    onClick: () => resize(w),
                    children: /* @__PURE__ */ jsx(Maximize2Icon, { size: iconSize })
                  }
                ) : null,
                w.onSettings ? /* @__PURE__ */ jsx(IconButton, { size: "sm", label: strings.dashSettings(w.title), onClick: () => w.onSettings?.(), children: /* @__PURE__ */ jsx(SettingsIcon, { size: iconSize }) }) : null,
                /* @__PURE__ */ jsx(IconButton, { ref: setButton(`${id}\0hide`), size: "sm", label: strings.dashHide(w.title), onClick: () => hide(id), children: /* @__PURE__ */ jsx(EyeOffIcon, { size: iconSize }) })
              ] }) : void 0,
              children: /* @__PURE__ */ jsx("div", { inert: editing || void 0, className: editing ? DASH_EDIT_BODY_CLASS : "contents", children: w.render() })
            }
          )
        },
        id
      );
    }) }),
    /* @__PURE__ */ jsx("div", { className: "sr-only", "aria-live": "polite", children: announcement }),
    /* @__PURE__ */ jsx(Drawer, { open: addOpen, onOpenChange: onAddOpenChange, title: strings.dashAddTitle, subtitle: strings.dashAddSubtitle, size: "sm", children: hiddenWidgets.length === 0 && catalog.length === 0 ? /* @__PURE__ */ jsx(EmptyState, { compact: true, title: strings.dashAllShown }) : /* @__PURE__ */ jsxs("ul", { className: "-mx-3", children: [
      hiddenWidgets.map((w) => /* @__PURE__ */ jsx(
        ListRow,
        {
          icon: w.icon,
          iconTile: true,
          divider: true,
          title: w.title,
          subtitle: strings.dashHidden,
          trailing: /* @__PURE__ */ jsx(Button, { size: "sm", onClick: () => apply(showInLayout(ids, layout, w.id)), children: strings.dashShow })
        },
        `hidden:${w.id}`
      )),
      catalog.map((c) => /* @__PURE__ */ jsx(
        ListRow,
        {
          icon: c.icon,
          iconTile: true,
          divider: true,
          title: c.title,
          subtitle: c.note,
          trailing: /* @__PURE__ */ jsx(Button, { size: "sm", variant: "ghost", disabled: true, children: strings.dashShow })
        },
        `catalog:${c.id}`
      ))
    ] }) })
  ] });
}
function DashEditControls({ editing, onEditingChange, onAdd, className, ref, ...rest }) {
  const strings = useStrings(DASH_STRINGS);
  return /* @__PURE__ */ jsx("div", { ref, className: cn("flex flex-wrap items-center gap-2", className), ...rest, children: editing ? /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx(Button, { variant: "secondary", icon: /* @__PURE__ */ jsx(PlusIcon, {}), onClick: onAdd, children: strings.dashAddWidget }),
    /* @__PURE__ */ jsx(Button, { variant: "primary", onClick: () => onEditingChange(false), children: strings.dashDone })
  ] }) : /* @__PURE__ */ jsx(Button, { variant: "secondary", icon: /* @__PURE__ */ jsx(LayoutGridIcon, {}), onClick: () => onEditingChange(true), children: strings.dashEditLayout }) });
}
export {
  DashEditControls,
  DashEditGrid,
  sizeInLayout2 as sizeInLayout,
  spanOf2 as spanOf
};

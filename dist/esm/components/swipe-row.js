"use client";

// src/components/swipe-row.tsx
import {
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { cn } from "../cn.js";
import { isRtl } from "./client.js";
import { mergeRefs } from "./data-classes.js";
import { jsx, jsxs } from "react/jsx-runtime";
var SLOP = 10;
var MIN_THRESHOLD = 96;
var SPRING_MS = 240;
var TONE = {
  positive: { idle: "bg-th-ok-soft text-th-ok", armed: "bg-th-ok-fill text-th-on-ok" },
  neutral: { idle: "bg-th-info-soft text-th-info", armed: "bg-th-info-fill text-th-on-info" },
  warning: { idle: "bg-th-warn-soft text-th-warn", armed: "bg-th-warn-fill text-th-on-warn" }
};
var SPRING = "duration-[240ms] ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none";
function SwipeRow({
  children,
  start,
  end,
  disabled = false,
  threshold = 0.35,
  onSwipeStart,
  className,
  ref,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onClickCapture,
  ...rest
}) {
  const rootRef = useRef(null);
  const contentRef = useRef(null);
  const drag = useRef(null);
  const pointers = useRef(/* @__PURE__ */ new Set());
  const swiped = useRef(false);
  const timer = useRef(void 0);
  const swipedTimer = useRef(void 0);
  const [view, setView] = useState({ side: null, armed: false });
  const viewRef = useRef(view);
  const mergedRef = useMemo(() => mergeRefs(rootRef, ref), [ref]);
  const enabled = !disabled && !!(start || end);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      clearTimeout(swipedTimer.current);
    },
    []
  );
  const show = (side, armed) => {
    if (viewRef.current.side === side && viewRef.current.armed === armed) return;
    viewRef.current = { side, armed };
    setView(viewRef.current);
  };
  const place = (dx) => {
    const root = rootRef.current;
    const content = contentRef.current;
    if (!root || !content) return;
    content.style.transform = dx === 0 ? "" : `translateX(${dx}px)`;
    root.style.setProperty("--nish-swipe-x", `${Math.abs(dx)}px`);
  };
  const limitFor = (width) => Math.max(width * threshold, MIN_THRESHOLD);
  const offsetFor = (d, clientX, width) => {
    let logical = (clientX - d.startX) * (d.rtl ? -1 : 1);
    if (logical > 0 && !start || logical < 0 && !end) logical = 0;
    logical = Math.max(-width, Math.min(width, logical));
    return { logical, physical: d.rtl ? -logical : logical };
  };
  const springBack = () => {
    const root = rootRef.current;
    clearTimeout(timer.current);
    if (!root) return;
    root.setAttribute("data-springing", "");
    root.setAttribute("data-state", "idle");
    show(viewRef.current.side, false);
    place(0);
    timer.current = setTimeout(() => {
      root.removeAttribute("data-springing");
      root.style.removeProperty("--nish-swipe-x");
      show(null, false);
    }, SPRING_MS + 20);
  };
  const handleDown = (e) => {
    onPointerDown?.(e);
    swiped.current = false;
    if (!enabled || e.pointerType === "mouse") return;
    pointers.current.add(e.pointerId);
    if (drag.current) {
      const wasActive = drag.current.phase === "active";
      drag.current.phase = "cancelled";
      if (wasActive) springBack();
      return;
    }
    if (pointers.current.size > 1) return;
    clearTimeout(timer.current);
    rootRef.current?.removeAttribute("data-springing");
    drag.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      rtl: isRtl(e.currentTarget),
      phase: "pending"
    };
  };
  const handleMove = (e) => {
    onPointerMove?.(e);
    const d = drag.current;
    const root = rootRef.current;
    if (!d || !root || d.pointerId !== e.pointerId || d.phase === "cancelled") return;
    if (d.phase === "pending") {
      const ax = Math.abs(e.clientX - d.startX);
      const ay = Math.abs(e.clientY - d.startY);
      if (Math.max(ax, ay) < SLOP) return;
      if (ay >= ax) {
        d.phase = "cancelled";
        return;
      }
      d.phase = "active";
      root.setAttribute("data-state", "swiping");
      try {
        root.setPointerCapture(e.pointerId);
      } catch {
      }
      onSwipeStart?.();
    }
    const width = root.offsetWidth || 1;
    const { logical, physical } = offsetFor(d, e.clientX, width);
    place(physical);
    show(logical > 0 ? "start" : logical < 0 ? "end" : null, Math.abs(logical) >= limitFor(width));
  };
  const finish = (e, release) => {
    pointers.current.delete(e.pointerId);
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) {
      if (pointers.current.size === 0 && d?.phase === "cancelled") drag.current = null;
      return;
    }
    if (d.phase === "cancelled" && pointers.current.size > 0) return;
    drag.current = null;
    if (d.phase !== "active") return;
    swiped.current = true;
    clearTimeout(swipedTimer.current);
    swipedTimer.current = setTimeout(() => {
      swiped.current = false;
    }, 0);
    const root = rootRef.current;
    const width = root?.offsetWidth || 1;
    const { logical } = offsetFor(d, e.clientX, width);
    const action2 = logical > 0 ? start : end;
    springBack();
    if (release && action2 && Math.abs(logical) >= limitFor(width)) action2.onAction();
  };
  const handleUp = (e) => {
    onPointerUp?.(e);
    finish(e, true);
  };
  const handleCancel = (e) => {
    onPointerCancel?.(e);
    finish(e, false);
  };
  const handleClickCapture = (e) => {
    if (swiped.current) {
      swiped.current = false;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    onClickCapture?.(e);
  };
  if (!enabled) {
    return /* @__PURE__ */ jsx(
      "div",
      {
        ref: mergedRef,
        "data-state": "idle",
        "data-disabled": disabled ? "" : void 0,
        className: cn("relative", className),
        onPointerDown,
        onPointerMove,
        onPointerUp,
        onPointerCancel,
        onClickCapture,
        ...rest,
        children
      }
    );
  }
  const action = view.side === "start" ? start : view.side === "end" ? end : void 0;
  return /* @__PURE__ */ jsxs(
    "div",
    {
      ref: mergedRef,
      "data-state": "idle",
      className: cn("group/swipe relative touch-pan-y overflow-hidden", className),
      onPointerDown: handleDown,
      onPointerMove: handleMove,
      onPointerUp: handleUp,
      onPointerCancel: handleCancel,
      onClickCapture: handleClickCapture,
      ...rest,
      children: [
        action ? /* @__PURE__ */ jsxs(
          "div",
          {
            "aria-hidden": "true",
            "data-swipe-action": view.side,
            "data-armed": view.armed ? "" : void 0,
            className: cn(
              "absolute inset-y-0 flex w-[var(--nish-swipe-x,0px)] items-center gap-2 overflow-hidden whitespace-nowrap px-4 text-sm font-medium",
              "transition-colors group-data-[springing]/swipe:transition-[width,background-color] motion-reduce:transition-none",
              SPRING,
              view.side === "start" ? "start-0 justify-start" : "end-0 justify-end",
              view.armed ? TONE[action.tone].armed : TONE[action.tone].idle,
              view.armed && "forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
            ),
            children: [
              view.side === "end" && view.armed ? /* @__PURE__ */ jsx("span", { "data-swipe-label": "", children: action.label }) : null,
              /* @__PURE__ */ jsx("span", { className: "flex shrink-0 items-center", children: action.icon }),
              view.side === "start" && view.armed ? /* @__PURE__ */ jsx("span", { "data-swipe-label": "", children: action.label }) : null
            ]
          }
        ) : null,
        /* @__PURE__ */ jsx(
          "div",
          {
            ref: contentRef,
            "data-swipe-content": "",
            className: cn("relative group-data-[state=swiping]/swipe:will-change-transform group-data-[springing]/swipe:transition-transform", SPRING),
            children
          }
        )
      ]
    }
  );
}
export {
  SwipeRow
};

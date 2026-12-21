"use client";

// src/components/task-row.tsx
import { useEffect, useState } from "react";
import { cn } from "../cn.js";
import { LoaderIcon } from "./icons.js";
import { Badge } from "./primitives.js";
import { Progress } from "./progress.js";
import { useStrings } from "./provider.js";
import { CHAT_STRINGS } from "./strings.js";
import { formatElapsed, taskStateTone } from "./task-row-classes.js";
import { formatElapsed as formatElapsed2, taskStateTone as taskStateTone2 } from "./task-row-classes.js";
import { jsx, jsxs } from "react/jsx-runtime";
function TaskRow({ icon, title, detail, state, startedAt, endedAt, now, progress, href, onClick, className, ref, ...rest }) {
  const strings = useStrings(CHAT_STRINGS);
  const [clock, setClock] = useState(void 0);
  const running = state === "running";
  const ticking = running && now === void 0 && typeof startedAt === "number" && endedAt == null;
  useEffect(() => {
    if (!ticking) return;
    const tick = () => setClock(Date.now());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1e3);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [ticking]);
  const end = endedAt ?? now ?? (ticking ? clock : void 0);
  const elapsed = typeof startedAt === "number" && typeof end === "number" ? formatElapsed(end - startedAt) : null;
  const stateLabel = state === "running" ? strings.chatTaskRunning : state === "queued" ? strings.chatTaskQueued : state === "waiting" ? strings.chatTaskWaiting : state === "done" ? strings.chatTaskDone : strings.chatTaskFailed;
  const hasProgress = typeof progress === "number" && Number.isFinite(progress);
  const titleText = typeof title === "string" ? title : "";
  const row = /* @__PURE__ */ jsxs("span", { className: "flex min-w-0 items-center gap-3", children: [
    icon != null ? /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: "grid size-8 shrink-0 place-items-center rounded-md bg-th-elevated text-th-hi3 [&>svg]:size-4", children: icon }) : null,
    /* @__PURE__ */ jsxs("span", { className: "min-w-0 flex-1", children: [
      /* @__PURE__ */ jsx("span", { className: "block truncate text-sm font-medium text-th-hi", children: title }),
      detail != null ? /* @__PURE__ */ jsx("span", { className: "block truncate text-xs text-th-hi3", children: detail }) : null
    ] }),
    /* @__PURE__ */ jsxs("span", { className: "flex shrink-0 items-center gap-2", children: [
      running && !hasProgress ? /* @__PURE__ */ jsx(LoaderIcon, { size: 14, "aria-hidden": "true", "data-task-spinner": "", className: "animate-spin text-th-accent motion-reduce:animate-none" }) : null,
      elapsed ? /* @__PURE__ */ jsx("span", { className: "text-xs tabular-nums text-th-hi3", children: elapsed }) : null,
      /* @__PURE__ */ jsx(Badge, { tone: taskStateTone(state), size: "xs", children: stateLabel })
    ] })
  ] });
  const rowClass = "flex min-h-11 w-full min-w-0 flex-col justify-center px-3 py-2 text-start";
  const interactive = "rounded-lg transition-colors hover:bg-th-elevated focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-th-accent";
  return /* @__PURE__ */ jsxs("div", { ref, "data-state": state, className: cn("min-w-0", className), ...rest, children: [
    href ? /* @__PURE__ */ jsx("a", { href, className: cn(rowClass, interactive), children: row }) : onClick ? /* @__PURE__ */ jsx("button", { type: "button", onClick, className: cn(rowClass, interactive), children: row }) : /* @__PURE__ */ jsx("div", { className: rowClass, children: row }),
    hasProgress ? /* @__PURE__ */ jsx(
      Progress,
      {
        value: Math.min(1, Math.max(0, progress)) * 100,
        size: "xs",
        tone: state === "failed" ? "loss" : "accent",
        "aria-label": strings.chatTaskProgress(titleText || stateLabel),
        className: cn("-mt-1 px-3 pb-2", icon != null && "ps-14")
      }
    ) : null
  ] });
}
export {
  TaskRow,
  formatElapsed2 as formatElapsed,
  taskStateTone2 as taskStateTone
};

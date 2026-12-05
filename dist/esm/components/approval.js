"use client";

// src/components/approval.tsx
import { useEffect, useRef, useState } from "react";
import { cn } from "../cn.js";
import { approvalCountdown, approvalSide, approvalState } from "./approval-classes.js";
import { Callout } from "./display.js";
import { Drawer } from "./drawer.js";
import { useBreakpoint } from "./hooks.js";
import { KeyIcon } from "./icons.js";
import { useLatest } from "./latest.js";
import { Button } from "./primitives.js";
import { useStrings } from "./provider.js";
import { APPROVAL_STRINGS } from "./strings.js";
import { approvalCountdown as approvalCountdown2, approvalSide as approvalSide2, approvalState as approvalState2 } from "./approval-classes.js";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
var defaultNow = () => Date.now();
var DENY_BUSY = "pointer-events-none border border-th-line bg-th-elevated text-th-ghost shadow-none forced-colors:border-[GrayText] forced-colors:text-[GrayText]";
function ApprovalSheet({
  open,
  onOpenChange,
  title,
  summary,
  details,
  facts,
  badges,
  expiresAt,
  now = defaultNow,
  onExpire,
  status = "ready",
  notice,
  error,
  onApprove,
  onDeny,
  approveLabel,
  denyLabel,
  approveDisabled = false,
  side = "auto",
  className,
  ref,
  ...rest
}) {
  const strings = useStrings(APPROVAL_STRINGS);
  const breakpoint = useBreakpoint();
  const resolved = approvalSide(side, breakpoint);
  const bottom = resolved === "bottom";
  const [, setTick] = useState(0);
  const nowRef = useLatest(now);
  const onExpireRef = useLatest(onExpire);
  const fired = useRef(void 0);
  useEffect(() => {
    if (!open) {
      fired.current = void 0;
      return;
    }
    if (expiresAt === void 0 || status === "done" || status === "expired") return;
    let id = 0;
    const expire = () => {
      window.clearInterval(id);
      if (fired.current === expiresAt) return;
      fired.current = expiresAt;
      onExpireRef.current?.();
    };
    if (nowRef.current() >= expiresAt) {
      expire();
      return;
    }
    id = window.setInterval(() => {
      setTick((t) => t + 1);
      if (nowRef.current() >= expiresAt) expire();
    }, 1e3);
    return () => window.clearInterval(id);
  }, [open, expiresAt, status, nowRef, onExpireRef]);
  if (!open) return null;
  const left = expiresAt === void 0 ? void 0 : expiresAt - now();
  const state = approvalState(status, left !== void 0 && left <= 0);
  const busy = state === "busy";
  const expired = state === "expired";
  const hasButtons = !!onApprove || !!onDeny;
  const showButtons = hasButtons && state !== "done";
  const showCountdown = left !== void 0 && (state === "ready" || state === "busy");
  const showSubtitle = !!badges || showCountdown;
  const buttonClass = bottom ? "w-full" : void 0;
  const buttons = showButtons ? /* @__PURE__ */ jsx("div", { className: cn("gap-2", bottom ? "grid w-full auto-cols-fr grid-flow-col" : "flex flex-wrap items-center justify-end"), children: expired ? /* @__PURE__ */ jsx(Button, { className: buttonClass, onClick: () => onOpenChange(false), children: strings.approvalClose }) : /* @__PURE__ */ jsxs(Fragment, { children: [
    onDeny ? (
      // Soft-disabled while busy, like Approve's `loading`: the hub sets busy right after a Deny
      // click, and a native `disabled` would drop the focused button's focus to <body>, outside
      // the modal sheet and its Tab trap. aria-disabled keeps focus; no handler, no clicks.
      /* @__PURE__ */ jsx(
        Button,
        {
          className: cn(buttonClass, busy && DENY_BUSY),
          "aria-disabled": busy || void 0,
          "data-disabled": busy ? "" : void 0,
          onClick: busy ? void 0 : onDeny,
          children: denyLabel ?? strings.approvalDeny
        }
      )
    ) : null,
    onApprove ? /* @__PURE__ */ jsx(Button, { variant: "primary", className: buttonClass, loading: busy, disabled: approveDisabled, onClick: onApprove, children: approveLabel ?? strings.approvalApprove }) : null
  ] }) }) : null;
  const errorLine = error ? /* @__PURE__ */ jsx("p", { role: "alert", className: "break-words text-sm text-th-loss", children: error }) : null;
  const footer = buttons || errorLine ? /* @__PURE__ */ jsxs("div", { className: "flex w-full min-w-0 flex-col gap-2", children: [
    errorLine,
    buttons
  ] }) : void 0;
  return /* @__PURE__ */ jsx(
    Drawer,
    {
      ...rest,
      ref,
      open: true,
      title: title ?? strings.approvalTitle,
      subtitle: showSubtitle ? /* @__PURE__ */ jsxs("span", { className: "flex flex-wrap items-center gap-x-2 gap-y-1", children: [
        badges,
        showCountdown ? /* @__PURE__ */ jsx("span", { "aria-live": "off", className: "tabular-nums", children: strings.approvalExpiresIn(approvalCountdown(left ?? 0)) }) : null
      ] }) : void 0,
      side: resolved,
      size: bottom ? "lg" : "md",
      canClose: () => !busy,
      onOpenChange,
      footer,
      className,
      children: /* @__PURE__ */ jsxs("div", { "data-state": state, className: "flex min-w-0 flex-col gap-4", children: [
        /* @__PURE__ */ jsx("div", { className: "break-words text-sm text-th-hi", children: summary }),
        details && details.length > 0 ? /* @__PURE__ */ jsx("ul", { className: "flex list-disc flex-col gap-1 ps-5 text-sm text-th-hi2 marker:text-th-hi3", children: details.map((line, i) => /* @__PURE__ */ jsx("li", { className: "break-words", children: line }, i)) }) : null,
        facts && facts.length > 0 ? /* @__PURE__ */ jsx("dl", { className: "grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm", children: facts.map((f, i) => /* @__PURE__ */ jsxs("div", { className: "contents", children: [
          /* @__PURE__ */ jsx("dt", { className: "text-th-hi3", children: f.label }),
          /* @__PURE__ */ jsx("dd", { className: "min-w-0 break-words text-th-hi", children: f.value })
        ] }, i)) }) : null,
        expired ? /* @__PURE__ */ jsx(Callout, { tone: "warn", live: true, children: strings.approvalExpired }) : null,
        notice
      ] })
    }
  );
}
function PasskeyPrompt({
  title,
  description,
  actionLabel,
  onAction,
  state = "idle",
  message,
  secondary,
  variant = "card",
  className,
  ref,
  ...rest
}) {
  const strings = useStrings(APPROVAL_STRINGS);
  const line = message ?? (state === "waiting" ? strings.passkeyWaiting : state === "failed" ? strings.passkeyFailed : state === "unsupported" ? strings.passkeyUnsupported : state === "locked" ? strings.passkeyLocked : null);
  const problem = state === "failed" || state === "locked" || state === "unsupported";
  const card = variant === "card";
  return /* @__PURE__ */ jsxs(
    "div",
    {
      ...rest,
      ref,
      "data-state": state,
      className: cn("flex min-w-0 items-start gap-3", card && "rounded-xl border border-th-line bg-th-surface p-4", className),
      children: [
        /* @__PURE__ */ jsx(
          "span",
          {
            className: cn(
              "flex shrink-0 items-center justify-center rounded-full bg-th-accent-soft text-th-accent forced-colors:border forced-colors:border-[ButtonText]",
              card ? "size-9" : "size-8"
            ),
            children: /* @__PURE__ */ jsx(KeyIcon, { size: card ? 18 : 16 })
          }
        ),
        /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1", children: [
          /* @__PURE__ */ jsx("p", { className: "break-words text-sm font-semibold text-th-hi", children: title ?? strings.passkeyTitle }),
          description ? /* @__PURE__ */ jsx("p", { className: "mt-0.5 break-words text-sm text-th-hi2", children: description }) : null,
          /* @__PURE__ */ jsx("p", { "aria-live": "polite", className: cn("break-words text-sm", line ? "mt-1" : null, problem ? "text-th-warn" : "text-th-hi3"), children: line }),
          onAction ? /* @__PURE__ */ jsx(
            Button,
            {
              variant: "primary",
              className: "mt-3",
              loading: state === "waiting",
              disabled: state === "unsupported" || state === "locked",
              onClick: onAction,
              children: actionLabel ?? strings.passkeyAction
            }
          ) : null,
          secondary ? /* @__PURE__ */ jsx("div", { className: "mt-2", children: secondary }) : null
        ] })
      ]
    }
  );
}
export {
  ApprovalSheet,
  PasskeyPrompt,
  approvalCountdown2 as approvalCountdown,
  approvalSide2 as approvalSide,
  approvalState2 as approvalState
};

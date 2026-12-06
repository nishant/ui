"use client";

// src/components/chat.tsx
import {
  Fragment,
  useEffect,
  useRef,
  useId,
  useState
} from "react";
import { cn } from "../cn.js";
import {
  approvalCardClass,
  approvalMinutesLeft,
  canSendChat,
  chatSecondsText,
  questionAnswers,
  STREAM_CARET,
  STREAM_CARET_AFTER,
  toolCallTotals
} from "./chat-classes.js";
import { setRef } from "./forms-classes.js";
import { Disclosure } from "./display.js";
import { Textarea } from "./forms.js";
import { ArrowUpIcon, CheckIcon, ClockIcon, FileIcon, ImageIcon, LinkIcon, LoaderIcon, SparkIcon, StopIcon, XIcon } from "./icons.js";
import { Button, IconButton, Input } from "./primitives.js";
import { useStrings } from "./provider.js";
import { CHAT_STRINGS } from "./strings.js";
import {
  approvalCardClass as approvalCardClass2,
  approvalMinutesLeft as approvalMinutesLeft2,
  canSendChat as canSendChat2,
  chatSecondsText as chatSecondsText2,
  toolCallTotals as toolCallTotals2
} from "./chat-classes.js";
import { Fragment as Fragment2, jsx, jsxs } from "react/jsx-runtime";
function UserTurn({ children, when, actions, className, ref, ...rest }) {
  return /* @__PURE__ */ jsxs("div", { ref, className: cn("group/turn flex min-w-0 flex-col items-end gap-1", className), ...rest, children: [
    /* @__PURE__ */ jsx("div", { className: "max-w-[min(36rem,88%)] min-w-0 whitespace-pre-wrap rounded-2xl rounded-ee-md bg-th-elevated px-3.5 py-2 text-sm leading-relaxed text-th-hi [overflow-wrap:anywhere] forced-colors:border forced-colors:border-[CanvasText]", children }),
    when != null && when !== false ? /* @__PURE__ */ jsx("span", { className: "text-xs text-th-hi3", children: when }) : null,
    actions
  ] });
}
function AssistantMark({ size = 24, className, style, ref, ...rest }) {
  return /* @__PURE__ */ jsx(
    "span",
    {
      ref,
      "aria-hidden": "true",
      className: cn("grid shrink-0 place-items-center rounded-md bg-th-accent-soft text-th-accent forced-colors:border forced-colors:border-[CanvasText]", className),
      style: { width: size, height: size, ...style },
      ...rest,
      children: /* @__PURE__ */ jsx(SparkIcon, { size: Math.round(size * 0.62) })
    }
  );
}
function AssistantTurn({ children, name, meta, mark, streaming = false, actions, className, ref, ...rest }) {
  const strings = useStrings(CHAT_STRINGS);
  return /* @__PURE__ */ jsxs("div", { ref, "data-state": streaming ? "streaming" : "done", className: cn("group/turn flex min-w-0 gap-3", className), ...rest, children: [
    mark === void 0 ? /* @__PURE__ */ jsx(AssistantMark, {}) : mark,
    /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1", children: [
      /* @__PURE__ */ jsxs("div", { className: "mb-1 flex min-h-6 flex-wrap items-center gap-x-2 text-xs text-th-hi3", children: [
        /* @__PURE__ */ jsx("span", { className: "font-semibold text-th-hi2", children: name ?? strings.chatAssistant }),
        meta
      ] }),
      /* @__PURE__ */ jsxs("div", { "aria-busy": streaming || void 0, className: cn("min-w-0 space-y-2.5 text-sm leading-relaxed text-th-hi", streaming && STREAM_CARET_AFTER), children: [
        children,
        streaming ? /* @__PURE__ */ jsx("span", { "aria-hidden": "true", "data-chat-caret": "", className: STREAM_CARET }) : null
      ] }),
      actions
    ] })
  ] });
}
function TurnActions({ actions, label, className, ref, ...rest }) {
  const strings = useStrings(CHAT_STRINGS);
  if (actions.length === 0) return null;
  return /* @__PURE__ */ jsx(
    "div",
    {
      ref,
      role: "toolbar",
      "aria-label": label ?? strings.chatTurnActions,
      "data-turn-actions": "",
      className: cn(
        "flex items-center gap-0.5 transition-opacity pointer-fine:opacity-0 pointer-fine:group-hover/turn:opacity-100 pointer-fine:focus-within:opacity-100",
        className
      ),
      ...rest,
      children: actions.map((a) => /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          "data-action": a.id,
          "aria-label": a.label,
          title: a.label,
          disabled: a.disabled,
          onClick: a.onClick,
          className: "grid size-8 place-items-center rounded-md text-th-hi3 transition-colors hover:bg-th-elevated hover:text-th-hi focus-visible:outline-2 focus-visible:outline-th-accent disabled:pointer-events-none disabled:text-th-ghost pointer-coarse:size-11 forced-colors:text-[ButtonText]",
          children: a.icon
        },
        a.id
      ))
    }
  );
}
function ChatThinking({ children, seconds, streaming = false, defaultOpen = false, className, ref, ...rest }) {
  const strings = useStrings(CHAT_STRINGS);
  const summary = streaming ? strings.chatThinkingLive : seconds !== void 0 ? strings.chatThoughtFor(Math.max(0, Math.round(seconds))) : strings.chatThinking;
  return /* @__PURE__ */ jsx(
    Disclosure,
    {
      ref,
      size: "sm",
      defaultOpen,
      summary: /* @__PURE__ */ jsx("span", { "aria-live": streaming ? "polite" : void 0, children: summary }),
      className,
      ...rest,
      children: /* @__PURE__ */ jsx("div", { className: "whitespace-pre-wrap border-s-2 border-th-line ps-3 text-xs italic leading-relaxed text-th-hi3 [overflow-wrap:anywhere]", children })
    }
  );
}
function ToolStateGlyph({ state, strings }) {
  const label = state === "running" ? strings.chatToolRunning : state === "ok" ? strings.chatToolOk : state === "error" ? strings.chatToolError : strings.chatToolWaiting;
  const icon = state === "running" ? /* @__PURE__ */ jsx(LoaderIcon, { size: 14, className: "animate-spin text-th-accent motion-reduce:animate-none" }) : state === "ok" ? /* @__PURE__ */ jsx(CheckIcon, { size: 14, className: "text-th-ok" }) : state === "error" ? /* @__PURE__ */ jsx(XIcon, { size: 14, className: "text-th-loss" }) : /* @__PURE__ */ jsx(ClockIcon, { size: 14, className: "text-th-warn" });
  return /* @__PURE__ */ jsxs("span", { className: "grid size-4 shrink-0 place-items-center", "data-state": state, children: [
    icon,
    /* @__PURE__ */ jsx("span", { className: "sr-only", children: label })
  ] });
}
function ToolCallGroup({ calls, defaultOpen = false, className, ref, ...rest }) {
  const strings = useStrings(CHAT_STRINGS);
  if (!calls.length) return null;
  const { running, totalMs } = toolCallTotals(calls);
  const label = running ? strings.chatUsingTools(calls.length) : strings.chatUsedTools(calls.length);
  return /* @__PURE__ */ jsx(
    "div",
    {
      ref,
      "data-state": running ? "running" : "done",
      className: cn("min-w-0 rounded-lg border border-th-line px-3", className),
      ...rest,
      children: /* @__PURE__ */ jsx(
        Disclosure,
        {
          size: "sm",
          defaultOpen,
          summary: /* @__PURE__ */ jsxs("span", { className: "flex min-w-0 items-center gap-2", children: [
            /* @__PURE__ */ jsx("span", { className: "min-w-0 truncate", children: label }),
            totalMs > 0 ? /* @__PURE__ */ jsx("span", { className: "ms-auto shrink-0 tabular-nums", children: strings.chatSeconds(chatSecondsText(totalMs)) }) : null
          ] }),
          className: "[&>div]:-ms-3 [&>div]:-me-3 [&>div]:pb-0 [&>div]:ps-0 [&>div]:pt-0",
          children: /* @__PURE__ */ jsx("ul", { className: "border-t border-th-line", children: calls.map((c) => /* @__PURE__ */ jsxs("li", { "data-state": c.state, className: "flex min-h-9 min-w-0 items-center gap-2 border-b border-th-line px-3 text-xs last:border-b-0", children: [
            c.icon != null ? /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: "shrink-0 text-th-hi3 [&>svg]:size-3.5", children: c.icon }) : null,
            /* @__PURE__ */ jsx("code", { className: "min-w-0 shrink truncate font-mono text-th-hi", children: c.name }),
            c.detail ? /* @__PURE__ */ jsx("span", { className: "hidden min-w-0 flex-1 truncate text-th-hi3 sm:inline", children: c.detail }) : null,
            /* @__PURE__ */ jsxs("span", { className: "ms-auto flex shrink-0 items-center gap-2", children: [
              typeof c.ms === "number" ? /* @__PURE__ */ jsx("span", { className: "tabular-nums text-th-hi3", children: strings.chatMilliseconds(Math.round(c.ms)) }) : null,
              /* @__PURE__ */ jsx(ToolStateGlyph, { state: c.state, strings })
            ] })
          ] }, c.id)) })
        }
      )
    }
  );
}
var CLOCK_MS = 15e3;
var OTHER = "\0other";
function ChatApprovalCard({
  title,
  badge,
  tool,
  lines,
  expiresAt,
  now,
  state = "pending",
  onReview,
  onDeny,
  reviewLabel,
  denyLabel,
  className,
  ref,
  ...rest
}) {
  const strings = useStrings(CHAT_STRINGS);
  const pending = state === "pending";
  const [clock, setClock] = useState(void 0);
  const ticking = pending && expiresAt !== void 0 && now === void 0;
  useEffect(() => {
    if (!ticking) return;
    const tick = () => setClock(Date.now());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, CLOCK_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [ticking]);
  const at = now ?? clock;
  const minutes = pending && expiresAt !== void 0 && at !== void 0 ? approvalMinutesLeft(expiresAt, at) : void 0;
  const heading = pending ? title ?? strings.chatApprovalWaiting : state === "approved" ? strings.chatApprovalApproved : state === "denied" ? strings.chatApprovalDenied : strings.chatApprovalExpired;
  const hasButtons = pending && (!!onReview || !!onDeny);
  return /* @__PURE__ */ jsxs(
    "div",
    {
      ref,
      role: "group",
      "data-state": state,
      className: cn("min-w-0 overflow-hidden rounded-lg border", approvalCardClass(state), className),
      ...rest,
      children: [
        /* @__PURE__ */ jsxs("div", { className: cn("flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 border-b border-th-line px-3 py-2", pending && "bg-th-warn-soft"), children: [
          /* @__PURE__ */ jsx("span", { className: cn("text-sm font-semibold", pending ? "text-th-hi" : "text-th-hi2"), children: heading }),
          badge,
          tool != null ? /* @__PURE__ */ jsx("code", { className: "min-w-0 basis-full truncate font-mono text-xs text-th-hi2 sm:ms-auto sm:basis-auto", children: tool }) : null
        ] }),
        lines && lines.length ? /* @__PURE__ */ jsx("dl", { className: "grid grid-cols-[minmax(0,6.5rem)_minmax(0,1fr)] gap-x-3 gap-y-1 px-3 py-2.5 text-xs", children: lines.map(([k, v], i) => /* @__PURE__ */ jsxs(Fragment, { children: [
          /* @__PURE__ */ jsx("dt", { className: "min-w-0 text-th-hi3 [overflow-wrap:anywhere]", children: k }),
          /* @__PURE__ */ jsx("dd", { className: cn("min-w-0 [overflow-wrap:anywhere]", pending ? "text-th-hi" : "text-th-hi3"), children: v })
        ] }, i)) }) : null,
        hasButtons || minutes !== void 0 ? /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2 border-t border-th-line px-3 py-2", children: [
          onReview ? /* @__PURE__ */ jsx(Button, { variant: "primary", size: "sm", onClick: onReview, children: reviewLabel ?? strings.chatReview }) : null,
          onDeny ? /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "sm", onClick: onDeny, children: denyLabel ?? strings.chatDeny }) : null,
          minutes !== void 0 ? /* @__PURE__ */ jsx("span", { className: "ms-auto text-xs tabular-nums text-th-hi3", children: strings.chatApprovalExpiresIn(minutes) }) : null
        ] }) : null
      ]
    }
  );
}
function ChatResultCard({ title, icon, actions, children, className, ref, ...rest }) {
  return /* @__PURE__ */ jsxs("div", { ref, className: cn("min-w-0 overflow-hidden rounded-lg border border-th-line bg-th-surface", className), ...rest, children: [
    /* @__PURE__ */ jsxs("div", { className: "flex min-h-10 min-w-0 items-center gap-2 border-b border-th-line px-3 py-1.5", children: [
      icon != null ? /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: "shrink-0 text-th-hi3 [&>svg]:size-4", children: icon }) : null,
      /* @__PURE__ */ jsx("span", { className: "line-clamp-2 min-w-0 flex-1 text-sm font-semibold text-th-hi [overflow-wrap:anywhere]", children: title }),
      actions != null ? /* @__PURE__ */ jsx("span", { className: "flex shrink-0 items-center gap-1", children: actions }) : null
    ] }),
    /* @__PURE__ */ jsx("div", { className: "min-w-0 px-3 py-2.5 text-sm text-th-hi2", children })
  ] });
}
var ATTACHMENT_ICONS = {
  image: ImageIcon,
  pdf: FileIcon,
  text: FileIcon,
  ref: LinkIcon
};
function ChatAttachment({ kind, title, meta, href, thumbnail, onRemove, busy = false, error, className, ref, ...rest }) {
  const strings = useStrings(CHAT_STRINGS);
  const Icon = ATTACHMENT_ICONS[kind];
  const name = href ? /* @__PURE__ */ jsx("a", { href, className: "block truncate text-th-hi hover:text-th-accent hover:underline focus-visible:outline-2 focus-visible:outline-th-accent", children: title }) : /* @__PURE__ */ jsx("span", { className: "block truncate text-th-hi", children: title });
  return /* @__PURE__ */ jsxs(
    "div",
    {
      ref,
      "data-kind": kind,
      "data-state": error != null ? "error" : busy ? "busy" : void 0,
      className: cn(
        "inline-flex max-w-64 min-w-0 items-center gap-2 rounded-lg border bg-th-surface py-1 ps-1.5 text-xs",
        onRemove ? "pe-0.5" : "pe-2.5",
        error != null ? "border-th-loss" : "border-th-line",
        className
      ),
      ...rest,
      children: [
        /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: "grid size-8 shrink-0 place-items-center overflow-hidden rounded-md bg-th-elevated text-th-hi3 [&>img]:size-full [&>img]:object-cover", children: busy ? /* @__PURE__ */ jsx(LoaderIcon, { size: 16, className: "animate-spin motion-reduce:animate-none" }) : thumbnail ?? /* @__PURE__ */ jsx(Icon, { size: 16 }) }),
        /* @__PURE__ */ jsxs("span", { className: "min-w-0 flex-1", children: [
          name,
          error != null ? /* @__PURE__ */ jsx("span", { role: "alert", className: "block truncate text-th-loss", children: error }) : meta != null ? /* @__PURE__ */ jsx("span", { className: "block truncate text-th-hi3", children: meta }) : null
        ] }),
        onRemove ? /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            "aria-label": strings.chatRemoveAttachment(title),
            title: strings.chatRemoveAttachment(title),
            onClick: onRemove,
            className: "grid size-8 shrink-0 place-items-center rounded-md text-th-hi3 transition-colors hover:bg-th-elevated hover:text-th-hi focus-visible:outline-2 focus-visible:outline-th-accent pointer-coarse:size-11 forced-colors:text-[ButtonText]",
            children: /* @__PURE__ */ jsx(XIcon, { size: 14 })
          }
        ) : null
      ]
    }
  );
}
function ChatQuestionCard({
  header,
  question,
  options,
  multiSelect = false,
  onSubmit,
  onSkip,
  disabled = false,
  answered,
  className,
  ref,
  ...rest
}) {
  const strings = useStrings(CHAT_STRINGS);
  const name = useId();
  const [picked, setPicked] = useState([]);
  const [other, setOther] = useState("");
  const answers = questionAnswers(picked, other, OTHER);
  const done = answered !== void 0;
  const toggle = (label, on) => setPicked((cur) => multiSelect ? on ? [...cur.filter((x) => x !== label), label] : cur.filter((x) => x !== label) : on ? [label] : cur);
  const rows = [...options, { label: OTHER, description: void 0 }];
  return /* @__PURE__ */ jsxs(
    "div",
    {
      ref,
      role: "group",
      "data-state": done ? "answered" : "pending",
      className: cn("min-w-0 overflow-hidden rounded-lg border", done ? "border-th-line bg-th-surface" : "border-th-accent/60 bg-th-surface", className),
      ...rest,
      children: [
        /* @__PURE__ */ jsxs("div", { className: "min-w-0 border-b border-th-line px-3 py-2", children: [
          header != null ? /* @__PURE__ */ jsx("div", { className: "text-xs font-medium text-th-hi3", children: header }) : null,
          /* @__PURE__ */ jsx("div", { className: "text-sm font-semibold text-th-hi [overflow-wrap:anywhere]", children: question })
        ] }),
        done ? /* @__PURE__ */ jsx("div", { className: "px-3 py-2.5 text-sm text-th-hi2 [overflow-wrap:anywhere]", children: answered.length ? answered.join(", ") : strings.chatQuestionSkipped }) : /* @__PURE__ */ jsxs(Fragment2, { children: [
          /* @__PURE__ */ jsxs("div", { className: "flex flex-col py-1", children: [
            rows.map((o) => {
              const isOther = o.label === OTHER;
              const checked = picked.includes(o.label);
              return /* @__PURE__ */ jsxs(
                "label",
                {
                  className: cn(
                    "flex min-h-10 cursor-pointer items-start gap-2.5 px-3 py-2 hover:bg-th-elevated pointer-coarse:min-h-11",
                    disabled && "pointer-events-none opacity-60"
                  ),
                  children: [
                    /* @__PURE__ */ jsx(
                      "input",
                      {
                        type: multiSelect ? "checkbox" : "radio",
                        name,
                        checked,
                        disabled,
                        onChange: (e) => toggle(o.label, e.target.checked),
                        className: "mt-0.5 size-4 shrink-0 accent-th-accent"
                      }
                    ),
                    /* @__PURE__ */ jsxs("span", { className: "min-w-0 flex-1", children: [
                      /* @__PURE__ */ jsx("span", { className: "block text-sm text-th-hi [overflow-wrap:anywhere]", children: isOther ? strings.chatQuestionOther : o.label }),
                      o.description ? /* @__PURE__ */ jsx("span", { className: "block text-xs text-th-hi3 [overflow-wrap:anywhere]", children: o.description }) : null
                    ] })
                  ]
                },
                o.label
              );
            }),
            picked.includes(OTHER) ? /* @__PURE__ */ jsx("div", { className: "px-3 pb-2 ps-9", children: /* @__PURE__ */ jsx(
              Input,
              {
                value: other,
                onChange: (e) => setOther(e.target.value),
                disabled,
                maxLength: 2e3,
                "aria-label": strings.chatQuestionOther,
                placeholder: strings.chatQuestionOtherPlaceholder
              }
            ) }) : null
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2 border-t border-th-line px-3 py-2", children: [
            /* @__PURE__ */ jsx(Button, { variant: "primary", size: "sm", disabled: disabled || answers.length === 0, onClick: () => onSubmit(answers), children: strings.chatQuestionSubmit }),
            onSkip ? /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "sm", disabled, onClick: onSkip, children: strings.chatQuestionSkip }) : null
          ] })
        ] })
      ]
    }
  );
}
function ChatComposer({
  value,
  defaultValue = "",
  onValueChange,
  onSend,
  onStop,
  busy = false,
  disabled = false,
  placeholder,
  suggestions,
  maxLength = 1e5,
  tools,
  attachments,
  trailing,
  label,
  textareaRef,
  className,
  ref,
  ...rest
}) {
  const strings = useStrings(CHAT_STRINGS);
  const [inner, setInner] = useState(defaultValue);
  const controlled = value !== void 0;
  const text = controlled ? value : inner;
  const box = useRef(null);
  const composing = useRef(false);
  const change = (next) => {
    if (!controlled) setInner(next);
    onValueChange?.(next);
  };
  const send = () => {
    if (!canSendChat(text, busy, disabled)) return;
    onSend(text);
    if (!controlled) setInner("");
  };
  const onKeyDown = (e) => {
    if (e.key !== "Enter" || e.shiftKey) return;
    if (composing.current || e.nativeEvent.isComposing || e.keyCode === 229) return;
    e.preventDefault();
    send();
  };
  const ready = canSendChat(text, busy, disabled);
  return /* @__PURE__ */ jsxs("div", { ref, "data-state": busy ? "busy" : "idle", "data-disabled": disabled ? "" : void 0, className: cn("flex min-w-0 flex-col gap-2", className), ...rest, children: [
    suggestions && suggestions.length ? /* @__PURE__ */ jsx("div", { role: "group", "aria-label": strings.chatSuggestions, className: "-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5", children: suggestions.map((s) => /* @__PURE__ */ jsx(
      "button",
      {
        type: "button",
        disabled,
        onClick: () => {
          change(s);
          box.current?.focus();
        },
        className: "inline-flex min-h-8 max-w-[80vw] shrink-0 items-center truncate rounded-full border border-th-line px-3 text-xs text-th-hi2 transition-colors hover:border-th-accent hover:text-th-accent disabled:pointer-events-none disabled:text-th-ghost pointer-coarse:min-h-11 forced-colors:border-[ButtonText]",
        children: s
      },
      s
    )) }) : null,
    /* @__PURE__ */ jsxs("div", { className: "min-w-0 rounded-2xl border border-th-line-control bg-th-surface shadow-sm transition-colors focus-within:border-th-accent forced-colors:focus-within:outline-2 forced-colors:focus-within:outline-[Highlight]", children: [
      attachments != null ? /* @__PURE__ */ jsx("div", { "data-composer-attachments": "", className: "flex min-w-0 flex-wrap gap-1.5 px-2 pt-2", children: attachments }) : null,
      /* @__PURE__ */ jsx(
        Textarea,
        {
          ref: (node) => {
            box.current = node;
            setRef(textareaRef, node);
          },
          value: text,
          onChange: (e) => change(e.target.value),
          onKeyDown,
          onCompositionStart: () => {
            composing.current = true;
          },
          onCompositionEnd: () => {
            composing.current = false;
          },
          rows: 2,
          autoGrow: { maxRows: 12 },
          maxLength,
          disabled,
          placeholder,
          "aria-label": label ?? strings.chatMessage,
          className: "rounded-2xl border-0 bg-transparent px-4 pt-3 hover:border-0 focus:ring-0"
        }
      ),
      /* @__PURE__ */ jsxs("div", { className: "flex min-w-0 flex-wrap items-center gap-1 px-2 pb-2", children: [
        tools != null ? /* @__PURE__ */ jsx("div", { className: "flex min-w-0 flex-wrap items-center gap-1", children: tools }) : null,
        /* @__PURE__ */ jsxs("div", { className: "ms-auto flex min-w-0 items-center gap-1", children: [
          trailing,
          busy ? /* @__PURE__ */ jsx(IconButton, { label: strings.chatStop, variant: "subtle", onClick: onStop, disabled: !onStop || disabled, className: "rounded-full", children: /* @__PURE__ */ jsx(StopIcon, { size: 16 }) }) : /* @__PURE__ */ jsx(
            IconButton,
            {
              label: strings.chatSend,
              onClick: send,
              disabled: !ready,
              className: cn("rounded-full", ready && "bg-th-accent text-th-on-accent hover:bg-th-accent/90 hover:text-th-on-accent"),
              children: /* @__PURE__ */ jsx(ArrowUpIcon, { size: 18 })
            }
          )
        ] })
      ] })
    ] })
  ] });
}
export {
  AssistantMark,
  AssistantTurn,
  ChatApprovalCard,
  ChatAttachment,
  ChatComposer,
  ChatQuestionCard,
  ChatResultCard,
  ChatThinking,
  ToolCallGroup,
  TurnActions,
  UserTurn,
  approvalCardClass2 as approvalCardClass,
  approvalMinutesLeft2 as approvalMinutesLeft,
  canSendChat2 as canSendChat,
  chatSecondsText2 as chatSecondsText,
  toolCallTotals2 as toolCallTotals
};

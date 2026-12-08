"use client";

// src/components/chat-files.tsx
import { cn } from "../cn.js";
import { fileExtLabel, fileKindOf } from "./file-kind.js";
import { BracesIcon, FileCodeIcon, FileIcon, FileTextIcon, ImageIcon, LoaderIcon, XIcon } from "./icons.js";
import { useStrings } from "./provider.js";
import { CHAT_STRINGS } from "./strings.js";
import { fileKindOf as fileKindOf2, fileLangOf, fileExtLabel as fileExtLabel2 } from "./file-kind.js";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
var KIND_ICONS = {
  markdown: FileTextIcon,
  text: FileTextIcon,
  code: FileCodeIcon,
  data: BracesIcon,
  image: ImageIcon,
  pdf: FileIcon,
  other: FileIcon
};
function FileKindIcon({ kind, size = 18 }) {
  const Icon = KIND_ICONS[kind];
  return /* @__PURE__ */ jsx(Icon, { size });
}
function ChatFileTile({
  name,
  mime,
  size,
  kind: kindProp,
  thumbnail,
  onOpen,
  href,
  busy = false,
  error,
  onRemove,
  label,
  className,
  ref,
  ...rest
}) {
  const strings = useStrings(CHAT_STRINGS);
  const kind = kindProp ?? fileKindOf(name, mime);
  const Icon = KIND_ICONS[kind];
  const typeLabel = fileExtLabel(name) || strings.chatFileKind(kind);
  const meta = size ? `${typeLabel} \xB7 ${size}` : typeLabel;
  const body = /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx(
      "span",
      {
        "aria-hidden": "true",
        className: cn(
          "grid size-9 shrink-0 place-items-center overflow-hidden rounded-md bg-th-elevated [&>img]:size-full [&>img]:object-cover",
          kind === "markdown" || kind === "code" ? "text-th-accent" : "text-th-hi3"
        ),
        children: busy ? /* @__PURE__ */ jsx(LoaderIcon, { size: 18, className: "animate-spin motion-reduce:animate-none" }) : thumbnail ?? /* @__PURE__ */ jsx(Icon, { size: 18 })
      }
    ),
    /* @__PURE__ */ jsxs("span", { className: "min-w-0 flex-1", children: [
      /* @__PURE__ */ jsx("span", { className: "block truncate text-sm text-th-hi", title: name, children: name }),
      error != null ? /* @__PURE__ */ jsx("span", { role: "alert", className: "block truncate text-xs text-th-loss", children: error }) : /* @__PURE__ */ jsx("span", { className: "block truncate text-xs text-th-hi3", children: meta })
    ] })
  ] });
  const inner = "flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-[inherit] py-1.5 ps-1.5 pe-3 text-start";
  const focus = "transition-colors hover:bg-th-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-th-accent";
  const name_ = label ?? strings.chatFileOpen(name);
  return /* @__PURE__ */ jsxs(
    "div",
    {
      ref,
      "data-kind": kind,
      "data-state": error != null ? "error" : busy ? "busy" : void 0,
      className: cn(
        "inline-flex max-w-[min(18rem,100%)] min-w-0 items-stretch rounded-lg border bg-th-surface align-top",
        error != null ? "border-th-loss" : "border-th-line",
        className
      ),
      ...rest,
      children: [
        onOpen ? /* @__PURE__ */ jsx("button", { type: "button", onClick: onOpen, "aria-label": name_, className: cn(inner, focus, "cursor-pointer"), children: body }) : href ? /* @__PURE__ */ jsx("a", { href, "aria-label": name_, className: cn(inner, focus), children: body }) : /* @__PURE__ */ jsx("div", { className: inner, children: body }),
        onRemove ? /* @__PURE__ */ jsx(
          "button",
          {
            type: "button",
            "aria-label": strings.chatRemoveAttachment(name),
            title: strings.chatRemoveAttachment(name),
            onClick: onRemove,
            className: "grid w-9 shrink-0 place-items-center rounded-e-[inherit] border-s border-th-line text-th-hi3 transition-colors hover:bg-th-elevated hover:text-th-hi focus-visible:outline-2 focus-visible:outline-th-accent pointer-coarse:w-11 forced-colors:text-[ButtonText]",
            children: /* @__PURE__ */ jsx(XIcon, { size: 14 })
          }
        ) : null
      ]
    }
  );
}
export {
  ChatFileTile,
  FileKindIcon,
  fileExtLabel2 as fileExtLabel,
  fileKindOf2 as fileKindOf,
  fileLangOf
};

"use client";

// src/components/file-viewer.tsx
import { useMemo, useState } from "react";
import { cn } from "../cn.js";
import { FileKindIcon } from "./chat-files.js";
import { CopyButton } from "./display.js";
import { Drawer } from "./drawer.js";
import { fileKindOf, fileLangOf } from "./file-kind.js";
import { useMediaQuery } from "./hooks.js";
import { DownloadIcon, LoaderIcon } from "./icons.js";
import { CodeBlock, Markdown } from "./markdown.js";
import { buttonClass, iconButtonClass } from "./primitives-classes.js";
import { useStrings } from "./provider.js";
import { Segmented } from "./segmented.js";
import { CHAT_STRINGS } from "./strings.js";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
var FILE_VIEWER_MAX = 2e5;
var PRETTY_MAX = 1e6;
var TEXT_KINDS = /* @__PURE__ */ new Set(["markdown", "code", "text", "data"]);
function FileViewer({ name, kind: kindProp, lang, text, src, downloadHref, size, loading = false, error, actions, className, ref, ...rest }) {
  const strings = useStrings(CHAT_STRINGS);
  const kind = kindProp ?? fileKindOf(name);
  const [modeFor, setModeFor] = useState({ name, mode: "rendered" });
  const mode = modeFor.name === name ? modeFor.mode : "rendered";
  const setMode = (m) => setModeFor({ name, mode: m });
  const hl = lang || fileLangOf(name) || (kind === "data" && fileKindOf(name) !== "data" ? "json" : "");
  const full = text ?? "";
  const cut = full.length > FILE_VIEWER_MAX;
  const shown = cut ? full.slice(0, FILE_VIEWER_MAX) : full;
  const body = useMemo(() => (kind === "data" || kind === "code") && /^json/i.test(hl) && !cut ? prettyJson(shown) : shown, [kind, hl, cut, shown]);
  const toolbar = kind === "markdown" && !loading && error == null && text != null;
  let content;
  if (loading) {
    content = /* @__PURE__ */ jsxs("p", { role: "status", className: "flex items-center gap-2 text-sm text-th-hi3", children: [
      /* @__PURE__ */ jsx(LoaderIcon, { size: 16, className: "animate-spin motion-reduce:animate-none" }),
      strings.fileViewerLoading
    ] });
  } else if (error != null) {
    content = /* @__PURE__ */ jsx("p", { role: "alert", className: "text-sm text-th-loss", children: error });
  } else if (TEXT_KINDS.has(kind) && text != null) {
    if (!body) content = /* @__PURE__ */ jsx("p", { className: "text-sm text-th-hi3", children: strings.fileViewerEmpty });
    else if (kind === "markdown")
      content = mode === "rendered" ? /* @__PURE__ */ jsx(Markdown, { source: body, linkTarget: "_blank" }) : /* @__PURE__ */ jsx(CodeBlock, { lang: "markdown", file: name, text: body, tall: true, header: false, className: "my-0" });
    else if (kind === "text")
      content = /* @__PURE__ */ jsx("pre", { className: "m-0 min-w-0 whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-th-hi2 [overflow-wrap:anywhere]", children: body });
    else content = /* @__PURE__ */ jsx(CodeBlock, { lang: hl, file: name, text: body, tall: true, header: false, className: "my-0" });
  } else if (kind === "image" && src) {
    content = /* @__PURE__ */ jsx("img", { src, alt: name, className: "mx-auto block h-auto max-w-full rounded-sm" });
  } else {
    content = /* @__PURE__ */ jsxs("div", { className: "flex flex-col items-center gap-3 py-8 text-center", children: [
      /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: "grid size-14 place-items-center rounded-lg bg-th-elevated text-th-hi3", children: /* @__PURE__ */ jsx(FileKindIcon, { kind, size: 28 }) }),
      /* @__PURE__ */ jsxs("div", { className: "min-w-0 max-w-full", children: [
        /* @__PURE__ */ jsx("p", { className: "truncate text-sm font-medium text-th-hi", title: name, children: name }),
        size ? /* @__PURE__ */ jsx("p", { className: "text-xs text-th-hi3", children: size }) : null
      ] }),
      /* @__PURE__ */ jsx("p", { className: "text-sm text-th-hi3", children: strings.fileViewerNoPreview }),
      downloadHref ? /* @__PURE__ */ jsxs("a", { href: downloadHref, download: name, className: buttonClass({ variant: "primary", size: "md" }), children: [
        /* @__PURE__ */ jsx(DownloadIcon, { size: 16 }),
        strings.fileViewerDownload
      ] }) : null
    ] });
  }
  return /* @__PURE__ */ jsxs("div", { ref, "data-kind": kind, className: cn("flex min-w-0 max-w-full flex-col gap-3", className), ...rest, children: [
    toolbar || actions ? /* @__PURE__ */ jsxs("div", { className: "flex min-w-0 flex-wrap items-center gap-2", children: [
      toolbar ? /* @__PURE__ */ jsx(
        Segmented,
        {
          label: strings.fileViewerMode,
          size: "sm",
          value: mode,
          onValueChange: setMode,
          options: [
            { value: "rendered", label: strings.fileViewerRendered },
            { value: "source", label: strings.fileViewerSource }
          ]
        }
      ) : null,
      actions ? /* @__PURE__ */ jsx("div", { className: "ms-auto flex items-center gap-1", children: actions }) : null
    ] }) : null,
    /* @__PURE__ */ jsx("div", { className: "min-w-0", children: content }),
    cut && !loading && error == null ? /* @__PURE__ */ jsx("p", { className: "text-xs text-th-hi3", children: strings.fileViewerTruncated(FILE_VIEWER_MAX.toLocaleString("en-US")) }) : null
  ] });
}
function prettyJson(text) {
  if (text.length > PRETTY_MAX) return text;
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}
function FileViewerSheet({ open, onOpenChange, actions, copy = true, ...viewer }) {
  const strings = useStrings(CHAT_STRINGS);
  const wide = useMediaQuery("(min-width: 768px)");
  const kind = viewer.kind ?? fileKindOf(viewer.name);
  const canCopy = copy && TEXT_KINDS.has(kind) && !!viewer.text && !viewer.loading && viewer.error == null;
  return /* @__PURE__ */ jsx(
    Drawer,
    {
      open,
      onOpenChange,
      side: wide ? "right" : "bottom",
      size: "lg",
      title: /* @__PURE__ */ jsx("span", { className: "block min-w-0 truncate", title: viewer.name, children: viewer.name }),
      "aria-label": viewer.name,
      subtitle: viewer.size,
      actions: /* @__PURE__ */ jsxs(Fragment, { children: [
        actions,
        canCopy ? /* @__PURE__ */ jsx(CopyButton, { text: viewer.text, iconOnly: true, size: "sm" }) : null,
        viewer.downloadHref ? /* @__PURE__ */ jsx(
          "a",
          {
            href: viewer.downloadHref,
            download: viewer.name,
            "aria-label": strings.fileViewerDownload,
            title: strings.fileViewerDownload,
            className: iconButtonClass({ size: "sm" }),
            children: /* @__PURE__ */ jsx(DownloadIcon, { size: 16 })
          }
        ) : null
      ] }),
      children: /* @__PURE__ */ jsx(FileViewer, { ...viewer })
    }
  );
}
export {
  FILE_VIEWER_MAX,
  FileViewer,
  FileViewerSheet
};

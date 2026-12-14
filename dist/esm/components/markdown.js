"use client";

// src/components/markdown.tsx
import { Fragment, useMemo } from "react";
import { cn } from "../cn.js";
import { CopyButton } from "./display.js";
import { fileLangOf } from "./file-kind.js";
import { HIGHLIGHT_CLASSES, highlightCode } from "./highlight.js";
import {
  markdownCodeFile,
  markdownInlineText,
  markdownLinkHost,
  markdownTextShowsHost,
  parseMarkdown
} from "./markdown-parse.js";
import { useStrings } from "./provider.js";
import { CHAT_STRINGS } from "./strings.js";
import {
  MARKDOWN_MAX,
  markdownHref,
  markdownLinkHost as markdownLinkHost2,
  markdownTextShowsHost as markdownTextShowsHost2,
  markdownInlineText as markdownInlineText2,
  markdownCodeFile as markdownCodeFile2,
  markdownPlainText,
  parseMarkdown as parseMarkdown2,
  parseInline
} from "./markdown-parse.js";
import { Fragment as Fragment2, jsx, jsxs } from "react/jsx-runtime";
var LINK_REL = "noopener noreferrer nofollow";
function Markdown({ source, linkTarget = "_blank", renderCode, resolveHref, className, ref, ...rest }) {
  const strings = useStrings(CHAT_STRINGS);
  const doc = useMemo(() => parseMarkdown(source, { resolveHref }), [source, resolveHref]);
  const ctx = { target: linkTarget, strings, renderCode };
  return /* @__PURE__ */ jsx("div", { ref, className: cn("nish-prose min-w-0", className), ...rest, children: doc.plain ? /* @__PURE__ */ jsx("pre", { className: "whitespace-pre-wrap", children: doc.text }) : renderBlocks(doc.blocks, ctx) });
}
function renderBlocks(blocks, ctx, tight = false) {
  return blocks.map((b, i) => renderBlock(b, i, ctx, tight));
}
function renderBlock(b, key, ctx, tight) {
  switch (b.type) {
    case "paragraph":
      return tight ? /* @__PURE__ */ jsx("span", { children: renderInline(b.children, ctx) }, key) : /* @__PURE__ */ jsx("p", { children: renderInline(b.children, ctx) }, key);
    case "heading": {
      const H = `h${b.level}`;
      return /* @__PURE__ */ jsx(H, { children: renderInline(b.children, ctx) }, key);
    }
    case "rule":
      return /* @__PURE__ */ jsx("hr", {}, key);
    case "quote":
      return /* @__PURE__ */ jsx("blockquote", { children: renderBlocks(b.children, ctx) }, key);
    case "code": {
      const file = markdownCodeFile(b.info);
      const custom = ctx.renderCode ? ctx.renderCode({ lang: b.lang, info: b.info, text: b.text, file }) : void 0;
      if (custom !== void 0) return /* @__PURE__ */ jsx(Fragment, { children: custom }, key);
      return /* @__PURE__ */ jsx(CodeBlock, { lang: b.lang, file, text: b.text }, key);
    }
    case "list": {
      const items = b.items.map((item, i) => /* @__PURE__ */ jsxs("li", { children: [
        item.checked !== void 0 ? /* @__PURE__ */ jsx("input", { type: "checkbox", checked: item.checked, disabled: true, readOnly: true, "aria-label": markdownItemLabel(item.children) }) : null,
        renderBlocks(item.children, ctx, b.tight)
      ] }, i));
      return b.ordered ? /* @__PURE__ */ jsx("ol", { start: b.start !== 1 ? b.start : void 0, children: items }, key) : /* @__PURE__ */ jsx("ul", { children: items }, key);
    }
    case "table":
      return /* @__PURE__ */ jsx("div", { "data-nish-table-wrap": "", children: /* @__PURE__ */ jsxs("table", { children: [
        /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsx("tr", { children: b.head.map((cell, c) => /* @__PURE__ */ jsx("th", { scope: "col", style: b.align[c] ? { textAlign: b.align[c] } : void 0, children: renderInline(cell, ctx) }, c)) }) }),
        b.rows.length ? /* @__PURE__ */ jsx("tbody", { children: b.rows.map((row, r) => /* @__PURE__ */ jsx("tr", { children: row.map((cell, c) => /* @__PURE__ */ jsx("td", { style: b.align[c] ? { textAlign: b.align[c] } : void 0, children: renderInline(cell, ctx) }, c)) }, r)) }) : null
      ] }) }, key);
  }
}
function markdownItemLabel(children) {
  const first = children[0];
  if (!first || first.type !== "paragraph" && first.type !== "heading") return void 0;
  return markdownInlineText(first.children).slice(0, 200) || void 0;
}
function HighlightedText({ lang, text }) {
  const tokens = useMemo(() => highlightCode(lang, text), [lang, text]);
  return /* @__PURE__ */ jsx(Fragment2, { children: tokens.map((tk, i) => {
    const cls = tk.t ? HIGHLIGHT_CLASSES[tk.t] : void 0;
    return cls ? /* @__PURE__ */ jsx("span", { className: cls, "data-token": tk.t, children: tk.v }, i) : /* @__PURE__ */ jsx(Fragment, { children: tk.v }, i);
  }) });
}
function CodeBlock({
  lang,
  file = null,
  text,
  tall = false,
  header = true,
  className
}) {
  const strings = useStrings(CHAT_STRINGS);
  const hl = lang || (file ? fileLangOf(file) : "");
  return /* @__PURE__ */ jsxs(
    "div",
    {
      className: cn("my-3 min-w-0 max-w-full overflow-hidden first:mt-0 last:mb-0 rounded-sm border border-th-line bg-th-elevated", className),
      "data-lang": lang || void 0,
      "data-file": file ?? void 0,
      children: [
        header ? /* @__PURE__ */ jsxs("div", { className: "flex min-h-8 items-center gap-2 border-b border-th-line ps-3 pe-1", children: [
          /* @__PURE__ */ jsx("span", { className: "min-w-0 flex-1 truncate font-mono text-2xs text-th-hi3", title: file ?? void 0, children: file ?? (lang || strings.markdownCode) }),
          /* @__PURE__ */ jsx(CopyButton, { text, iconOnly: true, size: "sm" })
        ] }) : null,
        /* @__PURE__ */ jsx("pre", { className: cn("my-0 max-w-full overflow-x-auto rounded-none border-0", tall ? null : "max-h-[28rem] overflow-y-auto"), tabIndex: 0, children: /* @__PURE__ */ jsx("code", { children: /* @__PURE__ */ jsx(HighlightedText, { lang: hl, text }) }) })
      ]
    }
  );
}
function renderInline(nodes, ctx) {
  return nodes.map((n, i) => {
    switch (n.type) {
      case "text":
        return n.text;
      case "code":
        return /* @__PURE__ */ jsx("code", { children: n.text }, i);
      case "strong":
        return /* @__PURE__ */ jsx("strong", { children: renderInline(n.children, ctx) }, i);
      case "em":
        return /* @__PURE__ */ jsx("em", { children: renderInline(n.children, ctx) }, i);
      case "del":
        return /* @__PURE__ */ jsx("del", { children: renderInline(n.children, ctx) }, i);
      case "break":
        return /* @__PURE__ */ jsx("br", {}, i);
      case "link":
        return /* @__PURE__ */ jsx(Link, { href: n.href, text: markdownInlineText(n.children), ctx, children: renderInline(n.children, ctx) }, i);
      case "image": {
        const label = ctx.strings.markdownImage(n.alt);
        return n.href ? /* @__PURE__ */ jsx(Link, { href: n.href, text: label, ctx, children: label }, i) : label;
      }
    }
  });
}
function Link({ href, text, ctx, children }) {
  const host = markdownLinkHost(href);
  if (!host) return /* @__PURE__ */ jsx("a", { href, children });
  return /* @__PURE__ */ jsxs(Fragment2, { children: [
    /* @__PURE__ */ jsx("a", { href, rel: LINK_REL, target: ctx.target, children }),
    markdownTextShowsHost(text, host) ? null : /* @__PURE__ */ jsxs("span", { className: "text-th-hi3", children: [
      " (",
      host,
      ")"
    ] })
  ] });
}
export {
  CodeBlock,
  HighlightedText,
  MARKDOWN_MAX,
  Markdown,
  markdownCodeFile2 as markdownCodeFile,
  markdownHref,
  markdownInlineText2 as markdownInlineText,
  markdownLinkHost2 as markdownLinkHost,
  markdownPlainText,
  markdownTextShowsHost2 as markdownTextShowsHost,
  parseInline,
  parseMarkdown2 as parseMarkdown
};

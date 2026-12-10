// src/components/markdown-parse.ts
var MARKDOWN_MAX = 2e5;
var MAX_BLOCK_DEPTH = 12;
var MAX_INLINE_DEPTH = 24;
var MAX_URL = 4096;
function markdownHref(url) {
  let start = 0;
  let end = url.length;
  while (start < end && url.charCodeAt(start) <= 32) start++;
  while (end > start && url.charCodeAt(end - 1) <= 32) end--;
  const out = url.slice(start, end).replace(/[\t\n\r]/g, "");
  if (!out || /[\u0000-\u001f\u007f\s]/.test(out)) return null;
  const m = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(out);
  if (!m) return null;
  const scheme = m[1].toLowerCase();
  if (scheme === "mailto") return out.length > 7 ? out : null;
  if (scheme !== "http" && scheme !== "https") return null;
  try {
    return new URL(out).host ? out : null;
  } catch {
    return null;
  }
}
function localHref(url, opts) {
  if (!opts.resolveHref) return null;
  let out;
  try {
    out = opts.resolveHref(url);
  } catch {
    return null;
  }
  if (typeof out !== "string" || !out.startsWith("#/")) return null;
  return /[\u0000-\u001f\u007f\s]/.test(out) ? null : out;
}
function markdownLinkHost(href) {
  if (!/^https?:/i.test(href)) return null;
  try {
    return new URL(href).host || null;
  } catch {
    return null;
  }
}
function markdownTextShowsHost(text, host) {
  const norm = (s) => s.trim().toLowerCase().replace(/^[a-z][a-z0-9+.-]*:\/\//, "").replace(/^www\./, "");
  const t = norm(text);
  const h = norm(host);
  return t === h || t.startsWith(h + "/") || t.startsWith(h + "?") || t.startsWith(h + "#");
}
function markdownInlineText(nodes) {
  let out = "";
  for (const n of nodes) {
    if (n.type === "text" || n.type === "code") out += n.text;
    else if (n.type === "image") out += n.alt;
    else if (n.type === "break") out += "\n";
    else out += markdownInlineText(n.children);
  }
  return out;
}
var MAX_INFO = 512;
var INFO_KEY = /(?:^|\s)(?:title|path|file)=(?:"([^"]*)"|'([^']*)'|(\S+))/;
var BARE_FILE = /^\S*[^\s/\\.]\.[A-Za-z]{1,8}$/;
function markdownCodeFile(info) {
  const s = String(info ?? "").trim();
  if (!s || s.length > MAX_INFO) return null;
  const m = INFO_KEY.exec(s);
  if (m) {
    const v = (m[1] ?? m[2] ?? m[3] ?? "").trim();
    return v || null;
  }
  return BARE_FILE.test(s) ? s : null;
}
var MAX_PLAIN = 2e4;
function markdownPlainText(source, options = {}) {
  const doc = parseMarkdown(source);
  if (doc.plain) return doc.text.slice(0, MAX_PLAIN);
  const code = options.codeBlock ?? "Code block.";
  const parts = [];
  let size = 0;
  const add = (t) => {
    const v = t.trim();
    if (!v || size >= MAX_PLAIN) return;
    parts.push(v);
    size += v.length + 1;
  };
  const walk = (blocks) => {
    for (const b of blocks) {
      if (size >= MAX_PLAIN) return;
      if (b.type === "paragraph" || b.type === "heading") add(markdownInlineText(b.children));
      else if (b.type === "code") add(code);
      else if (b.type === "quote") walk(b.children);
      else if (b.type === "list") for (const item of b.items) walk(item.children);
      else if (b.type === "table") {
        add(b.head.map((c) => markdownInlineText(c)).join(", "));
        for (const row of b.rows) add(row.map((c) => markdownInlineText(c)).join(", "));
      }
    }
  };
  walk(doc.blocks);
  return parts.join("\n").slice(0, MAX_PLAIN);
}
function parseMarkdown(source, opts = {}) {
  const text = String(source ?? "");
  if (text.length > MARKDOWN_MAX) return { plain: true, text };
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  return { plain: false, blocks: parseBlocks(lines, 0, opts) };
}
var RULE = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
var QUOTE = /^ {0,3}> ?/;
var LIST = /^( {0,3})([-*+]|\d{1,9}[.)])(?:([ \t]+)(.*)|$)/;
var INDENTED = /^(?: {4}|\t)/;
var blank = (line) => line.trim() === "";
function trimEndSpaces(s) {
  let end = s.length;
  while (end > 0 && s.charCodeAt(end - 1) === 32) end--;
  return s.slice(0, end);
}
function leadingSpaces(line) {
  let n = 0;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === " ") n++;
    else if (c === "	") n += 4 - n % 4;
    else break;
  }
  return n;
}
function dedent(line, n) {
  let col = 0;
  let i = 0;
  while (i < line.length && col < n) {
    const c = line[i];
    if (c === " ") col++;
    else if (c === "	") col += 4 - col % 4;
    else break;
    i++;
  }
  return (col > n ? " ".repeat(col - n) : "") + line.slice(i);
}
function openFence(line) {
  const m = /^ {0,3}(`{3,}|~{3,})/.exec(line);
  if (!m) return null;
  const info = line.slice(m[0].length).trim();
  if (m[1][0] === "`" && info.includes("`")) return null;
  let end = 0;
  while (end < info.length && !/\s/.test(info[end])) end++;
  return { marker: m[1], lang: info.slice(0, end), info };
}
function atxHeading(line) {
  const m = /^ {0,3}(#{1,6})(?=[ \t]|$)/.exec(line);
  if (!m) return null;
  let rest = line.slice(m[0].length).replace(/\t/g, " ").trim();
  let k = rest.length;
  while (k > 0 && rest[k - 1] === "#") k--;
  if (k === 0) rest = "";
  else if (k < rest.length && rest[k - 1] === " ") rest = trimEndSpaces(rest.slice(0, k));
  return { level: m[1].length, text: rest };
}
function isDelimRow(line) {
  if (!line.includes("-")) return false;
  return splitRow(line).every((c) => /^:?-+:?$/.test(c));
}
function splitRow(line) {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
  const cells = [];
  let cur = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "\\" && s[i + 1] === "|") {
      cur += "|";
      i++;
    } else if (c === "|") {
      cells.push(cur.trim());
      cur = "";
    } else cur += c;
  }
  cells.push(cur.trim());
  return cells;
}
function isTableStart(lines, i) {
  const head = lines[i];
  const delim = lines[i + 1];
  if (head === void 0 || delim === void 0 || !head.includes("|") || !isDelimRow(delim)) return false;
  if (!delim.includes("|") && !head.trim().startsWith("|")) {
    if (splitRow(head).length !== 1) return false;
  }
  return splitRow(head).length === splitRow(delim).length;
}
function interrupts(lines, i) {
  const line = lines[i];
  if (openFence(line) || atxHeading(line) || RULE.test(line) || QUOTE.test(line)) return true;
  const li = LIST.exec(line);
  if (li && li[4] !== void 0 && li[4].trim() !== "" && (!/^\d/.test(li[2]) || parseInt(li[2], 10) === 1)) return true;
  return isTableStart(lines, i);
}
function parseBlocks(lines, depth, opts) {
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (blank(line)) {
      i++;
      continue;
    }
    const fence = openFence(line);
    if (fence) {
      const marker = fence.marker;
      const indent = leadingSpaces(line);
      const body = [];
      i++;
      while (i < lines.length) {
        const l = lines[i];
        const close = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(l);
        if (close && close[1][0] === marker[0] && close[1].length >= marker.length) {
          i++;
          break;
        }
        body.push(dedent(l, indent));
        i++;
      }
      out.push({ type: "code", lang: fence.lang, info: fence.info, text: body.join("\n") });
      continue;
    }
    const heading = atxHeading(line);
    if (heading) {
      out.push({ type: "heading", level: heading.level, children: parseInline(heading.text, 0, opts) });
      i++;
      continue;
    }
    if (RULE.test(line)) {
      out.push({ type: "rule" });
      i++;
      continue;
    }
    if (QUOTE.test(line)) {
      const body = [];
      while (i < lines.length && !blank(lines[i])) {
        const l = lines[i];
        if (QUOTE.test(l)) body.push(l.replace(QUOTE, ""));
        else if (body.length && !interrupts(lines, i)) body.push(l);
        else break;
        i++;
      }
      if (depth >= MAX_BLOCK_DEPTH) out.push({ type: "paragraph", children: [{ type: "text", text: body.join("\n") }] });
      else out.push({ type: "quote", children: parseBlocks(body, depth + 1, opts) });
      continue;
    }
    const li = LIST.exec(line);
    if (li) {
      const r = parseList(lines, i, depth, opts);
      out.push(r.block);
      i = r.next;
      continue;
    }
    if (INDENTED.test(line)) {
      const body = [];
      while (i < lines.length && (INDENTED.test(lines[i]) || blank(lines[i]))) {
        body.push(dedent(lines[i], 4));
        i++;
      }
      while (body.length && blank(body[body.length - 1])) body.pop();
      out.push({ type: "code", lang: "", info: "", text: body.join("\n") });
      continue;
    }
    if (isTableStart(lines, i)) {
      const head = splitRow(line);
      const align = splitRow(lines[i + 1]).map((c) => {
        const l = c.startsWith(":");
        const r = c.endsWith(":");
        return l && r ? "center" : r ? "right" : l ? "left" : null;
      });
      i += 2;
      const rows = [];
      while (i < lines.length && !blank(lines[i]) && !(lines[i].indexOf("|") < 0 && interrupts(lines, i))) {
        if (openFence(lines[i]) || atxHeading(lines[i]) || QUOTE.test(lines[i])) break;
        const cells = splitRow(lines[i]);
        rows.push(head.map((_, c) => parseInline(cells[c] ?? "", 0, opts)));
        i++;
      }
      out.push({ type: "table", align, head: head.map((c) => parseInline(c, 0, opts)), rows });
      continue;
    }
    const para = [line];
    i++;
    while (i < lines.length && !blank(lines[i]) && !interrupts(lines, i)) {
      para.push(lines[i]);
      i++;
    }
    out.push({ type: "paragraph", children: parseInline(para.map((l) => l.replace(/^[ \t]+/, "")).join("\n"), 0, opts) });
  }
  return out;
}
function parseList(lines, start, depth, opts) {
  const first = LIST.exec(lines[start]);
  const ordered = /^\d/.test(first[2]);
  const delim = first[2].slice(-1);
  const startNum = ordered ? parseInt(first[2], 10) : 1;
  const items = [];
  let tight = true;
  let i = start;
  while (i < lines.length) {
    const m = LIST.exec(lines[i]);
    if (!m) break;
    const isOrdered = /^\d/.test(m[2]);
    if (isOrdered !== ordered || m[2].slice(-1) !== delim) break;
    const markerEnd = m[1].length + m[2].length;
    const gap = m[3] ? leadingSpaces(" ".repeat(markerEnd) + m[3]) - markerEnd : 1;
    const contentIndent = markerEnd + (gap >= 5 || m[4] === void 0 || m[4] === "" ? 1 : gap);
    const firstLine = m[4] === void 0 ? "" : gap >= 5 ? " ".repeat(gap - 1) + m[4] : m[4];
    const body = [firstLine];
    i++;
    let sawBlank = false;
    while (i < lines.length) {
      const l = lines[i];
      if (blank(l)) {
        body.push("");
        sawBlank = true;
        i++;
        continue;
      }
      if (leadingSpaces(l) >= contentIndent) {
        if (sawBlank && body.length > 1) tight = false;
        body.push(dedent(l, contentIndent));
        sawBlank = false;
        i++;
        continue;
      }
      if (sawBlank) break;
      if (!interrupts(lines, i) && !LIST.test(l) && body[body.length - 1] !== "") {
        body.push(l);
        i++;
        continue;
      }
      break;
    }
    while (body.length && body[body.length - 1] === "") body.pop();
    items.push({ lines: body });
    if (sawBlank && i < lines.length && LIST.test(lines[i])) {
      const next = LIST.exec(lines[i]);
      if (/^\d/.test(next[2]) === ordered && next[2].slice(-1) === delim && next[1].length < contentIndent) tight = false;
    }
    if (sawBlank && !(i < lines.length && LIST.test(lines[i]))) break;
  }
  const parsed = items.map(({ lines: body }) => {
    let checked;
    const task = /^\[([ xX])\][ \t]+/.exec(body[0] ?? "");
    if (task) {
      checked = task[1] !== " ";
      body = [body[0].slice(task[0].length), ...body.slice(1)];
    }
    const children = depth >= MAX_BLOCK_DEPTH ? [{ type: "paragraph", children: [{ type: "text", text: body.join("\n") }] }] : parseBlocks(body, depth + 1, opts);
    return checked === void 0 ? { children } : { checked, children };
  });
  return { block: { type: "list", ordered, start: startNum, tight, items: parsed }, next: i };
}
var PUNCT = /[!-/:-@[-`{-~]/;
var isSpace = (c) => c === void 0 || /\s/.test(c);
var isWord = (c) => c !== void 0 && /[\p{L}\p{N}]/u.test(c);
function parseInline(text, depth = 0, opts = {}) {
  const out = [];
  let buf = "";
  const flush = () => {
    if (buf) out.push({ type: "text", text: buf });
    buf = "";
  };
  const push = (n) => {
    flush();
    out.push(n);
  };
  if (depth > MAX_INLINE_DEPTH) return text ? [{ type: "text", text }] : [];
  const closeOf = /* @__PURE__ */ new Map();
  {
    const stack = [];
    for (let k = 0; k < text.length; k++) {
      const c = text[k];
      if (c === "\\") k++;
      else if (c === "[") stack.push(k);
      else if (c === "]" && stack.length) closeOf.set(stack.pop(), k);
    }
  }
  const closerCache = /* @__PURE__ */ new Map();
  const nextCloser = (delim, from) => {
    const hit = closerCache.get(delim);
    if (hit && from >= hit.from && (hit.at === -1 || hit.at >= from)) return hit.at;
    let at = text.indexOf(delim, from);
    while (at !== -1) {
      const before = text[at - 1];
      const after = text[at + delim.length];
      const okBefore = !isSpace(before) && before !== "\\";
      const okAfter = delim[0] !== "_" || !isWord(after);
      const okRun = delim.length > 1 || after !== delim && before !== delim;
      if (okBefore && okAfter && okRun) break;
      at = text.indexOf(delim, at + 1);
    }
    closerCache.set(delim, { from, at });
    return at;
  };
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    if (c === "\\") {
      const n = text[i + 1];
      if (n === "\n") {
        push({ type: "break" });
        i += 2;
        continue;
      }
      if (n !== void 0 && PUNCT.test(n)) {
        buf += n;
        i += 2;
        continue;
      }
      buf += c;
      i++;
      continue;
    }
    if (c === "\n") {
      const hard = buf.endsWith("  ");
      buf = trimEndSpaces(buf);
      if (hard) push({ type: "break" });
      else buf += "\n";
      i++;
      continue;
    }
    if (c === "`") {
      let n = 1;
      while (text[i + n] === "`") n++;
      const fence = "`".repeat(n);
      let at = text.indexOf(fence, i + n);
      while (at !== -1 && (text[at + n] === "`" || text[at - 1] === "`")) {
        let end = at;
        while (text[end] === "`") end++;
        at = text.indexOf(fence, end);
      }
      if (at === -1) {
        buf += fence;
        i += n;
        continue;
      }
      let code = text.slice(i + n, at).replace(/\n/g, " ");
      if (code.length > 2 && code.startsWith(" ") && code.endsWith(" ") && code.trim()) code = code.slice(1, -1);
      push({ type: "code", text: code });
      i = at + n;
      continue;
    }
    if (c === "<") {
      const auto = /^<([a-zA-Z][a-zA-Z0-9+.-]{1,31}:[^\s<>]*)>/.exec(text.slice(i, i + MAX_URL));
      if (auto) {
        const href = markdownHref(auto[1]) ?? localHref(auto[1], opts);
        if (href) push({ type: "link", href, children: [{ type: "text", text: auto[1] }] });
        else buf += auto[0];
        i += auto[0].length;
        continue;
      }
      const mail = /^<([^\s<>@]+)@([^\s<>@]+)>/.exec(text.slice(i, i + MAX_URL));
      if (mail && /\.[^.]/.test(mail[2])) {
        const address = `${mail[1]}@${mail[2]}`;
        push({ type: "link", href: `mailto:${address}`, children: [{ type: "text", text: address }] });
        i += mail[0].length;
        continue;
      }
      buf += c;
      i++;
      continue;
    }
    if ((c === "h" || c === "H") && !isWord(text[i - 1])) {
      const m = /^https?:\/\/[^\s<]+/i.exec(text.slice(i, i + MAX_URL));
      if (m) {
        let url = m[0];
        for (; ; ) {
          const last = url[url.length - 1];
          if (last && /[.,:;!?'"*_~]/.test(last)) url = url.slice(0, -1);
          else if (last === ")" && (url.match(/\(/g)?.length ?? 0) < (url.match(/\)/g)?.length ?? 0)) url = url.slice(0, -1);
          else break;
        }
        const href = markdownHref(url);
        if (href) {
          push({ type: "link", href, children: [{ type: "text", text: url }] });
          i += url.length;
          continue;
        }
      }
    }
    const image = c === "!" && text[i + 1] === "[";
    if (c === "[" || image) {
      const open = image ? i + 1 : i;
      const close = closeOf.get(open);
      if (close !== void 0 && text[close + 1] === "(") {
        const dest = linkDestination(text, close + 1);
        if (dest) {
          const label = text.slice(open + 1, close);
          const href = markdownHref(dest.url);
          const linkHref = image ? null : href ?? localHref(dest.url, opts);
          if (image) push({ type: "image", href, alt: markdownInlineText(parseInline(label, depth + 1, opts)) });
          else if (linkHref) push({ type: "link", href: linkHref, children: parseInline(label, depth + 1, opts).map(unlink) });
          else {
            flush();
            out.push(...parseInline(label, depth + 1, opts));
          }
          i = dest.end;
          continue;
        }
      }
      buf += image ? "![" : "[";
      i += image ? 2 : 1;
      continue;
    }
    if (c === "*" || c === "_" || c === "~") {
      let n = 1;
      while (text[i + n] === c) n++;
      const after = text[i + n];
      const before = text[i - 1];
      const canOpen = !isSpace(after) && (c !== "_" || !isWord(before));
      if (c === "~") {
        if (n === 2 && canOpen) {
          const at = nextCloser("~~", i + 2);
          if (at !== -1 && text[at + 2] !== "~") {
            push({ type: "del", children: parseInline(text.slice(i + 2, at), depth + 1, opts) });
            i = at + 2;
            continue;
          }
        }
        buf += c.repeat(n);
        i += n;
        continue;
      }
      if (canOpen) {
        if (n >= 3) {
          const delim = c.repeat(3);
          const at = nextCloser(delim, i + 3);
          if (at !== -1) {
            buf += c.repeat(n - 3);
            push({ type: "strong", children: [{ type: "em", children: parseInline(text.slice(i + n, at), depth + 1, opts) }] });
            i = at + 3;
            continue;
          }
        }
        if (n === 2 || n >= 3) {
          const delim = c.repeat(2);
          const at = nextCloser(delim, i + n);
          if (at !== -1 && at > i + n - 1) {
            buf += c.repeat(n - 2);
            push({ type: "strong", children: parseInline(text.slice(i + n, at), depth + 1, opts) });
            i = at + 2;
            continue;
          }
        }
        if (n === 1) {
          const at = nextCloser(c, i + 1);
          if (at !== -1 && at > i + 1) {
            push({ type: "em", children: parseInline(text.slice(i + 1, at), depth + 1, opts) });
            i = at + 1;
            continue;
          }
        }
      }
      buf += c.repeat(n);
      i += n;
      continue;
    }
    buf += c;
    i++;
  }
  flush();
  return out;
}
function unlink(n) {
  if (n.type === "link") return { type: "text", text: markdownInlineText(n.children) };
  if (n.type === "strong" || n.type === "em" || n.type === "del") return { ...n, children: n.children.map(unlink) };
  return n;
}
function linkDestination(text, open) {
  let k = open + 1;
  const limit = Math.min(text.length, open + MAX_URL);
  while (k < limit && (text[k] === " " || text[k] === "	" || text[k] === "\n")) k++;
  let url = "";
  if (text[k] === "<") {
    const close = text.indexOf(">", k + 1);
    if (close === -1 || close > limit || text.slice(k + 1, close).includes("\n")) return null;
    url = text.slice(k + 1, close);
    k = close + 1;
  } else {
    let depth = 0;
    const s = k;
    while (k < limit) {
      const ch = text[k];
      if (ch === "\\" && k + 1 < limit) {
        k += 2;
        continue;
      }
      if (/\s/.test(ch)) break;
      if (ch === "(") depth++;
      else if (ch === ")") {
        if (depth === 0) break;
        depth--;
      }
      k++;
    }
    url = text.slice(s, k).replace(/\\([!-/:-@[-`{-~])/g, "$1");
  }
  while (k < limit && (text[k] === " " || text[k] === "	" || text[k] === "\n")) k++;
  const q = text[k];
  if (q === '"' || q === "'" || q === "(") {
    const end = q === "(" ? ")" : q;
    const close = text.indexOf(end, k + 1);
    if (close === -1 || close >= limit) return null;
    k = close + 1;
    while (k < limit && (text[k] === " " || text[k] === "	" || text[k] === "\n")) k++;
  }
  if (text[k] !== ")") return null;
  return { url, end: k + 1 };
}
export {
  MARKDOWN_MAX,
  markdownCodeFile,
  markdownHref,
  markdownInlineText,
  markdownLinkHost,
  markdownPlainText,
  markdownTextShowsHost,
  parseInline,
  parseMarkdown
};

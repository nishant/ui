'use client';
import { Fragment, useMemo, type ComponentPropsWithoutRef, type ReactNode, type Ref } from 'react';
import { cn } from '../cn';
import { CopyButton } from './display';
import { fileLangOf } from './file-kind';
import { HIGHLIGHT_CLASSES, highlightCode } from './highlight';
import {
  markdownCodeFile,
  markdownInlineText,
  markdownLinkHost,
  markdownTextShowsHost,
  parseMarkdown,
  type MarkdownBlock,
  type MarkdownInline,
} from './markdown-parse';
import { useStrings } from './provider';
import { CHAT_STRINGS } from './strings';

export {
  MARKDOWN_MAX,
  markdownHref,
  markdownLinkHost,
  markdownTextShowsHost,
  markdownInlineText,
  markdownCodeFile,
  markdownPlainText,
  parseMarkdown,
  parseInline,
} from './markdown-parse';
export type { MarkdownAlign, MarkdownBlock, MarkdownDoc, MarkdownInline, MarkdownListItem, MarkdownParseOptions } from './markdown-parse';

export interface MarkdownProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** The wrapping `div class="nish-prose"`. */
  ref?: Ref<HTMLDivElement>;
  /** The Markdown text. It may be partial (a reply that is still streaming). Over 200,000 characters it renders
   *  as plain preformatted text. */
  source: string;
  /** Where http and https links open. Default `_blank` (a new tab). */
  linkTarget?: '_blank' | '_self';
  /** Called for every fenced or indented code block. Return a node to show instead of the block (a file tile for
   *  a block whose info string names a file), or `undefined` to keep the highlighted block. `file` is
   *  `markdownCodeFile(info)`. */
  renderCode?: (block: MarkdownCodeBlockInfo) => ReactNode | undefined;
  /** Called only for a link URL that `markdownHref` refuses (`note:abc`). Return a `#/...` route (no whitespace or
   *  control character) to render a same-tab link with no `rel`, `target` or host, or null to keep the link as its
   *  text. Images ignore it. Keep it stable (`useCallback`): a new function parses the source again. */
  resolveHref?: (url: string) => string | null;
}

/** A code block as `renderCode` sees it. */
export interface MarkdownCodeBlockInfo {
  /** The first word of the info string (`ts`), or `''`. */
  lang: string;
  /** The whole info string (`ts title="src/a.ts"`), or `''`. */
  info: string;
  /** The code. */
  text: string;
  /** The file name the info string names, or null. */
  file: string | null;
}

type Strings = typeof CHAT_STRINGS;

interface Ctx {
  target: '_blank' | '_self';
  strings: Strings;
  renderCode?: MarkdownProps['renderCode'];
}

const LINK_REL = 'noopener noreferrer nofollow';

/** Safe Markdown for chat replies and notes, rendered into `<div class="nish-prose">` by the package's own parser.
 *  Blocks: paragraphs, ATX headings, bullet, number and task lists (nested), fenced code highlighted by
 *  `highlightCode` with a language (or file name) label and a copy button, scrolling inside itself; indented code, block quotes, GFM tables and rules. Inline: code, bold, italic, strikethrough,
 *  links and autolinks. Raw HTML is shown as text. Links are kept only for http, https and mailto (plus the `#/...`
 *  routes `resolveHref` gives); http and https
 *  links get `rel="noopener noreferrer nofollow"` and a muted `(host)` after text that does not show the host.
 *  Images are never loaded: each is a link "Image: alt" to its URL. Partial input (an unclosed fence or emphasis)
 *  renders without throwing. */
export function Markdown({ source, linkTarget = '_blank', renderCode, resolveHref, className, ref, ...rest }: MarkdownProps) {
  const strings = useStrings(CHAT_STRINGS);
  const doc = useMemo(() => parseMarkdown(source, { resolveHref }), [source, resolveHref]);
  const ctx: Ctx = { target: linkTarget, strings, renderCode };
  return (
    <div ref={ref} className={cn('nish-prose min-w-0', className)} {...rest}>
      {doc.plain ? <pre className="whitespace-pre-wrap">{doc.text}</pre> : renderBlocks(doc.blocks, ctx)}
    </div>
  );
}

function renderBlocks(blocks: readonly MarkdownBlock[], ctx: Ctx, tight = false): ReactNode[] {
  return blocks.map((b, i) => renderBlock(b, i, ctx, tight));
}

function renderBlock(b: MarkdownBlock, key: number, ctx: Ctx, tight: boolean): ReactNode {
  switch (b.type) {
    case 'paragraph':
      // A tight list item shows its text without a paragraph box.
      return tight ? <span key={key}>{renderInline(b.children, ctx)}</span> : <p key={key}>{renderInline(b.children, ctx)}</p>;
    case 'heading': {
      const H = `h${b.level}` as const;
      return <H key={key}>{renderInline(b.children, ctx)}</H>;
    }
    case 'rule':
      return <hr key={key} />;
    case 'quote':
      return <blockquote key={key}>{renderBlocks(b.children, ctx)}</blockquote>;
    case 'code': {
      const file = markdownCodeFile(b.info);
      const custom = ctx.renderCode ? ctx.renderCode({ lang: b.lang, info: b.info, text: b.text, file }) : undefined;
      if (custom !== undefined) return <Fragment key={key}>{custom}</Fragment>;
      return <CodeBlock key={key} lang={b.lang} file={file} text={b.text} />;
    }
    case 'list': {
      const items = b.items.map((item, i) => (
        <li key={i}>
          {item.checked !== undefined ? <input type="checkbox" checked={item.checked} disabled readOnly aria-label={markdownItemLabel(item.children)} /> : null}
          {renderBlocks(item.children, ctx, b.tight)}
        </li>
      ));
      return b.ordered ? (
        <ol key={key} start={b.start !== 1 ? b.start : undefined}>
          {items}
        </ol>
      ) : (
        <ul key={key}>{items}</ul>
      );
    }
    case 'table':
      return (
        <div key={key} data-nish-table-wrap="">
          <table>
            <thead>
              <tr>
                {b.head.map((cell, c) => (
                  <th key={c} scope="col" style={b.align[c] ? { textAlign: b.align[c]! } : undefined}>
                    {renderInline(cell, ctx)}
                  </th>
                ))}
              </tr>
            </thead>
            {b.rows.length ? (
              <tbody>
                {b.rows.map((row, r) => (
                  <tr key={r}>
                    {row.map((cell, c) => (
                      <td key={c} style={b.align[c] ? { textAlign: b.align[c]! } : undefined}>
                        {renderInline(cell, ctx)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            ) : null}
          </table>
        </div>
      );
  }
}

/** A task checkbox is named by its item's text, so a screen reader says what is done. */
function markdownItemLabel(children: readonly MarkdownBlock[]): string | undefined {
  const first = children[0];
  if (!first || (first.type !== 'paragraph' && first.type !== 'heading')) return undefined;
  return markdownInlineText(first.children).slice(0, 200) || undefined;
}

/** @internal Highlighted code tokens as React nodes (role classes only). */
export function HighlightedText({ lang, text }: { lang: string; text: string }) {
  const tokens = useMemo(() => highlightCode(lang, text), [lang, text]);
  return (
    <>
      {tokens.map((tk, i) => {
        const cls = tk.t ? HIGHLIGHT_CLASSES[tk.t] : undefined;
        return cls ? (
          <span key={i} className={cls} data-token={tk.t}>
            {tk.v}
          </span>
        ) : (
          <Fragment key={i}>{tk.v}</Fragment>
        );
      })}
    </>
  );
}

/** @internal A highlighted code block: a header with the language (or the file name) and Copy, then a `pre` that
 *  scrolls inside itself both ways (at most 28rem tall unless `tall`), so it never widens the page. Used by
 *  Markdown and FileViewer (which passes `header={false}` and `tall`). */
export function CodeBlock({
  lang,
  file = null,
  text,
  tall = false,
  header = true,
  className,
}: {
  lang: string;
  file?: string | null;
  text: string;
  tall?: boolean;
  header?: boolean;
  className?: string;
}) {
  const strings = useStrings(CHAT_STRINGS);
  const hl = lang || (file ? fileLangOf(file) : '');
  return (
    <div
      className={cn('my-3 min-w-0 max-w-full overflow-hidden first:mt-0 last:mb-0 rounded-sm border border-th-line bg-th-elevated', className)}
      data-lang={lang || undefined}
      data-file={file ?? undefined}
    >
      {header ? (
        <div className="flex min-h-8 items-center gap-2 border-b border-th-line ps-3 pe-1">
          <span className="min-w-0 flex-1 truncate font-mono text-2xs text-th-hi3" title={file ?? undefined}>
            {file ?? (lang || strings.markdownCode)}
          </span>
          <CopyButton text={text} iconOnly size="sm" />
        </div>
      ) : null}
      <pre className={cn('my-0 max-w-full overflow-x-auto rounded-none border-0', tall ? null : 'max-h-[28rem] overflow-y-auto')} tabIndex={0}>
        <code>
          <HighlightedText lang={hl} text={text} />
        </code>
      </pre>
    </div>
  );
}

function renderInline(nodes: readonly MarkdownInline[], ctx: Ctx): ReactNode[] {
  return nodes.map((n, i) => {
    switch (n.type) {
      case 'text':
        return n.text;
      case 'code':
        return <code key={i}>{n.text}</code>;
      case 'strong':
        return <strong key={i}>{renderInline(n.children, ctx)}</strong>;
      case 'em':
        return <em key={i}>{renderInline(n.children, ctx)}</em>;
      case 'del':
        return <del key={i}>{renderInline(n.children, ctx)}</del>;
      case 'break':
        return <br key={i} />;
      case 'link':
        return <Link key={i} href={n.href} text={markdownInlineText(n.children)} ctx={ctx}>{renderInline(n.children, ctx)}</Link>;
      case 'image': {
        const label = ctx.strings.markdownImage(n.alt);
        return n.href ? (
          <Link key={i} href={n.href} text={label} ctx={ctx}>
            {label}
          </Link>
        ) : (
          label
        );
      }
    }
  });
}

function Link({ href, text, ctx, children }: { href: string; text: string; ctx: Ctx; children: ReactNode }) {
  const host = markdownLinkHost(href);
  if (!host) return <a href={href}>{children}</a>;
  return (
    <>
      <a href={href} rel={LINK_REL} target={ctx.target}>
        {children}
      </a>
      {markdownTextShowsHost(text, host) ? null : <span className="text-th-hi3"> ({host})</span>}
    </>
  );
}

'use client';
import { useMemo, useState, type ComponentPropsWithoutRef, type ReactNode, type Ref } from 'react';
import { cn } from '../cn';
import { FileKindIcon } from './chat-files';
import { CopyButton } from './display';
import { Drawer } from './drawer';
import { fileKindOf, fileLangOf, type ChatFileKind } from './file-kind';
import { useMediaQuery } from './hooks';
import { DownloadIcon, LoaderIcon } from './icons';
import { CodeBlock, Markdown } from './markdown';
import { buttonClass, iconButtonClass } from './primitives-classes';
import { useStrings } from './provider';
import { Segmented } from './segmented';
import { CHAT_STRINGS } from './strings';

/** FileViewer shows at most this many characters of text; the rest is cut with a note. */
export const FILE_VIEWER_MAX = 200_000;

/** JSON pretty-printing is skipped above this size (it is shown as it came). */
const PRETTY_MAX = 1_000_000;

const TEXT_KINDS: ReadonlySet<ChatFileKind> = new Set(['markdown', 'code', 'text', 'data']);

export interface FileViewerProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'title'> {
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
  /** The file name. Picks the kind and the highlighting language when those are not given. */
  name: string;
  /** How to show the file. Default `fileKindOf(name)`. */
  kind?: ChatFileKind;
  /** The highlighting language for code and data (`ts`, `json`). Default from the name's extension. */
  lang?: string;
  /** The file's text, for markdown, code, text and data. */
  text?: string;
  /** The image URL, for an image. The app provides it; the viewer never fetches anything itself. */
  src?: string;
  /** Where Download points, for a PDF, any other binary file and the sheet's header. */
  downloadHref?: string;
  /** The size, already formatted (`3 KB`). */
  size?: string;
  /** Shows a loading line in place of the content. */
  loading?: boolean;
  /** Shows this error in place of the content. */
  error?: string;
  /** Controls shown above the content, at the end of the toolbar (Pin, Copy). */
  actions?: ReactNode;
}

/** Shows one file: Markdown rendered (with a Rendered / Source toggle), code and data highlighted (JSON
 *  pretty-printed when it parses), text as wrapping preformatted text, an image fitted to the width, and a PDF or
 *  any other file as its icon, name, size and a Download link. File content is never rendered as HTML: an HTML or
 *  XML file is highlighted code. Long content scrolls in its container, never sideways out of it. */
export function FileViewer({ name, kind: kindProp, lang, text, src, downloadHref, size, loading = false, error, actions, className, ref, ...rest }: FileViewerProps) {
  const strings = useStrings(CHAT_STRINGS);
  const kind = kindProp ?? fileKindOf(name);
  // The Rendered / Source choice belongs to one file: a new name opens rendered again.
  const [modeFor, setModeFor] = useState<{ name: string; mode: 'rendered' | 'source' }>({ name, mode: 'rendered' });
  const mode = modeFor.name === name ? modeFor.mode : 'rendered';
  const setMode = (m: 'rendered' | 'source') => setModeFor({ name, mode: m });
  // JSON is the guess only when the name does not say what the data is (a CSV or TOML file stays plain).
  const hl = lang || fileLangOf(name) || (kind === 'data' && fileKindOf(name) !== 'data' ? 'json' : '');
  const full = text ?? '';
  const cut = full.length > FILE_VIEWER_MAX;
  const shown = cut ? full.slice(0, FILE_VIEWER_MAX) : full;
  const body = useMemo(() => (kind === 'data' || kind === 'code') && /^json/i.test(hl) && !cut ? prettyJson(shown) : shown, [kind, hl, cut, shown]);
  const toolbar = kind === 'markdown' && !loading && error == null && text != null;

  let content: ReactNode;
  if (loading) {
    content = (
      <p role="status" className="flex items-center gap-2 text-sm text-th-hi3">
        <LoaderIcon size={16} className="animate-spin motion-reduce:animate-none" />
        {strings.fileViewerLoading}
      </p>
    );
  } else if (error != null) {
    content = (
      <p role="alert" className="text-sm text-th-loss">
        {error}
      </p>
    );
  } else if (TEXT_KINDS.has(kind) && text != null) {
    if (!body) content = <p className="text-sm text-th-hi3">{strings.fileViewerEmpty}</p>;
    else if (kind === 'markdown')
      content = mode === 'rendered' ? <Markdown source={body} linkTarget="_blank" /> : <CodeBlock lang="markdown" file={name} text={body} tall header={false} className="my-0" />;
    else if (kind === 'text')
      content = <pre className="m-0 min-w-0 whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-th-hi2 [overflow-wrap:anywhere]">{body}</pre>;
    else content = <CodeBlock lang={hl} file={name} text={body} tall header={false} className="my-0" />;
  } else if (kind === 'image' && src) {
    content = <img src={src} alt={name} className="mx-auto block h-auto max-w-full rounded-sm" />;
  } else {
    content = (
      <div className="flex flex-col items-center gap-3 py-8 text-center">
        <span aria-hidden="true" className="grid size-14 place-items-center rounded-lg bg-th-elevated text-th-hi3">
          <FileKindIcon kind={kind} size={28} />
        </span>
        <div className="min-w-0 max-w-full">
          <p className="truncate text-sm font-medium text-th-hi" title={name}>
            {name}
          </p>
          {size ? <p className="text-xs text-th-hi3">{size}</p> : null}
        </div>
        <p className="text-sm text-th-hi3">{strings.fileViewerNoPreview}</p>
        {downloadHref ? (
          <a href={downloadHref} download={name} className={buttonClass({ variant: 'primary', size: 'md' })}>
            <DownloadIcon size={16} />
            {strings.fileViewerDownload}
          </a>
        ) : null}
      </div>
    );
  }

  return (
    <div ref={ref} data-kind={kind} className={cn('flex min-w-0 max-w-full flex-col gap-3', className)} {...rest}>
      {toolbar || actions ? (
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {toolbar ? (
            <Segmented
              label={strings.fileViewerMode}
              size="sm"
              value={mode}
              onValueChange={setMode}
              options={[
                { value: 'rendered', label: strings.fileViewerRendered },
                { value: 'source', label: strings.fileViewerSource },
              ]}
            />
          ) : null}
          {actions ? <div className="ms-auto flex items-center gap-1">{actions}</div> : null}
        </div>
      ) : null}
      <div className="min-w-0">{content}</div>
      {cut && !loading && error == null ? <p className="text-xs text-th-hi3">{strings.fileViewerTruncated(FILE_VIEWER_MAX.toLocaleString('en-US'))}</p> : null}
    </div>
  );
}

/** JSON indented by two spaces when it parses, else the text as it came. */
function prettyJson(text: string): string {
  if (text.length > PRETTY_MAX) return text;
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}

export interface FileViewerSheetProps extends Omit<FileViewerProps, 'ref' | 'actions'> {
  /** Whether the sheet is open. */
  open: boolean;
  /** Called with false on close (X, Escape, scrim, swipe, back). */
  onOpenChange: (open: boolean) => void;
  /** Extra header controls before Copy and Download (Pin). */
  actions?: ReactNode;
  /** Shows the header's Copy button for text kinds (default true). Pass false when `actions` has its own. */
  copy?: boolean;
}

/** FileViewer in a Drawer: a bottom sheet under 768px and a right panel from 768px (size lg), titled with the
 *  file name. The header has the app's `actions`, Copy (for text kinds) and Download (with `downloadHref`). */
export function FileViewerSheet({ open, onOpenChange, actions, copy = true, ...viewer }: FileViewerSheetProps) {
  const strings = useStrings(CHAT_STRINGS);
  const wide = useMediaQuery('(min-width: 768px)');
  const kind = viewer.kind ?? fileKindOf(viewer.name);
  const canCopy = copy && TEXT_KINDS.has(kind) && !!viewer.text && !viewer.loading && viewer.error == null;
  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      side={wide ? 'right' : 'bottom'}
      size="lg"
      title={<span className="block min-w-0 truncate" title={viewer.name}>{viewer.name}</span>}
      aria-label={viewer.name}
      subtitle={viewer.size}
      actions={
        <>
          {actions}
          {canCopy ? <CopyButton text={viewer.text!} iconOnly size="sm" /> : null}
          {viewer.downloadHref ? (
            <a
              href={viewer.downloadHref}
              download={viewer.name}
              aria-label={strings.fileViewerDownload}
              title={strings.fileViewerDownload}
              className={iconButtonClass({ size: 'sm' })}
            >
              <DownloadIcon size={16} />
            </a>
          ) : null}
        </>
      }
    >
      <FileViewer {...viewer} />
    </Drawer>
  );
}

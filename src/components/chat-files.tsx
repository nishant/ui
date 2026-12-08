'use client';
import { type ComponentPropsWithoutRef, type ReactNode, type Ref } from 'react';
import { cn } from '../cn';
import { fileExtLabel, fileKindOf, type ChatFileKind } from './file-kind';
import { BracesIcon, FileCodeIcon, FileIcon, FileTextIcon, ImageIcon, LoaderIcon, XIcon } from './icons';
import { useStrings } from './provider';
import { CHAT_STRINGS } from './strings';

export { fileKindOf, fileLangOf, fileExtLabel } from './file-kind';
export type { ChatFileKind } from './file-kind';

const KIND_ICONS: Record<ChatFileKind, (p: { size?: number }) => ReactNode> = {
  markdown: FileTextIcon,
  text: FileTextIcon,
  code: FileCodeIcon,
  data: BracesIcon,
  image: ImageIcon,
  pdf: FileIcon,
  other: FileIcon,
};

/** @internal The icon of a file kind, for FileViewer. */
export function FileKindIcon({ kind, size = 18 }: { kind: ChatFileKind; size?: number }) {
  const Icon = KIND_ICONS[kind];
  return <Icon size={size} />;
}

export interface ChatFileTileProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'title'> {
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
  /** The file name, shown on one line (truncated; the full name is in `title`). */
  name: string;
  /** The MIME type, used with the name to pick the kind. */
  mime?: string;
  /** The size, already formatted (`3 KB`). */
  size?: string;
  /** Overrides the kind `fileKindOf(name, mime)` picks. */
  kind?: ChatFileKind;
  /** A thumbnail (an `<img>` the app renders) shown in place of the kind icon. The tile never loads anything. */
  thumbnail?: ReactNode;
  /** Makes the tile a button that calls this (open the file in a viewer). */
  onOpen?: () => void;
  /** Makes the tile a link to this URL (when there is no `onOpen`). */
  href?: string;
  /** Shows a spinner in place of the icon (an upload in flight). */
  busy?: boolean;
  /** Shows this error in place of the meta line and turns the border red. */
  error?: string;
  /** Adds a remove button (44px on touch) beside the tile. */
  onRemove?: () => void;
  /** The accessible name of the open button or link. Default "Open {name}". */
  label?: string;
}

/** A file in a chat: an attachment, a tool result or a file-like code block. A card at least 44px tall and at most
 *  18rem wide: a 36px icon square by kind (or a thumbnail), the name on one line and a meta line (`MD · 3 KB`).
 *  A button with `onOpen`, a link with `href`, else static. `onRemove` adds a separate remove button. */
export function ChatFileTile({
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
}: ChatFileTileProps) {
  const strings = useStrings(CHAT_STRINGS);
  const kind = kindProp ?? fileKindOf(name, mime);
  const Icon = KIND_ICONS[kind];
  const typeLabel = fileExtLabel(name) || strings.chatFileKind(kind);
  const meta = size ? `${typeLabel} · ${size}` : typeLabel;
  const body = (
    <>
      <span
        aria-hidden="true"
        className={cn(
          'grid size-9 shrink-0 place-items-center overflow-hidden rounded-md bg-th-elevated [&>img]:size-full [&>img]:object-cover',
          kind === 'markdown' || kind === 'code' ? 'text-th-accent' : 'text-th-hi3',
        )}
      >
        {busy ? <LoaderIcon size={18} className="animate-spin motion-reduce:animate-none" /> : (thumbnail ?? <Icon size={18} />)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm text-th-hi" title={name}>
          {name}
        </span>
        {error != null ? (
          <span role="alert" className="block truncate text-xs text-th-loss">
            {error}
          </span>
        ) : (
          <span className="block truncate text-xs text-th-hi3">{meta}</span>
        )}
      </span>
    </>
  );
  const inner = 'flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-[inherit] py-1.5 ps-1.5 pe-3 text-start';
  const focus = 'transition-colors hover:bg-th-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-th-accent';
  const name_ = label ?? strings.chatFileOpen(name);
  return (
    <div
      ref={ref}
      data-kind={kind}
      data-state={error != null ? 'error' : busy ? 'busy' : undefined}
      className={cn(
        'inline-flex max-w-[min(18rem,100%)] min-w-0 items-stretch rounded-lg border bg-th-surface align-top',
        error != null ? 'border-th-loss' : 'border-th-line',
        className,
      )}
      {...rest}
    >
      {onOpen ? (
        <button type="button" onClick={onOpen} aria-label={name_} className={cn(inner, focus, 'cursor-pointer')}>
          {body}
        </button>
      ) : href ? (
        <a href={href} aria-label={name_} className={cn(inner, focus)}>
          {body}
        </a>
      ) : (
        <div className={inner}>{body}</div>
      )}
      {onRemove ? (
        <button
          type="button"
          aria-label={strings.chatRemoveAttachment(name)}
          title={strings.chatRemoveAttachment(name)}
          onClick={onRemove}
          className="grid w-9 shrink-0 place-items-center rounded-e-[inherit] border-s border-th-line text-th-hi3 transition-colors hover:bg-th-elevated hover:text-th-hi focus-visible:outline-2 focus-visible:outline-th-accent pointer-coarse:w-11 forced-colors:text-[ButtonText]"
        >
          <XIcon size={14} />
        </button>
      ) : null}
    </div>
  );
}

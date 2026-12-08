'use client';
import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useId,
  useState,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { cn } from '../cn';
import {
  approvalCardClass,
  approvalMinutesLeft,
  canSendChat,
  CHAT_ENTER,
  chatSecondsText,
  pickerMoveIndex,
  questionAnswers,
  STREAM_CARET,
  STREAM_CARET_AFTER,
  toolCallTotals,
  turnActionsRevealClass,
  type ChatAttachmentKind,
  type ToolCallState,
  type TurnActionsReveal,
} from './chat-classes';
import { setRef } from './forms-classes';
import { Disclosure } from './display';
import { Drawer } from './drawer';
import { Textarea } from './forms';
import { useNarrow } from './hooks';
import {
  ArrowUpIcon,
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  FileIcon,
  ImageIcon,
  LinkIcon,
  LoaderIcon,
  MicIcon,
  SparkIcon,
  StopIcon,
  WrenchIcon,
  XIcon,
} from './icons';
import { Popover } from './popover';
import { Button, IconButton, Input } from './primitives';
import { useStrings } from './provider';
import { CHAT_STRINGS } from './strings';
import { useDictation } from './voice';

export {
  approvalCardClass,
  approvalMinutesLeft,
  canSendChat,
  chatSecondsText,
  pickerMoveIndex,
  toolCallTotals,
  turnActionsRevealClass,
} from './chat-classes';
export type { ToolCallState, TurnActionsReveal } from './chat-classes';

// ---------------------------------------------------------------------------------
// Turns
// ---------------------------------------------------------------------------------

export interface UserTurnProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
  /** What the person wrote. */
  children: ReactNode;
  /** A small line under the bubble (a time, "Edited"). */
  when?: ReactNode;
  /** Actions for this message, usually a <TurnActions />, after the `when` line. */
  actions?: ReactNode;
  /** Enters with a 180 ms fade and a 6px rise (none under reduced motion). Set it only on turns that arrive after
   *  the thread loaded, so a long thread never animates in on load. Default false. */
  animate?: boolean;
}

/** One message from the person: a bubble on the end side with an optional line under it. */
export function UserTurn({ children, when, actions, animate = false, className, ref, ...rest }: UserTurnProps) {
  return (
    <div ref={ref} data-animate={animate ? '' : undefined} className={cn('group/turn flex min-w-0 flex-col items-end gap-1', animate && CHAT_ENTER, className)} {...rest}>
      <div className="max-w-[min(36rem,88%)] min-w-0 whitespace-pre-wrap rounded-2xl rounded-ee-md bg-th-elevated px-3.5 py-2 text-sm leading-relaxed text-th-hi [overflow-wrap:anywhere] forced-colors:border forced-colors:border-[CanvasText]">
        {children}
      </div>
      {when != null && when !== false ? <span className="text-xs text-th-hi3">{when}</span> : null}
      {actions}
    </div>
  );
}

export interface AssistantMarkProps extends Omit<ComponentPropsWithoutRef<'span'>, 'children'> {
  /** The root element. */
  ref?: Ref<HTMLSpanElement>;
  /** Width and height in px. Default 24. */
  size?: number;
}

/** The assistant's mark: a spark on an accent-soft tile. Decorative (aria-hidden). */
export function AssistantMark({ size = 24, className, style, ref, ...rest }: AssistantMarkProps) {
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={cn('grid shrink-0 place-items-center rounded-md bg-th-accent-soft text-th-accent forced-colors:border forced-colors:border-[CanvasText]', className)}
      style={{ width: size, height: size, ...style }}
      {...rest}
    >
      <SparkIcon size={Math.round(size * 0.62)} />
    </span>
  );
}

export interface AssistantTurnProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
  /** The reply: Markdown, ChatThinking, ToolCallGroup, cards, in order. */
  children: ReactNode;
  /** The name over the reply. Default: strings.chatAssistant ("Assistant"). `false` hides the name line (the meta
   *  still shows when set) and the mark sits beside the first line of the reply. */
  name?: ReactNode;
  /** A small line after the name (the model, a time, the cost). */
  meta?: ReactNode;
  /** The avatar. Default: <AssistantMark />. */
  mark?: ReactNode;
  /** The reply is still arriving: shows a caret after the last text and sets aria-busy. */
  streaming?: boolean;
  /** Actions for this reply, usually a <TurnActions />, under the content. */
  actions?: ReactNode;
  /** Enters with a 180 ms fade and a 6px rise (none under reduced motion). Set it only on turns that arrive after
   *  the thread loaded. Default false. */
  animate?: boolean;
}

/** One reply from the assistant: its mark, a name line and the content column. While `streaming`, a blinking caret
 *  follows the last text (at the end of the last Markdown paragraph) and the content column is aria-busy. */
export function AssistantTurn({ children, name, meta, mark, streaming = false, actions, animate = false, className, ref, ...rest }: AssistantTurnProps) {
  const strings = useStrings(CHAT_STRINGS);
  const showName = name !== false;
  const header = showName || meta != null;
  return (
    <div
      ref={ref}
      data-state={streaming ? 'streaming' : 'done'}
      data-animate={animate ? '' : undefined}
      className={cn('group/turn flex min-w-0 gap-3', animate && CHAT_ENTER, className)}
      {...rest}
    >
      {mark === undefined ? <AssistantMark /> : mark}
      <div className="min-w-0 flex-1">
        {header ? (
          <div className="mb-1 flex min-h-6 flex-wrap items-center gap-x-2 text-xs text-th-hi3">
            {showName ? <span className="font-semibold text-th-hi2">{name ?? strings.chatAssistant}</span> : null}
            {meta}
          </div>
        ) : null}
        <div
          aria-busy={streaming || undefined}
          className={cn('min-w-0 space-y-2.5 text-sm leading-relaxed text-th-hi', !header && 'pt-px', streaming && STREAM_CARET_AFTER)}
        >
          {children}
          {streaming ? <span aria-hidden="true" data-chat-caret="" className={STREAM_CARET} /> : null}
        </div>
        {actions}
      </div>
    </div>
  );
}

/** One action in a TurnActions row. */
export interface TurnAction {
  /** A stable key, also set as data-action. */
  id: string;
  /** The accessible name and tooltip ("Copy", "Edit", "Branch"). */
  label: string;
  /** The icon, 16px (a Lucide icon from the app). */
  icon: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}

export interface TurnActionsProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
  actions: readonly TurnAction[];
  /** The row's accessible name. Default: strings.chatTurnActions ("Message actions"). */
  label?: string;
  /** When the row shows. hover (default): on hover or focus of its turn with a mouse, always on touch. tap: the
   *  same with a mouse; on touch only while the turn root has `data-show-actions` (the app toggles it on a tap of
   *  the turn). always: at every pointer (the last turn of a thread). */
  reveal?: TurnActionsReveal;
}

/** A row of small icon buttons under a turn (Copy, Edit, Branch). On a fine pointer it shows on hover or focus of
 *  its turn; on touch it always shows (or, with `reveal="tap"`, after a tap on the turn) and each button is 44px.
 *  No actions renders nothing. */
export function TurnActions({ actions, label, reveal = 'hover', className, ref, ...rest }: TurnActionsProps) {
  const strings = useStrings(CHAT_STRINGS);
  if (actions.length === 0) return null;
  return (
    <div
      ref={ref}
      role="toolbar"
      aria-label={label ?? strings.chatTurnActions}
      data-turn-actions=""
      data-reveal={reveal}
      className={cn('flex items-center gap-0.5', turnActionsRevealClass(reveal), className)}
      {...rest}
    >
      {actions.map((a) => (
        <button
          key={a.id}
          type="button"
          data-action={a.id}
          aria-label={a.label}
          title={a.label}
          disabled={a.disabled}
          onClick={a.onClick}
          className="grid size-8 place-items-center rounded-md text-th-hi3 transition-colors hover:bg-th-elevated hover:text-th-hi focus-visible:outline-2 focus-visible:outline-th-accent disabled:pointer-events-none disabled:text-th-ghost pointer-coarse:size-11 forced-colors:text-[ButtonText]"
        >
          {a.icon}
        </button>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------------
// ChatThinking
// ---------------------------------------------------------------------------------

export interface ChatThinkingProps extends Omit<ComponentPropsWithoutRef<'details'>, 'children' | 'open' | 'onToggle'> {
  /** The `details` element. */
  ref?: Ref<HTMLDetailsElement>;
  /** The thinking text (a Markdown block or plain text). */
  children: ReactNode;
  /** How long the model thought; the summary reads "Thought for {seconds}s". */
  seconds?: number;
  /** Still thinking: the summary reads "Thinking…". */
  streaming?: boolean;
  /** Starts open. Default false. */
  defaultOpen?: boolean;
}

/** The model's thinking, collapsed under one quiet line: "Thinking…" while it streams, "Thought for 4s" after, or
 *  "Thinking" with no duration. Built on Disclosure size sm. */
export function ChatThinking({ children, seconds, streaming = false, defaultOpen = false, className, ref, ...rest }: ChatThinkingProps) {
  const strings = useStrings(CHAT_STRINGS);
  const summary = streaming
    ? strings.chatThinkingLive
    : seconds !== undefined
      ? strings.chatThoughtFor(Math.max(0, Math.round(seconds)))
      : strings.chatThinking;
  return (
    <Disclosure
      ref={ref}
      size="sm"
      defaultOpen={defaultOpen}
      summary={
        <span aria-live={streaming ? 'polite' : undefined} data-shimmer={streaming ? '' : undefined} className={streaming ? 'nish-chat-shimmer' : undefined}>
          {summary}
        </span>
      }
      className={className}
      {...rest}
    >
      <div className="whitespace-pre-wrap border-s-2 border-th-line ps-3 text-xs italic leading-relaxed text-th-hi3 [overflow-wrap:anywhere]">
        {children}
      </div>
    </Disclosure>
  );
}

// ---------------------------------------------------------------------------------
// ToolCallGroup
// ---------------------------------------------------------------------------------

/** One tool call in a ToolCallGroup. */
export interface ToolCall {
  /** Stable key for the row. */
  id: string;
  /** The tool's name, shown in monospace. */
  name: string;
  /** A short line about the input (hidden under 640px). */
  detail?: string;
  /** How long the call took, in milliseconds. */
  ms?: number;
  /** running, ok, error, or waiting (for an approval). */
  state: ToolCallState;
  /** A 14px icon before the name. */
  icon?: ReactNode;
}

export interface ToolCallGroupProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
  /** The calls, in order. With none, nothing renders. */
  calls: readonly ToolCall[];
  /** Starts open. Default false. */
  defaultOpen?: boolean;
  /** quiet (default): a borderless one-line summary with a tool icon, and the list in a soft box that opens with a
   *  height transition. card: the bordered box of earlier versions. */
  variant?: 'quiet' | 'card';
}

function ToolStateGlyph({ state, strings }: { state: ToolCallState; strings: typeof CHAT_STRINGS }) {
  const label =
    state === 'running' ? strings.chatToolRunning : state === 'ok' ? strings.chatToolOk : state === 'error' ? strings.chatToolError : strings.chatToolWaiting;
  const icon =
    state === 'running' ? (
      <LoaderIcon size={14} className="animate-spin text-th-accent motion-reduce:animate-none" />
    ) : state === 'ok' ? (
      <CheckIcon size={14} className="text-th-ok" />
    ) : state === 'error' ? (
      <XIcon size={14} className="text-th-loss" />
    ) : (
      <ClockIcon size={14} className="text-th-warn" />
    );
  return (
    <span className="grid size-4 shrink-0 place-items-center" data-state={state}>
      {icon}
      <span className="sr-only">{label}</span>
    </span>
  );
}

/** The tool calls of one reply, collapsed under "Used 3 tools" (or "Using 3 tools" while any runs) with the total
 *  time. Open, one row per call: icon, monospace name, detail (from 640px), duration and a state glyph with a
 *  screen reader label. The quiet look (default) is a borderless summary line whose list opens with a 200 ms
 *  height transition (none under reduced motion). Renders nothing with no calls. */
export function ToolCallGroup({ calls, defaultOpen = false, variant = 'quiet', className, ref, ...rest }: ToolCallGroupProps) {
  const strings = useStrings(CHAT_STRINGS);
  if (!calls.length) return null;
  const { running, totalMs } = toolCallTotals(calls);
  const label = running ? strings.chatUsingTools(calls.length) : strings.chatUsedTools(calls.length);
  const card = variant === 'card';
  return (
    <div
      ref={ref}
      data-state={running ? 'running' : 'done'}
      data-variant={variant}
      className={cn('min-w-0', card && 'rounded-lg border border-th-line px-3', className)}
      {...rest}
    >
      <Disclosure
        size="sm"
        defaultOpen={defaultOpen}
        summary={
          <span className="flex min-w-0 items-center gap-2">
            {card ? null : running ? (
              <LoaderIcon size={13} aria-hidden="true" className="shrink-0 animate-spin text-th-accent motion-reduce:animate-none" />
            ) : (
              <WrenchIcon size={13} aria-hidden="true" className="shrink-0" />
            )}
            <span className="min-w-0 truncate">{label}</span>
            {totalMs > 0 ? <span className={cn('shrink-0 tabular-nums', card && 'ms-auto')}>{strings.chatSeconds(chatSecondsText(totalMs))}</span> : null}
          </span>
        }
        className={
          card
            ? '[&>div]:-ms-3 [&>div]:-me-3 [&>div]:pb-0 [&>div]:ps-0 [&>div]:pt-0'
            : 'nish-chat-collapse [&>div]:min-h-0 [&>div]:overflow-hidden [&>div]:pb-0 [&>div]:ps-0 [&>div]:pt-0'
        }
      >
        <ul className={card ? 'border-t border-th-line' : 'mt-1 mb-1 overflow-hidden rounded-lg border border-th-line bg-th-surface'}>
          {calls.map((c) => (
            <li key={c.id} data-state={c.state} className="flex min-h-9 min-w-0 items-center gap-2 border-b border-th-line px-3 text-xs last:border-b-0">
              {c.icon != null ? (
                <span aria-hidden="true" className="shrink-0 text-th-hi3 [&>svg]:size-3.5">
                  {c.icon}
                </span>
              ) : null}
              <code className="min-w-0 shrink truncate font-mono text-th-hi">{c.name}</code>
              {c.detail ? <span className="hidden min-w-0 flex-1 truncate text-th-hi3 sm:inline">{c.detail}</span> : null}
              <span className="ms-auto flex shrink-0 items-center gap-2">
                {typeof c.ms === 'number' ? <span className="tabular-nums text-th-hi3">{strings.chatMilliseconds(Math.round(c.ms))}</span> : null}
                <ToolStateGlyph state={c.state} strings={strings} />
              </span>
            </li>
          ))}
        </ul>
      </Disclosure>
    </div>
  );
}

// ---------------------------------------------------------------------------------
// ChatApprovalCard
// ---------------------------------------------------------------------------------

export interface ChatApprovalCardProps extends Omit<ComponentPropsWithoutRef<'div'>, 'title' | 'children'> {
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
  /** The title while pending. Default: strings.chatApprovalWaiting ("Waiting for your approval"). Decided cards
   *  always read Approved, Denied or Expired. */
  title?: ReactNode;
  /** A pill after the title (the action's tier). */
  badge?: ReactNode;
  /** The tool's name, shown in monospace at every width: on its own line under the title under 640px, on the end
   *  side from 640px. */
  tool?: ReactNode;
  /** Label and value rows about the action. */
  lines?: readonly (readonly [ReactNode, ReactNode])[];
  /** Epoch ms when the request expires; a pending card shows "Expires in {m} min". */
  expiresAt?: number;
  /** The clock for the expiry text (epoch ms). Default: the browser's clock, read after mount and every 15
   *  seconds, so the server and the first client render show no expiry text. */
  now?: number;
  /** pending (default), approved, denied or expired. */
  state?: 'pending' | 'approved' | 'denied' | 'expired';
  /** Review handler (opens the approval sheet). Omitted: no Review button. */
  onReview?: () => void;
  /** Deny handler. Omitted: no Deny button. */
  onDeny?: () => void;
  /** Default: strings.chatReview ("Review"). */
  reviewLabel?: ReactNode;
  /** Default: strings.chatDeny ("Deny"). */
  denyLabel?: ReactNode;
}

const CLOCK_MS = 15_000;
/** The Other row's internal value in ChatQuestionCard; never shown. */
const OTHER = '\u0000other';

/** An action waiting for the person's decision, shown in the thread. Pending: a warn border, the title, a badge,
 *  the tool, label and value rows, "Expires in {m} min", and Review (primary) and Deny buttons, 44px on touch.
 *  Approved, denied or expired: muted, the title says so and the buttons are gone. The root carries
 *  `data-state`. */
export function ChatApprovalCard({
  title,
  badge,
  tool,
  lines,
  expiresAt,
  now,
  state = 'pending',
  onReview,
  onDeny,
  reviewLabel,
  denyLabel,
  className,
  ref,
  ...rest
}: ChatApprovalCardProps) {
  const strings = useStrings(CHAT_STRINGS);
  const pending = state === 'pending';
  const [clock, setClock] = useState<number | undefined>(undefined);
  const ticking = pending && expiresAt !== undefined && now === undefined;
  useEffect(() => {
    if (!ticking) return;
    const tick = () => setClock(Date.now());
    // The first read runs right after mount (not during render), so the server and the first client render agree.
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, CLOCK_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [ticking]);
  const at = now ?? clock;
  const minutes = pending && expiresAt !== undefined && at !== undefined ? approvalMinutesLeft(expiresAt, at) : undefined;
  const heading = pending
    ? (title ?? strings.chatApprovalWaiting)
    : state === 'approved'
      ? strings.chatApprovalApproved
      : state === 'denied'
        ? strings.chatApprovalDenied
        : strings.chatApprovalExpired;
  const hasButtons = pending && (!!onReview || !!onDeny);
  return (
    <div
      ref={ref}
      role="group"
      data-state={state}
      className={cn('min-w-0 overflow-hidden rounded-lg border', approvalCardClass(state), className)}
      {...rest}
    >
      <div className={cn('flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 border-b border-th-line px-3 py-2', pending && 'bg-th-warn-soft')}>
        <span className={cn('text-sm font-semibold', pending ? 'text-th-hi' : 'text-th-hi2')}>{heading}</span>
        {badge}
        {tool != null ? <code className="min-w-0 basis-full truncate font-mono text-xs text-th-hi2 sm:ms-auto sm:basis-auto">{tool}</code> : null}
      </div>
      {lines && lines.length ? (
        <dl className="grid grid-cols-[minmax(0,6.5rem)_minmax(0,1fr)] gap-x-3 gap-y-1 px-3 py-2.5 text-xs">
          {lines.map(([k, v], i) => (
            <Fragment key={i}>
              <dt className="min-w-0 text-th-hi3 [overflow-wrap:anywhere]">{k}</dt>
              <dd className={cn('min-w-0 [overflow-wrap:anywhere]', pending ? 'text-th-hi' : 'text-th-hi3')}>{v}</dd>
            </Fragment>
          ))}
        </dl>
      ) : null}
      {hasButtons || minutes !== undefined ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-th-line px-3 py-2">
          {onReview ? (
            <Button variant="primary" size="sm" onClick={onReview}>
              {reviewLabel ?? strings.chatReview}
            </Button>
          ) : null}
          {onDeny ? (
            <Button variant="ghost" size="sm" onClick={onDeny}>
              {denyLabel ?? strings.chatDeny}
            </Button>
          ) : null}
          {minutes !== undefined ? <span className="ms-auto text-xs tabular-nums text-th-hi3">{strings.chatApprovalExpiresIn(minutes)}</span> : null}
        </div>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------------
// ChatResultCard
// ---------------------------------------------------------------------------------

export interface ChatResultCardProps extends Omit<ComponentPropsWithoutRef<'div'>, 'title' | 'children'> {
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
  /** What the result is ("Open pull requests"). */
  title: ReactNode;
  /** A 16px icon before the title. */
  icon?: ReactNode;
  /** Buttons on the end side of the header (Save, Pin). */
  actions?: ReactNode;
  /** The result: a list, a table, a chart. */
  children: ReactNode;
}

/** A tool's result shown inline in a reply: a header with an icon, the title and actions, over the content. */
export function ChatResultCard({ title, icon, actions, children, className, ref, ...rest }: ChatResultCardProps) {
  return (
    <div ref={ref} className={cn('min-w-0 overflow-hidden rounded-lg border border-th-line bg-th-surface', className)} {...rest}>
      <div className="flex min-h-10 min-w-0 items-center gap-2 border-b border-th-line px-3 py-1.5">
        {icon != null ? (
          <span aria-hidden="true" className="shrink-0 text-th-hi3 [&>svg]:size-4">
            {icon}
          </span>
        ) : null}
        <span className="line-clamp-2 min-w-0 flex-1 text-sm font-semibold text-th-hi [overflow-wrap:anywhere]">{title}</span>
        {actions != null ? <span className="flex shrink-0 items-center gap-1">{actions}</span> : null}
      </div>
      <div className="min-w-0 px-3 py-2.5 text-sm text-th-hi2">{children}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------------
// ChatAttachment
// ---------------------------------------------------------------------------------

export interface ChatAttachmentProps extends Omit<ComponentPropsWithoutRef<'div'>, 'title' | 'children'> {
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
  /** What is attached: an image, a PDF, a text file, or a reference to something in the app. Picks the icon. */
  kind: ChatAttachmentKind;
  /** The file name or the thing's title, truncated to one line. */
  title: string;
  /** A quieter line after the title (a size, "as of 3:04 PM"). */
  meta?: ReactNode;
  /** Opens the attachment. Set: the title is a link. */
  href?: string;
  /** A small preview (an image element) shown in place of the icon. */
  thumbnail?: ReactNode;
  /** Shows a remove button (a draft before sending). Its name is strings.chatRemoveAttachment(title). */
  onRemove?: () => void;
  /** Still uploading: a spinner in place of the icon. */
  busy?: boolean;
  /** An error in place of meta (too big, the wrong type); the chip turns red. */
  error?: ReactNode;
}

const ATTACHMENT_ICONS: Record<ChatAttachmentKind, (p: { size?: number }) => ReactNode> = {
  image: ImageIcon,
  pdf: FileIcon,
  text: FileIcon,
  ref: LinkIcon,
};

/** A file or a reference attached to a message: an icon (or a thumbnail), the title on one line, a quieter meta
 *  line or an error, and an optional remove button that is 44px on touch. At most 16rem wide. The root carries
 *  `data-kind`. */
export function ChatAttachment({ kind, title, meta, href, thumbnail, onRemove, busy = false, error, className, ref, ...rest }: ChatAttachmentProps) {
  const strings = useStrings(CHAT_STRINGS);
  const Icon = ATTACHMENT_ICONS[kind];
  const name = href ? (
    <a href={href} className="block truncate text-th-hi hover:text-th-accent hover:underline focus-visible:outline-2 focus-visible:outline-th-accent">
      {title}
    </a>
  ) : (
    <span className="block truncate text-th-hi">{title}</span>
  );
  return (
    <div
      ref={ref}
      data-kind={kind}
      data-state={error != null ? 'error' : busy ? 'busy' : undefined}
      className={cn(
        'inline-flex max-w-64 min-w-0 items-center gap-2 rounded-lg border bg-th-surface py-1 ps-1.5 text-xs',
        onRemove ? 'pe-0.5' : 'pe-2.5',
        error != null ? 'border-th-loss' : 'border-th-line',
        className,
      )}
      {...rest}
    >
      <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-md bg-th-elevated text-th-hi3 [&>img]:size-full [&>img]:object-cover">
        {busy ? <LoaderIcon size={16} className="animate-spin motion-reduce:animate-none" /> : (thumbnail ?? <Icon size={16} />)}
      </span>
      <span className="min-w-0 flex-1">
        {name}
        {error != null ? (
          <span role="alert" className="block truncate text-th-loss">{error}</span>
        ) : meta != null ? (
          <span className="block truncate text-th-hi3">{meta}</span>
        ) : null}
      </span>
      {onRemove ? (
        <button
          type="button"
          aria-label={strings.chatRemoveAttachment(title)}
          title={strings.chatRemoveAttachment(title)}
          onClick={onRemove}
          className="grid size-8 shrink-0 place-items-center rounded-md text-th-hi3 transition-colors hover:bg-th-elevated hover:text-th-hi focus-visible:outline-2 focus-visible:outline-th-accent pointer-coarse:size-11 forced-colors:text-[ButtonText]"
        >
          <XIcon size={14} />
        </button>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------------
// ChatQuestionCard
// ---------------------------------------------------------------------------------

export interface ChatQuestionOption {
  label: string;
  /** A quieter line under the label. */
  description?: string;
}

export interface ChatQuestionCardProps extends Omit<ComponentPropsWithoutRef<'div'>, 'title' | 'children' | 'onSubmit'> {
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
  /** A short label over the question ("Auth method"). */
  header?: ReactNode;
  /** The question itself. */
  question: ReactNode;
  /** The choices, usually 2 to 4. An "Other" row with a text field is always added after them. */
  options: readonly ChatQuestionOption[];
  /** Checkboxes instead of radios. */
  multiSelect?: boolean;
  /** Called with the chosen labels (the Other text in place of "Other"). */
  onSubmit: (answers: string[]) => void;
  /** Skip handler. Omitted: no Skip button. */
  onSkip?: () => void;
  /** Turns the card off (sending the answer). */
  disabled?: boolean;
  /** The answer already given: the card shows it read-only with no buttons. An empty array reads "Skipped". */
  answered?: readonly string[];
}

/** A question from the assistant with choices: a header, the question, options as radios (or checkboxes with
 *  `multiSelect`), an Other row with a text field, and Submit (off until something is chosen) and Skip. Every row
 *  is a 44px target on touch. Answered: the answer read-only. The root carries `data-state`. */
export function ChatQuestionCard({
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
}: ChatQuestionCardProps) {
  const strings = useStrings(CHAT_STRINGS);
  const name = useId();
  const [picked, setPicked] = useState<readonly string[]>([]);
  const [other, setOther] = useState('');
  const answers = questionAnswers(picked, other, OTHER);
  const done = answered !== undefined;
  const toggle = (label: string, on: boolean) =>
    setPicked((cur) => (multiSelect ? (on ? [...cur.filter((x) => x !== label), label] : cur.filter((x) => x !== label)) : on ? [label] : cur));
  const rows = [...options, { label: OTHER, description: undefined }];
  return (
    <div
      ref={ref}
      role="group"
      data-state={done ? 'answered' : 'pending'}
      className={cn('min-w-0 overflow-hidden rounded-lg border', done ? 'border-th-line bg-th-surface' : 'border-th-accent/60 bg-th-surface', className)}
      {...rest}
    >
      <div className="min-w-0 border-b border-th-line px-3 py-2">
        {header != null ? <div className="text-xs font-medium text-th-hi3">{header}</div> : null}
        <div className="text-sm font-semibold text-th-hi [overflow-wrap:anywhere]">{question}</div>
      </div>
      {done ? (
        <div className="px-3 py-2.5 text-sm text-th-hi2 [overflow-wrap:anywhere]">
          {answered.length ? answered.join(', ') : strings.chatQuestionSkipped}
        </div>
      ) : (
        <>
          <div className="flex flex-col py-1">
            {rows.map((o) => {
              const isOther = o.label === OTHER;
              const checked = picked.includes(o.label);
              return (
                <label
                  key={o.label}
                  className={cn(
                    'flex min-h-10 cursor-pointer items-start gap-2.5 px-3 py-2 hover:bg-th-elevated pointer-coarse:min-h-11',
                    disabled && 'pointer-events-none opacity-60',
                  )}
                >
                  <input
                    type={multiSelect ? 'checkbox' : 'radio'}
                    name={name}
                    checked={checked}
                    disabled={disabled}
                    onChange={(e) => toggle(o.label, e.target.checked)}
                    className="mt-0.5 size-4 shrink-0 accent-th-accent"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-th-hi [overflow-wrap:anywhere]">{isOther ? strings.chatQuestionOther : o.label}</span>
                    {o.description ? <span className="block text-xs text-th-hi3 [overflow-wrap:anywhere]">{o.description}</span> : null}
                  </span>
                </label>
              );
            })}
            {picked.includes(OTHER) ? (
              <div className="px-3 pb-2 ps-9">
                <Input
                  value={other}
                  onChange={(e) => setOther(e.target.value)}
                  disabled={disabled}
                  maxLength={2000}
                  aria-label={strings.chatQuestionOther}
                  placeholder={strings.chatQuestionOtherPlaceholder}
                />
              </div>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-th-line px-3 py-2">
            <Button variant="primary" size="sm" disabled={disabled || answers.length === 0} onClick={() => onSubmit(answers)}>
              {strings.chatQuestionSubmit}
            </Button>
            {onSkip ? (
              <Button variant="ghost" size="sm" disabled={disabled} onClick={onSkip}>
                {strings.chatQuestionSkip}
              </Button>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------
// ChatComposer
// ---------------------------------------------------------------------------------

export interface ChatComposerProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'defaultValue' | 'onChange' | 'placeholder'> {
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
  /** The textarea, to focus it. */
  textareaRef?: Ref<HTMLTextAreaElement>;
  /** Controlled text; pair it with onValueChange. */
  value?: string;
  /** Starting text (uncontrolled). */
  defaultValue?: string;
  /** Called with the new text on every change. */
  onValueChange?: (value: string) => void;
  /** Called with the text when the person sends it (Enter or the Send button). Uncontrolled, the box clears. */
  onSend: (text: string) => void;
  /** Called by the Stop button while busy. */
  onStop?: () => void;
  /** A reply is running: the Send button becomes Stop and Enter does not send. */
  busy?: boolean;
  /** Turns the box and its buttons off. */
  disabled?: boolean;
  /** Placeholder text. */
  placeholder?: string;
  /** Chips above the box; a tap puts the text in the box. */
  suggestions?: readonly string[];
  /** The most characters the box takes. Default 100000. */
  maxLength?: number;
  /** The start of the toolbar under the box (attach, a model picker). */
  tools?: ReactNode;
  /** A wrapping row inside the box, above the text (ChatAttachment chips of a draft). */
  attachments?: ReactNode;
  /** The end of the toolbar, before Send. */
  trailing?: ReactNode;
  /** The box's accessible name. Default: strings.chatMessage ("Message"). */
  label?: string;
  /** One row at rest that grows to 8, tighter padding, and the toolbar under the text in the same box: at most
   *  104px tall at rest with tools. Default false (two rows growing to 12). */
  compact?: boolean;
}

/** The message box of a chat: suggestion chips, a textarea that grows up to 12 lines (one row growing to 8 with
 *  `compact`), and a toolbar with slots and the Send button. Enter sends, Shift+Enter adds a line, and Enter while an IME is composing never sends. Send is
 *  off for blank text; while `busy` it becomes Stop. Controlled or uncontrolled; uncontrolled, it clears after a
 *  send. */
export function ChatComposer({
  value,
  defaultValue = '',
  onValueChange,
  onSend,
  onStop,
  busy = false,
  disabled = false,
  placeholder,
  suggestions,
  maxLength = 100_000,
  tools,
  attachments,
  trailing,
  label,
  compact = false,
  textareaRef,
  className,
  ref,
  ...rest
}: ChatComposerProps) {
  const strings = useStrings(CHAT_STRINGS);
  const [inner, setInner] = useState(defaultValue);
  const controlled = value !== undefined;
  const text = controlled ? value : inner;
  const box = useRef<HTMLTextAreaElement | null>(null);
  const composing = useRef(false);

  const change = (next: string) => {
    if (!controlled) setInner(next);
    onValueChange?.(next);
  };
  const send = () => {
    if (!canSendChat(text, busy, disabled)) return;
    onSend(text);
    if (!controlled) setInner('');
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Enter' || e.shiftKey) return;
    // keyCode 229 is the IME's own Enter in browsers that do not set isComposing.
    if (composing.current || e.nativeEvent.isComposing || e.keyCode === 229) return;
    e.preventDefault();
    send();
  };
  const ready = canSendChat(text, busy, disabled);

  return (
    <div
      ref={ref}
      data-state={busy ? 'busy' : 'idle'}
      data-disabled={disabled ? '' : undefined}
      data-compact={compact ? '' : undefined}
      className={cn('flex min-w-0 flex-col gap-2', className)}
      {...rest}
    >
      {suggestions && suggestions.length ? (
        <div role="group" aria-label={strings.chatSuggestions} className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              disabled={disabled}
              onClick={() => {
                change(s);
                box.current?.focus();
              }}
              className="inline-flex min-h-8 max-w-[80vw] shrink-0 items-center truncate rounded-full border border-th-line px-3 text-xs text-th-hi2 transition-colors hover:border-th-accent hover:text-th-accent disabled:pointer-events-none disabled:text-th-ghost pointer-coarse:min-h-11 forced-colors:border-[ButtonText]"
            >
              {s}
            </button>
          ))}
        </div>
      ) : null}
      <div className="min-w-0 rounded-2xl border border-th-line-control bg-th-surface shadow-sm transition-colors focus-within:border-th-accent forced-colors:focus-within:outline-2 forced-colors:focus-within:outline-[Highlight]">
        {attachments != null ? <div data-composer-attachments="" className="flex min-w-0 flex-wrap gap-1.5 px-2 pt-2">{attachments}</div> : null}
        <Textarea
          ref={(node) => {
            box.current = node;
            setRef(textareaRef, node);
          }}
          value={text}
          onChange={(e) => change(e.target.value)}
          onKeyDown={onKeyDown}
          onCompositionStart={() => {
            composing.current = true;
          }}
          onCompositionEnd={() => {
            composing.current = false;
          }}
          rows={compact ? 1 : 2}
          autoGrow={{ maxRows: compact ? 8 : 12 }}
          maxLength={maxLength}
          disabled={disabled}
          placeholder={placeholder}
          aria-label={label ?? strings.chatMessage}
          className={cn(
            'rounded-2xl border-0 bg-transparent hover:border-0 focus:ring-0',
            compact ? 'min-h-0 px-3.5 pt-2.5 pb-1' : 'px-4 pt-3',
          )}
        />
        <div className={cn('flex min-w-0 items-center gap-1', compact ? 'flex-nowrap px-1.5 pb-1.5' : 'flex-wrap px-2 pb-2')}>
          {tools != null ? <div className={cn('flex min-w-0 items-center gap-1', compact ? 'shrink' : 'flex-wrap')}>{tools}</div> : null}
          <div className={cn('ms-auto flex min-w-0 items-center gap-1', compact && 'shrink-0 justify-end')}>
            {trailing}
            {busy ? (
              <IconButton label={strings.chatStop} variant="subtle" onClick={onStop} disabled={!onStop || disabled} className="rounded-full">
                <StopIcon size={16} />
              </IconButton>
            ) : (
              <IconButton
                label={strings.chatSend}
                onClick={send}
                disabled={!ready}
                className={cn('rounded-full', ready && 'bg-th-accent text-th-on-accent hover:bg-th-accent/90 hover:text-th-on-accent')}
              >
                <ArrowUpIcon size={18} />
              </IconButton>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------
// ChatPickerMenu
// ---------------------------------------------------------------------------------

/** One choice in a ChatPickerMenu group. */
export interface ChatPickerOption {
  value: string;
  label: string;
  /** A quieter line under the label. */
  description?: string;
}

/** One group of radio rows in a ChatPickerMenu (a model, an effort). */
export interface ChatPickerGroup {
  /** A stable key. */
  id: string;
  /** The group's heading. */
  label: string;
  /** The chosen value. */
  value: string;
  options: readonly ChatPickerOption[];
  /** Called with the picked value. */
  onChange: (value: string) => void;
}

export interface ChatPickerMenuProps extends Omit<ComponentPropsWithoutRef<'button'>, 'children' | 'onChange' | 'title'> {
  /** The pill button. */
  ref?: Ref<HTMLButtonElement>;
  /** What the pill shows ("Sonnet 5.5 · Med"). */
  label: ReactNode;
  /** The groups of radio rows, in order. */
  groups: readonly ChatPickerGroup[];
  /** The menu's name, and the sheet's title on a phone. Default: strings.chatPickerTitle ("Options"). */
  title?: string;
  /** Turns the pill off. */
  disabled?: boolean;
  /** Closes the menu after a pick. Default true. */
  closeOnPick?: boolean;
}

function PickerGroups({ groups, onPicked }: { groups: readonly ChatPickerGroup[]; onPicked: () => void }) {
  const baseId = useId();
  return (
    <div className="flex flex-col gap-2">
      {groups.map((g, gi) => {
        const headingId = `${baseId}-${gi}`;
        const checkedIndex = Math.max(0, g.options.findIndex((o) => o.value === g.value));
        const pick = (value: string) => {
          if (value !== g.value) g.onChange(value);
          onPicked();
        };
        const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
          const next = pickerMoveIndex(e.key, index, g.options.length);
          if (next !== null) {
            e.preventDefault();
            const rows = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
            rows?.[next]?.focus();
          }
        };
        return (
          <div key={g.id} role="radiogroup" aria-labelledby={headingId} data-group={g.id} className="flex flex-col">
            <div id={headingId} className="px-2 pb-1 pt-1.5 text-xs font-medium text-th-hi3">
              {g.label}
            </div>
            {g.options.map((o, i) => {
              const checked = o.value === g.value;
              return (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  data-value={o.value}
                  data-state={checked ? 'checked' : 'unchecked'}
                  tabIndex={i === checkedIndex ? 0 : -1}
                  data-autofocus={gi === 0 && i === checkedIndex ? '' : undefined}
                  onClick={() => pick(o.value)}
                  onKeyDown={(e) => onKeyDown(e, i)}
                  className={cn(
                    'flex min-h-9 w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-start transition-colors hover:bg-th-overlay focus-visible:outline-2 focus-visible:outline-th-accent pointer-coarse:min-h-11',
                    checked && 'text-th-hi',
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span className={cn('block text-sm [overflow-wrap:anywhere]', checked ? 'font-medium text-th-hi' : 'text-th-hi2')}>{o.label}</span>
                    {o.description ? <span className="block text-xs text-th-hi3 [overflow-wrap:anywhere]">{o.description}</span> : null}
                  </span>
                  <span aria-hidden="true" className="grid size-4 shrink-0 place-items-center text-th-accent forced-colors:text-[Highlight]">
                    {checked ? <CheckIcon size={16} /> : null}
                  </span>
                </button>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

/** A small pill in a composer toolbar that shows the current choices ("Sonnet 5.5 · Med") and opens a menu of
 *  radio groups: a Popover on screens from 768px, a bottom sheet (Drawer) below. Rows are 44px on touch; arrows
 *  move within a group, Enter or Space picks, Escape closes. */
export function ChatPickerMenu({ label, groups, title, disabled = false, closeOnPick = true, className, ref, onClick, ...rest }: ChatPickerMenuProps) {
  const strings = useStrings(CHAT_STRINGS);
  const [open, setOpen] = useState(false);
  const narrow = useNarrow();
  const anchor = useRef<HTMLButtonElement | null>(null);
  const name = title ?? strings.chatPickerTitle;
  const onPicked = () => {
    if (closeOnPick) setOpen(false);
  };
  const body = <PickerGroups groups={groups} onPicked={onPicked} />;
  return (
    <>
      <button
        {...rest}
        ref={(node) => {
          anchor.current = node;
          setRef(ref, node);
        }}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        data-state={open ? 'open' : 'closed'}
        disabled={disabled}
        onClick={(e) => {
          onClick?.(e);
          if (!e.defaultPrevented) setOpen((o) => !o);
        }}
        className={cn(
          'inline-flex h-8 max-w-full min-w-0 items-center gap-1 rounded-full px-2.5 text-xs font-medium text-th-hi2 transition-colors hover:bg-th-elevated hover:text-th-hi focus-visible:outline-2 focus-visible:outline-th-accent disabled:pointer-events-none disabled:text-th-ghost pointer-coarse:h-auto pointer-coarse:min-h-11 data-[state=open]:bg-th-elevated forced-colors:border forced-colors:border-[ButtonText]',
          className,
        )}
      >
        <span className="min-w-0 truncate">{label}</span>
        <ChevronDownIcon size={14} aria-hidden="true" className="shrink-0 text-th-hi3" />
      </button>
      {narrow ? (
        <Drawer open={open} onOpenChange={setOpen} side="bottom" size="sm" title={name}>
          {body}
        </Drawer>
      ) : (
        <Popover open={open} onOpenChange={(o) => setOpen(o)} anchor={anchor} side="top" align="end" width={288} aria-label={name} className="p-1.5">
          {body}
        </Popover>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------------
// ChatVoiceButton
// ---------------------------------------------------------------------------------

/** A press shorter than this is a tap: it toggles listening instead of holding. */
const TAP_MS = 300;

export interface ChatVoiceButtonProps extends Omit<ComponentPropsWithoutRef<'button'>, 'children' | 'onChange'> {
  /** The button. */
  ref?: Ref<HTMLButtonElement>;
  /** Called as words arrive: `final` false is the phrase so far (replace the last interim text), true a finished
   *  phrase to keep. Fill the composer with it; never send by voice. */
  onText: (text: string, final: boolean) => void;
  /** Turns the button off. */
  disabled?: boolean;
  /** The language to hear. Default: the page's `lang`. */
  lang?: string;
  /** A line shown under the button the first time it listens (where the audio goes). Stop passing it once
   *  `onNoticeSeen` has fired. */
  notice?: string;
  /** Called once, when the notice was shown. */
  onNoticeSeen?: () => void;
}

/** A mic button for dictation into a composer. Hold to talk (press starts, release stops); a tap under 300 ms
 *  starts listening until the next tap. While listening: a pulsing accent ring (a still ring under reduced
 *  motion) and `aria-pressed`. 44px on touch. Renders nothing where the browser has no speech recognition (decided
 *  after mount, so it never mismatches the server HTML). */
export function ChatVoiceButton({
  onText,
  disabled = false,
  lang,
  notice,
  onNoticeSeen,
  className,
  ref,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  onClick,
  ...rest
}: ChatVoiceButtonProps) {
  const strings = useStrings(CHAT_STRINGS);
  const { supported, listening, start, stop } = useDictation({ lang, onText });
  const pressedAt = useRef<number | null>(null);
  const latched = useRef(false);
  // Each start is a session; the notice belongs to the session it was first shown in.
  const [session, setSession] = useState(0);
  const [noticeSession, setNoticeSession] = useState(-1);
  const noticeSeen = useRef(false);

  useEffect(() => {
    if (!listening) latched.current = false;
  }, [listening]);

  // Turning the button off (the composer started sending) ends a session in progress.
  useEffect(() => {
    if (disabled && listening) {
      latched.current = false;
      pressedAt.current = null;
      stop();
    }
  }, [disabled, listening, stop]);

  const begin = () => {
    const next = session + 1;
    setSession(next);
    if (notice && !noticeSeen.current) {
      noticeSeen.current = true;
      setNoticeSession(next);
      onNoticeSeen?.();
    }
    start();
  };
  const showNotice = listening && noticeSession === session;

  const end = useCallback(() => {
    latched.current = false;
    pressedAt.current = null;
    stop();
  }, [stop]);

  if (!supported) return null;

  return (
    <span className="relative inline-flex">
      <button
        {...rest}
        ref={ref}
        type="button"
        aria-label={strings.chatVoiceDictate}
        title={strings.chatVoiceHint}
        aria-pressed={listening}
        data-state={listening ? 'active' : 'inactive'}
        disabled={disabled}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          onPointerDown?.(e);
          if (e.defaultPrevented || disabled || e.button !== 0) return;
          if (listening && latched.current) {
            // A tap while latched: stop.
            end();
            pressedAt.current = -1;
            return;
          }
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Not capturable (a synthetic event).
          }
          pressedAt.current = Date.now();
          begin();
        }}
        onPointerUp={(e) => {
          onPointerUp?.(e);
          const at = pressedAt.current;
          pressedAt.current = null;
          if (at === null || at === -1) return;
          if (Date.now() - at < TAP_MS) latched.current = true;
          else end();
        }}
        onPointerCancel={(e) => {
          onPointerCancel?.(e);
          if (pressedAt.current !== null && pressedAt.current !== -1) end();
          pressedAt.current = null;
        }}
        onClick={(e) => {
          onClick?.(e);
          // Keyboard (Enter or Space) clicks have detail 0: toggle. Pointer clicks were handled above.
          if (e.detail !== 0 || e.defaultPrevented) return;
          if (listening) end();
          else {
            latched.current = true;
            begin();
          }
        }}
        className={cn(
          'grid size-9 shrink-0 touch-none select-none place-items-center rounded-lg text-th-hi2 transition-colors hover:bg-th-elevated hover:text-th-hi focus-visible:outline-2 focus-visible:outline-th-accent disabled:pointer-events-none disabled:text-th-ghost pointer-coarse:size-11 forced-colors:text-[ButtonText]',
          listening &&
            'rounded-full bg-th-accent-soft text-th-accent ring-2 ring-th-accent hover:bg-th-accent-soft hover:text-th-accent animate-[nish-chat-listen_1.4s_ease-out_infinite] motion-reduce:animate-none forced-colors:outline forced-colors:outline-2 forced-colors:outline-[Highlight]',
          className,
        )}
      >
        <MicIcon size={18} />
      </button>
      {listening ? (
        <span role="status" className="sr-only">
          {strings.chatVoiceListening}
        </span>
      ) : null}
      {showNotice && notice ? (
        <span
          data-voice-notice=""
          className="absolute bottom-full start-0 z-[var(--nish-z-tooltip,60)] mb-2 w-max max-w-[min(18rem,80vw)] rounded-md border border-th-line bg-th-elevated px-2.5 py-1.5 text-xs text-th-hi2 shadow-pop"
        >
          {notice}
        </span>
      ) : null}
    </span>
  );
}

// ---------------------------------------------------------------------------------
// ChatStarter
// ---------------------------------------------------------------------------------

/** One card in a ChatStarter group. */
export interface ChatStarterItem {
  id: string;
  title: string;
  /** A quieter line, clamped to two lines. */
  description?: string;
  /** A 16px icon before the title. */
  icon?: ReactNode;
  onSelect: () => void;
}

/** One labelled group of cards in a ChatStarter. */
export interface ChatStarterGroup {
  label: string;
  items: readonly ChatStarterItem[];
}

export interface ChatStarterProps extends Omit<ComponentPropsWithoutRef<'div'>, 'title' | 'children'> {
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
  /** The heading ("What can I help with?"). */
  title: ReactNode;
  /** A quieter line under the heading. */
  subtitle?: ReactNode;
  /** Groups of cards (prompts to try, skills). Empty groups are skipped. */
  groups?: readonly ChatStarterGroup[];
  /** Under the groups (a "Browse all" link, the composer). */
  children?: ReactNode;
}

/** The start screen of an empty chat: a centered heading, an optional subtitle, and groups of cards in one column
 *  under 640px and two from 640px. Cards are 44px or taller with a two-line clamp. */
export function ChatStarter({ title, subtitle, groups = [], children, className, ref, ...rest }: ChatStarterProps) {
  const baseId = useId();
  return (
    <div ref={ref} className={cn('mx-auto flex w-full max-w-2xl min-w-0 flex-col gap-5', className)} {...rest}>
      <div className="text-center">
        <h2 className="text-xl font-semibold text-th-hi [overflow-wrap:anywhere] sm:text-2xl">{title}</h2>
        {subtitle != null ? <p className="mt-1 text-sm text-th-hi3">{subtitle}</p> : null}
      </div>
      {groups
        .filter((g) => g.items.length > 0)
        .map((g, gi) => (
          <section key={`${gi}-${g.label}`} aria-labelledby={`${baseId}-${gi}`} className="min-w-0">
            <h3 id={`${baseId}-${gi}`} className="mb-2 text-xs font-medium text-th-hi3">
              {g.label}
            </h3>
            <ul className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
              {g.items.map((it) => (
                <li key={it.id} className="min-w-0">
                  <button
                    type="button"
                    data-item={it.id}
                    onClick={it.onSelect}
                    className="flex h-full min-h-11 w-full min-w-0 items-start gap-2.5 rounded-xl border border-th-line bg-th-surface px-3 py-2.5 text-start transition-colors hover:border-th-line-strong hover:bg-th-elevated focus-visible:outline-2 focus-visible:outline-th-accent forced-colors:border-[ButtonText]"
                  >
                    {it.icon != null ? (
                      <span aria-hidden="true" className="mt-0.5 shrink-0 text-th-hi3 [&>svg]:size-4">
                        {it.icon}
                      </span>
                    ) : null}
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-sm font-medium text-th-hi [overflow-wrap:anywhere]">{it.title}</span>
                      {it.description ? <span className="mt-0.5 line-clamp-2 text-xs text-th-hi3 [overflow-wrap:anywhere]">{it.description}</span> : null}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      {children}
    </div>
  );
}

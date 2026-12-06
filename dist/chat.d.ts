import * as react from 'react';
import { ComponentPropsWithoutRef, Ref, ReactNode } from 'react';
export { P as PaperclipIcon } from './icons-CJiTO8aJ.js';

/** The state of one tool call in a ToolCallGroup. */
type ToolCallState = 'running' | 'ok' | 'error' | 'waiting';
/** What a ToolCallGroup's summary needs from its calls: whether any is still running and the total time. */
declare function toolCallTotals(calls: readonly {
    ms?: number;
    state: ToolCallState;
}[]): {
    running: boolean;
    totalMs: number;
};
/** Milliseconds as seconds with one decimal (`1234` is `'1.2'`), the ToolCallGroup total. */
declare function chatSecondsText(ms: number): string;
/** Whole minutes left until `expiresAt`, rounded up and never below 0: 30 seconds left is 1, an expired one 0. */
declare function approvalMinutesLeft(expiresAt: number, now: number): number;
/** True when a ChatComposer may send this text: not blank, not busy, not disabled. */
declare function canSendChat(text: string, busy: boolean, disabled: boolean): boolean;
/** What a ChatAttachment holds: picks its icon. */
type ChatAttachmentKind = 'image' | 'pdf' | 'text' | 'ref';
/** The answers a ChatQuestionCard submits: the picked labels in order, with the Other row replaced by its trimmed
 *  text, or dropped when that text is blank. */
declare function questionAnswers(picked: readonly string[], other: string, otherValue: string): string[];

interface UserTurnProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
    /** The root element. */
    ref?: Ref<HTMLDivElement>;
    /** What the person wrote. */
    children: ReactNode;
    /** A small line under the bubble (a time, "Edited"). */
    when?: ReactNode;
    /** Actions for this message, usually a <TurnActions />, after the `when` line. */
    actions?: ReactNode;
}
/** One message from the person: a bubble on the end side with an optional line under it. */
declare function UserTurn({ children, when, actions, className, ref, ...rest }: UserTurnProps): react.JSX.Element;
interface AssistantMarkProps extends Omit<ComponentPropsWithoutRef<'span'>, 'children'> {
    /** The root element. */
    ref?: Ref<HTMLSpanElement>;
    /** Width and height in px. Default 24. */
    size?: number;
}
/** The assistant's mark: a spark on an accent-soft tile. Decorative (aria-hidden). */
declare function AssistantMark({ size, className, style, ref, ...rest }: AssistantMarkProps): react.JSX.Element;
interface AssistantTurnProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
    /** The root element. */
    ref?: Ref<HTMLDivElement>;
    /** The reply: Markdown, ChatThinking, ToolCallGroup, cards, in order. */
    children: ReactNode;
    /** The name over the reply. Default: strings.chatAssistant ("Assistant"). */
    name?: ReactNode;
    /** A small line after the name (the model, a time, the cost). */
    meta?: ReactNode;
    /** The avatar. Default: <AssistantMark />. */
    mark?: ReactNode;
    /** The reply is still arriving: shows a caret after the last text and sets aria-busy. */
    streaming?: boolean;
    /** Actions for this reply, usually a <TurnActions />, under the content. */
    actions?: ReactNode;
}
/** One reply from the assistant: its mark, a name line and the content column. While `streaming`, a blinking caret
 *  follows the last text (at the end of the last Markdown paragraph) and the content column is aria-busy. */
declare function AssistantTurn({ children, name, meta, mark, streaming, actions, className, ref, ...rest }: AssistantTurnProps): react.JSX.Element;
/** One action in a TurnActions row. */
interface TurnAction {
    /** A stable key, also set as data-action. */
    id: string;
    /** The accessible name and tooltip ("Copy", "Edit", "Branch"). */
    label: string;
    /** The icon, 16px (a Lucide icon from the app). */
    icon: ReactNode;
    onClick: () => void;
    disabled?: boolean;
}
interface TurnActionsProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
    /** The root element. */
    ref?: Ref<HTMLDivElement>;
    actions: readonly TurnAction[];
    /** The row's accessible name. Default: strings.chatTurnActions ("Message actions"). */
    label?: string;
}
/** A row of small icon buttons under a turn (Copy, Edit, Branch). On a fine pointer it shows on hover or focus of
 *  its turn; on touch it always shows and each button is 44px. No actions renders nothing. */
declare function TurnActions({ actions, label, className, ref, ...rest }: TurnActionsProps): react.JSX.Element | null;
interface ChatThinkingProps extends Omit<ComponentPropsWithoutRef<'details'>, 'children' | 'open' | 'onToggle'> {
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
declare function ChatThinking({ children, seconds, streaming, defaultOpen, className, ref, ...rest }: ChatThinkingProps): react.JSX.Element;
/** One tool call in a ToolCallGroup. */
interface ToolCall {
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
interface ToolCallGroupProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
    /** The root element. */
    ref?: Ref<HTMLDivElement>;
    /** The calls, in order. With none, nothing renders. */
    calls: readonly ToolCall[];
    /** Starts open. Default false. */
    defaultOpen?: boolean;
}
/** The tool calls of one reply, collapsed under "Used 3 tools" (or "Using 3 tools" while any runs) with the total
 *  time. Open, one row per call: icon, monospace name, detail (from 640px), duration and a state glyph with a
 *  screen reader label. Renders nothing with no calls. */
declare function ToolCallGroup({ calls, defaultOpen, className, ref, ...rest }: ToolCallGroupProps): react.JSX.Element | null;
interface ChatApprovalCardProps extends Omit<ComponentPropsWithoutRef<'div'>, 'title' | 'children'> {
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
/** An action waiting for the person's decision, shown in the thread. Pending: a warn border, the title, a badge,
 *  the tool, label and value rows, "Expires in {m} min", and Review (primary) and Deny buttons, 44px on touch.
 *  Approved, denied or expired: muted, the title says so and the buttons are gone. The root carries
 *  `data-state`. */
declare function ChatApprovalCard({ title, badge, tool, lines, expiresAt, now, state, onReview, onDeny, reviewLabel, denyLabel, className, ref, ...rest }: ChatApprovalCardProps): react.JSX.Element;
interface ChatResultCardProps extends Omit<ComponentPropsWithoutRef<'div'>, 'title' | 'children'> {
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
declare function ChatResultCard({ title, icon, actions, children, className, ref, ...rest }: ChatResultCardProps): react.JSX.Element;
interface ChatAttachmentProps extends Omit<ComponentPropsWithoutRef<'div'>, 'title' | 'children'> {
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
/** A file or a reference attached to a message: an icon (or a thumbnail), the title on one line, a quieter meta
 *  line or an error, and an optional remove button that is 44px on touch. At most 16rem wide. The root carries
 *  `data-kind`. */
declare function ChatAttachment({ kind, title, meta, href, thumbnail, onRemove, busy, error, className, ref, ...rest }: ChatAttachmentProps): react.JSX.Element;
interface ChatQuestionOption {
    label: string;
    /** A quieter line under the label. */
    description?: string;
}
interface ChatQuestionCardProps extends Omit<ComponentPropsWithoutRef<'div'>, 'title' | 'children' | 'onSubmit'> {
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
declare function ChatQuestionCard({ header, question, options, multiSelect, onSubmit, onSkip, disabled, answered, className, ref, ...rest }: ChatQuestionCardProps): react.JSX.Element;
interface ChatComposerProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'defaultValue' | 'onChange' | 'placeholder'> {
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
}
/** The message box of a chat: suggestion chips, a textarea that grows up to 12 lines, and a toolbar with slots and
 *  the Send button. Enter sends, Shift+Enter adds a line, and Enter while an IME is composing never sends. Send is
 *  off for blank text; while `busy` it becomes Stop. Controlled or uncontrolled; uncontrolled, it clears after a
 *  send. */
declare function ChatComposer({ value, defaultValue, onValueChange, onSend, onStop, busy, disabled, placeholder, suggestions, maxLength, tools, attachments, trailing, label, textareaRef, className, ref, ...rest }: ChatComposerProps): react.JSX.Element;

/** Input longer than this many characters renders as plain preformatted text. */
declare const MARKDOWN_MAX = 200000;
type MarkdownInline = {
    type: 'text';
    text: string;
} | {
    type: 'code';
    text: string;
} | {
    type: 'strong';
    children: MarkdownInline[];
} | {
    type: 'em';
    children: MarkdownInline[];
} | {
    type: 'del';
    children: MarkdownInline[];
}
/** `href` is already vetted by `markdownHref`; a refused link is parsed as its text instead. */
 | {
    type: 'link';
    href: string;
    children: MarkdownInline[];
}
/** `href` is null when the URL is refused; the image is then plain text. */
 | {
    type: 'image';
    href: string | null;
    alt: string;
} | {
    type: 'break';
};
type MarkdownAlign = 'left' | 'center' | 'right' | null;
interface MarkdownListItem {
    /** A task list item: true checked, false unchecked, undefined not a task. */
    checked?: boolean;
    children: MarkdownBlock[];
}
type MarkdownBlock = {
    type: 'paragraph';
    children: MarkdownInline[];
} | {
    type: 'heading';
    level: 1 | 2 | 3 | 4 | 5 | 6;
    children: MarkdownInline[];
} | {
    type: 'code';
    lang: string;
    text: string;
} | {
    type: 'quote';
    children: MarkdownBlock[];
} | {
    type: 'list';
    ordered: boolean;
    start: number;
    tight: boolean;
    items: MarkdownListItem[];
} | {
    type: 'table';
    align: MarkdownAlign[];
    head: MarkdownInline[][];
    rows: MarkdownInline[][][];
} | {
    type: 'rule';
};
/** The parsed source: blocks, or `plain` with the source itself when it is over MARKDOWN_MAX. */
type MarkdownDoc = {
    plain: false;
    blocks: MarkdownBlock[];
} | {
    plain: true;
    text: string;
};
/** A link or image URL Markdown may use: absolute http, https or mailto only, after the same trimming a browser
 *  does. Anything else (relative paths, javascript:, data:, file:) returns null and renders as text. */
declare function markdownHref(url: string): string | null;
/** Parses Markdown source: paragraphs, ATX headings, bullet, number and task lists (nested), fenced and indented
 *  code, block quotes, GFM tables and rules; inline code, bold, italic, strikethrough, links, autolinks and images.
 *  Never throws. */
declare function parseMarkdown(source: string): MarkdownDoc;

interface MarkdownProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
    /** The wrapping `div class="nish-prose"`. */
    ref?: Ref<HTMLDivElement>;
    /** The Markdown text. It may be partial (a reply that is still streaming). Over 200,000 characters it renders
     *  as plain preformatted text. */
    source: string;
    /** Where http and https links open. Default `_blank` (a new tab). */
    linkTarget?: '_blank' | '_self';
}
/** Safe Markdown for chat replies and notes, rendered into `<div class="nish-prose">` by the package's own parser.
 *  Blocks: paragraphs, ATX headings, bullet, number and task lists (nested), fenced code with a language label and
 *  a copy button, indented code, block quotes, GFM tables and rules. Inline: code, bold, italic, strikethrough,
 *  links and autolinks. Raw HTML is shown as text. Links are kept only for http, https and mailto; http and https
 *  links get `rel="noopener noreferrer nofollow"` and a muted `(host)` after text that does not show the host.
 *  Images are never loaded: each is a link "Image: alt" to its URL. Partial input (an unclosed fence or emphasis)
 *  renders without throwing. */
declare function Markdown({ source, linkTarget, className, ref, ...rest }: MarkdownProps): react.JSX.Element;

export { AssistantMark, AssistantTurn, ChatApprovalCard, ChatAttachment, ChatComposer, ChatQuestionCard, ChatResultCard, ChatThinking, MARKDOWN_MAX, Markdown, ToolCallGroup, TurnActions, UserTurn, approvalMinutesLeft, canSendChat, chatSecondsText, markdownHref, parseMarkdown, questionAnswers, toolCallTotals };
export type { AssistantMarkProps, AssistantTurnProps, ChatApprovalCardProps, ChatAttachmentKind, ChatAttachmentProps, ChatComposerProps, ChatQuestionCardProps, ChatQuestionOption, ChatResultCardProps, ChatThinkingProps, MarkdownAlign, MarkdownBlock, MarkdownDoc, MarkdownInline, MarkdownListItem, MarkdownProps, ToolCall, ToolCallGroupProps, ToolCallState, TurnAction, TurnActionsProps, UserTurnProps };

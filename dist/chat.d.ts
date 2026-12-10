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
/** When a TurnActions row shows. hover: on hover or focus of its turn with a fine pointer, always on touch (the
 *  default). tap: the same on a fine pointer; on touch only while the turn root carries `data-show-actions`.
 *  always: at every pointer. */
type TurnActionsReveal = 'hover' | 'tap' | 'always';
/** The classes that show and hide a TurnActions row for its `reveal`. */
declare function turnActionsRevealClass(reveal: TurnActionsReveal): string;
/** The next row index for an arrow key in a ChatPickerMenu group (wraps; Home and End jump), or null for any
 *  other key. */
declare function pickerMoveIndex(key: string, index: number, count: number): number | null;

interface UserTurnProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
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
declare function UserTurn({ children, when, actions, animate, className, ref, ...rest }: UserTurnProps): react.JSX.Element;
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
declare function AssistantTurn({ children, name, meta, mark, streaming, actions, animate, className, ref, ...rest }: AssistantTurnProps): react.JSX.Element;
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
    /** When the row shows. hover (default): on hover or focus of its turn with a mouse, always on touch. tap: the
     *  same with a mouse; on touch only while the turn root has `data-show-actions` (the app toggles it on a tap of
     *  the turn). always: at every pointer (the last turn of a thread). */
    reveal?: TurnActionsReveal;
}
/** A row of small icon buttons under a turn (Copy, Edit, Branch). On a fine pointer it shows on hover or focus of
 *  its turn; on touch it always shows (or, with `reveal="tap"`, after a tap on the turn) and each button is 44px.
 *  No actions renders nothing. */
declare function TurnActions({ actions, label, reveal, className, ref, ...rest }: TurnActionsProps): react.JSX.Element | null;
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
    /** quiet (default): a borderless one-line summary with a tool icon, and the list in a soft box that opens with a
     *  height transition. card: the bordered box of earlier versions. */
    variant?: 'quiet' | 'card';
}
/** The tool calls of one reply, collapsed under "Used 3 tools" (or "Using 3 tools" while any runs) with the total
 *  time. Open, one row per call: icon, monospace name, detail (from 640px), duration and a state glyph with a
 *  screen reader label. The quiet look (default) is a borderless summary line whose list opens with a 200 ms
 *  height transition (none under reduced motion). Renders nothing with no calls. */
declare function ToolCallGroup({ calls, defaultOpen, variant, className, ref, ...rest }: ToolCallGroupProps): react.JSX.Element | null;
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
    /** One row at rest that grows to 8, tighter padding, and the toolbar under the text in the same box: at most
     *  104px tall at rest with tools. Default false (two rows growing to 12). */
    compact?: boolean;
}
/** The message box of a chat: suggestion chips, a textarea that grows up to 12 lines (one row growing to 8 with
 *  `compact`), and a toolbar with slots and the Send button. Enter sends, Shift+Enter adds a line, and Enter while an IME is composing never sends. Send is
 *  off for blank text; while `busy` it becomes Stop. Controlled or uncontrolled; uncontrolled, it clears after a
 *  send. */
declare function ChatComposer({ value, defaultValue, onValueChange, onSend, onStop, busy, disabled, placeholder, suggestions, maxLength, tools, attachments, trailing, label, compact, textareaRef, className, ref, ...rest }: ChatComposerProps): react.JSX.Element;
/** One choice in a ChatPickerMenu group. */
interface ChatPickerOption {
    value: string;
    label: string;
    /** A quieter line under the label. */
    description?: string;
}
/** One group of radio rows in a ChatPickerMenu (a model, an effort). */
interface ChatPickerGroup {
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
interface ChatPickerMenuProps extends Omit<ComponentPropsWithoutRef<'button'>, 'children' | 'onChange' | 'title'> {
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
/** A small pill in a composer toolbar that shows the current choices ("Sonnet 5.5 · Med") and opens a menu of
 *  radio groups: a Popover on screens from 768px, a bottom sheet (Drawer) below. Rows are 44px on touch; arrows
 *  move within a group, Enter or Space picks, Escape closes. */
declare function ChatPickerMenu({ label, groups, title, disabled, closeOnPick, className, ref, onClick, ...rest }: ChatPickerMenuProps): react.JSX.Element;
interface ChatVoiceButtonProps extends Omit<ComponentPropsWithoutRef<'button'>, 'children' | 'onChange'> {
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
declare function ChatVoiceButton({ onText, disabled, lang, notice, onNoticeSeen, className, ref, onPointerDown, onPointerUp, onPointerCancel, onClick, ...rest }: ChatVoiceButtonProps): react.JSX.Element | null;
/** One card in a ChatStarter group. */
interface ChatStarterItem {
    id: string;
    title: string;
    /** A quieter line, clamped to two lines. */
    description?: string;
    /** A 16px icon before the title. */
    icon?: ReactNode;
    onSelect: () => void;
}
/** One labelled group of cards in a ChatStarter. */
interface ChatStarterGroup {
    label: string;
    items: readonly ChatStarterItem[];
}
interface ChatStarterProps extends Omit<ComponentPropsWithoutRef<'div'>, 'title' | 'children'> {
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
declare function ChatStarter({ title, subtitle, groups, children, className, ref, ...rest }: ChatStarterProps): react.JSX.Element;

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
/** `href` is already vetted by `markdownHref`, or is a same-page `#/...` route from `resolveHref`; a refused link
 *  is parsed as its text instead. */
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
}
/** `lang` is the first word of the fence's info string; `info` is the whole info string (`ts title="a.ts"`),
 *  empty for indented code. */
 | {
    type: 'code';
    lang: string;
    info: string;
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
/** Options for `parseMarkdown` and `parseInline`. */
interface MarkdownParseOptions {
    /** Called only for a link URL that `markdownHref` refuses (`note:abc`, a relative path). A result that starts
     *  with `#/` and has no whitespace or control character becomes a same-tab link; anything else (null, another
     *  scheme, `javascript:`) leaves the link as its text. Images ignore it. */
    resolveHref?: (url: string) => string | null;
}
/** The file name a fenced code block's info string names, or null: `title="x"`, `title=x`, `path=x`, `file=x`, or
 *  the whole info string when it is one token with a dot and an extension of 1-8 letters (`notes.md`,
 *  `src/a.ts`). `ts` and `js {1,3}` are null. */
declare function markdownCodeFile(info: string): string | null;
/** The text of Markdown for reading aloud: every block's text on its own line, code blocks replaced by `codeBlock`
 *  (default "Code block."), links as their text, images as their alt text. At most 20,000 characters. */
declare function markdownPlainText(source: string, options?: {
    codeBlock?: string;
}): string;
/** Parses Markdown source: paragraphs, ATX headings, bullet, number and task lists (nested), fenced and indented
 *  code, block quotes, GFM tables and rules; inline code, bold, italic, strikethrough, links, autolinks and images.
 *  Never throws. */
declare function parseMarkdown(source: string, opts?: MarkdownParseOptions): MarkdownDoc;

interface MarkdownProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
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
interface MarkdownCodeBlockInfo {
    /** The first word of the info string (`ts`), or `''`. */
    lang: string;
    /** The whole info string (`ts title="src/a.ts"`), or `''`. */
    info: string;
    /** The code. */
    text: string;
    /** The file name the info string names, or null. */
    file: string | null;
}
/** Safe Markdown for chat replies and notes, rendered into `<div class="nish-prose">` by the package's own parser.
 *  Blocks: paragraphs, ATX headings, bullet, number and task lists (nested), fenced code highlighted by
 *  `highlightCode` with a language (or file name) label and a copy button, scrolling inside itself; indented code, block quotes, GFM tables and rules. Inline: code, bold, italic, strikethrough,
 *  links and autolinks. Raw HTML is shown as text. Links are kept only for http, https and mailto (plus the `#/...`
 *  routes `resolveHref` gives); http and https
 *  links get `rel="noopener noreferrer nofollow"` and a muted `(host)` after text that does not show the host.
 *  Images are never loaded: each is a link "Image: alt" to its URL. Partial input (an unclosed fence or emphasis)
 *  renders without throwing. */
declare function Markdown({ source, linkTarget, renderCode, resolveHref, className, ref, ...rest }: MarkdownProps): react.JSX.Element;

/** What a piece of highlighted code is. `null` in a token means plain text. */
type TokenKind = 'keyword' | 'string' | 'number' | 'comment' | 'function' | 'type' | 'operator' | 'punct' | 'tag' | 'attr' | 'meta' | 'inserted' | 'deleted';
/** One run of highlighted code: its kind (null for plain) and its text. The values joined give back the input. */
interface HighlightToken {
    t: TokenKind | null;
    v: string;
}
/** Input longer than this many characters comes back as one plain token. */
declare const HIGHLIGHT_MAX = 50000;
/** The role classes for each token kind. Kinds not listed inherit the block's text color. */
declare const HIGHLIGHT_CLASSES: Partial<Record<TokenKind, string>>;
/** The highlighter's name for a language word (`ts` → `js`, `yml` → `yaml`), or null when it is not known. */
declare function highlightLanguage(lang: string): string | null;
/** Splits code into tokens for `lang` (ts/js/tsx/jsx, json, python, bash/sh/powershell, css, html/xml, yaml, sql,
 *  go, rust, diff, markdown and their common aliases). Unknown languages and input over 50,000 characters come back
 *  as one plain token. Linear time; safe on partial input. */
declare function highlightCode(lang: string, text: string): HighlightToken[];

/** How a file is shown: its tile icon and the viewer's mode. */
type ChatFileKind = 'markdown' | 'code' | 'text' | 'image' | 'pdf' | 'data' | 'other';
/** The kind of a file from its name and, when given, its MIME type: `markdown | code | text | image | pdf | data |
 *  other`. The MIME type wins for images, PDFs, Markdown, JSON and plain text; otherwise the extension decides. */
declare function fileKindOf(name: string, mime?: string | null): ChatFileKind;
/** The highlighter's language word for a file name (`a.ts` → `ts`, `run.sh` → `bash`), or `''` when the
 *  extension has no highlighter. */
declare function fileLangOf(name: string): string;
/** The short label of a file's type for a tile's meta line: the extension upper-cased (`MD`, `JSON`) when it has
 *  one of at most 5 characters, else `''`. */
declare function fileExtLabel(name: string): string;

interface ChatFileTileProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'title'> {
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
declare function ChatFileTile({ name, mime, size, kind: kindProp, thumbnail, onOpen, href, busy, error, onRemove, label, className, ref, ...rest }: ChatFileTileProps): react.JSX.Element;

/** FileViewer shows at most this many characters of text; the rest is cut with a note. */
declare const FILE_VIEWER_MAX = 200000;
interface FileViewerProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'title'> {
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
declare function FileViewer({ name, kind: kindProp, lang, text, src, downloadHref, size, loading, error, actions, className, ref, ...rest }: FileViewerProps): react.JSX.Element;
interface FileViewerSheetProps extends Omit<FileViewerProps, 'ref' | 'actions'> {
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
declare function FileViewerSheet({ open, onOpenChange, actions, copy, ...viewer }: FileViewerSheetProps): react.JSX.Element;

/** Dictation stops by itself after this long. */
declare const DICTATION_MAX_MS = 30000;
interface DictationOptions {
    /** The language to hear (a BCP 47 tag). Default: the page's `lang`, else the browser's language. */
    lang?: string;
    /** Called as words arrive. `final` false: the phrase heard so far, which replaces the previous interim text.
     *  `final` true: a finished phrase to keep. */
    onText: (text: string, final: boolean) => void;
}
interface Dictation {
    /** The browser offers speech recognition. False on the server and until mounted. */
    supported: boolean;
    /** Listening right now. */
    listening: boolean;
    /** On-device recognition was asked for (the browser has `processLocally`); null until the first start. */
    onDevice: boolean | null;
    /** Starts listening. Call it only from a user gesture (a click or a pointer press): the hook never starts by
     *  itself. Does nothing when unsupported or already listening. */
    start: () => void;
    /** Stops listening; words still in flight arrive as a final phrase. */
    stop: () => void;
    /** The last error code from the browser (`not-allowed`, `no-speech`, `network`), cleared on the next start. */
    error: string | null;
}
/** Push-to-talk dictation over the browser's SpeechRecognition. Interim results on; on-device recognition asked
 *  for where the browser offers it (`processLocally`); stops after 30 seconds, on `end`, or on unmount. It only
 *  hears: what to do with the text is the app's (a chat composer fills its box and never sends by itself). */
declare function useDictation({ lang, onText }: DictationOptions): Dictation;
interface Speech {
    /** The browser can read text aloud. False on the server and until mounted. */
    supported: boolean;
    /** Reading right now (this hook's text). */
    speaking: boolean;
    /** Reads the text aloud, cutting off anything already being read. */
    speak: (text: string) => void;
    /** Stops reading. */
    stop: () => void;
}
/** The voice to read with: an on-device (`localService`) voice in the page's language first, then any voice in
 *  that language, else null (the browser's default). */
declare function pickSpeechVoice<V extends {
    lang: string;
    localService: boolean;
}>(voices: readonly V[], lang: string): V | null;
/** Read aloud over the browser's speechSynthesis, preferring an on-device voice in the page's language. Cancels
 *  what it is reading when the component unmounts. */
declare function useSpeech(): Speech;

export { AssistantMark, AssistantTurn, ChatApprovalCard, ChatAttachment, ChatComposer, ChatFileTile, ChatPickerMenu, ChatQuestionCard, ChatResultCard, ChatStarter, ChatThinking, ChatVoiceButton, DICTATION_MAX_MS, FILE_VIEWER_MAX, FileViewer, FileViewerSheet, HIGHLIGHT_CLASSES, HIGHLIGHT_MAX, MARKDOWN_MAX, Markdown, ToolCallGroup, TurnActions, UserTurn, approvalMinutesLeft, canSendChat, chatSecondsText, fileExtLabel, fileKindOf, fileLangOf, highlightCode, highlightLanguage, markdownCodeFile, markdownHref, markdownPlainText, parseMarkdown, pickSpeechVoice, pickerMoveIndex, questionAnswers, toolCallTotals, turnActionsRevealClass, useDictation, useSpeech };
export type { AssistantMarkProps, AssistantTurnProps, ChatApprovalCardProps, ChatAttachmentKind, ChatAttachmentProps, ChatComposerProps, ChatFileKind, ChatFileTileProps, ChatPickerGroup, ChatPickerMenuProps, ChatPickerOption, ChatQuestionCardProps, ChatQuestionOption, ChatResultCardProps, ChatStarterGroup, ChatStarterItem, ChatStarterProps, ChatThinkingProps, ChatVoiceButtonProps, Dictation, DictationOptions, FileViewerProps, FileViewerSheetProps, HighlightToken, MarkdownAlign, MarkdownBlock, MarkdownCodeBlockInfo, MarkdownDoc, MarkdownInline, MarkdownListItem, MarkdownParseOptions, MarkdownProps, Speech, TokenKind, ToolCall, ToolCallGroupProps, ToolCallState, TurnAction, TurnActionsProps, TurnActionsReveal, UserTurnProps };

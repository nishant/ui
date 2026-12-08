// Pure helpers for the chat kit (nish-ui/chat): no directive, no React runtime import, so a server component can
// call them.

/** The state of one tool call in a ToolCallGroup. */
export type ToolCallState = 'running' | 'ok' | 'error' | 'waiting';

/** What a ToolCallGroup's summary needs from its calls: whether any is still running and the total time. */
export function toolCallTotals(calls: readonly { ms?: number; state: ToolCallState }[]): { running: boolean; totalMs: number } {
  let running = false;
  let totalMs = 0;
  for (const c of calls) {
    if (c.state === 'running') running = true;
    if (typeof c.ms === 'number' && Number.isFinite(c.ms) && c.ms > 0) totalMs += c.ms;
  }
  return { running, totalMs };
}

/** Milliseconds as seconds with one decimal (`1234` is `'1.2'`), the ToolCallGroup total. */
export function chatSecondsText(ms: number): string {
  return (Math.max(0, Number.isFinite(ms) ? ms : 0) / 1000).toFixed(1);
}

/** Whole minutes left until `expiresAt`, rounded up and never below 0: 30 seconds left is 1, an expired one 0. */
export function approvalMinutesLeft(expiresAt: number, now: number): number {
  const left = expiresAt - now;
  if (!Number.isFinite(left) || left <= 0) return 0;
  return Math.ceil(left / 60_000);
}

/** True when a ChatComposer may send this text: not blank, not busy, not disabled. */
export function canSendChat(text: string, busy: boolean, disabled: boolean): boolean {
  return !busy && !disabled && text.trim() !== '';
}

/** The blinking caret of a streaming AssistantTurn. Applied to the content column, whose last child is the
 *  caret element: when the child right before it is a Markdown block, the caret is drawn after that block's last
 *  element (so it sits at the end of the last paragraph) and the caret element hides; otherwise the caret
 *  element shows after the children. */
export const STREAM_CARET_AFTER =
  "[&>.nish-prose:nth-last-child(2)>:last-child]:after:ms-0.5 [&>.nish-prose:nth-last-child(2)>:last-child]:after:inline-block [&>.nish-prose:nth-last-child(2)>:last-child]:after:h-[1em] [&>.nish-prose:nth-last-child(2)>:last-child]:after:w-[0.45em] [&>.nish-prose:nth-last-child(2)>:last-child]:after:translate-y-[0.15em] [&>.nish-prose:nth-last-child(2)>:last-child]:after:rounded-[1px] [&>.nish-prose:nth-last-child(2)>:last-child]:after:bg-th-accent [&>.nish-prose:nth-last-child(2)>:last-child]:after:content-[''] [&>.nish-prose:nth-last-child(2)>:last-child]:after:animate-pulse motion-reduce:[&>.nish-prose:nth-last-child(2)>:last-child]:after:animate-none forced-colors:[&>.nish-prose:nth-last-child(2)>:last-child]:after:bg-[CanvasText]";

/** The caret element after plain children; hidden when a Markdown block comes right before it. */
export const STREAM_CARET =
  'ms-0.5 inline-block h-[1em] w-[0.45em] translate-y-[0.15em] rounded-[1px] bg-th-accent animate-pulse motion-reduce:animate-none forced-colors:bg-[CanvasText] [.nish-prose+&]:hidden';

/** The look of a ChatApprovalCard by state: a warn border while pending, muted once decided. */
export function approvalCardClass(state: 'pending' | 'approved' | 'denied' | 'expired'): string {
  return state === 'pending'
    ? 'border-th-warn/60 bg-th-surface forced-colors:border-[Highlight]'
    : 'border-th-line bg-th-surface text-th-hi3';
}

/** What a ChatAttachment holds: picks its icon. */
export type ChatAttachmentKind = 'image' | 'pdf' | 'text' | 'ref';

/** The answers a ChatQuestionCard submits: the picked labels in order, with the Other row replaced by its trimmed
 *  text, or dropped when that text is blank. */
export function questionAnswers(picked: readonly string[], other: string, otherValue: string): string[] {
  const out: string[] = [];
  for (const p of picked) {
    if (p !== otherValue) out.push(p);
    else if (other.trim()) out.push(other.trim());
  }
  return out;
}

/** The enter motion of a turn that arrives after the thread loaded (UserTurn and AssistantTurn `animate`): a
 *  180 ms fade with a 6px rise, off under reduced motion. */
export const CHAT_ENTER = 'animate-[nish-chat-enter_180ms_var(--nish-ease-out,ease-out)_both] motion-reduce:animate-none';

/** When a TurnActions row shows. hover: on hover or focus of its turn with a fine pointer, always on touch (the
 *  default). tap: the same on a fine pointer; on touch only while the turn root carries `data-show-actions`.
 *  always: at every pointer. */
export type TurnActionsReveal = 'hover' | 'tap' | 'always';

/** The classes that show and hide a TurnActions row for its `reveal`. */
export function turnActionsRevealClass(reveal: TurnActionsReveal): string {
  if (reveal === 'always') return '';
  const fine = 'transition-opacity pointer-fine:opacity-0 pointer-fine:group-hover/turn:opacity-100 pointer-fine:focus-within:opacity-100';
  return reveal === 'tap' ? `${fine} pointer-coarse:hidden pointer-coarse:group-data-[show-actions]/turn:flex` : fine;
}

/** The next row index for an arrow key in a ChatPickerMenu group (wraps; Home and End jump), or null for any
 *  other key. */
export function pickerMoveIndex(key: string, index: number, count: number): number | null {
  if (count <= 0) return null;
  if (key === 'ArrowDown' || key === 'ArrowRight') return (index + 1) % count;
  if (key === 'ArrowUp' || key === 'ArrowLeft') return (index - 1 + count) % count;
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  return null;
}


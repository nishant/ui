// src/components/chat-classes.ts
function toolCallTotals(calls) {
  let running = false;
  let totalMs = 0;
  for (const c of calls) {
    if (c.state === "running") running = true;
    if (typeof c.ms === "number" && Number.isFinite(c.ms) && c.ms > 0) totalMs += c.ms;
  }
  return { running, totalMs };
}
function chatSecondsText(ms) {
  return (Math.max(0, Number.isFinite(ms) ? ms : 0) / 1e3).toFixed(1);
}
function approvalMinutesLeft(expiresAt, now) {
  const left = expiresAt - now;
  if (!Number.isFinite(left) || left <= 0) return 0;
  return Math.ceil(left / 6e4);
}
function canSendChat(text, busy, disabled) {
  return !busy && !disabled && text.trim() !== "";
}
var STREAM_CARET_AFTER = "[&>.nish-prose:nth-last-child(2)>:last-child]:after:ms-0.5 [&>.nish-prose:nth-last-child(2)>:last-child]:after:inline-block [&>.nish-prose:nth-last-child(2)>:last-child]:after:h-[1em] [&>.nish-prose:nth-last-child(2)>:last-child]:after:w-[0.45em] [&>.nish-prose:nth-last-child(2)>:last-child]:after:translate-y-[0.15em] [&>.nish-prose:nth-last-child(2)>:last-child]:after:rounded-[1px] [&>.nish-prose:nth-last-child(2)>:last-child]:after:bg-th-accent [&>.nish-prose:nth-last-child(2)>:last-child]:after:content-[''] [&>.nish-prose:nth-last-child(2)>:last-child]:after:animate-pulse motion-reduce:[&>.nish-prose:nth-last-child(2)>:last-child]:after:animate-none forced-colors:[&>.nish-prose:nth-last-child(2)>:last-child]:after:bg-[CanvasText]";
var STREAM_CARET = "ms-0.5 inline-block h-[1em] w-[0.45em] translate-y-[0.15em] rounded-[1px] bg-th-accent animate-pulse motion-reduce:animate-none forced-colors:bg-[CanvasText] [.nish-prose+&]:hidden";
function approvalCardClass(state) {
  return state === "pending" ? "border-th-warn/60 bg-th-surface forced-colors:border-[Highlight]" : "border-th-line bg-th-surface text-th-hi3";
}
function questionAnswers(picked, other, otherValue) {
  const out = [];
  for (const p of picked) {
    if (p !== otherValue) out.push(p);
    else if (other.trim()) out.push(other.trim());
  }
  return out;
}
var CHAT_ENTER = "animate-[nish-chat-enter_180ms_var(--nish-ease-out,ease-out)_both] motion-reduce:animate-none";
function turnActionsRevealClass(reveal) {
  if (reveal === "always") return "";
  const fine = "transition-opacity pointer-fine:opacity-0 pointer-fine:group-hover/turn:opacity-100 pointer-fine:focus-within:opacity-100";
  return reveal === "tap" ? `${fine} pointer-coarse:hidden pointer-coarse:group-data-[show-actions]/turn:flex` : fine;
}
function pickerMoveIndex(key, index, count) {
  if (count <= 0) return null;
  if (key === "ArrowDown" || key === "ArrowRight") return (index + 1) % count;
  if (key === "ArrowUp" || key === "ArrowLeft") return (index - 1 + count) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return null;
}
export {
  CHAT_ENTER,
  STREAM_CARET,
  STREAM_CARET_AFTER,
  approvalCardClass,
  approvalMinutesLeft,
  canSendChat,
  chatSecondsText,
  pickerMoveIndex,
  questionAnswers,
  toolCallTotals,
  turnActionsRevealClass
};

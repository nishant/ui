// src/components/approval-classes.ts
function approvalCountdown(ms) {
  const total = Number.isFinite(ms) && ms > 0 ? Math.ceil(ms / 1e3) : 0;
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}
function approvalSide(side, breakpoint) {
  if (side !== "auto") return side;
  return breakpoint === "base" || breakpoint === "sm" ? "bottom" : "right";
}
function approvalState(status, timedOut) {
  if (status === "done" || status === "busy") return status;
  return timedOut || status === "expired" ? "expired" : "ready";
}
export {
  approvalCountdown,
  approvalSide,
  approvalState
};

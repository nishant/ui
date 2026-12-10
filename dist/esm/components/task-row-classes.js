// src/components/task-row-classes.ts
function formatElapsed(ms) {
  const total = Number.isFinite(ms) && ms > 0 ? Math.floor(ms / 1e3) : 0;
  const h = Math.floor(total / 3600);
  const m = Math.floor(total % 3600 / 60);
  const s = total % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}
function taskStateTone(state) {
  return state === "running" ? "accent" : state === "waiting" ? "warn" : state === "done" ? "ok" : state === "failed" ? "loss" : "neutral";
}
export {
  formatElapsed,
  taskStateTone
};

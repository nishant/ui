// Pure helpers for TaskRow (nish-ui root): no directive, no React runtime import.

/** The state of a TaskRow. */
export type TaskRowState = 'running' | 'queued' | 'waiting' | 'done' | 'failed';

/** Milliseconds as a short elapsed time: `0s`, `59s`, `2m 14s`, `1h 3m`. Negative or non-finite reads `0s`. */
export function formatElapsed(ms: number): string {
  const total = Number.isFinite(ms) && ms > 0 ? Math.floor(ms / 1000) : 0;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

/** The Badge tone of a TaskRow's state pill. */
export function taskStateTone(state: TaskRowState): 'accent' | 'neutral' | 'warn' | 'ok' | 'loss' {
  return state === 'running' ? 'accent' : state === 'waiting' ? 'warn' : state === 'done' ? 'ok' : state === 'failed' ? 'loss' : 'neutral';
}

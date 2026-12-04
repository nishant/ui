// Pure helpers for ApprovalSheet and PasskeyPrompt: no directive, no React runtime import, so a server
// component can call them from `nish-ui`.
import type { Breakpoint } from './hooks-classes';

/** The countdown text for a number of milliseconds left: `m:ss`, rounded up to the next whole second,
 *  never below `0:00`. `approvalCountdown(61_000)` is `'1:01'`, `approvalCountdown(400)` is `'0:01'`. */
export function approvalCountdown(ms: number): string {
  const total = Number.isFinite(ms) && ms > 0 ? Math.ceil(ms / 1000) : 0;
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

/** Where an ApprovalSheet opens. `auto`: a bottom sheet under 768px (`base`, `sm`), a right panel from 768px. */
export function approvalSide(side: 'auto' | 'right' | 'bottom', breakpoint: Breakpoint): 'right' | 'bottom' {
  if (side !== 'auto') return side;
  return breakpoint === 'base' || breakpoint === 'sm' ? 'bottom' : 'right';
}

/** The state an ApprovalSheet shows. `done` and `busy` win over the countdown (a decision is already in
 *  flight or finished); otherwise a countdown at zero or `status="expired"` shows the expired state. */
export function approvalState(
  status: 'ready' | 'busy' | 'expired' | 'done',
  timedOut: boolean,
): 'ready' | 'busy' | 'expired' | 'done' {
  if (status === 'done' || status === 'busy') return status;
  return timedOut || status === 'expired' ? 'expired' : 'ready';
}

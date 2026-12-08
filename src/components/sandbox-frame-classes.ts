// Pure helpers for sandbox-frame.tsx. No directive and no React runtime import.

/** The tallest a SandboxFrame grows, in CSS pixels. */
export const SANDBOX_FRAME_MAX_HEIGHT = 20_000;
/** The longest link a SandboxFrame passes to `onLink`. */
export const SANDBOX_FRAME_MAX_LINK = 2048;

/** A message the frame script may post. */
export type SandboxFrameMessage = { h: number } | { link: string };

/** Reads a `message` event's data: `{ nishFrame: 1, h }` with a finite height of at least zero
 *  (capped at SANDBOX_FRAME_MAX_HEIGHT), or `{ nishFrame: 1, link }` with a non-empty string of at
 *  most SANDBOX_FRAME_MAX_LINK characters. Anything else, including extra keys, is null. */
export function readSandboxFrameMessage(data: unknown): SandboxFrameMessage | null {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return null;
  const proto = Object.getPrototypeOf(data) as unknown;
  if (proto !== Object.prototype && proto !== null) return null;
  const rec = data as Record<string, unknown>;
  const keys = Object.keys(rec);
  if (keys.length !== 2 || rec.nishFrame !== 1) return null;
  if (keys.includes('h')) {
    const h = rec.h;
    if (typeof h !== 'number' || !Number.isFinite(h) || h < 0) return null;
    return { h: Math.min(SANDBOX_FRAME_MAX_HEIGHT, Math.ceil(h)) };
  }
  if (keys.includes('link')) {
    const link = rec.link;
    if (typeof link !== 'string' || link.length === 0 || link.length > SANDBOX_FRAME_MAX_LINK) return null;
    return { link };
  }
  return null;
}

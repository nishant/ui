// src/components/sandbox-frame-classes.ts
var SANDBOX_FRAME_MAX_HEIGHT = 2e4;
var SANDBOX_FRAME_MAX_LINK = 2048;
function readSandboxFrameMessage(data) {
  if (typeof data !== "object" || data === null || Array.isArray(data)) return null;
  const proto = Object.getPrototypeOf(data);
  if (proto !== Object.prototype && proto !== null) return null;
  const rec = data;
  const keys = Object.keys(rec);
  if (keys.length !== 2 || rec.nishFrame !== 1) return null;
  if (keys.includes("h")) {
    const h = rec.h;
    if (typeof h !== "number" || !Number.isFinite(h) || h < 0) return null;
    return { h: Math.min(SANDBOX_FRAME_MAX_HEIGHT, Math.ceil(h)) };
  }
  if (keys.includes("link")) {
    const link = rec.link;
    if (typeof link !== "string" || link.length === 0 || link.length > SANDBOX_FRAME_MAX_LINK) return null;
    return { link };
  }
  return null;
}
export {
  SANDBOX_FRAME_MAX_HEIGHT,
  SANDBOX_FRAME_MAX_LINK,
  readSandboxFrameMessage
};

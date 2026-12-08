"use client";

// src/components/sandbox-frame.tsx
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "../cn.js";
import { mergeRefs } from "./data-classes.js";
import { readSandboxFrameMessage, SANDBOX_FRAME_MAX_HEIGHT } from "./sandbox-frame-classes.js";
import { readSandboxFrameMessage as readSandboxFrameMessage2, SANDBOX_FRAME_MAX_HEIGHT as SANDBOX_FRAME_MAX_HEIGHT2, SANDBOX_FRAME_MAX_LINK } from "./sandbox-frame-classes.js";
import { jsx } from "react/jsx-runtime";
function SandboxFrame(props) {
  return /* @__PURE__ */ jsx(SandboxFrameInner, { ...props }, props.src);
}
function SandboxFrameInner({ src, title, minHeight = 120, onLink, onBlocked, className, style, ref, ...rest }) {
  const frameRef = useRef(null);
  const rootRef = useMemo(() => mergeRefs(frameRef, ref), [ref]);
  const loads = useRef(0);
  const [reported, setReported] = useState(null);
  const [blocked, setBlocked] = useState(false);
  const onLinkRef = useRef(onLink);
  const onBlockedRef = useRef(onBlocked);
  useEffect(() => {
    onLinkRef.current = onLink;
    onBlockedRef.current = onBlocked;
  });
  useEffect(() => {
    if (blocked) return;
    const onMessage = (e) => {
      const win = frameRef.current?.contentWindow;
      if (!win || e.source !== win) return;
      const msg = readSandboxFrameMessage(e.data);
      if (!msg) return;
      if ("h" in msg) setReported(msg.h);
      else onLinkRef.current?.(msg.link);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [blocked]);
  const floor = Math.min(SANDBOX_FRAME_MAX_HEIGHT, Math.max(0, minHeight));
  const height = blocked ? floor : Math.max(floor, reported ?? 0);
  return /* @__PURE__ */ jsx(
    "iframe",
    {
      ...rest,
      ref: rootRef,
      src: blocked ? "about:blank" : src,
      title,
      sandbox: "allow-scripts",
      referrerPolicy: "no-referrer",
      "data-state": blocked ? "blocked" : "live",
      className: cn("block w-full rounded-md border border-th-line bg-th-surface", className),
      style: { ...style, height },
      onLoad: () => {
        if (blocked) return;
        loads.current += 1;
        if (loads.current > 1) {
          setBlocked(true);
          setReported(null);
          onBlockedRef.current?.();
        }
      }
    }
  );
}
export {
  SANDBOX_FRAME_MAX_HEIGHT2 as SANDBOX_FRAME_MAX_HEIGHT,
  SANDBOX_FRAME_MAX_LINK,
  SandboxFrame,
  readSandboxFrameMessage2 as readSandboxFrameMessage
};

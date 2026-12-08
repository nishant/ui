'use client';
import { useEffect, useMemo, useRef, useState, type ComponentPropsWithoutRef, type Ref } from 'react';
import { cn } from '../cn';
import { mergeRefs } from './data-classes';
import { readSandboxFrameMessage, SANDBOX_FRAME_MAX_HEIGHT } from './sandbox-frame-classes';

export { readSandboxFrameMessage, SANDBOX_FRAME_MAX_HEIGHT, SANDBOX_FRAME_MAX_LINK, type SandboxFrameMessage } from './sandbox-frame-classes';

export interface SandboxFrameProps
  extends Omit<ComponentPropsWithoutRef<'iframe'>, 'src' | 'srcDoc' | 'sandbox' | 'title' | 'allow' | 'onLoad' | 'children' | 'name'> {
  /** The same-origin URL that serves the document from `sandboxFrameDocument()` in `@nish/ui/server`. */
  src: string;
  /** The frame's accessible name, e.g. the message subject. */
  title: string;
  /** Height before the document reports its own, in pixels. Default 120. */
  minHeight?: number;
  /** Called with the href of a link the reader tapped inside the frame (at most 2,048 characters).
   *  The frame never navigates itself: show the host and open it from your own UI. */
  onLink?: (href: string) => void;
  /** Called once when the frame tried to load a second document (a meta refresh, a self-navigation).
   *  The frame is blanked to about:blank and stays blank until `src` changes. */
  onBlocked?: () => void;
  /** Merged onto the iframe's classes. */
  className?: string;
  /** The iframe element. */
  ref?: Ref<HTMLIFrameElement>;
}

/**
 * Shows untrusted HTML (mail, imported pages) in an `<iframe sandbox="allow-scripts">`: never
 * `allow-same-origin`, forms, popups or top navigation. It grows to the height the frame script
 * reports (capped at 20,000 px), passes link taps to `onLink`, and blanks itself on any load after
 * the first. It only trusts `message` events from its own frame's window in the exact shape
 * `{ nishFrame: 1, h }` or `{ nishFrame: 1, link }`. Serve `src` with `sandboxFrameDocument()` and
 * allow it in the page's policy with `frame-src 'self'` (`serveSpa`'s `csp.frame`).
 */
export function SandboxFrame(props: SandboxFrameProps) {
  // A new src is a new document: remount so the load count and the height start over.
  return <SandboxFrameInner key={props.src} {...props} />;
}

function SandboxFrameInner({ src, title, minHeight = 120, onLink, onBlocked, className, style, ref, ...rest }: SandboxFrameProps) {
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const rootRef = useMemo(() => mergeRefs(frameRef, ref), [ref]);
  const loads = useRef(0);
  const [reported, setReported] = useState<number | null>(null);
  const [blocked, setBlocked] = useState(false);
  const onLinkRef = useRef(onLink);
  const onBlockedRef = useRef(onBlocked);
  useEffect(() => {
    onLinkRef.current = onLink;
    onBlockedRef.current = onBlocked;
  });

  useEffect(() => {
    if (blocked) return;
    const onMessage = (e: MessageEvent) => {
      const win = frameRef.current?.contentWindow;
      if (!win || e.source !== win) return;
      const msg = readSandboxFrameMessage(e.data);
      if (!msg) return;
      if ('h' in msg) setReported(msg.h);
      else onLinkRef.current?.(msg.link);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [blocked]);

  const floor = Math.min(SANDBOX_FRAME_MAX_HEIGHT, Math.max(0, minHeight));
  const height = blocked ? floor : Math.max(floor, reported ?? 0);

  return (
    <iframe
      {...rest}
      ref={rootRef}
      src={blocked ? 'about:blank' : src}
      title={title}
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
      data-state={blocked ? 'blocked' : 'live'}
      className={cn('block w-full rounded-md border border-th-line bg-th-surface', className)}
      style={{ ...style, height }}
      onLoad={() => {
        if (blocked) return;
        loads.current += 1;
        if (loads.current > 1) {
          setBlocked(true);
          setReported(null);
          onBlockedRef.current?.();
        }
      }}
    />
  );
}

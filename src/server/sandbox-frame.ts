// The document and headers for HTML that strangers wrote (mail, imported pages), served to the
// SandboxFrame component. Node only.
import { createHash } from 'node:crypto';
import { checkSources } from './csp-sources';

/** The one script the frame runs, as `sandboxFrameDocument()` inlines it. It posts
 *  `{ nishFrame: 1, h }` (the document height) on load and on resize, and on a click inside an
 *  `a[href]` prevents the navigation and posts `{ nishFrame: 1, link }`. It reads nothing else from
 *  the page. */
export const SANDBOX_FRAME_SCRIPT = [
  '(function(){',
  'var post=function(m){m.nishFrame=1;try{parent.postMessage(m,"*")}catch(e){}};',
  'var last=-1;',
  'var height=function(){var d=document.documentElement;if(!d)return;var h=Math.ceil(d.scrollHeight);if(h!==last){last=h;post({h:h})}};',
  'addEventListener("load",height);',
  'addEventListener("resize",height);',
  'if(typeof ResizeObserver==="function"){new ResizeObserver(height).observe(document.documentElement)}',
  'document.addEventListener("click",function(e){',
  'var t=e.target;var a=t&&t.closest?t.closest("a[href]"):null;if(!a)return;',
  'e.preventDefault();',
  'var u=a.href;if(typeof u!=="string")u=a.getAttribute("href")||"";',
  'if(u)post({link:String(u)})',
  '},true);',
  '})();',
].join('');

/** Light, readable defaults that the HTML's own styles override: system colors, no page-wide
 *  sideways scroll from a wide image or a long word. */
const FRAME_STYLE =
  'html{color-scheme:light;background:Canvas;color:CanvasText}body{margin:8px;overflow-wrap:anywhere}img{max-width:100%;height:auto}';

let scriptHash: string | undefined;
function frameScriptHash(): string {
  scriptHash ??= `'sha256-${createHash('sha256').update(SANDBOX_FRAME_SCRIPT, 'utf8').digest('base64')}'`;
  return scriptHash;
}

export interface SandboxFrameDocumentOptions {
  /** The untrusted HTML, as stored. It is not changed: the policy does the blocking. */
  html: string;
  /** Allow images from any https: URL (a sender the owner trusts). Default false: only data: URLs. */
  remoteImages?: boolean;
  /** Extra img-src sources, e.g. one host. Each is checked: `;`, `,` or a line break throws. */
  imgSources?: string[];
}

export interface SandboxFrameDocument {
  /** The document: a charset meta, a no-referrer meta, the frame script and a default style, then the HTML. */
  body: string;
  /** Content-Type, Content-Security-Policy (with the frame script's sha256), Referrer-Policy,
   *  X-Content-Type-Options and Cache-Control: no-store. Send them all with `body`. */
  headers: Record<string, string>;
}

/**
 * Builds the answer for a SandboxFrame's `src`: the untrusted HTML behind a policy of
 * `sandbox allow-scripts`, `default-src 'none'`, only the frame script's hash in `script-src`,
 * inline styles, `img-src data:` (plus `https:` with `remoteImages`, and `imgSources`),
 * `font-src data:`, `form-action 'none'`, `base-uri 'none'` and `frame-ancestors 'self'`.
 * No script in the HTML runs, no form submits, nothing remote loads unless allowed, and the
 * frame can only be shown by a page on the same origin.
 */
export function sandboxFrameDocument(o: SandboxFrameDocumentOptions): SandboxFrameDocument {
  const extraImg = checkSources(o.imgSources);
  const img = ['img-src', 'data:', ...(o.remoteImages ? ['https:'] : []), ...extraImg].join(' ');
  const policy = [
    'sandbox allow-scripts',
    "default-src 'none'",
    `script-src ${frameScriptHash()}`,
    "style-src 'unsafe-inline'",
    img,
    'font-src data:',
    "form-action 'none'",
    "base-uri 'none'",
    "frame-ancestors 'self'",
  ].join('; ');
  const body =
    '<meta charset="utf-8"><meta name="referrer" content="no-referrer">' +
    `<script>${SANDBOX_FRAME_SCRIPT}</script><style>${FRAME_STYLE}</style>` +
    o.html;
  return {
    body,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': policy,
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    },
  };
}

import { useState } from 'react';
import { Button, SandboxFrame } from '../../src';
import { jsx } from '../lib/jsx';
import type { ComponentDoc } from './types';

// --- SandboxFrame ---------------------------------------------------------------------------
// The demo documents in site/public/sandbox-frame/ are sandboxFrameDocument() output (a test keeps
// their frame script current). A real app serves them from its own route with the headers too.

function hostOf(href: string): string {
  try {
    return new URL(href).host || href;
  } catch {
    return href;
  }
}

function LinkDemo({ minHeight }: { minHeight: number }) {
  const [link, setLink] = useState<string | null>(null);
  return (
    <div className="flex w-full min-w-0 flex-col gap-2">
      <SandboxFrame src="sandbox-frame/letter.html" title="Your order has shipped" minHeight={minHeight} onLink={setLink} />
      <p className="min-h-6 text-sm text-th-hi2" aria-live="polite">
        {link ? (
          <>
            Open <strong className="text-th-hi">{hostOf(link)}</strong>? <span className="break-all text-th-hi3">{link}</span>
          </>
        ) : (
          'Tap a link in the message.'
        )}
      </p>
    </div>
  );
}

function BlockedDemo() {
  const [blocked, setBlocked] = useState(false);
  const [run, setRun] = useState(0);
  return (
    <div className="flex w-full min-w-0 flex-col gap-2">
      <SandboxFrame key={run} src="sandbox-frame/refresh.html" title="A message that redirects" onBlocked={() => setBlocked(true)} />
      <div className="flex flex-wrap items-center gap-2 text-sm text-th-hi2" aria-live="polite">
        <span>{blocked ? 'This message tried to open a page, so it was stopped.' : 'Waiting for the redirect...'}</span>
        {blocked && (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setBlocked(false);
              setRun((r) => r + 1);
            }}
          >
            Run again
          </Button>
        )}
      </div>
    </div>
  );
}

export const sandboxFrame: ComponentDoc = {
  id: 'sandbox-frame',
  name: 'SandboxFrame',
  exports: ['SandboxFrame'],
  summary:
    'Shows HTML that strangers wrote (mail, imported pages) in an iframe with sandbox="allow-scripts" only: never allow-same-origin, forms, popups or top navigation. Serve its src from your own origin with sandboxFrameDocument() from @nish/ui/server, which adds a policy that runs only the frame script, blocks forms, remote loads and base changes, and allows remote images only when you say so. The frame grows to its content (up to 20,000 px), hands link taps to onLink instead of navigating, and blanks itself if the document ever loads a second page.',
  importLine: "import { SandboxFrame } from '@nish/ui';",
  controls: [{ key: 'minHeight', label: 'Min height', type: 'number', min: 60, max: 400 }],
  initial: { minHeight: 120 },
  render: (a) => <LinkDemo minHeight={Number(a.minHeight)} />,
  code: (a) =>
    jsx('SandboxFrame', {
      src: '{`/api/messages/${id}/body`}',
      title: '{message.subject}',
      minHeight: Number(a.minHeight) === 120 ? undefined : Number(a.minHeight),
      onLink: '{(href) => setPendingLink(href)}',
      onBlocked: '{() => setBlocked(true)}',
    }),
  stories: [
    {
      id: 'blocked',
      name: 'A document that navigates is blanked',
      note: 'This message has a meta refresh. The second load blanks the frame to about:blank and calls onBlocked once; a new src starts over.',
      render: () => <BlockedDemo />,
    },
  ],
  usage: `// Server (Node): serve the stored HTML from your own origin.
import { sandboxFrameDocument } from '@nish/ui/server';

app.get('/api/messages/:id/body', (c) => {
  // Only for a frame on this origin: browsers send these on an iframe load.
  if (c.req.header('sec-fetch-dest') !== 'iframe' || c.req.header('sec-fetch-site') !== 'same-origin') return c.notFound();
  const { body, headers } = sandboxFrameDocument({ html: message.html, remoteImages: sender.allowImages });
  return c.body(body, 200, headers);
});

// The page's own policy must allow the frame:
serveSpa({ dir, csp: { frame: ["'self'"] } });

// Client
import { SandboxFrame } from '@nish/ui';

<SandboxFrame
  src={\`/api/messages/\${id}/body\`}
  title={message.subject}
  onLink={(href) => askBeforeOpening(href)}
  onBlocked={() => setBlocked(true)}
/>`,
  guidelines: [
    'Never pass the HTML through srcdoc or a data: URL: serve it from a route with sandboxFrameDocument() so the policy header comes with it.',
    'onLink gets the raw href (at most 2,048 characters). Show its host and ask before opening it, and treat mailto: and other schemes yourself.',
    'Remote images are tracking pixels: leave remoteImages off unless the person allowed that sender.',
    'SANDBOX_FRAME_SCRIPT (from @nish/ui/server) is the one script the document runs: it posts the height and link taps and reads nothing else. sandboxFrameDocument() inlines it and puts its sha256 in the policy.',
    'The frame trusts only messages from its own window in the exact shapes { nishFrame: 1, h } and { nishFrame: 1, link }; everything else is ignored.',
    'Give title the message subject or another name a screen reader can announce.',
    'sandboxFrameDocument() adds light defaults (system colors in the light scheme, images no wider than the frame, long words that wrap) that the HTML can override.',
  ],
  api: { functions: ['sandboxFrameDocument'], interfaces: ['SandboxFrameDocumentOptions', 'SandboxFrameDocument', 'SpaCspOptions'] },
};

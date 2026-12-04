import { ApprovalSheet, Badge, Callout, PasskeyPrompt } from '../../src';
import type { ComponentDoc } from './types';

// --- ApprovalSheet (framed) ----------------------------------------------------------

type Status = 'ready' | 'busy' | 'expired' | 'done';
type Side = 'auto' | 'right' | 'bottom';

const SUMMARY = 'Send the weekly report to the team.';
const DETAILS = ['Goes to 4 people on the team list.', 'Attaches the report for the week ending Friday.'];
const FACTS = [
  { label: 'Action', value: 'Send report' },
  { label: 'Asked by', value: 'Laptop' },
];
const LONG_SUMMARY =
  'Archive every finished project from last year, move their files to the archive folder, turn off their reminders, remove them from the dashboard and send a short note to everyone who was on one of them, so they know where the files went and who to ask if something is missing later on.';
const LONG_DETAILS = Array.from({ length: 10 }, (_, i) => `Project ${i + 1}: move 12 files, turn off 3 reminders and tell 2 people.`);

/** A fixed clock for the docs, so every story shows the same countdown. */
const CLOCK = 1_700_000_000_000;
const docsNow = () => CLOCK;

function SheetPreview({
  status = 'ready',
  side = 'auto',
  countdown = true,
  passkey = false,
  long = false,
}: {
  status?: Status;
  side?: Side;
  countdown?: boolean;
  passkey?: boolean;
  long?: boolean;
}) {
  return (
    <ApprovalSheet
      open
      onOpenChange={() => undefined}
      summary={long ? LONG_SUMMARY : SUMMARY}
      details={long ? LONG_DETAILS : DETAILS}
      facts={FACTS}
      badges={passkey ? <Badge tone="accent">Needs your passkey</Badge> : undefined}
      expiresAt={countdown ? CLOCK + 4 * 60_000 + 32_000 : undefined}
      now={docsNow}
      status={status}
      side={side}
      notice={
        passkey && status !== 'expired' ? (
          <PasskeyPrompt variant="inline" state={status === 'busy' ? 'waiting' : 'idle'} description="Approving this needs your passkey too." />
        ) : undefined
      }
      onApprove={() => undefined}
      onDeny={() => undefined}
    />
  );
}

export const approvalSheet: ComponentDoc = {
  id: 'approval-sheet',
  name: 'ApprovalSheet',
  exports: ['ApprovalSheet'],
  summary:
    'The sheet that asks the owner to approve one action: what will happen, who asked, a countdown to expiry, an optional passkey prompt, then Deny and Approve. A bottom sheet under 768px and a right panel from 768px; it cannot be closed while a decision is running.',
  importLine: "import { ApprovalSheet } from '@nish/ui';",
  controls: [
    { key: 'status', label: 'Status', type: 'select', options: ['ready', 'busy', 'expired', 'done'] },
    { key: 'side', label: 'Side', type: 'select', options: ['auto', 'right', 'bottom'] },
    { key: 'passkey', label: 'Passkey notice', type: 'boolean' },
    { key: 'countdown', label: 'Countdown', type: 'boolean' },
  ],
  initial: { status: 'ready', side: 'auto', passkey: false, countdown: true },
  render: (a) => <SheetPreview status={a.status as Status} side={a.side as Side} passkey={!!a.passkey} countdown={!!a.countdown} />,
  code: (a) =>
    [
      '<ApprovalSheet',
      '  open={open}',
      '  onOpenChange={setOpen}',
      '  summary="Send the weekly report to the team."',
      '  details={["Goes to 4 people on the team list."]}',
      '  facts={[{ label: "Asked by", value: "Laptop" }]}',
      ...(a.passkey ? ['  badges={<Badge tone="accent">Needs your passkey</Badge>}'] : []),
      ...(a.countdown ? ['  expiresAt={request.expiresAt}'] : []),
      ...(a.status === 'ready' ? [] : [`  status="${a.status}"`]),
      ...(a.side === 'auto' ? [] : [`  side="${a.side}"`]),
      ...(a.passkey ? ['  notice={<PasskeyPrompt variant="inline" state={passkeyState} />}'] : []),
      '  onApprove={approve}',
      '  onDeny={deny}',
      '/>',
    ].join('\n'),
  framed: { height: 560 },
  stories: [
    { id: 'ready', name: 'Ready (confirm)', render: () => <SheetPreview /> },
    { id: 'busy', name: 'Busy', note: 'Buttons are disabled, Approve shows a spinner, and Escape, the scrim and the close button do nothing.', render: () => <SheetPreview status="busy" /> },
    { id: 'expired', name: 'Expired', note: 'Approve goes away and Deny becomes Close.', render: () => <SheetPreview status="expired" /> },
    { id: 'passkey', name: 'With a passkey notice', render: () => <SheetPreview passkey /> },
    {
      id: 'notice',
      name: 'With a Callout notice',
      render: () => (
        <ApprovalSheet
          open
          onOpenChange={() => undefined}
          summary={SUMMARY}
          facts={FACTS}
          notice={<Callout tone="info">Your browser may ask for a permission. Allow it.</Callout>}
          error="The check did not finish. Try again."
          approveLabel="Try again"
          onApprove={() => undefined}
          onDeny={() => undefined}
        />
      ),
    },
    { id: 'long', name: 'Long summary and details', note: 'Text wraps and the body scrolls; the buttons stay at the bottom.', render: () => <SheetPreview long /> },
    { id: 'right', name: 'Right panel', render: () => <SheetPreview side="right" /> },
    { id: 'bottom', name: 'Bottom sheet', render: () => <SheetPreview side="bottom" passkey /> },
  ],
  usage: `import { useState } from 'react';
import { ApprovalSheet, toast } from '@nish/ui';

export function ApproveRequest({ request, onClose }) {
  const [status, setStatus] = useState('ready');
  const approve = async () => {
    setStatus('busy');
    const res = await decide(request.id, { approve: true });
    setStatus('ready');
    if (res.ok) {
      toast.success(request.title);
      onClose();
    }
  };
  return (
    <ApprovalSheet
      open
      onOpenChange={(open) => !open && onClose()}
      summary={request.summary}
      details={request.details}
      facts={[{ label: 'Asked by', value: request.askedBy }]}
      expiresAt={request.expiresAt}
      status={status}
      onExpire={() => setStatus('expired')}
      onApprove={approve}
      onDeny={() => decide(request.id, { approve: false }).then(onClose)}
    />
  );
}`,
  guidelines: [
    'The summary, details and facts come from the server, never from the request the client sent: the owner approves what will actually run.',
    'Set status="busy" while a decision is in flight. The sheet cannot be closed then, and the Approve button keeps focus while it shows a spinner.',
    'Pass expiresAt (epoch ms) to show "Expires in m:ss". At zero the sheet switches to the expired state on its own and calls onExpire once.',
    'Put a PasskeyPrompt variant="inline" or a Callout in notice when approving needs more than a tap; put a failure in error, which is announced.',
    'side="auto" is a bottom sheet with full-width buttons under 768px and a 448px right panel from 768px. There is no HTML tab: like Drawer it is an overlay with no custom element.',
  ],
  api: { functions: ['approvalCountdown', 'approvalSide', 'approvalState'], interfaces: ['ApprovalFact'] },
};

import { Button, PasskeyPrompt } from '../../src';
import type { ComponentDoc } from './types';

// --- PasskeyPrompt -------------------------------------------------------------------

type State = 'idle' | 'waiting' | 'failed' | 'unsupported' | 'locked';
type Variant = 'card' | 'inline';

const DESCRIPTION = 'Confirm with your passkey to see private data and approve actions on this device.';

export const passkeyPrompt: ComponentDoc = {
  id: 'passkey-prompt',
  name: 'PasskeyPrompt',
  exports: ['PasskeyPrompt'],
  summary:
    'Asks for a passkey: a key icon, a title, what it is for, a line that follows the check (waiting, failed, unsupported, locked) and a button that starts it. The app runs WebAuthn itself and sets the state.',
  importLine: "import { PasskeyPrompt } from '@nish/ui';",
  controls: [
    { key: 'state', label: 'State', type: 'select', options: ['idle', 'waiting', 'failed', 'unsupported', 'locked'] },
    { key: 'variant', label: 'Variant', type: 'select', options: ['card', 'inline'] },
    { key: 'secondary', label: 'Secondary link', type: 'boolean' },
  ],
  initial: { state: 'idle', variant: 'card', secondary: false },
  render: (a) => (
    <div className="w-full max-w-md">
      <PasskeyPrompt
        state={a.state as State}
        variant={a.variant as Variant}
        description={DESCRIPTION}
        onAction={() => undefined}
        secondary={
          a.secondary ? (
            <Button variant="link" size="sm">
              No passkey on this device?
            </Button>
          ) : undefined
        }
      />
    </div>
  ),
  code: (a) =>
    [
      '<PasskeyPrompt',
      '  description="Confirm with your passkey to see private data and approve actions on this device."',
      ...(a.state === 'idle' ? [] : [`  state="${a.state}"`]),
      ...(a.variant === 'card' ? [] : [`  variant="${a.variant}"`]),
      '  onAction={confirm}',
      ...(a.secondary ? ['  secondary={<Button variant="link" size="sm">No passkey on this device?</Button>}'] : []),
      '/>',
    ].join('\n'),
  stories: [
    { id: 'idle', name: 'Idle', render: () => <PasskeyPrompt description={DESCRIPTION} onAction={() => undefined} /> },
    { id: 'waiting', name: 'Waiting', note: 'The button shows a spinner and ignores clicks while the browser asks for the passkey.', render: () => <PasskeyPrompt state="waiting" description={DESCRIPTION} onAction={() => undefined} /> },
    { id: 'failed', name: 'Failed', render: () => <PasskeyPrompt state="failed" description={DESCRIPTION} actionLabel="Try again" onAction={() => undefined} /> },
    { id: 'locked', name: 'Locked', note: 'Too many failed tries: the button is disabled.', render: () => <PasskeyPrompt state="locked" description={DESCRIPTION} onAction={() => undefined} /> },
    { id: 'unsupported', name: 'Unsupported', render: () => <PasskeyPrompt state="unsupported" description={DESCRIPTION} onAction={() => undefined} /> },
    {
      id: 'inline',
      name: 'Inline',
      note: 'No border, for inside a sheet or a card that already has one.',
      render: () => <PasskeyPrompt variant="inline" title="Add a passkey" description="Add a passkey on this device to approve actions like this." actionLabel="Add a passkey" onAction={() => undefined} />,
    },
    {
      id: 'secondary',
      name: 'With a secondary link',
      render: () => (
        <PasskeyPrompt
          description={DESCRIPTION}
          onAction={() => undefined}
          secondary={
            <Button variant="link" size="sm">
              No passkey on this device?
            </Button>
          }
        />
      ),
    },
  ],
  usage: `import { useState } from 'react';
import { PasskeyPrompt } from '@nish/ui';
import { startAuthentication } from '@simplewebauthn/browser';

export function ConfirmDevice({ options, onDone }) {
  const [state, setState] = useState('idle');
  const confirm = async () => {
    setState('waiting');
    try {
      const response = await startAuthentication({ optionsJSON: options });
      const res = await verify(response);
      if (res.status === 429) setState('locked');
      else if (res.ok) onDone();
      else setState('failed');
    } catch {
      setState('failed');
    }
  };
  return <PasskeyPrompt description="Confirm with your passkey to approve actions on this device." state={state} onAction={confirm} />;
}`,
  guidelines: [
    'The component only shows the check; the app calls WebAuthn and sets state: waiting while the browser asks, failed after a cancel or an error, locked after too many tries, unsupported when the browser has no passkeys.',
    'The state line is a polite live region, so screen readers hear "Waiting for your passkey." and the failure lines without moving focus. Pass message to replace the default line.',
    'Use variant="inline" inside an ApprovalSheet notice or a card that already has a border, and the default card on its own on a page.',
    'Leave out onAction when another control starts the check (the sheet\'s Approve button); the prompt then only explains and reports.',
  ],
};

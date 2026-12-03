import { useState } from 'react';
import { Button, Card } from '../../src';
import { Disclosure } from '../../src';
import { jsx } from '../lib/jsx';
import type { ComponentDoc } from './types';
import { Row } from './shared';

// --- Disclosure ---------------------------------------------------------------------

function Controlled() {
  const [open, setOpen] = useState(false);
  return (
    <div className="grid w-full gap-2">
      <Row>
        <Button size="sm" onClick={() => setOpen((o) => !o)}>
          {open ? 'Collapse' : 'Expand'} from outside
        </Button>
      </Row>
      <Disclosure summary="Fees and limits" open={open} onOpenChange={setOpen} variant="card">
        $0.65 per contract. Up to 100 open orders.
      </Disclosure>
    </div>
  );
}

export const disclosure: ComponentDoc = {
  id: 'disclosure',
  name: 'Disclosure',
  exports: ['Disclosure'],
  summary:
    'Show more on native <details> and <summary>: keyboard, screen readers and find-in-page work without script, with a chevron that turns when open.',
  importLine: "import { Disclosure } from '@nish/ui';",
  controls: [
    { key: 'summary', label: 'Summary', type: 'text' },
    { key: 'variant', label: 'Variant', type: 'select', options: ['plain', 'card'] },
    { key: 'size', label: 'Size', type: 'select', options: ['md', 'sm'] },
    { key: 'defaultOpen', label: 'Default open', type: 'boolean' },
  ],
  initial: { summary: 'How is the score computed?', variant: 'card', size: 'md', defaultOpen: true },
  render: (a) => (
    <Disclosure
      key={String(a.defaultOpen)}
      summary={String(a.summary)}
      variant={a.variant as 'card'}
      size={a.size === 'sm' ? 'sm' : 'md'}
      defaultOpen={!!a.defaultOpen}
      className="w-full max-w-md"
    >
      Skills match counts 60%, seniority 25% and location 15%. Scores of 75 and up are a strong fit.
    </Disclosure>
  ),
  code: (a) =>
    jsx(
      'Disclosure',
      {
        summary: a.summary,
        variant: a.variant === 'plain' ? undefined : a.variant,
        size: a.size === 'md' ? undefined : a.size,
        defaultOpen: a.defaultOpen || undefined,
      },
      '…',
    ),
  html: {
    height: 240,
    code: `<details class="nish-disclosure nish-disclosure--card" open>
  <summary>How is the score computed?</summary>
  <div>Each signal is weighted, summed and scaled to 0 to 100.</div>
</details>
<details class="nish-disclosure" style="margin-top:12px">
  <summary>Sources</summary>
  <div>Prices come from the broker API.</div>
</details>`,
  },
  stories: [
    {
      id: 'plain',
      name: 'Plain',
      render: () => (
        <div className="grid w-full gap-1">
          <Disclosure summary="Show 3 older checks">
            <ul className="grid gap-1 text-xs text-th-hi3">
              <li>Oct 24, 3:00 pm: up, 41 ms</li>
              <li>Oct 24, 2:55 pm: up, 39 ms</li>
              <li>Oct 24, 2:50 pm: up, 44 ms</li>
            </ul>
          </Disclosure>
          <Disclosure summary="Raw response" defaultOpen>
            <pre className="overflow-x-auto rounded-lg bg-th-elevated p-2 font-mono text-xs text-th-hi2">{'{ "status": 200 }'}</pre>
          </Disclosure>
        </div>
      ),
    },
    {
      id: 'card',
      name: 'Card',
      render: () => (
        <div className="grid w-full gap-2">
          <Disclosure summary="Shipping" variant="card">
            Free over $35. Arrives in 2 to 4 days.
          </Disclosure>
          <Disclosure summary="Returns" variant="card" defaultOpen>
            30 days, in the original box.
          </Disclosure>
        </div>
      ),
    },
    {
      id: 'small',
      name: 'Small',
      note: 'size="sm": a quiet 12px summary and body for detail inside a dense tile. It still reaches 44px on touch screens.',
      render: () => (
        <Card className="w-full max-w-md">
          <p className="text-sm font-semibold text-th-hi">Nightly build</p>
          <p className="mt-0.5 text-xs text-th-hi3">Finished in 4 min 12 s</p>
          <Disclosure summary="3 steps ran" size="sm" className="mt-1">
            <ul className="grid gap-0.5 text-th-hi3">
              <li>Install: 48 s</li>
              <li>Test: 2 min 51 s</li>
              <li>Upload: 33 s</li>
            </ul>
          </Disclosure>
        </Card>
      ),
    },
    { id: 'controlled', name: 'Controlled', render: () => <Controlled /> },
    {
      id: 'in-card',
      name: 'Plain, in a card',
      render: () => (
        <Card className="w-full max-w-md">
          <p className="text-sm font-semibold text-th-hi">Senior Frontend Engineer</p>
          <p className="mt-0.5 text-xs text-th-hi3">Austin, hybrid · posted 2 days ago</p>
          <Disclosure summary="Job description" className="mt-2">
            Build the design system and the dashboards that sit on it.
          </Disclosure>
        </Card>
      ),
    },
  ],
  usage: `import { Disclosure } from '@nish/ui';

<Disclosure summary="Advanced filters" variant="card">
  <FilterForm />
</Disclosure>`,
  guidelines: [
    'For secondary detail people may want, not for primary content: collapsed text is easy to miss.',
    'The summary should say what opens ("Show 3 older checks"), not just "More".',
    'For a whole-page FAQ, stack card disclosures with gap-2.',
    'Use size="sm" for secondary detail inside a dense card or tile (steps, raw output); keep the default size for page-level sections.',
  ],
};

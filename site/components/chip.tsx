import { useState } from 'react';
import { Card } from '../../src';
import { Chip, ChipGroup, chipClass } from '../../src';
import { ChipFilter } from '../../src/components/forms';
import { jsx } from '../lib/jsx';
import type { ComponentDoc } from './types';

// --- Chip, ChipGroup and ChipFilter --------------------------------------------------

const STATUSES = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected'];

function Filters({ size, scroll }: { size?: 'sm' | 'md'; scroll?: boolean }) {
  const [on, setOn] = useState<string[]>(['Applied', 'Interview']);
  const flip = (s: string) => setOn((xs) => (xs.includes(s) ? xs.filter((x) => x !== s) : [...xs, s]));
  return (
    <ChipGroup label="Filter by status" scroll={scroll}>
      {STATUSES.map((s) => (
        <Chip key={s} size={size} pressed={on.includes(s)} onClick={() => flip(s)}>
          {s}
        </Chip>
      ))}
    </ChipGroup>
  );
}

const ORDER_FILTERS = [
  { value: 'all', label: 'All', count: 48 },
  { value: 'open', label: 'Open', count: 12 },
  { value: 'shipped', label: 'Shipped', count: 27 },
  { value: 'returned', label: 'Returned', count: 3 },
  { value: 'cancelled', label: 'Cancelled', count: 6 },
];

function OrderFilter({ size }: { size?: 'sm' | 'md' }) {
  const [value, setValue] = useState('open');
  return <ChipFilter label="Filter orders by status" value={value} options={ORDER_FILTERS} onValueChange={setValue} size={size} />;
}

function Tags({ size }: { size?: 'sm' | 'md' }) {
  const [tags, setTags] = useState(['TypeScript', 'React', 'Remote']);
  return (
    <ChipGroup label="Skills">
      {tags.map((t) => (
        <Chip key={t} variant="tag" size={size} onRemove={() => setTags((xs) => xs.filter((x) => x !== t))}>
          {t}
        </Chip>
      ))}
      {tags.length < 3 ? (
        <Chip variant="suggestion" size={size} onClick={() => setTags(['TypeScript', 'React', 'Remote'])}>
          Reset
        </Chip>
      ) : null}
    </ChipGroup>
  );
}

export const chip: ComponentDoc = {
  id: 'chip',
  name: 'Chip',
  exports: ['Chip', 'ChipGroup', 'ChipFilter'],
  api: { functions: ['chipClass'], interfaces: [] },
  summary:
    'Small pills for multi-select filters (toggle, aria-pressed), quick suggestions (dashed, with a leading +) and removable tags. ChipGroup names and lays out a set of them; ChipFilter is a single-choice row of chips (a radio group).',
  importLine: "import { Chip, ChipGroup } from '@nish/ui';",
  controls: [
    { key: 'variant', label: 'Variant', type: 'select', options: ['toggle', 'suggestion', 'tag'] },
    { key: 'pressed', label: 'Pressed', type: 'boolean' },
    { key: 'size', label: 'Size', type: 'select', options: ['md', 'sm'] },
    { key: 'label', label: 'Text', type: 'text' },
  ],
  initial: { variant: 'toggle', pressed: true, size: 'md', label: 'Remote' },
  render: (a) => (
    <Chip
      variant={a.variant as 'toggle' | 'suggestion' | 'tag'}
      pressed={!!a.pressed}
      size={a.size === 'sm' ? 'sm' : 'md'}
      onRemove={a.variant === 'tag' ? () => {} : undefined}
    >
      {String(a.label)}
    </Chip>
  ),
  code: (a) =>
    jsx(
      'Chip',
      {
        variant: a.variant === 'toggle' ? undefined : a.variant,
        pressed: a.variant === 'toggle' ? (a.pressed ? '{true}' : '{false}') : undefined,
        size: a.size === 'md' ? undefined : a.size,
        onRemove: a.variant === 'tag' ? '{() => remove(tag)}' : undefined,
        onClick: a.variant === 'tag' ? undefined : '{…}',
      },
      String(a.label),
    ),
  html: {
    height: 210,
    code: `<nish-chip-group label="Resources">
  <button>Iron</button>
  <button aria-pressed="true">Gold</button>
  <button>Diamond</button>
  <span class="nish-chip" data-removable>Netherite</span>
</nish-chip-group>
<p style="margin:16px 0 8px;font-size:14px">Plain classes, no script:</p>
<div class="nish-chips" role="group" aria-label="Sizes">
  <button type="button" class="nish-chip nish-chip--sm" aria-pressed="true">Small</button>
  <button type="button" class="nish-chip nish-chip--sm" aria-pressed="false">Large</button>
</div>
<script type="module" src="https://cdn.jsdelivr.net/npm/nish-ui@X.Y.Z/dist/elements-forms.js"></script>`,
  },
  stories: [
    { id: 'filters', name: 'Toggle filters', render: () => <Filters /> },
    { id: 'sm', name: 'Small', render: () => <Filters size="sm" /> },
    {
      id: 'suggestion',
      name: 'Suggestions',
      render: () => (
        <ChipGroup label="Suggested searches">
          <Chip variant="suggestion">Staff engineer</Chip>
          <Chip variant="suggestion">Austin</Chip>
          <Chip variant="suggestion" size="sm">
            Remote only
          </Chip>
        </ChipGroup>
      ),
    },
    { id: 'tags', name: 'Removable tags', render: () => <Tags /> },
    { id: 'tags-sm', name: 'Small tags', render: () => <Tags size="sm" /> },
    {
      id: 'trailing',
      name: 'With a count',
      render: () => (
        <ChipGroup label="Stores">
          <Chip pressed trailing={<span className="tabular-nums">12</span>}>
            Best Buy
          </Chip>
          <Chip trailing={<span className="tabular-nums">4</span>}>Target</Chip>
          <Chip disabled>Walmart</Chip>
        </ChipGroup>
      ),
    },
    {
      id: 'filter',
      name: 'Single-choice filter',
      note: 'ChipFilter: one chip is always on (role="radiogroup"), with counts. One Tab stop; the arrow keys, Home and End pick. Scrolls sideways under 640px.',
      wide: true,
      render: () => (
        <div className="grid w-full min-w-0 gap-3">
          <OrderFilter />
          <OrderFilter size="sm" />
        </div>
      ),
    },
    { id: 'scroll', name: 'Scrolling row on phones', note: 'scroll: one row that scrolls sideways under 640px.', wide: true, render: () => <Filters scroll /> },
    {
      id: 'card',
      name: 'In a card',
      wide: true,
      render: () => (
        <Card className="w-full">
          <p className="mb-3 text-sm font-semibold text-th-hi">Applications</p>
          <Filters size="sm" />
        </Card>
      ),
    },

    {
      id: 'links',
      name: 'Links that look like chips (chipClass)',
      note: 'Navigation, not toggles: the active link takes aria-current="page".',
      render: () => (
        <nav aria-label="Watchlist" className="flex flex-wrap gap-2">
          {['AAPL', 'MSFT', 'NVDA'].map((t, i) => (
            <a key={t} href="#/components/chip" className={chipClass({ pressed: i === 0, size: 'sm' })} aria-current={i === 0 ? 'page' : undefined}>
              {t}
            </a>
          ))}
        </nav>
      ),
    },
  ],
  usage: `import { Chip, ChipGroup } from '@nish/ui';

<ChipGroup label="Filter by status">
  {STATUSES.map((s) => (
    <Chip key={s} pressed={on.includes(s)} onClick={() => toggle(s)}>
      {s}
    </Chip>
  ))}
</ChipGroup>`,
  guidelines: [
    'Chips are for multi-select filters and tags. For one choice among several, use ChipFilter (a filter row with counts) or Segmented (a compact switch).',
    'ChipFilter is a radio group: each chip is role="radio" with aria-checked, styled as a pressed or unpressed toggle Chip. It keeps one Tab stop, and the arrow keys, Home and End pick and focus a chip. Its value must be one of the options (a development warning says when it is not).',
    'Always wrap a set in ChipGroup with a label, so screen readers hear what the chips filter.',
    'Tags get their remove button name from removeLabel, or "Remove <text>" when the text is a string.',
    "ChipGroup moves focus between chips with the arrow keys, Home and End (mirrored in right-to-left layouts); every chip stays a Tab stop.",
    "A tag chip is a span: ref and extra props go to it. The remove button's name comes from NishProvider strings (removeNamed, remove) unless removeLabel is set.",
    "Toggle chips set data-state (active or inactive) and, in forced-colors mode, show Highlight when pressed.",
  ],
};

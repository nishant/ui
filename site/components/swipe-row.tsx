import { useState } from 'react';
import { CheckIcon, ClockIcon, IconButton, ListRow, SwipeRow, type SwipeAction, type SwipeActionTone } from '../../src';
import type { ComponentDoc } from './types';

// --- SwipeRow -------------------------------------------------------------------------------

const ROWS = [
  { id: 'pkg', title: 'Package out for delivery', subtitle: 'Arrives today by 8 PM' },
  { id: 'build', title: 'Build failed', subtitle: 'main: 2 tests failed' },
  { id: 'backup', title: 'Backup finished', subtitle: '3 folders, 12 GB' },
];

/** A small list where swiping or the row's buttons mark a row done or snooze it, with a reset. */
function Demo({ startTone = 'positive', endTone = 'warning', withStart = true, withEnd = true, disabled = false }: {
  startTone?: SwipeActionTone;
  endTone?: SwipeActionTone;
  withStart?: boolean;
  withEnd?: boolean;
  disabled?: boolean;
}) {
  const [gone, setGone] = useState<Record<string, string>>({});
  const mark = (id: string, what: string) => setGone((g) => ({ ...g, [id]: what }));
  const left = ROWS.filter((r) => !gone[r.id]);
  return (
    <div className="w-full max-w-md">
      <ul className="m-0 list-none overflow-hidden rounded-xl border border-th-line bg-th-surface p-0">
        {left.map((r) => {
          const start: SwipeAction | undefined = withStart
            ? { label: 'Done', icon: <CheckIcon size={18} />, tone: startTone, onAction: () => mark(r.id, 'Done') }
            : undefined;
          const end: SwipeAction | undefined = withEnd
            ? { label: 'Snooze', icon: <ClockIcon size={18} />, tone: endTone, onAction: () => mark(r.id, 'Snoozed') }
            : undefined;
          return (
            <li key={r.id} className="border-b border-th-line last:border-b-0">
              <SwipeRow start={start} end={end} disabled={disabled} className="bg-th-surface">
                <div className="flex items-center gap-1 bg-th-surface pe-1">
                  <ListRow as="div" className="min-w-0 flex-1" title={r.title} subtitle={r.subtitle} />
                  {withStart ? (
                    <IconButton label={`Mark "${r.title}" done`} onClick={() => mark(r.id, 'Done')}>
                      <CheckIcon size={18} />
                    </IconButton>
                  ) : null}
                  {withEnd ? (
                    <IconButton label={`Snooze "${r.title}"`} onClick={() => mark(r.id, 'Snoozed')}>
                      <ClockIcon size={18} />
                    </IconButton>
                  ) : null}
                </div>
              </SwipeRow>
            </li>
          );
        })}
        {left.length === 0 ? <li className="px-4 py-6 text-center text-sm text-th-hi3">All clear.</li> : null}
      </ul>
      <div className="mt-2 flex items-center justify-between gap-3 text-xs text-th-hi3">
        <span aria-live="polite">
          {Object.entries(gone)
            .map(([id, what]) => `${ROWS.find((r) => r.id === id)?.title}: ${what}`)
            .join(' · ') || 'Swipe a row on a touch screen, or use its buttons.'}
        </span>
        {Object.keys(gone).length ? (
          <button type="button" className="shrink-0 font-medium text-th-accent underline-offset-2 hover:underline pointer-coarse:min-h-11" onClick={() => setGone({})}>
            Reset
          </button>
        ) : null}
      </div>
    </div>
  );
}

const TONES = ['positive', 'neutral', 'warning'];

export const swipeRow: ComponentDoc = {
  id: 'swipe-row',
  name: 'SwipeRow',
  exports: ['SwipeRow'],
  summary:
    'A list row that reveals an action when swiped sideways on a touch screen, like Done to one side and Snooze to the other. Past the threshold the action color fills and its label shows; releasing there runs it once, and anything less springs back.',
  importLine: "import { SwipeRow } from '@nish/ui';",
  controls: [
    { key: 'start', label: 'Start action', type: 'boolean' },
    { key: 'end', label: 'End action', type: 'boolean' },
    { key: 'startTone', label: 'Start tone', type: 'select', options: TONES },
    { key: 'endTone', label: 'End tone', type: 'select', options: TONES },
    { key: 'disabled', label: 'Disabled', type: 'boolean' },
  ],
  initial: { start: true, end: true, startTone: 'positive', endTone: 'warning', disabled: false },
  render: (a) => (
    <Demo
      withStart={!!a.start}
      withEnd={!!a.end}
      startTone={a.startTone as SwipeActionTone}
      endTone={a.endTone as SwipeActionTone}
      disabled={!!a.disabled}
    />
  ),
  code: (a) =>
    [
      '<SwipeRow',
      ...(a.start ? [`  start={{ label: 'Done', icon: <CheckIcon />, tone: '${a.startTone}', onAction: markDone }}`] : []),
      ...(a.end ? [`  end={{ label: 'Snooze', icon: <ClockIcon />, tone: '${a.endTone}', onAction: snooze }}`] : []),
      ...(a.disabled ? ['  disabled'] : []),
      '>',
      '  <ListRow as="div" title="Package out for delivery" subtitle="Arrives today by 8 PM" />',
      '</SwipeRow>',
    ].join('\n'),
  stories: [
    { id: 'both', name: 'Done and Snooze', note: 'Swipe toward the end for Done, toward the start for Snooze.', render: () => <Demo /> },
    { id: 'start-only', name: 'One action', note: 'With only start, the row does not move toward the start.', render: () => <Demo withEnd={false} startTone="neutral" /> },
    {
      id: 'rtl',
      name: 'Right to left',
      note: 'Sides are logical: under dir="rtl" a swipe to the left reveals the start action.',
      render: () => (
        <div dir="rtl" className="w-full">
          <Demo />
        </div>
      ),
    },
    { id: 'disabled', name: 'Disabled', note: 'The row does not move; the buttons still work.', render: () => <Demo disabled /> },
  ],
  usage: `import { CheckIcon, ClockIcon, IconButton, ListRow, SwipeRow } from '@nish/ui';

export function ItemRow({ item, onDone, onSnooze }) {
  return (
    <li>
      <SwipeRow
        start={{ label: 'Done', icon: <CheckIcon />, tone: 'positive', onAction: () => onDone(item) }}
        end={{ label: 'Snooze', icon: <ClockIcon />, tone: 'warning', onAction: () => onSnooze(item) }}
      >
        <div className="flex items-center bg-th-surface">
          <ListRow as="div" className="flex-1" title={item.title} subtitle={item.summary} />
          <IconButton label="Mark done" onClick={() => onDone(item)}><CheckIcon /></IconButton>
          <IconButton label="Snooze" onClick={() => onSnooze(item)}><ClockIcon /></IconButton>
        </div>
      </SwipeRow>
    </li>
  );
}`,
  guidelines: [
    'Always offer the same actions without a swipe: buttons in the row, a menu or keyboard shortcuts. The row adds no keyboard handling and the revealed area is hidden from screen readers.',
    'Touch and pen only; a mouse drag does nothing, so desktop users rely on the buttons. touch-action is pan-y, and a gesture that moves vertically first (within 10px) stays a scroll.',
    'The threshold is the larger of threshold times the row width (35% by default) and 96px. Below it the row springs back; past it the action fills with its tone and the label shows, and releasing runs onAction once.',
    'start is revealed by a swipe toward the end (right in LTR), end by a swipe toward the start. Under dir="rtl" the sides swap.',
    'Give the row content an opaque background (bg-th-surface in a card) so it covers the action while it moves. A second finger or a pointer cancel puts the row back without running anything; with prefers-reduced-motion it snaps back with no spring.',
    'Use onSwipeStart to close another row or a menu that is open. Pass disabled while a write is in flight so a row cannot be swiped twice.',
  ],
};

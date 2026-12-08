import { TaskRow, type TaskRowState } from '../../src/components/task-row';
import { jsx } from '../lib/jsx';
import type { ComponentDoc } from './types';

// --- TaskRow -------------------------------------------------------------------------

/** A fixed clock for the docs, so every row shows the same elapsed time. */
const CLOCK = 1_700_000_000_000;
const STATES: TaskRowState[] = ['running', 'queued', 'waiting', 'done', 'failed'];

/** A 16px stroke icon for the docs examples (apps pass their own Lucide icons). */
function DocIcon({ d }: { d: string }) {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

const MAIL = 'M4 4h16v16H4zM4 7l8 6 8-6';
const SYNC = 'M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5';

export const taskRow: ComponentDoc = {
  id: 'task-row',
  name: 'TaskRow',
  exports: ['TaskRow'],
  summary:
    'One background task in a list: an icon, the title, a one-line detail, a state pill, the elapsed time (ticking once a second while it runs) and a progress bar when the progress is known. A link with href, a button with onClick.',
  importLine: "import { TaskRow } from '@nish/ui';",
  controls: [
    { key: 'state', label: 'State', type: 'select', options: [...STATES] },
    { key: 'progress', label: 'Progress (%)', type: 'number', min: 0, max: 100 },
    { key: 'known', label: 'Progress known', type: 'boolean' },
    { key: 'link', label: 'Link', type: 'boolean' },
  ],
  initial: { state: 'running', progress: 41, known: true, link: true },
  render: (a) => (
    <div className="w-full max-w-md rounded-lg border border-th-line bg-th-surface p-1">
      <TaskRow
        icon={<DocIcon d={MAIL} />}
        title="Mail backfill"
        detail="12,400 of 30,000 messages"
        state={a.state as TaskRowState}
        startedAt={CLOCK - 134_000}
        endedAt={a.state === 'done' || a.state === 'failed' ? CLOCK : undefined}
        now={CLOCK}
        progress={a.known ? Number(a.progress) / 100 : null}
        href={a.link ? '#task-row' : undefined}
      />
    </div>
  ),
  code: (a) =>
    jsx('TaskRow', {
      icon: '{<Mail />}',
      title: 'Mail backfill',
      detail: '12,400 of 30,000 messages',
      state: a.state,
      startedAt: '{task.startedAt}',
      progress: a.known ? Number(a.progress) / 100 : undefined,
      href: a.link ? '#/tasks/mail' : undefined,
    }),
  stories: [
    {
      id: 'list',
      name: 'Running and recent',
      note: 'A running task with known progress gets a bar; with none, a spinner (still under reduced motion). Finished tasks show how long they took.',
      wide: true,
      render: () => (
        <div className="flex w-full max-w-xl flex-col divide-y divide-th-line rounded-lg border border-th-line bg-th-surface">
          <TaskRow icon={<DocIcon d={MAIL} />} title="Mail backfill" detail="12,400 of 30,000 messages" state="running" startedAt={CLOCK - 134_000} now={CLOCK} progress={0.41} />
          <TaskRow icon={<DocIcon d={SYNC} />} title="Calendar sync" state="running" startedAt={CLOCK - 9_000} now={CLOCK} />
          <TaskRow icon={<DocIcon d={SYNC} />} title="Code session" detail="Waiting for you" state="waiting" startedAt={CLOCK - 3_780_000} now={CLOCK} href="#task-row" />
          <TaskRow icon={<DocIcon d={SYNC} />} title="Contacts sync" state="queued" />
          <TaskRow icon={<DocIcon d={SYNC} />} title="Roadmap sync" state="done" startedAt={CLOCK - 4_000} endedAt={CLOCK} />
          <TaskRow icon={<DocIcon d={SYNC} />} title="Fleet sync" detail="The service did not answer in 30 seconds." state="failed" startedAt={CLOCK - 31_000} endedAt={CLOCK} />
        </div>
      ),
    },
    {
      id: 'format',
      name: 'formatElapsed',
      note: 'The elapsed text: 0s, 59s, 2m 14s, 1h 3m.',
      render: () => <TaskRow title="A long title that truncates on a narrow phone screen without pushing the pill away" detail="And a detail line that truncates too" state="running" startedAt={CLOCK - 59_000} now={CLOCK} />,
    },
  ],
  usage: `import { TaskRow } from '@nish/ui';

export function Tasks({ running, recent }: TasksProps) {
  return (
    <ul>
      {[...running, ...recent].map((t) => (
        <li key={t.id}>
          <TaskRow
            title={t.title}
            detail={t.detail}
            state={t.state}
            startedAt={t.startedAt}
            endedAt={t.endedAt}
            progress={t.progress}
            href={t.href ?? undefined}
          />
        </li>
      ))}
    </ul>
  );
}`,
  guidelines: [
    'state is running, queued, waiting, done or failed; the pill reads it in sentence case (strings chatTaskRunning and the rest).',
    'Pass startedAt (and endedAt once it ends). Without now, the row reads the clock after mount and ticks once a second only while running, so the server render shows no time. formatElapsed is the formatter.',
    'progress is 0 to 1; null or omitted means unknown: a running task then shows a spinner instead of a bar.',
    'The row is 44px or taller. Give it href to open the task, or onClick for a sheet; with neither it is static.',
  ],
  api: {
    functions: ['formatElapsed', 'taskStateTone'],
    interfaces: [],
  },
};

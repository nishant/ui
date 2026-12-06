import { useState } from 'react';
import { Badge, IconButton } from '../../src';
import {
  AssistantMark,
  AssistantTurn,
  ChatApprovalCard,
  ChatAttachment,
  ChatComposer,
  ChatQuestionCard,
  ChatResultCard,
  PaperclipIcon,
  ChatThinking,
  Markdown,
  ToolCallGroup,
  TurnActions,
  UserTurn,
  type ToolCall,
} from '../../src/chat';
import type { ComponentDoc } from './types';

// --- The chat kit (nish-ui/chat) ----------------------------------------------------------

/** A fixed clock for the docs, so every approval card shows the same expiry. */
const CLOCK = 1_700_000_000_000;

const REPLY = `The last build **passed** in 4 min 12 s. Two warnings came up:

1. \`lint\` flagged an unused import in \`src/report.ts\`.
2. One test took 9 s; the rest finished under 1 s.

The full log is on [the build page](https://ci.example.com/runs/1482).`;

const PARTIAL = `Reading the log now. So far the build **passed** and the slowest step is`;

const CALLS: ToolCall[] = [
  { id: '1', name: 'builds.list', detail: 'last 5 builds', ms: 412, state: 'ok' },
  { id: '2', name: 'builds.log', detail: 'build 1482', ms: 838, state: 'ok' },
  { id: '3', name: 'tests.slowest', detail: 'build 1482, top 3', ms: 1210, state: 'error' },
];

const RUNNING: ToolCall[] = [
  { id: '1', name: 'builds.list', detail: 'last 5 builds', ms: 412, state: 'ok' },
  { id: '2', name: 'builds.log', detail: 'build 1482', state: 'running' },
];

const LINES: [string, string][] = [
  ['Action', 'Send the weekly report'],
  ['To', 'The team list (4 people)'],
  ['Attachment', 'report-week-48.pdf'],
];

const EVERY_BLOCK = `# Heading 1
## Heading 2
### Heading 3

A paragraph with **bold**, *italic*, ~~struck~~ and \`inline code\`, a [link](https://docs.example.com/guide), an autolink https://example.com and <someone@example.com>.

- A bullet
  - A nested bullet
    1. A nested number

* [x] A finished task
* [ ] An open task

> A block quote that wraps onto a second line on a phone.

| Step | Time | Note |
| :--- | ---: | :---: |
| \`install\` | 38 s | cached |
| \`test\` | 2 min 4 s | 1 slow |

\`\`\`ts
const total = steps.reduce((sum, s) => sum + s.ms, 0);
\`\`\`

    indented code

---

![A chart of build times](https://cdn.example.com/chart.png)

Raw HTML stays text: <script>alert(1)</script> and [a script link](javascript:alert(1)).`;

/** A 16px stroke icon for the docs examples (apps pass their own Lucide icons). */
function DocIcon({ d }: { d: string }) {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function ThreadDemo({ streaming, approval, busy }: { streaming: boolean; approval: 'pending' | 'approved' | 'denied' | 'expired'; busy: boolean }) {
  return (
    <div className="flex w-full max-w-2xl flex-col gap-5">
      <UserTurn when="9:41">Summarize the build log and send the weekly report.</UserTurn>
      <AssistantTurn meta={<span>Sonnet 5.5</span>} streaming={streaming}>
        <ChatThinking seconds={streaming ? undefined : 3} streaming={streaming}>
          The person wants a short summary first, then the report sent. Read the newest build log.
        </ChatThinking>
        <ToolCallGroup calls={streaming ? RUNNING : CALLS} />
        <Markdown source={streaming ? PARTIAL : REPLY} />
        {streaming ? null : (
          <ChatApprovalCard
            badge={<Badge tone="warn" size="xs">Confirm</Badge>}
            tool="report.send"
            lines={LINES}
            expiresAt={CLOCK + 4 * 60_000 + 20_000}
            now={CLOCK}
            state={approval}
            onReview={() => undefined}
            onDeny={() => undefined}
          />
        )}
      </AssistantTurn>
      <ChatComposer onSend={() => undefined} onStop={() => undefined} busy={busy || streaming} placeholder="Ask anything" />
    </div>
  );
}

function ComposerDemo({ busy }: { busy: boolean }) {
  const [sent, setSent] = useState<string[]>([]);
  return (
    <div className="flex w-full flex-col gap-2">
      <ChatComposer
        onSend={(t) => setSent((s) => [...s, t].slice(-3))}
        onStop={() => undefined}
        busy={busy}
        placeholder="Ask anything"
        suggestions={busy ? undefined : ['Summarize the build log', 'List open pull requests', 'What failed last night?']}
        tools={
          <IconButton label="Attach a file" size="sm">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
            </svg>
          </IconButton>
        }
        trailing={<span className="px-1 text-xs text-th-hi3">Sonnet 5.5</span>}
      />
      {sent.length ? <p className="text-xs text-th-hi3">Sent: {sent.join(' · ')}</p> : null}
    </div>
  );
}

export const chatDoc: ComponentDoc = {
  id: 'chat',
  name: 'Chat kit',
  exports: ['UserTurn', 'AssistantTurn', 'AssistantMark', 'TurnActions', 'ChatThinking', 'ToolCallGroup', 'ChatApprovalCard', 'ChatResultCard', 'ChatAttachment', 'ChatQuestionCard', 'ChatComposer', 'Markdown'],
  summary:
    'The pieces of a chat thread: the person\'s turn, the assistant\'s turn with a streaming caret, collapsible thinking, a group of tool calls, an approval card, a result card, attachment chips, a question card, the composer and safe Markdown. Presentational only: the app brings the messages, the transport and the routes.',
  importLine: "import { AssistantTurn, ChatComposer, Markdown, UserTurn } from '@nish/ui/chat';",
  controls: [
    { key: 'streaming', label: 'Streaming', type: 'boolean' },
    { key: 'approval', label: 'Approval', type: 'select', options: ['pending', 'approved', 'denied', 'expired'] },
    { key: 'busy', label: 'Composer busy', type: 'boolean' },
  ],
  initial: { streaming: false, approval: 'pending', busy: false },
  render: (a) => <ThreadDemo streaming={!!a.streaming} approval={a.approval as 'pending'} busy={!!a.busy} />,
  code: (a) =>
    [
      '<UserTurn when="9:41">Summarize the build log and send the weekly report.</UserTurn>',
      `<AssistantTurn meta="Sonnet 5.5"${a.streaming ? ' streaming' : ''}>`,
      `  <ChatThinking ${a.streaming ? 'streaming' : 'seconds={3}'}>{thinking}</ChatThinking>`,
      '  <ToolCallGroup calls={calls} />',
      '  <Markdown source={reply} />',
      ...(a.streaming
        ? []
        : [
            '  <ChatApprovalCard',
            '    tool="report.send"',
            '    lines={[["Action", "Send the weekly report"]]}',
            '    expiresAt={approval.expiresAt}',
            ...(a.approval !== 'pending' ? [`    state="${a.approval}"`] : []),
            '    onReview={openSheet}',
            '    onDeny={deny}',
            '  />',
          ]),
      '</AssistantTurn>',
      `<ChatComposer onSend={send} onStop={stop}${a.busy || a.streaming ? ' busy' : ''} />`,
    ].join('\n'),
  stories: [
    {
      id: 'turn-actions',
      name: 'Turn actions',
      note: 'TurnActions puts small icon buttons under a turn through its actions slot. On a mouse they show when the turn is hovered or focused; on touch they always show and each is 44px. The app passes the icons and labels.',
      wide: true,
      render: () => (
        <div className="flex w-full max-w-2xl flex-col gap-5">
          <UserTurn when="9:41" actions={<TurnActions actions={[
            { id: 'copy', label: 'Copy', icon: <DocIcon d="M8 8h11v11H8zM5 16V5h11" />, onClick: () => undefined },
            { id: 'edit', label: 'Edit', icon: <DocIcon d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" />, onClick: () => undefined },
          ]} />}>
            Summarize the build log.
          </UserTurn>
          <AssistantTurn meta="Sonnet 5.5" actions={<TurnActions actions={[
            { id: 'copy', label: 'Copy', icon: <DocIcon d="M8 8h11v11H8zM5 16V5h11" />, onClick: () => undefined },
            { id: 'branch', label: 'Branch', icon: <DocIcon d="M6 3v12M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 9a9 9 0 0 1-9 9" />, onClick: () => undefined },
          ]} />}>
            <Markdown source="The build **passed** in 4 min 12 s." />
          </AssistantTurn>
        </div>
      ),
    },
    {
      id: 'streaming',
      name: 'A streaming turn',
      note: 'Thinking reads "Thinking…", a tool is still running, and a caret follows the last text. The content column is aria-busy until the reply ends.',
      wide: true,
      render: () => (
        <AssistantTurn meta="Sonnet 5.5" streaming className="w-full max-w-2xl">
          <ChatThinking streaming>Read the newest build log first.</ChatThinking>
          <ToolCallGroup calls={RUNNING} />
          <Markdown source={PARTIAL} />
        </AssistantTurn>
      ),
    },
    {
      id: 'finished',
      name: 'A finished turn',
      note: 'Thinking collapsed to "Thought for 3s", three tool calls (open to see each row, one failed), and the reply in Markdown.',
      wide: true,
      render: () => (
        <div className="flex w-full max-w-2xl flex-col gap-5">
          <UserTurn when="9:41">Summarize the build log</UserTurn>
          <AssistantTurn meta="Sonnet 5.5 · $0.01">
            <ChatThinking seconds={3}>Read the newest build log, then the slowest tests.</ChatThinking>
            <ToolCallGroup calls={CALLS} defaultOpen />
            <Markdown source={REPLY} />
          </AssistantTurn>
        </div>
      ),
    },
    {
      id: 'approval-pending',
      name: 'Approval card, pending',
      note: 'A warn border, the tool, what it will do and the time left. Review opens the app\'s approval sheet; the buttons are 44px on touch screens.',
      render: () => (
        <ChatApprovalCard
          className="w-full"
          badge={<Badge tone="warn" size="xs">Confirm</Badge>}
          tool="report.send"
          lines={LINES}
          expiresAt={CLOCK + 4 * 60_000 + 20_000}
          now={CLOCK}
          onReview={() => undefined}
          onDeny={() => undefined}
        />
      ),
    },
    {
      id: 'approval-decided',
      name: 'Approval card, decided',
      note: 'Approved, denied and expired cards are muted, say what happened and have no buttons.',
      render: () => (
        <div className="flex w-full flex-col gap-3">
          <ChatApprovalCard state="approved" tool="report.send" lines={LINES.slice(0, 1)} />
          <ChatApprovalCard state="denied" tool="report.send" lines={LINES.slice(0, 1)} />
          <ChatApprovalCard state="expired" tool="report.send" lines={LINES.slice(0, 1)} />
        </div>
      ),
    },
    {
      id: 'result',
      name: 'Result card',
      note: 'A tool\'s result inline in a reply, with actions in the header.',
      render: () => (
        <ChatResultCard
          className="w-full"
          title="Slowest tests in build 1482"
          icon={<AssistantMark size={16} className="bg-transparent" />}
          actions={<IconButton label="Copy" size="sm">⧉</IconButton>}
        >
          <Markdown source={'| Test | Time |\n| :--- | ---: |\n| `report renders` | 9.1 s |\n| `export csv` | 0.8 s |\n| `sign in` | 0.6 s |'} />
        </ChatResultCard>
      ),
    },
    {
      id: 'attachments',
      name: 'Attachments',
      note: 'Chips for files and references: uploading, an error, removable drafts, and a sent reference that links out.',
      wide: true,
      render: () => (
        <div className="flex w-full flex-wrap gap-1.5">
          <ChatAttachment kind="image" title="whiteboard-photo.jpg" meta="1.2 MB" onRemove={() => undefined} />
          <ChatAttachment kind="pdf" title="quarterly-report-final-version-2.pdf" meta="3.4 MB" onRemove={() => undefined} />
          <ChatAttachment kind="text" title="notes.md" busy meta="Uploading" />
          <ChatAttachment kind="pdf" title="scan.pdf" error="Too big: 12 MB, the limit is 10 MB." onRemove={() => undefined} />
          <ChatAttachment kind="ref" title="Build 1482 failed" meta="as of 3:04 PM" href="#chat" />
        </div>
      ),
    },
    {
      id: 'question',
      name: 'Question card',
      note: 'The assistant asks; the person picks one (or several with multiSelect) or types their own under Other. Answered cards show the answer.',
      render: () => (
        <div className="flex w-full flex-col gap-3">
          <ChatQuestionCard
            header="Report format"
            question="Which format should the weekly report use?"
            options={[
              { label: 'A table', description: 'One row per project.' },
              { label: 'A short summary', description: 'Three sentences.' },
              { label: 'Both' },
            ]}
            onSubmit={() => undefined}
            onSkip={() => undefined}
          />
          <ChatQuestionCard question="Which days?" options={[{ label: 'Monday' }, { label: 'Friday' }]} multiSelect onSubmit={() => undefined} answered={['Monday', 'Friday']} />
        </div>
      ),
    },
    {
      id: 'composer',
      name: 'Composer, idle',
      note: 'Suggestion chips fill the box. Enter sends, Shift+Enter adds a line, and Send stays off for blank text. The box grows to 12 lines.',
      render: () => <ComposerDemo busy={false} />,
    },
    {
      id: 'composer-busy',
      name: 'Composer, busy',
      note: 'While a reply runs, Send becomes Stop and Enter does not send.',
      render: () => <ComposerDemo busy />,
    },
    {
      id: 'composer-attachments',
      name: 'Composer with attachments',
      note: 'Draft chips sit inside the box above the text; the attach button goes in tools.',
      render: () => (
        <ChatComposer
          className="w-full"
          onSend={() => undefined}
          tools={<IconButton label="Attach a file" size="sm"><PaperclipIcon size={16} /></IconButton>}
          attachments={
            <>
              <ChatAttachment kind="image" title="photo.jpg" meta="820 KB" onRemove={() => undefined} />
              <ChatAttachment kind="ref" title="Build 1482 failed" onRemove={() => undefined} />
            </>
          }
        />
      ),
    },
    {
      id: 'markdown',
      name: 'Markdown, every block',
      note: 'Headings, emphasis, links with their host, nested and task lists, a quote, a table with inline code, fenced code with copy, indented code, a rule, an image (never loaded: a link instead) and raw HTML shown as text.',
      wide: true,
      render: () => <Markdown source={EVERY_BLOCK} className="w-full max-w-2xl" />,
    },
  ],
  usage: `import { AssistantTurn, ChatComposer, ChatThinking, Markdown, ToolCallGroup, UserTurn } from '@nish/ui/chat';

export function Thread({ turns, running, send, stop }: ThreadProps) {
  return (
    <>
      {turns.map((t) =>
        t.role === 'user' ? (
          <UserTurn key={t.id} when={t.time}>{t.text}</UserTurn>
        ) : (
          <AssistantTurn key={t.id} meta={t.model} streaming={t.id === running}>
            {t.thinking ? <ChatThinking seconds={t.thinkingSeconds}>{t.thinking}</ChatThinking> : null}
            <ToolCallGroup calls={t.calls} />
            <Markdown source={t.text} />
          </AssistantTurn>
        ),
      )}
      <ChatComposer onSend={send} onStop={stop} busy={running !== null} />
    </>
  );
}`,
  guidelines: [
    'Import from @nish/ui/chat: the kit is its own subpath, so apps without a chat never load it. Every string comes from the provider\'s chat strings (chatAssistant, chatUsedTools, chatApprovalExpiresIn and the rest).',
    'AssistantTurn: set streaming while the reply arrives. It shows a caret at the end of the last Markdown paragraph and sets aria-busy on the content; clear it when the turn ends. Pass name, meta and mark to change the header.',
    'ChatThinking reads "Thinking…" while streaming, "Thought for {s}s" with seconds, or "Thinking". It is a Disclosure (size sm), closed by default.',
    'ToolCallGroup takes ToolCall rows (id, name, detail, ms, state, icon). State is running, ok, error or waiting; each has its own glyph and a screen reader label. The summary says "Using n tools" while any runs. No calls renders nothing. toolCallTotals and chatSecondsText are the helpers behind the summary.',
    'ChatApprovalCard sits in the thread. Review should open the app\'s ApprovalSheet; the card never approves. Pass expiresAt for "Expires in {m} min" (approvalMinutesLeft rounds up); without now it reads the browser clock after mount, so the server render has no expiry text. Decided cards (approved, denied, expired) are muted and have no buttons.',
    'ChatComposer: Enter sends, Shift+Enter adds a line, and Enter during IME composition never sends (canSendChat is the rule for blank, busy and disabled). While busy, Send becomes Stop. Put a model picker or attach button in tools or trailing. Uncontrolled it clears after a send; controlled, clear it in onSend.',
    'ChatAttachment is a chip for a draft or a sent attachment: kind picks the icon (image, pdf, text, ref), thumbnail replaces it, busy shows a spinner, error turns it red, onRemove adds a 44px remove button, href makes the title a link. Put draft chips in the attachments slot of ChatComposer; the app handles files, drop and paste.',
    'ChatQuestionCard: a question from the assistant with choices. An Other row with a text field is always added; Submit stays off until something is chosen and passes the labels (questionAnswers puts the Other text in place). Pass answered to show the answer read-only; an empty array reads Skipped.',
    'Markdown renders with the package\'s own parser (parseMarkdown) into .nish-prose. Raw HTML is always text, links are kept only for http, https and mailto (markdownHref), external links get rel="noopener noreferrer nofollow" and a muted (host) after text that hides the host, and images are never loaded. Input longer than MARKDOWN_MAX (200,000 characters) renders as plain preformatted text. A partial reply (an unclosed fence or emphasis) renders without throwing.',
    'Keep sample data generic. The kit knows nothing about models, tools or routes: map your own data onto these props.',
  ],
  api: {
    functions: ['toolCallTotals', 'chatSecondsText', 'approvalMinutesLeft', 'canSendChat', 'questionAnswers', 'parseMarkdown', 'markdownHref'],
    interfaces: ['ToolCall', 'ChatQuestionOption'],
  },
};

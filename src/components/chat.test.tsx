import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as chatEntry from '../chat';
import { chatCases } from '../../tests/ssr/cases';
import {
  AssistantMark,
  AssistantTurn,
  ChatPickerMenu,
  ChatStarter,
  ChatVoiceButton,
  ChatApprovalCard,
  ChatAttachment,
  ChatComposer,
  ChatQuestionCard,
  ChatResultCard,
  ChatThinking,
  ToolCallGroup,
  TurnActions,
  UserTurn,
  approvalMinutesLeft,
  canSendChat,
  chatSecondsText,
  toolCallTotals,
  type ToolCall,
} from './chat';
import { questionAnswers } from './chat-classes';
import { Markdown } from './markdown';
import { NishProvider } from './provider';

const NOW = 1_700_000_000_000;

describe('chat helpers', () => {
  it('totals tool calls and reports a running one', () => {
    expect(toolCallTotals([])).toEqual({ running: false, totalMs: 0 });
    expect(toolCallTotals([{ ms: 400, state: 'ok' }, { ms: 850, state: 'error' }, { state: 'waiting' }])).toEqual({ running: false, totalMs: 1250 });
    expect(toolCallTotals([{ ms: 100, state: 'ok' }, { ms: Number.NaN, state: 'running' }])).toEqual({ running: true, totalMs: 100 });
  });

  it('formats seconds with one decimal', () => {
    expect(chatSecondsText(1234)).toBe('1.2');
    expect(chatSecondsText(0)).toBe('0.0');
    expect(chatSecondsText(-5)).toBe('0.0');
  });

  it('rounds minutes left up and never below zero', () => {
    expect(approvalMinutesLeft(NOW + 300_000, NOW)).toBe(5);
    expect(approvalMinutesLeft(NOW + 30_000, NOW)).toBe(1);
    expect(approvalMinutesLeft(NOW + 61_000, NOW)).toBe(2);
    expect(approvalMinutesLeft(NOW, NOW)).toBe(0);
    expect(approvalMinutesLeft(NOW - 1, NOW)).toBe(0);
  });

  it('sends only non-blank text when idle and enabled', () => {
    expect(canSendChat('hi', false, false)).toBe(true);
    expect(canSendChat('   \n ', false, false)).toBe(false);
    expect(canSendChat('hi', true, false)).toBe(false);
    expect(canSendChat('hi', false, true)).toBe(false);
  });
});

describe('UserTurn, AssistantTurn and AssistantMark', () => {
  it('UserTurn shows the text and the when line; ref, className and rest pass through', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <UserTurn ref={ref} when="9:41" className="extra" data-x="1">
        Summarize the build log
      </UserTurn>,
    );
    const root = container.firstElementChild as HTMLDivElement;
    expect(ref.current).toBe(root);
    expect(root.className).toContain('extra');
    expect(root.dataset.x).toBe('1');
    expect(root.textContent).toBe('Summarize the build log9:41');
  });

  it('AssistantTurn names the assistant, shows meta and the default mark', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <AssistantTurn ref={ref} meta="Sonnet 5.5" id="t">
        Done.
      </AssistantTurn>,
    );
    const root = container.firstElementChild as HTMLDivElement;
    expect(ref.current).toBe(root);
    expect(root.id).toBe('t');
    expect(screen.getByText('Assistant')).toBeTruthy();
    expect(screen.getByText('Sonnet 5.5')).toBeTruthy();
    expect(root.querySelector('[aria-hidden="true"] svg')).not.toBeNull();
    expect(root.dataset.state).toBe('done');
    expect(root.querySelector('[aria-busy]')).toBeNull();
    expect(root.querySelector('[data-chat-caret]')).toBeNull();
  });

  it('AssistantTurn while streaming shows a caret and sets aria-busy', () => {
    const { container } = render(
      <AssistantTurn streaming name="Helper" mark={null}>
        <Markdown source="Working on it" />
      </AssistantTurn>,
    );
    const root = container.firstElementChild as HTMLDivElement;
    expect(root.dataset.state).toBe('streaming');
    expect(root.querySelector('[aria-busy="true"]')).not.toBeNull();
    const caret = root.querySelector('[data-chat-caret]')!;
    expect(caret.getAttribute('aria-hidden')).toBe('true');
    expect(caret.previousElementSibling?.classList.contains('nish-prose')).toBe(true);
    expect(screen.getByText('Helper')).toBeTruthy();
    expect(root.querySelector('svg')).toBeNull();
  });

  it('AssistantMark is decorative and sized', () => {
    const { container } = render(<AssistantMark size={32} className="m" />);
    const root = container.firstElementChild as HTMLSpanElement;
    expect(root.getAttribute('aria-hidden')).toBe('true');
    expect(root.style.width).toBe('32px');
    expect(root.className).toContain('m');
  });

  it('takes the assistant name from a provider', () => {
    render(
      <NishProvider strings={{ chatAssistant: 'Helfer' }}>
        <AssistantTurn>Hallo</AssistantTurn>
      </NishProvider>,
    );
    expect(screen.getByText('Helfer')).toBeTruthy();
  });
});

describe('TurnActions', () => {
  it('renders a labelled toolbar of icon buttons that call their handlers', () => {
    const copy = vi.fn();
    const edit = vi.fn();
    render(
      <UserTurn when="3h ago" actions={<TurnActions actions={[
        { id: 'copy', label: 'Copy', icon: <span>c</span>, onClick: copy },
        { id: 'edit', label: 'Edit', icon: <span>e</span>, onClick: edit, disabled: true },
      ]} />}>
        Hello
      </UserTurn>,
    );
    const bar = screen.getByRole('toolbar', { name: 'Message actions' });
    expect(bar.className).toContain('pointer-fine:opacity-0');
    const copyBtn = screen.getByRole('button', { name: 'Copy' });
    expect(copyBtn.getAttribute('data-action')).toBe('copy');
    expect(copyBtn.className).toContain('pointer-coarse:size-11');
    fireEvent.click(copyBtn);
    expect(copy).toHaveBeenCalledTimes(1);
    const editBtn = screen.getByRole('button', { name: 'Edit' }) as HTMLButtonElement;
    expect(editBtn.disabled).toBe(true);
  });

  it('renders nothing with no actions, and sits under an assistant reply', () => {
    const { container } = render(<TurnActions actions={[]} />);
    expect(container.innerHTML).toBe('');
    render(
      <AssistantTurn actions={<TurnActions label="Reply actions" actions={[{ id: 'branch', label: 'Branch', icon: <span>b</span>, onClick: () => undefined }]} />}>
        Done
      </AssistantTurn>,
    );
    expect(screen.getByRole('toolbar', { name: 'Reply actions' })).toBeTruthy();
  });
});

describe('ChatThinking', () => {
  it('reads Thinking…, Thought for {s}s or Thinking', () => {
    const { rerender, container } = render(<ChatThinking streaming>Reading</ChatThinking>);
    expect(container.querySelector('summary')!.textContent).toBe('Thinking…');
    rerender(<ChatThinking seconds={4.4}>Reading</ChatThinking>);
    expect(container.querySelector('summary')!.textContent).toBe('Thought for 4s');
    rerender(<ChatThinking>Reading</ChatThinking>);
    expect(container.querySelector('summary')!.textContent).toBe('Thinking');
  });

  it('is a details element, closed by default, open with defaultOpen; ref passes through', () => {
    const ref = createRef<HTMLDetailsElement>();
    const { container, rerender } = render(<ChatThinking ref={ref}>x</ChatThinking>);
    expect(ref.current?.tagName).toBe('DETAILS');
    expect(ref.current!.open).toBe(false);
    rerender(<ChatThinking key="b" defaultOpen>x</ChatThinking>);
    expect((container.querySelector('details') as HTMLDetailsElement).open).toBe(true);
  });
});

describe('ToolCallGroup', () => {
  const calls: ToolCall[] = [
    { id: '1', name: 'builds.list', detail: 'last 5 builds', ms: 412, state: 'ok' },
    { id: '2', name: 'builds.log', ms: 838, state: 'error' },
    { id: '3', name: 'report.send', state: 'waiting' },
  ];

  it('renders nothing with no calls', () => {
    const { container } = render(<ToolCallGroup calls={[]} />);
    expect(container.innerHTML).toBe('');
  });

  it('summarizes Used n tools with the total, and one row per call with a labelled state', () => {
    const { container } = render(<ToolCallGroup calls={calls} defaultOpen data-x="1" />);
    const root = container.firstElementChild as HTMLDivElement;
    expect(root.dataset.x).toBe('1');
    expect(root.dataset.state).toBe('done');
    expect(container.querySelector('summary')!.textContent).toBe('Used 3 tools1.3s');
    const rows = container.querySelectorAll('li');
    expect(rows).toHaveLength(3);
    expect(rows[0]!.textContent).toContain('builds.list');
    expect(rows[0]!.textContent).toContain('last 5 builds');
    expect(rows[0]!.textContent).toContain('412 ms');
    expect(screen.getByText('Succeeded')).toBeTruthy();
    expect(screen.getByText('Failed')).toBeTruthy();
    expect(screen.getByText('Waiting')).toBeTruthy();
    expect(rows[0]!.querySelector('code')!.className).toContain('font-mono');
  });

  it('says Using while any call runs, and singular for one', () => {
    const { container, rerender } = render(<ToolCallGroup calls={[...calls, { id: '4', name: 'x', state: 'running' }]} />);
    expect(container.querySelector('summary')!.textContent).toContain('Using 4 tools');
    expect((container.firstElementChild as HTMLElement).dataset.state).toBe('running');
    rerender(<ToolCallGroup calls={[{ id: '1', name: 'x', state: 'ok' }]} />);
    expect(container.querySelector('summary')!.textContent).toBe('Used 1 tool');
  });
});

describe('ChatApprovalCard', () => {
  it('pending: title, tool, lines, expiry from expiresAt and now, Review and Deny', () => {
    const onReview = vi.fn();
    const onDeny = vi.fn();
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <ChatApprovalCard
        ref={ref}
        badge={<span>Confirm</span>}
        tool="report.send"
        lines={[
          ['Action', 'Send report'],
          ['To', 'The team'],
        ]}
        expiresAt={NOW + 4 * 60_000 + 10_000}
        now={NOW}
        onReview={onReview}
        onDeny={onDeny}
        className="c"
      />,
    );
    const root = container.firstElementChild as HTMLDivElement;
    expect(ref.current).toBe(root);
    expect(root.dataset.state).toBe('pending');
    expect(root.className).toContain('border-th-warn');
    expect(root.className).toContain('c');
    expect(screen.getByText('Waiting for your approval')).toBeTruthy();
    expect(screen.getByText('report.send')).toBeTruthy();
    expect(screen.getByText('Send report')).toBeTruthy();
    expect(screen.getByText('Expires in 5 min')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Review' }));
    fireEvent.click(screen.getByRole('button', { name: 'Deny' }));
    expect(onReview).toHaveBeenCalledTimes(1);
    expect(onDeny).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['approved', 'Approved'],
    ['denied', 'Denied'],
    ['expired', 'Expired'],
  ] as const)('%s: muted, the title says so, no buttons and no expiry', (state, title) => {
    const { container } = render(
      <ChatApprovalCard state={state} title="Custom" lines={[['Action', 'Send report']]} expiresAt={NOW + 60_000} now={NOW} onReview={() => {}} onDeny={() => {}} />,
    );
    const root = container.firstElementChild as HTMLDivElement;
    expect(root.dataset.state).toBe(state);
    expect(screen.getByText(title)).toBeTruthy();
    expect(screen.queryByText('Custom')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByText(/Expires in/)).toBeNull();
    expect(root.className).not.toContain('border-th-warn');
  });

  it('uses the browser clock after mount when now is not given, and ticks', () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    render(<ChatApprovalCard expiresAt={NOW + 2 * 60_000} />);
    expect(screen.queryByText(/Expires in/)).toBeNull();
    act(() => {
      vi.advanceTimersByTime(0);
    });
    expect(screen.getByText('Expires in 2 min')).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(75_000);
    });
    expect(screen.getByText('Expires in 1 min')).toBeTruthy();
  });

  it('shows no expiry text on the server without now', () => {
    const html = renderToString(<ChatApprovalCard expiresAt={NOW + 60_000} onReview={() => {}} />);
    expect(html).not.toContain('Expires in');
    expect(html).toContain('Review');
  });

  it('takes labels from props and strings from a provider', () => {
    render(
      <NishProvider strings={{ chatApprovalWaiting: 'Wartet', chatApprovalExpiresIn: (m) => `Noch ${m} Min.` }}>
        <ChatApprovalCard expiresAt={NOW + 60_000} now={NOW} onReview={() => {}} reviewLabel="Ansehen" onDeny={() => {}} denyLabel="Ablehnen" />
      </NishProvider>,
    );
    expect(screen.getByText('Wartet')).toBeTruthy();
    expect(screen.getByText('Noch 1 Min.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ansehen' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ablehnen' })).toBeTruthy();
  });
});

describe('ChatResultCard', () => {
  it('renders the title, icon, actions and body', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <ChatResultCard ref={ref} title="Open pull requests" icon={<svg data-testid="i" />} actions={<button type="button">Save</button>} data-x="1">
        Three are open.
      </ChatResultCard>,
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(screen.getByText('Open pull requests')).toBeTruthy();
    expect(screen.getByTestId('i')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Save' })).toBeTruthy();
    expect(screen.getByText('Three are open.')).toBeTruthy();
    expect((container.firstElementChild as HTMLElement).dataset.x).toBe('1');
  });
});

describe('ChatAttachment', () => {
  it('shows the title, meta and a named remove button, and links when href is set', () => {
    const onRemove = vi.fn();
    const ref = createRef<HTMLDivElement>();
    render(<ChatAttachment ref={ref} kind="ref" title="Build 1482" meta="as of 3:04 PM" href="#/e/x" onRemove={onRemove} />);
    expect(ref.current?.dataset.kind).toBe('ref');
    expect(screen.getByRole('link', { name: 'Build 1482' }).getAttribute('href')).toBe('#/e/x');
    expect(screen.getByText('as of 3:04 PM')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Remove Build 1482' }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it('shows an error in place of meta, and no remove button without onRemove', () => {
    const { container } = render(<ChatAttachment kind="pdf" title="scan.pdf" meta="12 MB" error="Too big" />);
    expect(screen.getByRole('alert').textContent).toBe('Too big');
    expect(screen.queryByText('12 MB')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect((container.firstChild as HTMLElement).dataset.state).toBe('error');
  });
});

describe('ChatQuestionCard', () => {
  const options = [{ label: 'A table', description: 'One row each' }, { label: 'A summary' }];

  it('keeps Submit off until a choice, then submits the label', () => {
    const onSubmit = vi.fn();
    render(<ChatQuestionCard header="Format" question="Which one?" options={options} onSubmit={onSubmit} onSkip={() => undefined} />);
    const submit = screen.getByRole('button', { name: 'Submit' }) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    fireEvent.click(screen.getByRole('radio', { name: /A summary/ }));
    expect(submit.disabled).toBe(false);
    fireEvent.click(submit);
    expect(onSubmit).toHaveBeenCalledWith(['A summary']);
  });

  it('submits the Other text, and only when it is not blank', () => {
    const onSubmit = vi.fn();
    render(<ChatQuestionCard question="Which one?" options={options} onSubmit={onSubmit} />);
    fireEvent.click(screen.getByRole('radio', { name: 'Other' }));
    const submit = screen.getByRole('button', { name: 'Submit' }) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    fireEvent.change(screen.getByRole('textbox', { name: 'Other' }), { target: { value: '  A chart ' } });
    fireEvent.click(submit);
    expect(onSubmit).toHaveBeenCalledWith(['A chart']);
    expect(screen.queryByRole('button', { name: 'Skip' })).toBeNull();
  });

  it('lets several be picked with multiSelect', () => {
    const onSubmit = vi.fn();
    render(<ChatQuestionCard question="Which?" options={options} multiSelect onSubmit={onSubmit} />);
    fireEvent.click(screen.getByRole('checkbox', { name: /A table/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: /A summary/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: /A table/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(onSubmit).toHaveBeenCalledWith(['A summary']);
  });

  it('shows an answer read-only, and Skipped for an empty one', () => {
    const { rerender, container } = render(<ChatQuestionCard question="Which?" options={options} onSubmit={() => undefined} answered={['A table']} />);
    expect((container.firstChild as HTMLElement).dataset.state).toBe('answered');
    expect(screen.getByText('A table')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
    rerender(<ChatQuestionCard question="Which?" options={options} onSubmit={() => undefined} answered={[]} />);
    expect(screen.getByText('Skipped')).toBeTruthy();
  });

  it('questionAnswers keeps order and drops a blank Other', () => {
    expect(questionAnswers(['b', 'o', 'a'], ' x ', 'o')).toEqual(['b', 'x', 'a']);
    expect(questionAnswers(['o'], '   ', 'o')).toEqual([]);
  });
});

describe('ChatComposer', () => {
  afterEach(() => vi.restoreAllMocks());
  const box = () => screen.getByRole('textbox', { name: 'Message' }) as HTMLTextAreaElement;

  it('Enter sends and clears (uncontrolled); Shift+Enter does not send', () => {
    const onSend = vi.fn();
    render(<ChatComposer onSend={onSend} />);
    fireEvent.change(box(), { target: { value: 'Summarize the build log' } });
    fireEvent.keyDown(box(), { key: 'Enter', shiftKey: true });
    expect(onSend).not.toHaveBeenCalled();
    fireEvent.keyDown(box(), { key: 'Enter' });
    expect(onSend).toHaveBeenCalledWith('Summarize the build log');
    expect(box().value).toBe('');
  });

  it('Shift+Enter keeps the default (a new line)', () => {
    render(<ChatComposer onSend={() => {}} defaultValue="a" />);
    const ev = new KeyboardEvent('keydown', { key: 'Enter', shiftKey: true, bubbles: true, cancelable: true });
    box().dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(false);
  });

  it('Enter during IME composition never sends', () => {
    const onSend = vi.fn();
    render(<ChatComposer onSend={onSend} defaultValue="にほん" />);
    fireEvent.compositionStart(box());
    fireEvent.keyDown(box(), { key: 'Enter' });
    fireEvent.compositionEnd(box());
    fireEvent.keyDown(box(), { key: 'Enter', isComposing: true });
    fireEvent.keyDown(box(), { key: 'Enter', keyCode: 229 });
    expect(onSend).not.toHaveBeenCalled();
    fireEvent.keyDown(box(), { key: 'Enter' });
    expect(onSend).toHaveBeenCalledWith('にほん');
  });

  it('blank text cannot send: Send is disabled and Enter does nothing', () => {
    const onSend = vi.fn();
    render(<ChatComposer onSend={onSend} defaultValue="   " />);
    expect((screen.getByRole('button', { name: 'Send' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.keyDown(box(), { key: 'Enter' });
    expect(onSend).not.toHaveBeenCalled();
  });

  it('the Send button sends', () => {
    const onSend = vi.fn();
    render(<ChatComposer onSend={onSend} defaultValue="Go" />);
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSend).toHaveBeenCalledWith('Go');
  });

  it('busy shows Stop, which calls onStop, and Enter does not send', () => {
    const onSend = vi.fn();
    const onStop = vi.fn();
    const { container } = render(<ChatComposer onSend={onSend} onStop={onStop} busy defaultValue="More" />);
    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expect(onStop).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(box(), { key: 'Enter' });
    expect(onSend).not.toHaveBeenCalled();
    expect((container.firstElementChild as HTMLElement).dataset.state).toBe('busy');
  });

  it('controlled: the parent owns the text and clears it', () => {
    const sent: string[] = [];
    function Host() {
      const [v, setV] = useState('');
      return (
        <ChatComposer
          value={v}
          onValueChange={setV}
          onSend={(t) => {
            sent.push(t);
            setV('');
          }}
        />
      );
    }
    render(<Host />);
    fireEvent.change(box(), { target: { value: 'Hello' } });
    expect(box().value).toBe('Hello');
    fireEvent.keyDown(box(), { key: 'Enter' });
    expect(sent).toEqual(['Hello']);
    expect(box().value).toBe('');
  });

  it('suggestions fill the text', () => {
    const onValueChange = vi.fn();
    render(<ChatComposer onSend={() => {}} onValueChange={onValueChange} suggestions={['Summarize the build log', 'List open PRs']} />);
    expect(screen.getByRole('group', { name: 'Suggestions' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'List open PRs' }));
    expect(box().value).toBe('List open PRs');
    expect(onValueChange).toHaveBeenCalledWith('List open PRs');
  });

  it('disabled turns the box and Send off; maxLength defaults to 100000', () => {
    render(<ChatComposer onSend={() => {}} disabled defaultValue="x" />);
    expect(box().disabled).toBe(true);
    expect(box().maxLength).toBe(100_000);
    expect((screen.getByRole('button', { name: 'Send' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('ref, textareaRef, slots, label, placeholder and rest pass through', () => {
    const ref = createRef<HTMLDivElement>();
    const ta = createRef<HTMLTextAreaElement>();
    const { container } = render(
      <ChatComposer
        ref={ref}
        textareaRef={ta}
        onSend={() => {}}
        label="Message Claude"
        placeholder="Ask anything"
        tools={<button type="button">Attach</button>}
        trailing={<span>Sonnet</span>}
        maxLength={50}
        className="c"
        data-x="1"
      />,
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(ta.current?.tagName).toBe('TEXTAREA');
    const t = screen.getByRole('textbox', { name: 'Message Claude' }) as HTMLTextAreaElement;
    expect(t.placeholder).toBe('Ask anything');
    expect(t.maxLength).toBe(50);
    expect(screen.getByRole('button', { name: 'Attach' })).toBeTruthy();
    expect(screen.getByText('Sonnet')).toBeTruthy();
    expect((container.firstElementChild as HTMLElement).className).toContain('c');
    expect((container.firstElementChild as HTMLElement).dataset.x).toBe('1');
  });

  it('takes strings from a provider', () => {
    render(
      <NishProvider strings={{ chatMessage: 'Nachricht', chatSend: 'Senden', chatStop: 'Anhalten' }}>
        <ChatComposer onSend={() => {}} />
        <ChatComposer onSend={() => {}} busy onStop={() => {}} />
      </NishProvider>,
    );
    expect(screen.getAllByRole('textbox', { name: 'Nachricht' })).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Senden' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Anhalten' })).toBeTruthy();
  });
});

describe('server render', () => {
  const components = Object.keys(chatEntry).filter((k) => /^[A-Z][a-z]/.test(k) && typeof (chatEntry as Record<string, unknown>)[k] === 'function');

  it('every chat component has a case', () => {
    expect(components.filter((n) => !chatCases[n])).toEqual([]);
    expect(Object.keys(chatCases).filter((n) => !components.includes(n))).toEqual([]);
  });

  it.each(Object.keys(chatCases))('%s renders to a string without logging', (name) => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const html = renderToString(chatCases[name]!());
    expect(html.length).toBeGreaterThan(0);
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });
});

describe('ChatComposer attachments', () => {
  it('renders the attachments row inside the box only when given', () => {
    const { container, rerender } = render(<ChatComposer onSend={() => undefined} />);
    expect(container.querySelector('[data-composer-attachments]')).toBeNull();
    rerender(<ChatComposer onSend={() => undefined} attachments={<ChatAttachment kind="image" title="a.png" />} />);
    expect(container.querySelector('[data-composer-attachments]')?.textContent).toContain('a.png');
  });
});

describe('chat polish: composer, turns and motion', () => {
  it('compact composer starts at one row and keeps the toolbar inside the box', () => {
    const { container, rerender } = render(<ChatComposer onSend={() => undefined} tools={<button type="button">Attach</button>} />);
    const box = () => container.querySelector('textarea')!;
    expect(box().getAttribute('rows')).toBe('2');
    expect(container.firstElementChild!.hasAttribute('data-compact')).toBe(false);
    rerender(<ChatComposer compact onSend={() => undefined} tools={<button type="button">Attach</button>} />);
    expect(box().getAttribute('rows')).toBe('1');
    expect(box().className).toContain('px-3.5');
    expect(box().className).toContain('pt-2.5');
    expect(container.firstElementChild!.hasAttribute('data-compact')).toBe(true);
    // The toolbar is a sibling of the textarea inside the same rounded box.
    const rounded = box().parentElement!;
    expect(rounded.className).toContain('rounded-2xl');
    expect(rounded.textContent).toContain('Attach');
    // At 360px the tools shrink (a picker pill truncates) and Send never does.
    const tools = screen.getByRole('button', { name: 'Attach' }).parentElement!;
    expect(tools.className).not.toContain('shrink-0');
    expect(screen.getByRole('button', { name: 'Send' }).parentElement!.className).toContain('shrink-0');
  });

  it('animate adds the enter class only when set', () => {
    const { container, rerender } = render(<UserTurn>Hi</UserTurn>);
    const root = () => container.firstElementChild as HTMLElement;
    expect(root().className).not.toContain('nish-chat-enter');
    expect(root().hasAttribute('data-animate')).toBe(false);
    rerender(<UserTurn animate>Hi</UserTurn>);
    expect(root().className).toContain('nish-chat-enter');
    expect(root().className).toContain('motion-reduce:animate-none');
    rerender(<AssistantTurn>Hi</AssistantTurn>);
    expect(root().className).not.toContain('nish-chat-enter');
    rerender(<AssistantTurn animate>Hi</AssistantTurn>);
    expect(root().className).toContain('nish-chat-enter');
    expect(root().hasAttribute('data-animate')).toBe(true);
  });

  it('AssistantTurn name={false} hides the name line, keeps meta', () => {
    const { container, rerender } = render(<AssistantTurn name={false}>Reply</AssistantTurn>);
    expect(screen.queryByText('Assistant')).toBeNull();
    expect(container.querySelector('.min-h-6')).toBeNull();
    rerender(<AssistantTurn name={false} meta={<span>Sonnet</span>}>Reply</AssistantTurn>);
    expect(screen.queryByText('Assistant')).toBeNull();
    expect(screen.getByText('Sonnet')).toBeTruthy();
    rerender(<AssistantTurn>Reply</AssistantTurn>);
    expect(screen.getByText('Assistant')).toBeTruthy();
  });

  it('TurnActions reveal picks hover (default), tap or always', () => {
    const actions = [{ id: 'copy', label: 'Copy', icon: <span>c</span>, onClick: () => undefined }];
    const { rerender } = render(<TurnActions actions={actions} />);
    const bar = () => screen.getByRole('toolbar');
    expect(bar().getAttribute('data-reveal')).toBe('hover');
    expect(bar().className).toContain('pointer-fine:opacity-0');
    expect(bar().className).not.toContain('pointer-coarse:hidden');
    rerender(<TurnActions actions={actions} reveal="tap" />);
    expect(bar().className).toContain('pointer-fine:opacity-0');
    expect(bar().className).toContain('pointer-coarse:hidden');
    expect(bar().className).toContain('group-data-[show-actions]/turn:flex');
    rerender(<TurnActions actions={actions} reveal="always" />);
    expect(bar().className).not.toContain('opacity-0');
    expect(bar().className).not.toContain('hidden');
  });

  it('ChatThinking shimmers only while streaming', () => {
    const { container, rerender } = render(<ChatThinking streaming>x</ChatThinking>);
    expect(container.querySelector('.nish-chat-shimmer')).toBeTruthy();
    rerender(<ChatThinking seconds={3}>x</ChatThinking>);
    expect(container.querySelector('.nish-chat-shimmer')).toBeNull();
  });

  it('ToolCallGroup is quiet by default (no border, a collapse transition) and card keeps the border', () => {
    const calls: ToolCall[] = [{ id: '1', name: 'a', state: 'ok', ms: 100 }];
    const { container, rerender } = render(<ToolCallGroup calls={calls} />);
    const root = () => container.firstElementChild as HTMLElement;
    expect(root().getAttribute('data-variant')).toBe('quiet');
    expect(root().className).not.toContain('border');
    expect(container.querySelector('details')!.className).toContain('nish-chat-collapse');
    rerender(<ToolCallGroup calls={calls} variant="card" />);
    expect(root().className).toContain('border-th-line');
  });
});

describe('ChatPickerMenu', () => {
  function Picker({ onModel = () => undefined }: { onModel?: (v: string) => void }) {
    const [model, setModel] = useState('b');
    const [effort, setEffort] = useState('auto');
    return (
      <ChatPickerMenu
        label={`${model} · ${effort}`}
        groups={[
          { id: 'model', label: 'Model', value: model, onChange: (v) => { setModel(v); onModel(v); }, options: [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta', description: 'Balanced' }, { value: 'c', label: 'Gamma' }] },
          { id: 'effort', label: 'Effort', value: effort, onChange: setEffort, options: [{ value: 'auto', label: 'Default' }, { value: 'high', label: 'High' }] },
        ]}
      />
    );
  }

  it('opens a menu of radio groups and picks a row', () => {
    const onModel = vi.fn();
    render(<Picker onModel={onModel} />);
    const pill = screen.getByRole('button', { name: /b · auto/ });
    expect(pill.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(pill);
    expect(pill.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('dialog', { name: 'Options' })).toBeTruthy();
    expect(screen.getAllByRole('radiogroup')).toHaveLength(2);
    const beta = screen.getByRole('radio', { name: /Beta/ });
    expect(beta.getAttribute('aria-checked')).toBe('true');
    expect(beta.className).toContain('pointer-coarse:min-h-11');
    fireEvent.click(screen.getByRole('radio', { name: 'Gamma' }));
    expect(onModel).toHaveBeenCalledWith('c');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: /c · auto/ })).toBeTruthy();
  });

  it('arrows move within a group, Enter picks, Escape closes', () => {
    const onModel = vi.fn();
    render(<Picker onModel={onModel} />);
    fireEvent.click(screen.getByRole('button', { name: /b · auto/ }));
    const beta = screen.getByRole('radio', { name: /Beta/ });
    beta.focus();
    fireEvent.keyDown(beta, { key: 'ArrowDown' });
    const gamma = screen.getByRole('radio', { name: 'Gamma' });
    expect(document.activeElement).toBe(gamma);
    fireEvent.keyDown(gamma, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Alpha' }));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(gamma);
    // A button activates on Enter as a click.
    fireEvent.click(gamma);
    expect(onModel).toHaveBeenCalledWith('c');
    fireEvent.click(screen.getByRole('button', { name: /c · auto/ }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('pickerMoveIndex wraps and jumps', async () => {
    const { pickerMoveIndex } = await import('./chat-classes');
    expect(pickerMoveIndex('ArrowDown', 2, 3)).toBe(0);
    expect(pickerMoveIndex('ArrowUp', 0, 3)).toBe(2);
    expect(pickerMoveIndex('Home', 2, 3)).toBe(0);
    expect(pickerMoveIndex('End', 0, 3)).toBe(2);
    expect(pickerMoveIndex('a', 0, 3)).toBeNull();
    expect(pickerMoveIndex('ArrowDown', 0, 0)).toBeNull();
  });
});

describe('ChatVoiceButton', () => {
  afterEach(() => {
    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
  });

  it('renders nothing where speech recognition is missing', () => {
    const { container } = render(<ChatVoiceButton onText={() => undefined} />);
    expect(container.innerHTML).toBe('');
  });

  it('holds to talk, toggles on a quick tap, sets aria-pressed and shows the notice once', () => {
    const instances: { start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn>; onend: (() => void) | null }[] = [];
    class FakeRec {
      lang = '';
      interimResults = false;
      continuous = false;
      onresult = null;
      onerror = null;
      onend: (() => void) | null = null;
      start = vi.fn();
      stop = vi.fn(() => this.onend?.());
      abort = vi.fn();
      constructor() {
        instances.push(this);
      }
    }
    (window as unknown as Record<string, unknown>).webkitSpeechRecognition = FakeRec;
    const seen = vi.fn();
    const now = vi.spyOn(Date, 'now');
    render(<ChatVoiceButton onText={() => undefined} notice="Your browser hears the audio." onNoticeSeen={seen} />);
    const mic = screen.getByRole('button', { name: 'Dictate' });
    expect(mic.getAttribute('aria-pressed')).toBe('false');
    // Hold: press, wait, release.
    now.mockReturnValue(1000);
    fireEvent.pointerDown(mic, { button: 0, pointerId: 1 });
    expect(mic.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText('Your browser hears the audio.')).toBeTruthy();
    expect(seen).toHaveBeenCalledTimes(1);
    now.mockReturnValue(2000);
    fireEvent.pointerUp(mic, { button: 0, pointerId: 1 });
    expect(instances[0]!.stop).toHaveBeenCalled();
    expect(mic.getAttribute('aria-pressed')).toBe('false');
    expect(screen.queryByText('Your browser hears the audio.')).toBeNull();
    // Quick tap: keeps listening until the next tap.
    now.mockReturnValue(3000);
    fireEvent.pointerDown(mic, { button: 0, pointerId: 1 });
    now.mockReturnValue(3100);
    fireEvent.pointerUp(mic, { button: 0, pointerId: 1 });
    expect(mic.getAttribute('aria-pressed')).toBe('true');
    expect(instances[1]!.stop).not.toHaveBeenCalled();
    expect(screen.queryByText('Your browser hears the audio.')).toBeNull();
    expect(seen).toHaveBeenCalledTimes(1);
    now.mockReturnValue(5000);
    fireEvent.pointerDown(mic, { button: 0, pointerId: 1 });
    fireEvent.pointerUp(mic, { button: 0, pointerId: 1 });
    expect(instances[1]!.stop).toHaveBeenCalled();
    expect(mic.getAttribute('aria-pressed')).toBe('false');
    now.mockRestore();
  });

  it('toggles from the keyboard (a click with detail 0)', () => {
    class FakeRec {
      lang = '';
      interimResults = false;
      continuous = false;
      onresult = null;
      onerror = null;
      onend: (() => void) | null = null;
      start = vi.fn();
      stop = vi.fn(() => this.onend?.());
      abort = vi.fn();
    }
    (window as unknown as Record<string, unknown>).SpeechRecognition = FakeRec;
    render(<ChatVoiceButton onText={() => undefined} />);
    const mic = screen.getByRole('button', { name: 'Dictate' });
    fireEvent.click(mic, { detail: 0 });
    expect(mic.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(mic, { detail: 0 });
    expect(mic.getAttribute('aria-pressed')).toBe('false');
  });

  it('stops listening when it is turned off mid-session', () => {
    const stop = vi.fn();
    class FakeRec {
      lang = '';
      interimResults = false;
      continuous = false;
      onresult = null;
      onerror = null;
      onend: (() => void) | null = null;
      start = vi.fn();
      stop = vi.fn(() => {
        stop();
        this.onend?.();
      });
      abort = vi.fn();
    }
    (window as unknown as Record<string, unknown>).SpeechRecognition = FakeRec;
    const { rerender } = render(<ChatVoiceButton onText={() => undefined} />);
    const mic = screen.getByRole('button', { name: 'Dictate' });
    fireEvent.click(mic, { detail: 0 });
    expect(mic.getAttribute('aria-pressed')).toBe('true');
    rerender(<ChatVoiceButton onText={() => undefined} disabled />);
    expect(stop).toHaveBeenCalledTimes(1);
    expect(mic.getAttribute('aria-pressed')).toBe('false');
  });
});

describe('ChatStarter', () => {
  it('renders the heading and groups of cards that call onSelect', () => {
    const pick = vi.fn();
    const { container } = render(
      <ChatStarter
        title="What can I help with?"
        subtitle="Pick one or type below."
        groups={[
          { label: 'Try asking', items: [{ id: 'a', title: 'Summarize the log', description: 'The newest build', onSelect: pick }] },
          { label: 'Empty', items: [] },
        ]}
      />,
    );
    expect(screen.getByRole('heading', { name: 'What can I help with?' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Try asking' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Empty' })).toBeNull();
    const card = screen.getByRole('button', { name: /Summarize the log/ });
    expect(card.className).toContain('min-h-11');
    fireEvent.click(card);
    expect(pick).toHaveBeenCalledTimes(1);
    expect(container.querySelector('ul')!.className).toContain('sm:grid-cols-2');
  });
});

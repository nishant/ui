import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApprovalSheet, PasskeyPrompt, approvalCountdown, approvalSide, approvalState } from './approval';
import { NishProvider } from './provider';

let width = 1280;

function stubMatchMedia() {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => {
      const min = /min-width:\s*(\d+)px/.exec(query);
      const max = /max-width:\s*([\d.]+)px/.exec(query);
      return {
        get matches() {
          if (query.includes('reduced-motion')) return true;
          if (min) return width >= Number(min[1]);
          if (max) return width <= Number(max[1]);
          return false;
        },
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      };
    },
  });
}

beforeEach(() => {
  width = 1280;
  stubMatchMedia();
});

function press(key: string) {
  act(() => {
    fireEvent.keyDown(document, { key });
  });
}

const base = { open: true, onOpenChange: () => {}, summary: 'Send the weekly report to the team.' };

describe('approval helpers', () => {
  it('formats the countdown as m:ss, rounding up and never below zero', () => {
    expect(approvalCountdown(61_000)).toBe('1:01');
    expect(approvalCountdown(300_000)).toBe('5:00');
    expect(approvalCountdown(400)).toBe('0:01');
    expect(approvalCountdown(0)).toBe('0:00');
    expect(approvalCountdown(-5)).toBe('0:00');
    expect(approvalCountdown(Number.NaN)).toBe('0:00');
  });

  it('resolves the side from the breakpoint', () => {
    expect(approvalSide('auto', 'base')).toBe('bottom');
    expect(approvalSide('auto', 'sm')).toBe('bottom');
    expect(approvalSide('auto', 'md')).toBe('right');
    expect(approvalSide('auto', 'xl')).toBe('right');
    expect(approvalSide('bottom', 'xl')).toBe('bottom');
    expect(approvalSide('right', 'base')).toBe('right');
  });

  it('lets busy and done win over a countdown at zero', () => {
    expect(approvalState('ready', false)).toBe('ready');
    expect(approvalState('ready', true)).toBe('expired');
    expect(approvalState('expired', false)).toBe('expired');
    expect(approvalState('busy', true)).toBe('busy');
    expect(approvalState('done', true)).toBe('done');
  });
});

describe('ApprovalSheet', () => {
  it('is a dialog named by the default title, with ref, className and rest on the panel', () => {
    const ref = createRef<HTMLDivElement>();
    render(<ApprovalSheet {...base} ref={ref} className="mine" data-testid="sheet" onApprove={() => {}} onDeny={() => {}} />);
    const dialog = screen.getByRole('dialog', { name: 'Approve this action?' });
    expect(ref.current).toBe(dialog);
    expect(dialog.classList.contains('mine')).toBe(true);
    expect(dialog.classList.contains('bg-th-surface')).toBe(true);
    expect(dialog.getAttribute('data-testid')).toBe('sheet');
    expect(screen.getByText('Send the weekly report to the team.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Approve' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Deny' })).toBeTruthy();
    expect(dialog.querySelector('[data-state="ready"]')).toBeTruthy();
  });

  it('renders nothing while closed and nothing on the server', () => {
    render(<ApprovalSheet {...base} open={false} onApprove={() => {}} />);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(renderToString(<ApprovalSheet {...base} onApprove={() => {}} />)).toBe('');
  });

  it('shows details, facts and badges', () => {
    render(
      <ApprovalSheet
        {...base}
        title="Send it?"
        details={['To 4 people', 'With 2 files']}
        facts={[{ label: 'Asked by', value: 'Laptop' }]}
        badges={<span>Needs your passkey</span>}
      />,
    );
    expect(screen.getByRole('dialog', { name: 'Send it?' })).toBeTruthy();
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['To 4 people', 'With 2 files']);
    expect(screen.getByText('Asked by').tagName).toBe('DT');
    expect(screen.getByText('Laptop').tagName).toBe('DD');
    expect(screen.getByText('Needs your passkey')).toBeTruthy();
  });

  it('counts down in m:ss and calls onExpire once at zero', () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
    const onExpire = vi.fn();
    render(<ApprovalSheet {...base} expiresAt={1_000_000 + 62_000} onExpire={onExpire} onApprove={() => {}} onDeny={() => {}} />);
    const countdown = screen.getByText('Expires in 1:02');
    expect(countdown.getAttribute('aria-live')).toBe('off');
    act(() => {
      vi.advanceTimersByTime(3_000);
    });
    expect(screen.getByText('Expires in 0:59')).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(59_000);
    });
    expect(onExpire).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Expires in/)).toBeNull();
    act(() => {
      vi.advanceTimersByTime(5_000);
    });
    expect(onExpire).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('dialog').querySelector('[data-state="expired"]')).toBeTruthy();
  });

  it('expires at once when expiresAt is already past, calling onExpire once', () => {
    const onExpire = vi.fn();
    const now = () => 5_000;
    const { rerender } = render(<ApprovalSheet {...base} now={now} expiresAt={4_000} onExpire={onExpire} onApprove={() => {}} onDeny={() => {}} />);
    rerender(<ApprovalSheet {...base} now={now} expiresAt={4_000} onExpire={onExpire} onApprove={() => {}} onDeny={() => {}} />);
    expect(onExpire).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status').textContent).toContain('This request expired. Start it again.');
  });

  it('shows no countdown without expiresAt', () => {
    render(<ApprovalSheet {...base} onApprove={() => {}} />);
    expect(screen.queryByText(/Expires in/)).toBeNull();
  });

  it('swaps the buttons when expired: no Approve, Deny becomes Close and closes', () => {
    const onOpenChange = vi.fn();
    const onDeny = vi.fn();
    render(<ApprovalSheet {...base} status="expired" onOpenChange={onOpenChange} onApprove={() => {}} onDeny={onDeny} />);
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Deny' })).toBeNull();
    const footerClose = screen.getAllByRole('button', { name: 'Close' }).find((b) => b.textContent === 'Close')!;
    fireEvent.click(footerClose);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onDeny).not.toHaveBeenCalled();
  });

  it('blocks Escape, the scrim and the close button while busy, and disables the buttons', () => {
    const onOpenChange = vi.fn();
    const onDeny = vi.fn();
    const onApprove = vi.fn();
    const { rerender } = render(<ApprovalSheet {...base} status="busy" onOpenChange={onOpenChange} onApprove={onApprove} onDeny={onDeny} />);
    press('Escape');
    fireEvent.mouseDown(screen.getByRole('dialog').parentElement!);
    fireEvent.click(screen.getAllByRole('button', { name: 'Close' })[0]);
    expect(onOpenChange).not.toHaveBeenCalled();
    const approve = screen.getByRole('button', { name: /Approve/ });
    expect(approve.getAttribute('aria-busy')).toBe('true');
    fireEvent.click(approve);
    expect(onApprove).not.toHaveBeenCalled();
    const deny = screen.getByRole('button', { name: 'Deny' }) as HTMLButtonElement;
    expect(deny.disabled).toBe(false);
    expect(deny.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(deny);
    expect(onDeny).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog').querySelector('[data-state="busy"]')).toBeTruthy();

    rerender(<ApprovalSheet {...base} onOpenChange={onOpenChange} onApprove={onApprove} onDeny={onDeny} />);
    press('Escape');
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('keeps focus on Deny inside the dialog when the sheet turns busy', () => {
    const onDeny = vi.fn();
    const { rerender } = render(<ApprovalSheet {...base} onApprove={() => {}} onDeny={onDeny} />);
    const deny = screen.getByRole('button', { name: 'Deny' });
    act(() => {
      deny.focus();
    });
    fireEvent.click(deny);
    expect(onDeny).toHaveBeenCalledTimes(1);
    rerender(<ApprovalSheet {...base} status="busy" onApprove={() => {}} onDeny={onDeny} />);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Deny' }));
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
  });

  it('stops the countdown when done: no onExpire and no countdown shown', () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
    const onExpire = vi.fn();
    render(<ApprovalSheet {...base} status="done" expiresAt={1_000_000 + 5_000} onExpire={onExpire} onApprove={() => {}} onDeny={() => {}} />);
    expect(screen.queryByText(/Expires in/)).toBeNull();
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(onExpire).not.toHaveBeenCalled();
    expect(screen.queryByText(/Expires in/)).toBeNull();
    expect(screen.getByRole('dialog').querySelector('[data-state="done"]')).toBeTruthy();
    vi.useRealTimers();
  });

  it('calls no onExpire when the app already set status="expired"', () => {
    const onExpire = vi.fn();
    render(<ApprovalSheet {...base} status="expired" now={() => 5_000} expiresAt={4_000} onExpire={onExpire} onApprove={() => {}} />);
    expect(onExpire).not.toHaveBeenCalled();
  });

  it('calls onApprove and onDeny, and honours approveDisabled and custom labels', () => {
    const onApprove = vi.fn();
    const onDeny = vi.fn();
    const { rerender } = render(<ApprovalSheet {...base} approveLabel="Try again" denyLabel="Not now" onApprove={onApprove} onDeny={onDeny} />);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }));
    expect(onApprove).toHaveBeenCalledTimes(1);
    expect(onDeny).toHaveBeenCalledTimes(1);
    rerender(<ApprovalSheet {...base} approveDisabled onApprove={onApprove} onDeny={onDeny} />);
    expect((screen.getByRole('button', { name: 'Approve' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('hides the footer with no handlers and in the done state', () => {
    const { rerender } = render(<ApprovalSheet {...base} />);
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Deny' })).toBeNull();
    expect(screen.getByRole('dialog').querySelector('.border-t.border-th-line.px-5')).toBeNull();
    rerender(<ApprovalSheet {...base} status="done" onApprove={() => {}} onDeny={() => {}} />);
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
    expect(screen.getByRole('dialog').querySelector('[data-state="done"]')).toBeTruthy();
  });

  it('announces the error line and renders the notice', () => {
    render(<ApprovalSheet {...base} error="The action failed." notice={<p>Check your network.</p>} onApprove={() => {}} />);
    expect(screen.getByRole('alert').textContent).toBe('The action failed.');
    expect(screen.getByText('Check your network.')).toBeTruthy();
  });

  it('is a bottom sheet with full-width buttons under 768px and a right panel from 768px', () => {
    width = 360;
    const { unmount } = render(<ApprovalSheet {...base} onApprove={() => {}} onDeny={() => {}} />);
    const sheet = screen.getByRole('dialog');
    expect(sheet.className).toContain('rounded-t-2xl');
    expect(sheet.className).toContain('max-h-[92');
    expect(screen.getByRole('button', { name: 'Approve' }).className).toContain('w-full');
    unmount();
    width = 840;
    render(<ApprovalSheet {...base} onApprove={() => {}} onDeny={() => {}} />);
    const panel = screen.getByRole('dialog');
    expect(panel.className).toContain('right-0');
    expect(panel.className).not.toContain('rounded-t-2xl');
    expect(screen.getByRole('button', { name: 'Approve' }).className).not.toContain('w-full');
  });

  it('follows an explicit side', () => {
    width = 1280;
    render(<ApprovalSheet {...base} side="bottom" onApprove={() => {}} />);
    expect(screen.getByRole('dialog').className).toContain('rounded-t-2xl');
  });

  it('takes its strings from a provider', () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    render(
      <NishProvider
        strings={{
          approvalTitle: 'Diese Aktion freigeben?',
          approvalApprove: 'Freigeben',
          approvalDeny: 'Ablehnen',
          approvalExpiresIn: (t: string) => `Läuft ab in ${t}`,
        }}
      >
        <ApprovalSheet {...base} expiresAt={90_000} onApprove={() => {}} onDeny={() => {}} />
      </NishProvider>,
    );
    expect(screen.getByRole('dialog', { name: 'Diese Aktion freigeben?' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Freigeben' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ablehnen' })).toBeTruthy();
    expect(screen.getByText('Läuft ab in 1:30')).toBeTruthy();
  });

  it('uses logical classes for RTL', () => {
    render(
      <div dir="rtl">
        <ApprovalSheet {...base} details={['One']} onApprove={() => {}} />
      </div>,
    );
    const list = screen.getByRole('list');
    expect(list.className).toContain('ps-5');
    expect(list.className).not.toMatch(/\bpl-/);
  });

  it('wraps a long summary and many details without widening the sheet', () => {
    width = 360;
    const long = 'word '.repeat(100).trim();
    render(<ApprovalSheet {...base} summary={long} details={Array.from({ length: 10 }, (_, i) => `Line ${i + 1}`)} onApprove={() => {}} />);
    expect(screen.getByText(long).className).toContain('break-words');
    expect(screen.getAllByRole('listitem')).toHaveLength(10);
  });
});

describe('PasskeyPrompt', () => {
  it('has ref, className merge, rest and the default copy', () => {
    const ref = createRef<HTMLDivElement>();
    const onAction = vi.fn();
    render(<PasskeyPrompt ref={ref} className="mine" data-testid="p" description="Confirm to see private data." onAction={onAction} />);
    const root = screen.getByTestId('p');
    expect(ref.current).toBe(root);
    expect(root.className).toContain('mine');
    expect(root.className).toContain('rounded-xl');
    expect(root.getAttribute('data-state')).toBe('idle');
    expect(screen.getByText('Confirm with your passkey')).toBeTruthy();
    expect(screen.getByText('Confirm to see private data.')).toBeTruthy();
    expect(root.querySelector('svg')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('shows each state line in a polite live region and disables the button where it should', () => {
    const onAction = vi.fn();
    const { rerender, container } = render(<PasskeyPrompt state="waiting" onAction={onAction} />);
    const live = () => container.querySelector('[aria-live="polite"]')!;
    expect(live().textContent).toBe('Waiting for your passkey.');
    const button = () => screen.getByRole('button', { name: /Confirm/ }) as HTMLButtonElement;
    expect(button().getAttribute('aria-busy')).toBe('true');
    fireEvent.click(button());
    expect(onAction).not.toHaveBeenCalled();

    rerender(<PasskeyPrompt state="failed" onAction={onAction} />);
    expect(live().textContent).toBe('The passkey check did not finish. Try again.');
    expect(button().disabled).toBe(false);
    fireEvent.click(button());
    expect(onAction).toHaveBeenCalledTimes(1);

    rerender(<PasskeyPrompt state="unsupported" onAction={onAction} />);
    expect(live().textContent).toBe('This browser cannot use passkeys.');
    expect(button().disabled).toBe(true);

    rerender(<PasskeyPrompt state="locked" onAction={onAction} />);
    expect(live().textContent).toBe('Too many tries. Wait a few minutes and try again.');
    expect(button().disabled).toBe(true);
    expect(container.firstElementChild!.getAttribute('data-state')).toBe('locked');

    rerender(<PasskeyPrompt state="idle" onAction={onAction} />);
    expect(live().textContent).toBe('');
  });

  it('lets message, title and actionLabel replace the defaults', () => {
    render(<PasskeyPrompt state="failed" title="Add a passkey" message="Try once more." actionLabel="Add a passkey now" onAction={() => {}} />);
    expect(screen.getByText('Add a passkey')).toBeTruthy();
    expect(screen.getByText('Try once more.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add a passkey now' })).toBeTruthy();
  });

  it('has no button without onAction, and renders the secondary slot', () => {
    render(<PasskeyPrompt secondary={<a href="#/help">No passkey on this device?</a>} />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('link', { name: 'No passkey on this device?' })).toBeTruthy();
  });

  it('drops the border in the inline variant', () => {
    render(<PasskeyPrompt variant="inline" data-testid="p" />);
    expect(screen.getByTestId('p').className).not.toContain('border');
  });

  it('takes its strings from a provider', () => {
    render(
      <NishProvider strings={{ passkeyTitle: 'Mit Passkey bestätigen', passkeyAction: 'Bestätigen', passkeyWaiting: 'Warte auf den Passkey.' }}>
        <PasskeyPrompt state="waiting" onAction={() => {}} />
      </NishProvider>,
    );
    expect(screen.getByText('Mit Passkey bestätigen')).toBeTruthy();
    expect(screen.getByText('Warte auf den Passkey.')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Bestätigen/ })).toBeTruthy();
  });

  it('uses logical spacing for RTL', () => {
    render(
      <div dir="rtl">
        <PasskeyPrompt data-testid="p" onAction={() => {}} />
      </div>,
    );
    expect(screen.getByTestId('p').className).not.toMatch(/\b(ml|mr|pl|pr)-/);
  });

  it('starts with use client', async () => {
    const { readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    expect(readFileSync(join(__dirname, 'approval.tsx'), 'utf8').startsWith("'use client';")).toBe(true);
  });
});

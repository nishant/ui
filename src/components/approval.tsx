'use client';
import { useEffect, useRef, useState, type ComponentPropsWithoutRef, type ReactNode, type Ref } from 'react';
import { cn } from '../cn';
import { approvalCountdown, approvalSide, approvalState } from './approval-classes';
import { Callout } from './display';
import { Drawer } from './drawer';
import { useBreakpoint } from './hooks';
import { KeyIcon } from './icons';
import { useLatest } from './latest';
import { Button } from './primitives';
import { useStrings } from './provider';
import { APPROVAL_STRINGS } from './strings';

export { approvalCountdown, approvalSide, approvalState } from './approval-classes';

// ---------------------------------------------------------------------------------
// ApprovalSheet
// ---------------------------------------------------------------------------------

/** One label and value row of an ApprovalSheet (who asked, which action). */
export interface ApprovalFact {
  label: ReactNode;
  value: ReactNode;
}

export interface ApprovalSheetProps extends Omit<ComponentPropsWithoutRef<'div'>, 'title' | 'children'> {
  /** Shows the sheet. */
  open: boolean;
  /** Called with false on Escape, the scrim, the close button, a swipe down and Back (not while busy). */
  onOpenChange: (open: boolean) => void;
  /** Heading. Default: strings.approvalTitle ("Approve this action?"). */
  title?: ReactNode;
  /** The lead line: what will happen, from the server. */
  summary: ReactNode;
  /** More lines about what will happen, shown as a plain list. */
  details?: readonly ReactNode[];
  /** Label and value rows under the details (who asked, which action). */
  facts?: readonly ApprovalFact[];
  /** Pills shown under the title (for example "Needs your passkey"). */
  badges?: ReactNode;
  /** Epoch ms when the request expires; shows "Expires in m:ss" and switches to the expired state at zero. */
  expiresAt?: number;
  /** Clock for the countdown (tests). Default Date.now. */
  now?: () => number;
  /** Called once when the countdown reaches zero. */
  onExpire?: () => void;
  /** ready (default), busy (buttons disabled, Approve shows a spinner, cannot close), expired, or done (buttons hidden). */
  status?: 'ready' | 'busy' | 'expired' | 'done';
  /** A slot above the buttons: a Callout, a PasskeyPrompt. */
  notice?: ReactNode;
  /** An error line above the buttons, announced (role="alert"). */
  error?: ReactNode;
  /** Approve handler. Omitted: no Approve button. */
  onApprove?: () => void;
  /** Deny handler. Omitted: no Deny button. */
  onDeny?: () => void;
  /** Default strings.approvalApprove ("Approve"). */
  approveLabel?: string;
  /** Default strings.approvalDeny ("Deny"). */
  denyLabel?: string;
  /** Disables the Approve button (for example until a passkey check is ready). */
  approveDisabled?: boolean;
  /** auto (default): a bottom sheet under 768px, a right panel from 768px. */
  side?: 'auto' | 'right' | 'bottom';
  /** The sheet panel (role="dialog"). */
  ref?: Ref<HTMLDivElement>;
}

const defaultNow = () => Date.now();

/** Deny's look while busy: Button's disabled look, without the native attribute (see the Deny button). */
const DENY_BUSY =
  'pointer-events-none border border-th-line bg-th-elevated text-th-ghost shadow-none forced-colors:border-[GrayText] forced-colors:text-[GrayText]';

/** The sheet that asks the owner to approve one action: the server's summary, details and facts, a
 *  countdown to expiry, an optional notice (a Callout, a PasskeyPrompt), then Deny and Approve. It is a
 *  Drawer: a bottom sheet under 768px and a right panel from 768px, a modal dialog that traps Tab and
 *  cannot be closed while `status="busy"`. The body wrapper carries `data-state`
 *  (`ready|busy|expired|done`). Renders through a Portal: nothing on the server. */
export function ApprovalSheet({
  open,
  onOpenChange,
  title,
  summary,
  details,
  facts,
  badges,
  expiresAt,
  now = defaultNow,
  onExpire,
  status = 'ready',
  notice,
  error,
  onApprove,
  onDeny,
  approveLabel,
  denyLabel,
  approveDisabled = false,
  side = 'auto',
  className,
  ref,
  ...rest
}: ApprovalSheetProps) {
  const strings = useStrings(APPROVAL_STRINGS);
  const breakpoint = useBreakpoint();
  const resolved = approvalSide(side, breakpoint);
  const bottom = resolved === 'bottom';
  const [, setTick] = useState(0);
  const nowRef = useLatest(now);
  const onExpireRef = useLatest(onExpire);
  // The expiresAt whose onExpire already ran, so it fires once per request (reset when the sheet closes).
  const fired = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!open) {
      fired.current = undefined;
      return;
    }
    // A finished decision, or one the app already marked expired, has nothing left to count down.
    if (expiresAt === undefined || status === 'done' || status === 'expired') return;
    let id = 0;
    const expire = () => {
      window.clearInterval(id);
      if (fired.current === expiresAt) return;
      fired.current = expiresAt;
      onExpireRef.current?.();
    };
    if (nowRef.current() >= expiresAt) {
      expire();
      return;
    }
    id = window.setInterval(() => {
      setTick((t) => t + 1);
      if (nowRef.current() >= expiresAt) expire();
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, expiresAt, status, nowRef, onExpireRef]);

  if (!open) return null;

  const left = expiresAt === undefined ? undefined : expiresAt - now();
  const state = approvalState(status, left !== undefined && left <= 0);
  const busy = state === 'busy';
  const expired = state === 'expired';
  const hasButtons = !!onApprove || !!onDeny;
  const showButtons = hasButtons && state !== 'done';
  const showCountdown = left !== undefined && (state === 'ready' || state === 'busy');
  const showSubtitle = !!badges || showCountdown;
  const buttonClass = bottom ? 'w-full' : undefined;

  const buttons = showButtons ? (
    <div className={cn('gap-2', bottom ? 'grid w-full auto-cols-fr grid-flow-col' : 'flex flex-wrap items-center justify-end')}>
      {expired ? (
        <Button className={buttonClass} onClick={() => onOpenChange(false)}>
          {strings.approvalClose}
        </Button>
      ) : (
        <>
          {onDeny ? (
            // Soft-disabled while busy, like Approve's `loading`: the hub sets busy right after a Deny
            // click, and a native `disabled` would drop the focused button's focus to <body>, outside
            // the modal sheet and its Tab trap. aria-disabled keeps focus; no handler, no clicks.
            <Button
              className={cn(buttonClass, busy && DENY_BUSY)}
              aria-disabled={busy || undefined}
              data-disabled={busy ? '' : undefined}
              onClick={busy ? undefined : onDeny}
            >
              {denyLabel ?? strings.approvalDeny}
            </Button>
          ) : null}
          {onApprove ? (
            <Button variant="primary" className={buttonClass} loading={busy} disabled={approveDisabled} onClick={onApprove}>
              {approveLabel ?? strings.approvalApprove}
            </Button>
          ) : null}
        </>
      )}
    </div>
  ) : null;

  const errorLine = error ? (
    <p role="alert" className="break-words text-sm text-th-loss">
      {error}
    </p>
  ) : null;

  const footer = buttons || errorLine ? (
    <div className="flex w-full min-w-0 flex-col gap-2">
      {errorLine}
      {buttons}
    </div>
  ) : undefined;

  return (
    <Drawer
      {...rest}
      ref={ref}
      open
      title={title ?? strings.approvalTitle}
      subtitle={
        showSubtitle ? (
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {badges}
            {showCountdown ? (
              <span aria-live="off" className="tabular-nums">
                {strings.approvalExpiresIn(approvalCountdown(left ?? 0))}
              </span>
            ) : null}
          </span>
        ) : undefined
      }
      side={resolved}
      size={bottom ? 'lg' : 'md'}
      canClose={() => !busy}
      onOpenChange={onOpenChange}
      footer={footer}
      className={className}
    >
      <div data-state={state} className="flex min-w-0 flex-col gap-4">
        <div className="break-words text-sm text-th-hi">{summary}</div>
        {details && details.length > 0 ? (
          <ul className="flex list-disc flex-col gap-1 ps-5 text-sm text-th-hi2 marker:text-th-hi3">
            {details.map((line, i) => (
              <li key={i} className="break-words">
                {line}
              </li>
            ))}
          </ul>
        ) : null}
        {facts && facts.length > 0 ? (
          <dl className="grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
            {facts.map((f, i) => (
              <div key={i} className="contents">
                <dt className="text-th-hi3">{f.label}</dt>
                <dd className="min-w-0 break-words text-th-hi">{f.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {expired ? (
          <Callout tone="warn" live>
            {strings.approvalExpired}
          </Callout>
        ) : null}
        {notice}
      </div>
    </Drawer>
  );
}

// ---------------------------------------------------------------------------------
// PasskeyPrompt
// ---------------------------------------------------------------------------------

export interface PasskeyPromptProps extends Omit<ComponentPropsWithoutRef<'div'>, 'title' | 'children'> {
  /** Default strings.passkeyTitle ("Confirm with your passkey"). */
  title?: ReactNode;
  /** What the passkey is for, under the title. */
  description?: ReactNode;
  /** Default strings.passkeyAction ("Confirm"). */
  actionLabel?: string;
  /** Button handler. Omitted: no button (another control starts the check). */
  onAction?: () => void;
  /** idle (default), waiting, failed, unsupported, locked. The button is disabled while waiting, unsupported or locked. */
  state?: 'idle' | 'waiting' | 'failed' | 'unsupported' | 'locked';
  /** Replaces the state's default line. */
  message?: ReactNode;
  /** A slot under the button (a link or a second button). */
  secondary?: ReactNode;
  /** card (default): a hairline panel with a key icon; inline: no border, for inside a sheet. */
  variant?: 'card' | 'inline';
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
}

/** Asks for a passkey: a key icon, a title, what it is for, a live line for the state (waiting, failed,
 *  unsupported, locked) and a button that starts the check. The app runs WebAuthn itself and sets `state`.
 *  The root carries `data-state`. */
export function PasskeyPrompt({
  title,
  description,
  actionLabel,
  onAction,
  state = 'idle',
  message,
  secondary,
  variant = 'card',
  className,
  ref,
  ...rest
}: PasskeyPromptProps) {
  const strings = useStrings(APPROVAL_STRINGS);
  const line =
    message ??
    (state === 'waiting'
      ? strings.passkeyWaiting
      : state === 'failed'
        ? strings.passkeyFailed
        : state === 'unsupported'
          ? strings.passkeyUnsupported
          : state === 'locked'
            ? strings.passkeyLocked
            : null);
  const problem = state === 'failed' || state === 'locked' || state === 'unsupported';
  const card = variant === 'card';
  return (
    <div
      {...rest}
      ref={ref}
      data-state={state}
      className={cn('flex min-w-0 items-start gap-3', card && 'rounded-xl border border-th-line bg-th-surface p-4', className)}
    >
      <span
        className={cn(
          'flex shrink-0 items-center justify-center rounded-full bg-th-accent-soft text-th-accent forced-colors:border forced-colors:border-[ButtonText]',
          card ? 'size-9' : 'size-8',
        )}
      >
        <KeyIcon size={card ? 18 : 16} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-semibold text-th-hi">{title ?? strings.passkeyTitle}</p>
        {description ? <p className="mt-0.5 break-words text-sm text-th-hi2">{description}</p> : null}
        <p aria-live="polite" className={cn('break-words text-sm', line ? 'mt-1' : null, problem ? 'text-th-warn' : 'text-th-hi3')}>
          {line}
        </p>
        {onAction ? (
          <Button
            variant="primary"
            className="mt-3"
            loading={state === 'waiting'}
            disabled={state === 'unsupported' || state === 'locked'}
            onClick={onAction}
          >
            {actionLabel ?? strings.passkeyAction}
          </Button>
        ) : null}
        {secondary ? <div className="mt-2">{secondary}</div> : null}
      </div>
    </div>
  );
}

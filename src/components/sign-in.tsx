'use client';
import { useState, type FormEvent, type Ref } from 'react';
import type { AuthErrorCode, MeData } from '../auth-types';
import { cn } from '../cn';
import { Avatar } from './avatar';
import { Callout } from './display';
import { Field } from './forms';
import { GoogleMark } from './google-mark';
import { DropdownMenu, MenuItem, MenuLabel, MenuSeparator } from './menu';
import { Button, Card, Input } from './primitives';
import { buttonClass } from './primitives-classes';
import { useStrings } from './provider';
import { AUTH_STRINGS } from './strings';
import { useTheme } from './theme-toggle';
import { AUTH_ACTION_CLASS, DEFAULT_START_PATH, GOOGLE_BUTTON_CLASS, GOOGLE_BUTTON_VARS, signInHref } from './sign-in-classes';

export interface SignInCardProps {
  /** The app's name, in the title. */
  appName: string;
  /** What `useIdentity` returned. Null while it loads: the Google button shows. */
  me: MeData | null;
  /** The same-site path to come back to after sign-in. Default: the home page. */
  returnTo?: string;
  /** The sign-in start route. Default `/auth/google/start`. */
  startPath?: string;
  /** The code from `authErrorFromUrl()`. `sso` shows nothing (a silent try that found no session). */
  error?: AuthErrorCode | null;
  /** Checks a password and returns an error message, or null when it worked. Leave it out to hide the password form. */
  onPassword?: (password: string) => Promise<string | null>;
  /** Extra classes for the root. */
  className?: string;
  /** The card. */
  ref?: Ref<HTMLDivElement>;
}

/** The sign-in screen of an app on the Google sign-in kit: the Google button, the reason a sign-in failed and,
 *  when the server allows it, the password form. */
export function SignInCard({ appName, me, returnTo, startPath = DEFAULT_START_PATH, error, onPassword, className, ref }: SignInCardProps) {
  const strings = useStrings(AUTH_STRINGS);
  const { scheme } = useTheme();
  const google = me?.signIn.google ?? true;
  const password = !!onPassword && !!me?.signIn.password;
  const [shown, setShown] = useState(false);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const open = password && (shown || !google);
  const errorText = error && error !== 'sso' ? strings.authError(error) : '';

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!onPassword || busy || value === '') return;
    setBusy(true);
    setMessage(null);
    try {
      setMessage(await onPassword(value));
    } catch {
      setMessage(strings.authError('google'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card ref={ref} title={strings.signInTitle(appName)} padding="md" className={cn('w-full max-w-md', className)}>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-th-hi2">{strings.signInBody}</p>
        {errorText ? (
          <Callout tone="loss" live>
            {errorText}
          </Callout>
        ) : null}
        {google ? (
          <a href={signInHref(startPath, returnTo)} className={GOOGLE_BUTTON_CLASS} style={GOOGLE_BUTTON_VARS[scheme]}>
            <GoogleMark />
            <span>{strings.signInWithGoogle}</span>
          </a>
        ) : null}
        {password && !open ? (
          <Button variant="link" className={cn('self-start', AUTH_ACTION_CLASS, 'w-auto')} onClick={() => setShown(true)}>
            {strings.usePassword}
          </Button>
        ) : null}
        {open ? (
          <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
            <Field label={strings.password} error={message ?? undefined}>
              <Input
                type="password"
                name="password"
                autoComplete="current-password"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                disabled={busy}
              />
            </Field>
            <Button type="submit" variant="primary" loading={busy} className={AUTH_ACTION_CLASS}>
              {busy ? strings.signingIn : strings.signIn}
            </Button>
          </form>
        ) : null}
      </div>
    </Card>
  );
}

export interface NoAccessCardProps {
  /** The app's name, in the text. */
  appName: string;
  /** The signed-in account (`me.user` is set). `me.reason === 'disabled'` shows the "turned off" text. */
  me: MeData;
  /** Ends the session. */
  onSignOut: () => void;
  /** Asks the owner for access and returns an error message, or null when the request went out. Leave it out to hide the button. */
  onRequestAccess?: () => Promise<string | null>;
  /** The sign-in start route, for "Use another account". Default `/auth/google/start`. */
  startPath?: string;
  /** Extra classes for the root. */
  className?: string;
  /** The card. */
  ref?: Ref<HTMLDivElement>;
}

/** What a signed-in account without access sees: why, a way to ask for access, a way to switch accounts and sign out. */
export function NoAccessCard({ appName, me, onSignOut, onRequestAccess, startPath = DEFAULT_START_PATH, className, ref }: NoAccessCardProps) {
  const strings = useStrings(AUTH_STRINGS);
  const disabled = me.reason === 'disabled';
  const [phase, setPhase] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [message, setMessage] = useState<string | null>(null);

  async function request() {
    if (!onRequestAccess || phase !== 'idle') return;
    setPhase('sending');
    setMessage(null);
    try {
      const err = await onRequestAccess();
      setMessage(err);
      setPhase(err === null ? 'sent' : 'idle');
    } catch {
      setMessage(strings.authError('google'));
      setPhase('idle');
    }
  }

  return (
    <Card ref={ref} title={strings.noAccessTitle} padding="md" className={cn('w-full max-w-md', className)}>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-th-hi2">{disabled ? strings.disabledBody : strings.noAccessBody(me.user?.email ?? '', appName)}</p>
        {message ? (
          <Callout tone="loss" live>
            {message}
          </Callout>
        ) : null}
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {onRequestAccess && !disabled ? (
            phase === 'sent' ? (
              <p role="status" className="text-sm text-th-hi">
                {strings.requestSent}
              </p>
            ) : (
              <Button variant="primary" loading={phase === 'sending'} className={AUTH_ACTION_CLASS} onClick={() => void request()}>
                {strings.requestAccess}
              </Button>
            )
          ) : null}
          <a href={signInHref(startPath, undefined, 'select_account')} className={buttonClass({ variant: 'secondary', className: cn('justify-center', AUTH_ACTION_CLASS) })}>
            {strings.switchAccount}
          </a>
          <Button variant="ghost" className={AUTH_ACTION_CLASS} onClick={onSignOut}>
            {strings.signOut}
          </Button>
        </div>
      </div>
    </Card>
  );
}

export interface UserMenuProps {
  /** What `useIdentity` returned. Renders nothing without `me.user`. */
  me: MeData;
  /** Ends the session. */
  onSignOut: () => void;
  /** The sign-in start route, for "Use another account". Default `/auth/google/start`. */
  startPath?: string;
  /** Extra classes for the root. */
  className?: string;
}

/** The account menu for a header: the avatar opens the email, the roles, "Use another account" and "Sign out". */
export function UserMenu({ me, onSignOut, startPath = DEFAULT_START_PATH, className }: UserMenuProps) {
  const strings = useStrings(AUTH_STRINGS);
  const user = me.user;
  if (!user) return null;
  const label = user.name ?? user.email;
  return (
    <DropdownMenu
      align="end"
      sheetBelow="sm"
      sheetTitle={strings.accountMenu}
      className="min-w-56"
      trigger={
        <button
          type="button"
          aria-label={strings.accountMenu}
          className={cn(
            'inline-flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-th-accent',
            className,
          )}
        >
          <Avatar src={user.picture} name={label} alt="" className="size-11" />
        </button>
      }
    >
      <MenuLabel className="truncate text-xs font-normal normal-case tracking-normal text-th-hi3">{user.email}</MenuLabel>
      {user.roles.length > 0 ? (
        <MenuLabel className="pt-0 text-xs font-normal normal-case tracking-normal text-th-hi2">{strings.rolesLabel(user.roles.join(', '))}</MenuLabel>
      ) : null}
      <MenuSeparator />
      <MenuItem onSelect={() => window.location.assign(signInHref(startPath, undefined, 'select_account'))}>{strings.switchAccount}</MenuItem>
      <MenuItem onSelect={onSignOut}>{strings.signOut}</MenuItem>
    </DropdownMenu>
  );
}

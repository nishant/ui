// Pure helpers of the sign-in components. No directive and no React runtime, so a server component can call them.
// Google's sign-in button colors are fixed by Google's branding rules.
import type { CSSProperties } from 'react';
import type { AuthErrorCode } from '../auth-types';

/** The button's three colors per resolved scheme, as CSS custom properties. Google requires these exact values,
 *  so they are not theme roles. */
export const GOOGLE_BUTTON_VARS: Record<'light' | 'dark', CSSProperties> = {
  light: {
    '--nish-google-bg': '#FFFFFF',
    '--nish-google-line': '#747775',
    '--nish-google-text': '#1F1F1F',
  } as CSSProperties,
  dark: {
    '--nish-google-bg': '#131314',
    '--nish-google-line': '#8E918F',
    '--nish-google-text': '#E3E3E3',
  } as CSSProperties,
};

/** Classes of the "Sign in with Google" link: full width, at least 44px tall, colors from the custom properties. */
export const GOOGLE_BUTTON_CLASS =
  'inline-flex min-h-11 w-full items-center justify-center gap-3 rounded-lg border border-[var(--nish-google-line)] bg-[var(--nish-google-bg)] px-4 py-2.5 text-sm font-medium text-[var(--nish-google-text)] no-underline outline-none transition-colors duration-150 hover:no-underline hover:opacity-90 focus-visible:ring-2 focus-visible:ring-th-accent forced-colors:border-[ButtonText]';

/** Every button and link button of the sign-in cards: full width on a phone, at least 44px tall everywhere. */
export const AUTH_ACTION_CLASS = 'min-h-11 w-full sm:w-auto';

export const DEFAULT_START_PATH = '/auth/google/start';

/** The link that starts Google sign-in: `<startPath>?return=<path>&prompt=<none|select_account>`. A return path
 *  that is not a same-site path (it must start with one `/`) is left out, so the server uses `/`. */
export function signInHref(startPath: string = DEFAULT_START_PATH, returnTo?: string, prompt?: 'none' | 'select_account'): string {
  const q = new URLSearchParams();
  if (returnTo && returnTo.startsWith('/') && !returnTo.startsWith('//')) q.set('return', returnTo);
  if (prompt) q.set('prompt', prompt);
  const s = q.toString();
  return s ? `${startPath}${startPath.includes('?') ? '&' : '?'}${s}` : startPath;
}

const CODES: readonly AuthErrorCode[] = ['state', 'denied', 'unverified', 'google', 'config', 'disabled', 'sso', 'mismatch', 'rate', 'refused'];

/** The `auth_error` code in a query string, or null when it is missing or not one the kit sends. */
export function authErrorOf(search: string): AuthErrorCode | null {
  const v = new URLSearchParams(search).get('auth_error');
  return v !== null && (CODES as readonly string[]).includes(v) ? (v as AuthErrorCode) : null;
}

/** The query string without `auth_error`, with its leading `?` (empty when nothing is left). */
export function withoutAuthError(search: string): string {
  const q = new URLSearchParams(search);
  q.delete('auth_error');
  const s = q.toString();
  return s ? `?${s}` : '';
}

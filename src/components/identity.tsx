'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { AuthErrorCode, MeData } from '../auth-types';
import { DEFAULT_START_PATH, authErrorOf, signInHref as buildSignInHref, withoutAuthError } from './sign-in-classes';

export type { AuthErrorCode, MeData } from '../auth-types';

export interface UseIdentityOptions {
  /** Where the app answers `MeData`. Default `/api/me`. */
  url?: string;
  /** The sign-in start route. Default `/auth/google/start`. */
  startPath?: string;
  /** Try Google sign-in once per tab and session without showing the account chooser, when the server says a
   *  hint exists. Default true; `false` never does. */
  silent?: boolean;
}

export interface UseIdentity {
  /** The answer of `url`; null until it arrives or when it failed. */
  me: MeData | null;
  /** True until the first answer (or failure) arrives. */
  loading: boolean;
  /** A short message when the request failed; null otherwise. */
  error: string | null;
  /** Ask the server again. */
  refresh: () => Promise<void>;
  /** POST `/api/logout`, then ask again. */
  signOut: () => Promise<void>;
  /** The link that starts Google sign-in. */
  signInHref: (returnTo?: string, prompt?: 'none' | 'select_account') => string;
}

async function fetchMe(url: string, signal?: AbortSignal): Promise<MeData> {
  const res = await fetch(url, { credentials: 'same-origin', headers: { accept: 'application/json' }, signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as MeData;
}

/** True when this tab has not tried silent sign-in yet in this session. Marks the try. Storage that throws
 *  (private windows, blocked site data) means no try. */
function claimSilentTry(): boolean {
  try {
    const key = `nish-sso:${location.host}`;
    if (sessionStorage.getItem(key)) return false;
    sessionStorage.setItem(key, '1');
    return true;
  } catch {
    return false;
  }
}

/** Who is signed in. Reads `MeData` from the app's `/api/me`, tries Google sign-in once without the account chooser
 *  when the server has a hint, and offers `signOut()` and the link that starts sign-in. */
export function useIdentity(o: UseIdentityOptions = {}): UseIdentity {
  const url = o.url ?? '/api/me';
  const startPath = o.startPath ?? DEFAULT_START_PATH;
  const silent = o.silent !== false;
  const [state, setState] = useState<{ me: MeData | null; loading: boolean; error: string | null }>({
    me: null,
    loading: true,
    error: null,
  });
  const first = useRef(true);

  const signInHref = useCallback(
    (returnTo?: string, prompt?: 'none' | 'select_account') => buildSignInHref(startPath, returnTo, prompt),
    [startPath],
  );

  const load = useCallback(
    async (signal?: AbortSignal): Promise<void> => {
      try {
        const me = await fetchMe(url, signal);
        if (signal?.aborted) return;
        if (first.current) {
          first.current = false;
          if (silent && !me.authed && me.signIn.google && me.hint && claimSilentTry()) {
            window.location.assign(buildSignInHref(startPath, location.pathname + location.search, 'none'));
            return;
          }
        }
        setState({ me, loading: false, error: null });
      } catch (e) {
        if (signal?.aborted) return;
        first.current = false;
        setState({ me: null, loading: false, error: e instanceof Error ? e.message : 'Request failed' });
      }
    },
    [url, silent, startPath],
  );

  useEffect(() => {
    first.current = true;
    const ctl = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load() sets state only after the fetch answers, never synchronously
    void load(ctl.signal);
    return () => ctl.abort();
  }, [load]);

  const refresh = useCallback(() => load(), [load]);

  const signOut = useCallback(async () => {
    try {
      await fetch('/api/logout', { method: 'POST', credentials: 'same-origin' });
    } catch {
      // The refresh below shows whether the session is still there.
    }
    await load();
  }, [load]);

  return { me: state.me, loading: state.loading, error: state.error, refresh, signOut, signInHref };
}

/** Reads `?auth_error=` from the address, removes it with `history.replaceState` (so a reload does not show it
 *  again) and returns the code. Null when there is none or it is not a code the kit sends. Call it once, in an
 *  effect or an initializer that runs in the browser. */
export function authErrorFromUrl(): AuthErrorCode | null {
  if (typeof window === 'undefined') return null;
  const code = authErrorOf(window.location.search);
  if (new URLSearchParams(window.location.search).has('auth_error')) {
    try {
      window.history.replaceState(window.history.state, '', window.location.pathname + withoutAuthError(window.location.search) + window.location.hash);
    } catch {
      // History can be blocked; the code is still returned.
    }
  }
  return code;
}

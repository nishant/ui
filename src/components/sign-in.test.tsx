import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MeData } from '../auth-types';
import { GoogleMark } from './google-mark';
import { authErrorFromUrl, useIdentity } from './identity';
import { NishProvider } from './provider';
import { NoAccessCard, SignInCard, UserMenu } from './sign-in';
import { AUTH_ACTION_CLASS, GOOGLE_BUTTON_CLASS, GOOGLE_BUTTON_VARS, authErrorOf, signInHref } from './sign-in-classes';
import { AUTH_STRINGS } from './strings';

afterEach(cleanup);

const user: NonNullable<MeData['user']> = {
  uid: 'u1',
  iat: 1,
  exp: 2,
  email: 'ada@example.com',
  name: 'Ada Lovelace',
  picture: null,
  roles: ['admin', 'family'],
  grants: ['app'],
  owner: false,
  via: 'google',
};
const out: MeData = { authed: false, access: false, mode: 'both', signIn: { google: true, password: true }, hint: false, user: null };
const noAccess: MeData = { ...out, authed: true, signIn: { google: true, password: false }, user, reason: 'no_access' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('sign-in-classes', () => {
  it('builds the start link with a same-site return path and a prompt', () => {
    expect(signInHref()).toBe('/auth/google/start');
    expect(signInHref('/auth/google/start', '/a?b=1', 'select_account')).toBe('/auth/google/start?return=%2Fa%3Fb%3D1&prompt=select_account');
    expect(signInHref('/s', '//evil.example', 'none')).toBe('/s?prompt=none');
    expect(signInHref('/s?x=1', '/p')).toBe('/s?x=1&return=%2Fp');
  });
  it('reads only the codes the kit sends', () => {
    expect(authErrorOf('?auth_error=google')).toBe('google');
    expect(authErrorOf('?auth_error=refused')).toBe('refused');
    expect(authErrorOf('?auth_error=<script>')).toBeNull();
    expect(authErrorOf('')).toBeNull();
  });
  it('keeps Google\'s fixed colors and a 44px minimum in the button', () => {
    expect(GOOGLE_BUTTON_VARS.light).toMatchObject({ '--nish-google-bg': '#FFFFFF', '--nish-google-line': '#747775', '--nish-google-text': '#1F1F1F' });
    expect(GOOGLE_BUTTON_VARS.dark).toMatchObject({ '--nish-google-bg': '#131314', '--nish-google-line': '#8E918F', '--nish-google-text': '#E3E3E3' });
    expect(GOOGLE_BUTTON_CLASS).toContain('min-h-11');
    expect(AUTH_ACTION_CLASS).toContain('min-h-11');
  });
});

describe('GoogleMark', () => {
  it('draws the four brand colors, hidden from screen readers, at 18px by default', () => {
    const { container } = render(<GoogleMark />);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.getAttribute('width')).toBe('18');
    expect([...svg.querySelectorAll('path')].map((p) => p.getAttribute('fill'))).toEqual(['#4285F4', '#34A853', '#FBBC05', '#EA4335']);
  });
  it('takes a size and a className', () => {
    const { container } = render(<GoogleMark size={24} className="x" />);
    expect(container.querySelector('svg')!.getAttribute('height')).toBe('24');
    expect(container.querySelector('svg')!.getAttribute('class')).toBe('x');
  });
});

describe('SignInCard', () => {
  it('shows the title, the Google link with the return path and no password form without onPassword', () => {
    const ref = createRef<HTMLDivElement>();
    render(<SignInCard ref={ref} appName="Trackers" me={out} returnTo="/prices" className="mine" data-x="1" {...({} as object)} />);
    expect(ref.current).toBeTruthy();
    expect(ref.current!.className).toContain('mine');
    expect(screen.getByText('Sign in to Trackers')).toBeTruthy();
    const link = screen.getByRole('link', { name: 'Sign in with Google' });
    expect(link.getAttribute('href')).toBe('/auth/google/start?return=%2Fprices');
    expect(link.className).toContain('min-h-11');
    expect(screen.queryByText('Use the password instead')).toBeNull();
    expect(document.querySelector('input[type=password]')).toBeNull();
  });
  it('shows the Google link while me is still loading', () => {
    render(<SignInCard appName="A" me={null} />);
    expect(screen.getByRole('link', { name: 'Sign in with Google' })).toBeTruthy();
  });
  it('uses a custom start path', () => {
    render(<SignInCard appName="A" me={out} startPath="/x/start" />);
    expect(screen.getByRole('link', { name: 'Sign in with Google' }).getAttribute('href')).toBe('/x/start');
  });
  it('hides the password form when the server does not offer it', () => {
    render(<SignInCard appName="A" me={{ ...out, signIn: { google: true, password: false } }} onPassword={async () => null} />);
    expect(screen.queryByText('Use the password instead')).toBeNull();
  });
  it('reveals the password form, submits it and shows what onPassword returns', async () => {
    const onPassword = vi.fn(async (p: string) => (p === 'right' ? null : 'Wrong password.'));
    render(<SignInCard appName="A" me={out} onPassword={onPassword} />);
    fireEvent.click(screen.getByRole('button', { name: 'Use the password instead' }));
    const input = screen.getByLabelText('Password') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'nope' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(screen.getByText('Wrong password.')).toBeTruthy());
    expect(onPassword).toHaveBeenCalledWith('nope');
    fireEvent.change(input, { target: { value: 'right' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(screen.queryByText('Wrong password.')).toBeNull());
  });
  it('shows the password form at once when Google is not offered', () => {
    render(<SignInCard appName="A" me={{ ...out, signIn: { google: false, password: true } }} onPassword={async () => null} />);
    expect(screen.queryByRole('link', { name: 'Sign in with Google' })).toBeNull();
    expect(screen.getByLabelText('Password')).toBeTruthy();
  });
  it('shows the error text for a code, as an alert', () => {
    render(<SignInCard appName="A" me={out} error="google" />);
    expect(screen.getByRole('alert').textContent).toContain('Google did not answer');
  });
  it('shows no alert for the sso error', () => {
    render(<SignInCard appName="A" me={out} error="sso" />);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
  });
  it('shows the refused text', () => {
    render(<SignInCard appName="A" me={out} error="refused" />);
    expect(screen.getByRole('alert').textContent).toContain('This account cannot sign in here.');
  });
  it('takes its strings from a provider', () => {
    render(
      <NishProvider strings={{ signInTitle: (a) => `Entrar em ${a}`, signInWithGoogle: 'Entrar com Google' }}>
        <SignInCard appName="X" me={out} />
      </NishProvider>,
    );
    expect(screen.getByText('Entrar em X')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Entrar com Google' })).toBeTruthy();
  });
  it('every button is at least 44px tall', () => {
    render(<SignInCard appName="A" me={out} onPassword={async () => null} />);
    fireEvent.click(screen.getByRole('button', { name: 'Use the password instead' }));
    const targets = [...document.querySelectorAll('a[href], button')];
    expect(targets.length).toBeGreaterThanOrEqual(2);
    for (const t of targets) expect(t.className, t.textContent ?? '').toMatch(/min-h-11|pointer-coarse:min-h-11|h-11/);
  });
  it('renders on the server', () => {
    const html = renderToString(<SignInCard appName="A" me={out} />);
    expect(html).toContain('Sign in with Google');
    expect(html).toContain('href="/auth/google/start"');
  });
});

describe('NoAccessCard', () => {
  it('says who is signed in and offers switch and sign out', () => {
    const onSignOut = vi.fn();
    render(<NoAccessCard appName="Trackers" me={noAccess} onSignOut={onSignOut} />);
    expect(screen.getByText('No access yet')).toBeTruthy();
    expect(screen.getByText('You are signed in as ada@example.com, but this account cannot open Trackers yet.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Use another account' }).getAttribute('href')).toBe('/auth/google/start?prompt=select_account');
    expect(screen.queryByText('Ask Nish for access')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(onSignOut).toHaveBeenCalledOnce();
  });
  it('shows the turned-off text and no request button for a disabled account', () => {
    render(<NoAccessCard appName="A" me={{ ...noAccess, reason: 'disabled' }} onSignOut={() => {}} onRequestAccess={async () => null} />);
    expect(screen.getByText('This account has been turned off. Ask Nish if that is a mistake.')).toBeTruthy();
    expect(screen.queryByText('Ask Nish for access')).toBeNull();
  });
  it('replaces the request button with the sent text once it worked', async () => {
    const onRequestAccess = vi.fn(async () => null);
    render(<NoAccessCard appName="A" me={noAccess} onSignOut={() => {}} onRequestAccess={onRequestAccess} />);
    fireEvent.click(screen.getByRole('button', { name: 'Ask Nish for access' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('Request sent.'));
    expect(screen.queryByRole('button', { name: 'Ask Nish for access' })).toBeNull();
    expect(onRequestAccess).toHaveBeenCalledOnce();
  });
  it('keeps the button and shows the message when the request fails', async () => {
    render(<NoAccessCard appName="A" me={noAccess} onSignOut={() => {}} onRequestAccess={async () => 'Try again tomorrow.'} />);
    fireEvent.click(screen.getByRole('button', { name: 'Ask Nish for access' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Try again tomorrow.'));
    expect(screen.getByRole('button', { name: 'Ask Nish for access' })).toBeTruthy();
  });
  it('forwards the ref', () => {
    const ref = createRef<HTMLDivElement>();
    render(<NoAccessCard ref={ref} appName="A" me={noAccess} onSignOut={() => {}} />);
    expect(ref.current).toBeTruthy();
  });
});

describe('UserMenu', () => {
  it('renders nothing without a user', () => {
    const { container } = render(<UserMenu me={out} onSignOut={() => {}} />);
    expect(container.innerHTML).toBe('');
  });
  it('opens a menu with the email, the roles, switch account and sign out', async () => {
    const onSignOut = vi.fn();
    render(<UserMenu me={{ ...noAccess, access: true, reason: undefined }} onSignOut={onSignOut} />);
    const trigger = screen.getByRole('button', { name: 'Account' });
    expect(trigger.className).toContain('size-11');
    fireEvent.click(trigger);
    await waitFor(() => expect(screen.getByText('ada@example.com')).toBeTruthy());
    expect(screen.getByText('Roles: admin, family')).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Use another account' })).toBeTruthy();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sign out' }));
    expect(onSignOut).toHaveBeenCalledOnce();
  });
});

describe('authErrorFromUrl', () => {
  beforeEach(() => history.replaceState(null, '', '/'));
  afterEach(() => history.replaceState(null, '', '/'));
  it('returns the code and strips only the param', () => {
    history.replaceState(null, '', '/p?x=1&auth_error=denied#h');
    expect(authErrorFromUrl()).toBe('denied');
    expect(location.search).toBe('?x=1');
    expect(location.hash).toBe('#h');
    expect(authErrorFromUrl()).toBeNull();
  });
  it('strips an unknown value too, and returns null', () => {
    history.replaceState(null, '', '/?auth_error=weird');
    expect(authErrorFromUrl()).toBeNull();
    expect(location.search).toBe('');
  });
});

describe('useIdentity', () => {
  let assign: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, assign, host: 'app.example.com', pathname: '/page', search: '?q=1' });
  });
  afterEach(() => vi.unstubAllGlobals());
  const hinted: MeData = { ...out, hint: true };

  it('fetches /api/me with same-origin credentials', async () => {
    const fn = vi.fn(async () => json(noAccess));
    vi.stubGlobal('fetch', fn);
    const { result } = renderHook(() => useIdentity());
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.me?.user?.email).toBe('ada@example.com'));
    expect(fn).toHaveBeenCalledWith('/api/me', expect.objectContaining({ credentials: 'same-origin' }));
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });
  it('reports a failed request', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json({}, 500)));
    const { result } = renderHook(() => useIdentity());
    await waitFor(() => expect(result.current.error).toBe('HTTP 500'));
    expect(result.current.me).toBeNull();
    expect(result.current.loading).toBe(false);
  });
  it('tries silent sign-in once, and not again when the sessionStorage key is set', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json(hinted)));
    renderHook(() => useIdentity());
    await waitFor(() => expect(assign).toHaveBeenCalledWith('/auth/google/start?return=%2Fpage%3Fq%3D1&prompt=none'));
    expect(sessionStorage.getItem('nish-sso:app.example.com')).toBe('1');
    assign.mockClear();
    const second = renderHook(() => useIdentity());
    await waitFor(() => expect(second.result.current.me?.hint).toBe(true));
    expect(assign).not.toHaveBeenCalled();
  });
  it('does not try silent sign-in without a hint, when signed in, or with silent: false', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json(out)));
    const a = renderHook(() => useIdentity());
    await waitFor(() => expect(a.result.current.me).not.toBeNull());
    vi.stubGlobal('fetch', vi.fn(async () => json(hinted)));
    const b = renderHook(() => useIdentity({ silent: false }));
    await waitFor(() => expect(b.result.current.me).not.toBeNull());
    expect(assign).not.toHaveBeenCalled();
    expect(sessionStorage.getItem('nish-sso:app.example.com')).toBeNull();
  });
  it('survives a throwing sessionStorage and skips the silent try', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json(hinted)));
    const blocked = () => {
      throw new Error('blocked');
    };
    vi.stubGlobal('sessionStorage', { getItem: blocked, setItem: blocked });
    const { result } = renderHook(() => useIdentity());
    await waitFor(() => expect(result.current.me?.hint).toBe(true));
    expect(assign).not.toHaveBeenCalled();
    expect(result.current.error).toBeNull();
  });
  it('signOut POSTs /api/logout and asks again', async () => {
    let authed = true;
    const fn = vi.fn(async (u: string, init?: RequestInit) => {
      if (init?.method === 'POST') {
        authed = false;
        return new Response(null, { status: 204 });
      }
      void u;
      return json(authed ? noAccess : out);
    });
    vi.stubGlobal('fetch', fn);
    const { result } = renderHook(() => useIdentity());
    await waitFor(() => expect(result.current.me?.authed).toBe(true));
    await act(() => result.current.signOut());
    expect(fn.mock.calls.some(([u, i]) => u === '/api/logout' && i?.method === 'POST')).toBe(true);
    expect(result.current.me?.authed).toBe(false);
  });
  it('signInHref uses the start path', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json(out)));
    const { result } = renderHook(() => useIdentity({ startPath: '/s', url: '/me' }));
    await waitFor(() => expect(result.current.me).not.toBeNull());
    expect(result.current.signInHref('/x', 'select_account')).toBe('/s?return=%2Fx&prompt=select_account');
  });
});

describe('AUTH_STRINGS', () => {
  it('has the final copy, including refused', () => {
    expect(AUTH_STRINGS.authError('refused')).toBe('This account cannot sign in here.');
    expect(AUTH_STRINGS.authError('sso')).toBe('');
    expect(AUTH_STRINGS.signInTitle('X')).toBe('Sign in to X');
    expect(AUTH_STRINGS.rolesLabel('a, b')).toBe('Roles: a, b');
  });
});

// Tests for the Google sign-in Hono adapter (dist/server/hono.js). Run after `npm run build`:
// node --test tools/server-hono-auth.test.mjs
// Google is never called: tools/fixtures/google-fake.mjs signs tokens and answers the token endpoint.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { Hono } from 'hono';
import { createGoogleAuth, createLimiter, createSessionAuth } from '../dist/server/index.js';
import { crossSiteGuard, mountGoogleAuth, requireGrant, requireIdentity } from '../dist/server/hono.js';
import { FAKE_CLIENT_ID, fakeGoogle } from './fixtures/google-fake.mjs';

const SECRET = 'test-secret-0123456789-abcdefghijklmn';
const OWNER = 'owner@example.com';
const dir = mkdtempSync(join(tmpdir(), 'nish-hono-auth-'));
after(() => rmSync(dir, { recursive: true, force: true }));
const rolesFile = join(dir, 'roles.json');
writeFileSync(
  rolesFile,
  JSON.stringify({
    version: 1,
    roles: { family: ['jobs:view'], guest: [] },
    users: { 'family@example.com': { roles: ['family'] }, 'guest@example.com': { roles: ['guest'] } },
  }),
);

const env = (remoteAddress = '127.0.0.1') => ({ incoming: { socket: { remoteAddress } } });
const json = (body, headers = {}) => ({ method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });

async function setup({ auth: extra = {}, mount = {} } = {}) {
  const fake = await fakeGoogle();
  const events = [];
  const auth = createGoogleAuth({
    app: 'demo',
    appName: 'Demo',
    accessGrant: 'jobs:view',
    sessionSecret: SECRET,
    config: { clientId: FAKE_CLIENT_ID, clientSecret: 'shh', ownerEmail: OWNER, rolesFile, uidKey: 'ab'.repeat(32) },
    fetch: fake.fetch,
    jwks: fake.jwks,
    onEvent: (e) => events.push(e),
    log: () => {},
    mode: 'both',
    ...extra,
  });
  const app = new Hono();
  app.use('*', crossSiteGuard());
  mountGoogleAuth(app, auth, { secure: false, ...mount });
  app.get('/api/private', requireGrant(auth, 'jobs:view'), (c) => c.json({ email: c.get('identity').email }));
  app.get('/api/anyone', requireIdentity(auth), (c) => c.json({ email: c.get('identity').email }));
  return { app, auth, fake, events };
}

/** Applies Set-Cookie headers to a name -> value map (cleared cookies are removed). */
function jar(res, into) {
  for (const c of res.headers.getSetCookie()) {
    const [pair] = c.split(';');
    const i = pair.indexOf('=');
    const value = pair.slice(i + 1);
    if (/Max-Age=0/.test(c) || value === '') into.delete(pair.slice(0, i));
    else into.set(pair.slice(0, i), value);
  }
  return into;
}
const cookieHeader = (m) => [...m].map(([k, v]) => `${k}=${v}`).join('; ');

/** The whole browser trip: start, Google, callback. Returns the cookie jar. */
async function signIn(ctx, claims = {}) {
  const cookies = new Map();
  const start = await ctx.app.request('/auth/google/start?return=/jobs', {}, env());
  assert.equal(start.status, 302);
  jar(start, cookies);
  const loc = new URL(start.headers.get('location'));
  const code = await ctx.fake.code({ nonce: loc.searchParams.get('nonce'), ...claims });
  const q = new URLSearchParams({ state: loc.searchParams.get('state'), code });
  const back = await ctx.app.request(`/auth/google/callback?${q}`, { headers: { cookie: cookieHeader(cookies) } }, env());
  jar(back, cookies);
  return { start, back, cookies };
}

test('sign-in round trip sets the cookie and /api/me shows the user, without the subject or session id', async () => {
  const ctx = await setup();
  const { start, back, cookies } = await signIn(ctx, { sub: 'subject-secret-77', email: 'family@example.com', name: 'Fam Ily' });
  assert.equal(start.headers.get('cache-control'), 'no-store');
  assert.equal(back.status, 302);
  assert.equal(back.headers.get('location'), '/jobs');
  assert.ok(cookies.has('demo_id'));
  assert.ok(cookies.has('demo_hint'));
  assert.ok(!cookies.has('demo_oauth'));

  const me = await ctx.app.request('/api/me', { headers: { cookie: cookieHeader(cookies) } }, env());
  assert.equal(me.status, 200);
  assert.equal(me.headers.get('cache-control'), 'no-store');
  const text = await me.text();
  const body = JSON.parse(text);
  assert.equal(body.authed, true);
  assert.equal(body.access, true);
  assert.equal(body.user.email, 'family@example.com');
  assert.ok(!text.includes('subject-secret-77'), 'the subject never reaches the browser');
  assert.ok(!('sub' in body.user) && !('sid' in body.user));

  const anon = await (await ctx.app.request('/api/me', {}, env())).json();
  assert.equal(anon.authed, false);
  assert.equal(anon.user, null);

  const signed = ctx.events.find((e) => e.type === 'auth.sign_in');
  assert.equal(signed.sub, 'subject-secret-77');
  assert.match(signed.sid, /^[0-9a-f]{24}$/);
});

test('requireGrant: 401 signed out, 403 without the grant (auth.denied), 200 with it', async () => {
  const ctx = await setup();
  const out = await ctx.app.request('/api/private', {}, env());
  assert.equal(out.status, 401);
  assert.deepEqual(await out.json(), { error: 'Sign in first.', reason: 'signed_out' });
  assert.equal((await ctx.app.request('/api/anyone', {}, env())).status, 401);

  const guest = await signIn(ctx, { email: 'guest@example.com' });
  const denied = await ctx.app.request('/api/private', { headers: { cookie: cookieHeader(guest.cookies) } }, env());
  assert.equal(denied.status, 403);
  assert.deepEqual(await denied.json(), { error: 'You do not have access to this.', reason: 'no_access', grant: 'jobs:view' });
  const ev = ctx.events.find((e) => e.type === 'auth.denied');
  assert.equal(ev.grant, 'jobs:view');
  assert.equal(ev.email, 'guest@example.com');
  assert.equal((await ctx.app.request('/api/anyone', { headers: { cookie: cookieHeader(guest.cookies) } }, env())).status, 200);

  const fam = await signIn(ctx, { email: 'family@example.com' });
  const ok = await ctx.app.request('/api/private', { headers: { cookie: cookieHeader(fam.cookies) } }, env());
  assert.equal(ok.status, 200);
  assert.deepEqual(await ok.json(), { email: 'family@example.com' });
});

test('password login in google mode: 403 behind a proxy, allowed on the machine itself', async () => {
  const legacy = createSessionAuth({ cookieName: 'demo_session', secret: SECRET });
  const ctx = await setup({
    auth: { mode: 'google', legacy },
    mount: { password: { auth: legacy, password: 'Hunter2', limiter: createLimiter(), secure: false } },
  });
  const proxied = await ctx.app.request('/api/login', json({ password: 'Hunter2' }, { 'cf-ray': 'abc' }), env());
  assert.equal(proxied.status, 403);
  assert.deepEqual(await proxied.json(), { error: 'Use Sign in with Google.' });
  assert.equal(proxied.headers.getSetCookie().length, 0);

  const local = await ctx.app.request('/api/login', json({ password: 'Hunter2' }), env());
  assert.equal(local.status, 200);
  assert.match(local.headers.get('set-cookie'), /^demo_session=/);
});

test('no password option, no /login route', async () => {
  const ctx = await setup();
  assert.equal((await ctx.app.request('/api/login', json({ password: 'x' }), env())).status, 404);
});

test('logout clears the cookies, and a cross-site POST is refused first', async () => {
  const legacy = createSessionAuth({ cookieName: 'demo_session', secret: SECRET });
  const ctx = await setup({ auth: { legacy } });
  const { cookies } = await signIn(ctx, { email: 'family@example.com' });
  const cookie = cookieHeader(cookies);

  const cross = await ctx.app.request('/api/logout', { method: 'POST', headers: { cookie, origin: 'https://evil.example.com', 'sec-fetch-site': 'cross-site' } }, env());
  assert.equal(cross.status, 403);
  assert.equal(cross.headers.getSetCookie().length, 0);
  assert.equal((await (await ctx.app.request('/api/me', { headers: { cookie } }, env())).json()).authed, true);

  const out = await ctx.app.request('/api/logout', { method: 'POST', headers: { cookie } }, env());
  assert.equal(out.status, 204);
  const set = out.headers.getSetCookie();
  assert.ok(set.some((c) => /^demo_id=; Max-Age=0/.test(c)));
  assert.ok(set.some((c) => /^demo_session=; Max-Age=0/.test(c)));
  assert.ok(!set.some((c) => c.startsWith('demo_hint=')), 'the hint stays');
  jar(out, cookies);
  assert.equal((await (await ctx.app.request('/api/me', { headers: { cookie: cookieHeader(cookies) } }, env())).json()).authed, false);
  assert.ok(ctx.events.some((e) => e.type === 'auth.sign_out' && e.sid && e.sub === 'google-sub-1'));
});

test('secure: cookies carry the __Host- prefix and Secure', async () => {
  const ctx = await setup({ mount: { secure: true } });
  const start = await ctx.app.request('https://app.example.com/auth/google/start', { headers: { host: 'app.example.com' } }, env());
  const [oauth] = start.headers.getSetCookie();
  assert.match(oauth, /^__Host-demo_oauth=/);
  assert.match(oauth, /; Secure/);
  const redirect = new URL(start.headers.get('location')).searchParams.get('redirect_uri');
  assert.equal(redirect, 'https://app.example.com/auth/google/callback');
});

test('guards without options follow the secure option given to mountGoogleAuth', async () => {
  const ctx = await setup({ mount: { secure: true } });
  const cookies = new Map();
  const host = { host: 'app.example.com' };
  const start = await ctx.app.request('https://app.example.com/auth/google/start', { headers: host }, env());
  jar(start, cookies);
  const loc = new URL(start.headers.get('location'));
  const code = await ctx.fake.code({ nonce: loc.searchParams.get('nonce'), email: 'family@example.com' });
  const q = new URLSearchParams({ state: loc.searchParams.get('state'), code });
  const back = await ctx.app.request(`https://app.example.com/auth/google/callback?${q}`, { headers: { ...host, cookie: cookieHeader(cookies) } }, env());
  jar(back, cookies);
  assert.ok(cookies.has('__Host-demo_id'));
  const headers = { ...host, cookie: cookieHeader(cookies) };
  assert.equal((await ctx.app.request('https://app.example.com/api/private', { headers }, env())).status, 200);
  assert.equal((await ctx.app.request('https://app.example.com/api/anyone', { headers }, env())).status, 200);
});

test('POST /auth/dev: local only, body at most 1 KB, email in the roles file', async () => {
  const ctx = await setup({ auth: { devLogin: true } });
  const proxied = await ctx.app.request('/auth/dev', json({ email: 'family@example.com' }, { 'cf-ray': 'x' }), env());
  assert.equal(proxied.status, 403);
  const big = await ctx.app.request('/auth/dev', json({ email: 'family@example.com', pad: 'x'.repeat(2000) }), env());
  assert.equal(big.status, 413);
  const unknown = await ctx.app.request('/auth/dev', json({ email: 'nobody@example.com' }), env());
  assert.equal(unknown.status, 404);
  const garbage = await ctx.app.request('/auth/dev', { method: 'POST', body: 'nope' }, env());
  assert.equal(garbage.status, 404);

  const ok = await ctx.app.request('/auth/dev', json({ email: 'family@example.com' }), env());
  assert.equal(ok.status, 204);
  const cookies = jar(ok, new Map());
  const me = await (await ctx.app.request('/api/me', { headers: { cookie: cookieHeader(cookies) } }, env())).json();
  assert.equal(me.user.via, 'dev');
  const ev = ctx.events.find((e) => e.type === 'auth.sign_in');
  assert.equal(ev.sub, 'dev:family@example.com');
});

test('POST /auth/dev answers 404 when dev sign-in is off', async () => {
  const ctx = await setup();
  assert.equal((await ctx.app.request('/auth/dev', json({ email: 'family@example.com' }), env())).status, 404);
});

test('onSignIn refusing a dev sign-in is 403 with no cookie', async () => {
  const ctx = await setup({
    auth: {
      devLogin: true,
      onSignIn: () => {
        throw new Error('no');
      },
    },
  });
  const r = await ctx.app.request('/auth/dev', json({ email: 'family@example.com' }), env());
  assert.equal(r.status, 403);
  assert.deepEqual(await r.json(), { error: 'Sign-in was refused.' });
  assert.equal(r.headers.getSetCookie().length, 0);
});

test('POST /auth/request-access: routed by default, absent with requestAccess: false', async () => {
  const on = await setup();
  const { cookies } = await signIn(on, { email: 'guest@example.com' });
  // The fake fetch has no gate behind it, so a registered route answers 502 (an unregistered one would be 404).
  const asked = await on.app.request('/auth/request-access', { method: 'POST', headers: { cookie: cookieHeader(cookies) } }, env());
  assert.equal(asked.status, 502);
  assert.deepEqual(await asked.json(), { error: 'Could not send the request. Try again later.' });

  const off = await setup({ auth: { requestAccess: false } });
  assert.equal(off.auth.requestAccessEnabled, false);
  const gone = await off.app.request('/auth/request-access', { method: 'POST' }, env());
  assert.equal(gone.status, 404);
  assert.equal((await off.auth.requestAccess({ url: new URL('http://x/'), header: () => undefined, remoteAddress: '127.0.0.1', secure: false })).status, 404);
});

test('allowSilent: false through the adapter: no login_hint, no hint cookie, me().hint is false', async () => {
  const ctx = await setup({ auth: { allowSilent: false } });
  const start = await ctx.app.request('/auth/google/start?prompt=none', { headers: { cookie: 'demo_hint=family%40example.com' } }, env());
  const loc = new URL(start.headers.get('location'));
  assert.equal(loc.searchParams.get('prompt'), 'select_account');
  assert.equal(loc.searchParams.get('login_hint'), null);
  const { cookies } = await signIn(ctx, { email: 'family@example.com' });
  assert.ok(!cookies.has('demo_hint'));
  const me = await (await ctx.app.request('/api/me', { headers: { cookie: 'demo_hint=family%40example.com' } }, env())).json();
  assert.equal(me.hint, false);
});

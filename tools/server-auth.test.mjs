// Tests for the Google sign-in core (dist/server/index.js). Run after `npm run build`:
// node --test tools/server-auth.test.mjs
// Google is never called: tools/fixtures/google-fake.mjs signs tokens and answers the token endpoint.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import * as kit from '../dist/server/index.js';
import { FAKE_CLIENT_ID, fakeGoogle } from './fixtures/google-fake.mjs';

const {
  createGoogleAuth, createIdentityToken, verifyIdentityToken, uidOf, parseRolesFile, resolveGrants, hasGrant, GRANT_RE,
  createRolesStore, loadAuthConfig, parseAuthEnv, readAuthFile, createSessionAuth, isDirectLocal, safeReturnPath,
} = kit;

const SECRET = 'test-secret-0123456789-abcdefghijklmn';
const UID_KEY = 'ab'.repeat(32);
const OWNER = 'owner@example.com';
const dir = mkdtempSync(join(tmpdir(), 'nish-auth-'));
after(() => rmSync(dir, { recursive: true, force: true }));
let fileN = 0;

const ROLES = {
  version: 1,
  roles: { family: ['status:pc', 'jobs:view'], guest: [] },
  users: {
    'family@example.com': { roles: ['family'], name: 'Fam Ily' },
    'off@example.com': { roles: ['family'], disabled: true },
    'bound@example.com': { roles: ['family'], sub: 'bound-sub' },
  },
};

function rolesPath(obj = ROLES) {
  const p = join(dir, `roles-${++fileN}.json`);
  writeFileSync(p, typeof obj === 'string' ? obj : JSON.stringify(obj));
  return p;
}

function req(url, { cookie, headers = {}, secure = false, remote = '127.0.0.1' } = {}) {
  const h = { ...headers };
  if (cookie) h.cookie = cookie;
  return { url: new URL(url, secure ? 'https://app.example.com' : 'http://127.0.0.1:9999'), header: (n) => h[n], remoteAddress: remote, secure };
}

/** Applies Set-Cookie values to a name -> value map (cleared cookies are removed). */
function jar(cookies, into = new Map()) {
  for (const c of cookies) {
    const [pair] = c.split(';');
    const i = pair.indexOf('=');
    const name = pair.slice(0, i);
    const value = pair.slice(i + 1);
    if (/Max-Age=0/.test(c) || value === '') into.delete(name);
    else into.set(name, value);
  }
  return into;
}
const header = (m) => [...m].map(([k, v]) => `${k}=${v}`).join('; ');

async function setup(opts = {}) {
  const fake = await fakeGoogle({ now: opts.now });
  const events = [];
  const logs = [];
  const auth = createGoogleAuth({
    app: 'demo',
    appName: 'Demo',
    accessGrant: 'jobs:view',
    sessionSecret: SECRET,
    config: { clientId: FAKE_CLIENT_ID, clientSecret: 'shh', ownerEmail: OWNER, rolesFile: opts.rolesFile ?? rolesPath(), uidKey: UID_KEY },
    fetch: fake.fetch,
    jwks: fake.jwks,
    onEvent: (e) => events.push(e),
    log: (l) => logs.push(l),
    mode: 'both',
    ...opts.auth,
  });
  return { fake, auth, events, logs };
}

/** start, then callback with the given claims. Returns the callback response and the cookie jar. */
async function signIn(ctx, claims = {}, { tokenOpts, query = {}, secure = false, cookies = new Map(), startQuery = '', mutateState } = {}) {
  const s = ctx.auth.start(req(`/auth/google/start${startQuery}`, { cookie: header(cookies), secure }));
  assert.equal(s.status, 302, JSON.stringify(s));
  jar(s.cookies, cookies);
  const loc = new URL(s.headers.Location);
  const nonce = loc.searchParams.get('nonce');
  const state = mutateState ? mutateState(loc.searchParams.get('state')) : loc.searchParams.get('state');
  const code = await ctx.fake.code({ nonce, ...claims }, tokenOpts);
  const q = new URLSearchParams({ state, code, ...query });
  const r = await ctx.auth.callback(req(`/auth/google/callback?${q}`, { cookie: header(cookies), secure }));
  jar(r.cookies, cookies);
  return { r, cookies, start: s, loc };
}

const errOf = (r) => new URL(r.headers.Location, 'http://x').searchParams.get('auth_error');

test('hasGrant and GRANT_RE', () => {
  assert.ok(hasGrant(['jobs:*'], 'jobs:profile:x'));
  assert.ok(hasGrant(['jobs:profile:*'], 'jobs:profile:x'));
  assert.ok(!hasGrant(['jobs:profile:x'], 'jobs:profile:y'));
  assert.ok(hasGrant(['*'], 'anything:at:all'));
  assert.ok(!hasGrant(['job:*'], 'jobs:view'));
  assert.ok(!hasGrant([], 'jobs:view'));
  for (const g of ['Jobs:view', 'jobs:', ':view', `jobs:${'a'.repeat(70)}`]) assert.ok(!GRANT_RE.test(g), g);
  for (const g of ['*', 'jobs:*', 'jobs:view', 'jobs:profile:00000000-0000-0000-0000-000000000000', 'jobs:profile:*']) assert.ok(GRANT_RE.test(g), g);
});

test('parseRolesFile validates', () => {
  assert.equal(parseRolesFile(JSON.stringify(ROLES)).ok, true);
  assert.deepEqual(parseRolesFile('{"version":2,"roles":{},"users":{}}'), { ok: false, error: 'unsupported version' });
  assert.match(parseRolesFile('{"version":1,"roles":{"owner":[]},"users":{}}').error, /"owner" is built in/);
  assert.match(parseRolesFile('{"version":1,"roles":{},"users":{"a@example.com":{"roles":["nope"]}}}').error, /nope/);
  assert.equal(parseRolesFile('{"version":1,"roles":{"x":["Bad:grant"]},"users":{}}').ok, false);
  assert.equal(parseRolesFile('{"version":1,"roles":{},"users":{"A@example.com":{"roles":[]}}}').ok, false);
  assert.equal(parseRolesFile('nope').ok, false);
  assert.equal(parseRolesFile(' '.repeat(300 * 1024)).ok, false);
  assert.equal(parseRolesFile('{"version":1,"roles":{"constructor":[]},"users":{"a@example.com":{"roles":["owner"]}}}').ok, true);
});

test('resolveGrants: owner, listed, unlisted', () => {
  const f = parseRolesFile(JSON.stringify({ ...ROLES, roles: { ...ROLES.roles, guest: ['streams:view'] } })).value;
  assert.deepEqual(resolveGrants(null, 'OWNER@example.com', OWNER), { roles: ['owner'], grants: ['*'], listed: true, disabled: false });
  assert.deepEqual(resolveGrants(f, 'family@example.com', OWNER), { roles: ['family'], grants: ['jobs:view', 'status:pc', 'streams:view'], listed: true, disabled: false });
  assert.deepEqual(resolveGrants(f, 'stranger@example.com', OWNER), { roles: ['guest'], grants: ['streams:view'], listed: false, disabled: false });
  assert.equal(resolveGrants(f, 'off@example.com', OWNER).disabled, true);
});

test('roles store: missing file, owner still resolves, invalid keeps the last good copy', () => {
  let t = 1_000_000;
  const logs = [];
  const p = join(dir, 'store.json');
  const store = createRolesStore({ file: p, ownerEmail: OWNER, log: (l) => logs.push(l), now: () => t });
  assert.equal(store.current(), null);
  assert.deepEqual(store.resolve(OWNER).grants, ['*']);
  assert.deepEqual(store.resolve('family@example.com').grants, []);
  store.current();
  assert.equal(logs.filter((l) => l.includes('roles file not found')).length, 1);
  assert.match(logs[0], /only the owner can sign in/);

  writeFileSync(p, JSON.stringify(ROLES));
  t += 2001;
  assert.ok(store.current());
  assert.deepEqual(store.resolve('family@example.com').grants, ['jobs:view', 'status:pc']);
  writeFileSync(p, '{ not json at all, and longer than before }');
  t += 500;
  assert.ok(store.current().users['family@example.com'], 'not re-read inside 2 s');
  t += 2000;
  assert.ok(store.current().users['family@example.com'], 'last good copy kept');
  assert.equal(store.lastError(), 'not valid JSON');
  assert.equal(logs.filter((l) => l.includes('roles file invalid')).length, 1);
});

test('auth file parser and loadAuthConfig', () => {
  assert.deepEqual(parseAuthEnv('# c\r\nA=1\r\n\r\nB = two=2 \nbad line\n'), { A: '1', B: 'two=2' });
  const p = join(dir, 'auth.env');
  writeFileSync(p, `GOOGLE_CLIENT_ID=id\nGOOGLE_CLIENT_SECRET=s\nNISH_OWNER_EMAIL=Owner@Example.com\nNISH_ROLES_FILE=/x/roles.json\nNISH_UID_KEY=${UID_KEY}\n`);
  assert.equal(readAuthFile(join(dir, 'nope.env')), null);
  const ok = loadAuthConfig({ NISH_AUTH_FILE: p });
  assert.equal(ok.ok, true);
  assert.equal(ok.value.ownerEmail, 'owner@example.com');
  assert.equal(loadAuthConfig({ NISH_AUTH_FILE: p, GOOGLE_CLIENT_ID: 'from-env' }).value.clientId, 'from-env');
  const bad = loadAuthConfig({ NISH_AUTH_FILE: join(dir, 'missing.env') });
  assert.deepEqual(bad, { ok: false, missing: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'NISH_OWNER_EMAIL', 'NISH_ROLES_FILE', 'NISH_UID_KEY'] });
  const short = loadAuthConfig({ NISH_AUTH_FILE: p, NISH_UID_KEY: 'ab'.repeat(10) });
  assert.deepEqual(short, { ok: false, missing: ['NISH_UID_KEY'] });
});

test('identity token: round trip, nonce reuse, tamper, size, shape', () => {
  const now = 1_800_000_000_000;
  const claims = { s: 'sub1', e: 'a@example.com', n: 'N'.repeat(100), p: 'https://lh3.googleusercontent.com/a/x', v: 0, i: Math.floor(now / 1000), via: 'google' };
  const t = createIdentityToken(SECRET, claims, now);
  assert.match(t, /^v2\.\d+\.[0-9a-f]{24}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
  const v = verifyIdentityToken(SECRET, t, now);
  assert.equal(v.n.length, 80);
  assert.equal(v.exp, Math.floor(now / 1000) + 30 * 86400);
  assert.equal(v.i, claims.i);
  const again = createIdentityToken(SECRET, { ...claims, n: undefined }, now + 5000, 30, v.nonce);
  assert.equal(verifyIdentityToken(SECRET, again, now + 5000).nonce, v.nonce);
  assert.notEqual(verifyIdentityToken(SECRET, createIdentityToken(SECRET, claims, now), now).nonce, v.nonce);
  assert.throws(() => createIdentityToken(SECRET, claims, now, 30, 'nothex'));
  assert.equal(verifyIdentityToken(SECRET, createIdentityToken(SECRET, { ...claims, p: 'https://evil.example.com/a.png' }, now), now).p, undefined);
  const parts = t.split('.');
  parts[3] = parts[3].slice(0, 5) + (parts[3][5] === 'A' ? 'B' : 'A') + parts[3].slice(6);
  assert.equal(verifyIdentityToken(SECRET, parts.join('.'), now), null);
  assert.equal(verifyIdentityToken('x'.repeat(40), t, now), null);
  assert.equal(verifyIdentityToken(SECRET, t, now + 31 * 86400_000), null);
  assert.equal(verifyIdentityToken(SECRET, null), null);
  assert.equal(verifyIdentityToken(SECRET, t + '.x', now), null);
  assert.throws(() => createIdentityToken(SECRET, { ...claims, s: '€'.repeat(255), e: 'e'.repeat(240) + '@x.com', n: '€'.repeat(80), p: undefined }, now), /too large/);
  assert.throws(() => createIdentityToken(SECRET, { ...claims, i: claims.i + 31 * 86400 }, now));
  assert.throws(() => createIdentityToken('short', claims, now));
  assert.equal(uidOf(UID_KEY, 'sub1').length, 22);
  assert.notEqual(uidOf(UID_KEY, 'sub1'), uidOf(UID_KEY, 'sub2'));
});

test('start: redirect shape, PKCE, cookie flags', async () => {
  const { auth } = await setup();
  const r = auth.start(req('/auth/google/start?return=/trips', { secure: true, headers: { host: 'app.example.com' } }));
  assert.equal(r.status, 302);
  assert.equal(r.headers['Cache-Control'], 'no-store');
  assert.equal(r.headers['Referrer-Policy'], 'no-referrer');
  const u = new URL(r.headers.Location);
  assert.equal(u.origin + u.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
  const p = u.searchParams;
  assert.equal(p.get('client_id'), FAKE_CLIENT_ID);
  assert.equal(p.get('redirect_uri'), 'https://app.example.com/auth/google/callback');
  assert.equal(p.get('response_type'), 'code');
  assert.equal(p.get('scope'), 'openid email profile');
  assert.equal(p.get('code_challenge_method'), 'S256');
  assert.equal(p.get('prompt'), 'select_account');
  assert.equal(p.get('access_type'), 'online');
  assert.equal(p.get('include_granted_scopes'), 'false');
  assert.equal(p.get('login_hint'), null);
  assert.match(r.cookies[0], /^__Host-demo_oauth=/);
  assert.match(r.cookies[0], /Max-Age=600; Path=\/; HttpOnly; SameSite=Lax; Secure$/);
  const plain = auth.start(req('/auth/google/start'));
  assert.match(plain.cookies[0], /^demo_oauth=/);
  assert.ok(!/Secure/.test(plain.cookies[0]));
  assert.equal(new URL(plain.headers.Location).searchParams.get('redirect_uri'), 'http://127.0.0.1:9999/auth/google/callback');
});

test('start: mode password is 404; the limiter redirects', async () => {
  const { auth } = await setup({ auth: { mode: 'password' } });
  assert.equal(auth.start(req('/auth/google/start')).status, 404);
  assert.equal(auth.me(req('/api/me')).signIn.google, false);
  const lim = await setup({ auth: { limiter: { hit: () => false, allowed: () => true, fail() {}, reset() {}, size: 0 } } });
  const r = lim.auth.start(req('/auth/google/start'));
  assert.equal(r.status, 302);
  assert.equal(r.headers.Location, '/?auth_error=rate');
});

test('callback: the limiter blocks before the token endpoint is called', async () => {
  let n = 0;
  const ctx = await setup({ auth: { limiter: { hit: () => ++n === 1, allowed: () => true, fail() {}, reset() {}, size: 0 } } });
  const { r } = await signIn(ctx, { email: 'family@example.com' });
  assert.equal(r.status, 302);
  assert.equal(errOf(r), 'rate');
  assert.equal(ctx.fake.calls.length, 0);
  assert.ok(!ctx.events.some((e) => e.type === 'auth.sign_in_failed'), 'no per-hit event on the rate path');
  assert.ok(r.cookies.some((c) => /^demo_oauth=;|Max-Age=0/.test(c)));
});

test('return path rules', async () => {
  const bad = ['//evil.com', '/\\evil', 'https://evil.com', '/a\\b', '/%0d', '/' + 'a'.repeat(600), '/%5cevil', '/@evil.com/x', '/a\nb', '/auth/google/start'];
  for (const b of bad) assert.equal(safeReturnPath(b), '/', JSON.stringify(b));
  assert.equal(safeReturnPath('/trips?x=1#h'), '/trips?x=1#h');
  assert.equal(safeReturnPath('/a/b@c'), '/a/b@c');
  const { auth } = await setup();
  for (const b of bad.slice(0, 6)) {
    const s = auth.start(req(`/auth/google/start?return=${encodeURIComponent(b)}`));
    const oauth = s.cookies[0].split(';')[0].split('=')[1];
    assert.equal(JSON.parse(Buffer.from(oauth.split('.')[0], 'base64url').toString()).rt, '/', b);
  }
});

test('full sign-in: cookies, me, identify, events, legacy cleared', async () => {
  const legacy = createSessionAuth({ cookieName: 'demo_session', secret: SECRET });
  const ctx = await setup({ auth: { legacy } });
  const { r, cookies } = await signIn(ctx, { email: 'Family@Example.com', picture: 'https://lh3.googleusercontent.com/a/p' }, { startQuery: '?return=/jobs' });
  assert.equal(r.status, 302);
  assert.equal(r.headers.Location, '/jobs');
  assert.equal(r.headers['Cache-Control'], 'no-store');
  assert.ok(r.cookies.some((c) => c.startsWith('demo_id=') && /HttpOnly/.test(c)));
  assert.ok(r.cookies.some((c) => c.startsWith('demo_hint=family%40example.com')));
  assert.ok(r.cookies.some((c) => c.startsWith('demo_oauth=;') && /Max-Age=0/.test(c)));
  assert.ok(r.cookies.some((c) => c.startsWith('demo_session=;')));
  const me = ctx.auth.me(req('/api/me', { cookie: header(cookies) }));
  assert.equal(me.authed, true);
  assert.equal(me.access, true);
  assert.equal(me.hint, true);
  assert.equal(me.user.email, 'family@example.com');
  assert.equal(me.user.name, 'Some One');
  assert.equal(me.user.via, 'google');
  assert.deepEqual(me.user.grants, ['jobs:view', 'status:pc']);
  assert.ok(me.user.iat > 0 && me.user.exp > me.user.iat);
  assert.ok(!JSON.stringify(me).includes('google-sub-1'), 'no subject in /api/me');
  assert.ok(!('sub' in me.user) && !('sid' in me.user));
  const id = ctx.auth.identify(req('/api/x', { cookie: header(cookies) }));
  assert.equal(id.sub, 'google-sub-1');
  assert.match(id.sid, /^[0-9a-f]{24}$/);
  assert.equal(id.uid, uidOf(UID_KEY, 'google-sub-1'));
  assert.ok(ctx.auth.can(id, 'jobs:view'));
  assert.ok(!ctx.auth.can(id, 'trips:x'));
  const ev = ctx.events.find((e) => e.type === 'auth.sign_in');
  assert.deepEqual(ev, { type: 'auth.sign_in', app: 'demo', uid: id.uid, sub: 'google-sub-1', sid: id.sid, email: 'family@example.com', via: 'google', listed: true, silent: false });
  assert.ok(!ctx.logs.join('\n').includes('google-sub-1'));
});

test('sid is new per sign-in; sid and iat survive refresh', async () => {
  const ctx = await setup();
  const a = await signIn(ctx, { email: 'family@example.com' });
  const b = await signIn(ctx, { email: 'family@example.com' });
  const ia = ctx.auth.identify(req('/x', { cookie: header(a.cookies) }));
  const ib = ctx.auth.identify(req('/x', { cookie: header(b.cookies) }));
  assert.notEqual(ia.sid, ib.sid);
  const old = verifyIdentityToken(SECRET, a.cookies.get('demo_id'));
  const later = Date.now() + 60_000;
  const refreshed = createIdentityToken(SECRET, { s: old.s, e: old.e, v: old.v, i: old.i, via: old.via, n: old.n }, later, 30, old.nonce);
  const ir = ctx.auth.identify(req('/x', { cookie: `demo_id=${refreshed}` }));
  assert.equal(ir.sid, ia.sid);
  assert.equal(ir.iat, ia.iat);
  assert.ok(ir.exp > ia.exp);
});

test('callback errors', async () => {
  let ctx = await setup();
  assert.equal(errOf(await ctx.auth.callback(req('/auth/google/callback?state=a&code=b'))), 'state');
  let s = await signIn(ctx, { email: 'family@example.com' }, { mutateState: (st) => st + 'x' });
  assert.equal(errOf(s.r), 'state');
  assert.ok(!s.cookies.has('demo_id'));
  s = await signIn(ctx, { email: 'family@example.com', nonce: 'wrong' });
  assert.equal(errOf(s.r), 'state');
  s = await signIn(ctx, { email: 'family@example.com' }, { tokenOpts: { audience: 'other' } });
  assert.equal(errOf(s.r), 'google');
  s = await signIn(ctx, { email: 'family@example.com' }, { tokenOpts: { issuer: 'https://evil.example.com' } });
  assert.equal(errOf(s.r), 'google');
  s = await signIn(ctx, { email: 'family@example.com' }, { tokenOpts: { expiresIn: -120 } });
  assert.equal(errOf(s.r), 'google');
  assert.ok(ctx.logs.some((l) => l.startsWith('[auth] id_token rejected:')));
  s = await signIn(ctx, { email: 'family@example.com', email_verified: false });
  assert.equal(errOf(s.r), 'unverified');
  ctx.fake.failToken(500);
  s = await signIn(ctx, { email: 'family@example.com' });
  assert.equal(errOf(s.r), 'google');
  assert.ok(ctx.logs.includes('[auth] token exchange failed: 500'));
  assert.ok(!ctx.logs.join('\n').includes('code='));
  ctx.fake.failToken(null);
  const hintJar = new Map([['demo_hint', 'family%40example.com']]);
  s = await signIn(ctx, {}, { cookies: hintJar, startQuery: '?prompt=none', query: { error: 'interaction_required' } });
  assert.equal(errOf(s.r), 'sso');
  assert.ok(!ctx.events.some((e) => e.type === 'auth.sign_in_failed' && e.code === 'sso'));
  s = await signIn(ctx, {}, { query: { error: 'access_denied' } });
  assert.equal(errOf(s.r), 'denied');
  s = await signIn(ctx, {}, { query: { error: 'interaction_required' } });
  assert.equal(errOf(s.r), 'google', 'interaction_required without prompt=none is a Google error');
  s = await signIn(ctx, { email: 'off@example.com' });
  assert.equal(errOf(s.r), 'disabled');
  s = await signIn(ctx, { email: 'bound@example.com', sub: 'other-sub' });
  assert.equal(errOf(s.r), 'mismatch');
  assert.ok(ctx.logs.includes('[auth] sub mismatch for bound@example.com'));
  s = await signIn(ctx, { email: 'bound@example.com', sub: 'bound-sub' });
  assert.equal(s.r.headers.Location, '/');
  assert.ok(s.cookies.has('demo_id'));
  assert.ok(ctx.events.filter((e) => e.type === 'auth.sign_in_failed').length >= 8);

  let t = Date.now();
  const fake = await fakeGoogle({ now: () => t });
  ctx = await setup({ auth: { now: () => t, fetch: fake.fetch, jwks: fake.jwks } });
  const st = ctx.auth.start(req('/auth/google/start'));
  const jr = jar(st.cookies);
  t += 601_000;
  const state = new URL(st.headers.Location).searchParams.get('state');
  const res = await ctx.auth.callback(req(`/auth/google/callback?state=${state}&code=x`, { cookie: header(jr) }));
  assert.equal(errOf(res), 'state');
});

test('unlisted user signs in without access', async () => {
  const ctx = await setup();
  const { r, cookies } = await signIn(ctx, { email: 'stranger@example.com', sub: 'stranger-sub' });
  assert.equal(r.headers.Location, '/');
  const me = ctx.auth.me(req('/api/me', { cookie: header(cookies) }));
  assert.equal(me.authed, true);
  assert.equal(me.access, false);
  assert.equal(me.reason, 'no_access');
  assert.ok(ctx.events.some((e) => e.type === 'auth.sign_in' && e.listed === false));
  const open = await setup({ auth: { accessGrant: null } });
  const o = await signIn(open, { email: 'stranger@example.com' });
  assert.equal(open.auth.me(req('/api/me', { cookie: header(o.cookies) })).access, true);
});

test('owner works with the roles file missing; disabled and version bumps sign out', async () => {
  const ctx = await setup({ rolesFile: join(dir, 'does-not-exist.json') });
  const { cookies } = await signIn(ctx, { email: OWNER });
  const id = ctx.auth.identify(req('/x', { cookie: header(cookies) }));
  assert.deepEqual([id.roles, id.grants, id.owner], [['owner'], ['*'], true]);
  assert.ok(ctx.auth.can(id, 'anything:else'));

  const p = join(dir, 'live.json');
  writeFileSync(p, JSON.stringify(ROLES));
  let t = Date.now();
  const fake = await fakeGoogle({ now: () => t });
  const live = await setup({ rolesFile: p, auth: { now: () => t, fetch: fake.fetch, jwks: fake.jwks } });
  live.fake = fake;
  const s = await signIn(live, { email: 'family@example.com' });
  const c = header(s.cookies);
  assert.ok(live.auth.identify(req('/x', { cookie: c })));
  const bumped = structuredClone(ROLES);
  bumped.users['family@example.com'].sessionVersion = 1;
  writeFileSync(p, JSON.stringify(bumped));
  t += 2500;
  assert.equal(live.auth.identify(req('/x', { cookie: c })), null);
  const dis = structuredClone(ROLES);
  dis.users['family@example.com'].disabled = true;
  writeFileSync(p, JSON.stringify(dis));
  t += 2500;
  const me = live.auth.me(req('/api/me', { cookie: c }));
  assert.equal(me.authed, false);
  assert.equal(me.reason, 'disabled');
});

test('invalid roles file keeps the last good copy through the auth object', async () => {
  const p = join(dir, 'flow.json');
  writeFileSync(p, JSON.stringify(ROLES));
  let t = Date.now();
  const ctx = await setup({ rolesFile: p, auth: { now: () => t } });
  assert.ok(ctx.auth.roles.current());
  writeFileSync(p, '{"version":1,"roles":{},"users":{"x":{}}}');
  t += 2500;
  assert.ok(ctx.auth.roles.current().users['family@example.com']);
  assert.ok(ctx.auth.roles.lastError());
});

test('hint cookie and prompt=none', async () => {
  const ctx = await setup();
  const none = ctx.auth.start(req('/auth/google/start?prompt=none'));
  assert.equal(new URL(none.headers.Location).searchParams.get('prompt'), 'select_account');
  const withHint = ctx.auth.start(req('/auth/google/start?prompt=none', { cookie: 'demo_hint=family%40example.com' }));
  const p = new URL(withHint.headers.Location).searchParams;
  assert.equal(p.get('prompt'), 'none');
  assert.equal(p.get('login_hint'), 'family@example.com');
  const plain = ctx.auth.start(req('/auth/google/start', { cookie: 'demo_hint=family%40example.com' }));
  assert.equal(new URL(plain.headers.Location).searchParams.get('prompt'), 'select_account');
  const s = await signIn(ctx, { email: 'family@example.com' }, { cookies: new Map([['demo_hint', 'family%40example.com']]), startQuery: '?prompt=none' });
  assert.ok(ctx.events.some((e) => e.type === 'auth.sign_in' && e.silent === true));
  assert.ok(s.cookies.has('demo_id'));
});

test('allowSilent: false', async () => {
  const ctx = await setup({ auth: { allowSilent: false } });
  const hint = 'demo_hint=family%40example.com';
  const r = ctx.auth.start(req('/auth/google/start?prompt=none', { cookie: hint }));
  const p = new URL(r.headers.Location).searchParams;
  assert.equal(p.get('prompt'), 'select_account');
  assert.equal(p.get('login_hint'), null);
  const { r: cb, cookies } = await signIn(ctx, { email: 'family@example.com' });
  assert.ok(!cb.cookies.some((c) => c.startsWith('demo_hint=')));
  assert.equal(ctx.auth.me(req('/api/me', { cookie: `${header(cookies)}; ${hint}` })).hint, false);
});

test('secure cookies use the __Host- prefix and Secure', async () => {
  const ctx = await setup();
  const { r, cookies } = await signIn(ctx, { email: 'family@example.com' }, { secure: true });
  const id = r.cookies.find((c) => c.includes('_id='));
  assert.match(id, /^__Host-demo_id=/);
  assert.match(id, /; Secure$/);
  assert.match(r.cookies.find((c) => c.includes('_hint=')), /^__Host-demo_hint=.*; Secure$/);
  assert.ok(r.cookies.find((c) => c.includes('_oauth=')).includes('; Secure'));
  assert.equal(ctx.auth.identify(req('/x', { secure: true, cookie: header(cookies) })).email, 'family@example.com');
  assert.equal(ctx.auth.identify(req('/x', { secure: false, cookie: header(cookies) })), null);
});

test('identity cookie tampering gives no identity', async () => {
  const ctx = await setup();
  const { cookies } = await signIn(ctx, { email: 'family@example.com' });
  const parts = cookies.get('demo_id').split('.');
  parts[3] = parts[3].slice(0, 4) + (parts[3][4] === 'a' ? 'b' : 'a') + parts[3].slice(5);
  assert.equal(ctx.auth.identify(req('/x', { cookie: `demo_id=${parts.join('.')}` })), null);
});

test('dev sign-in', async () => {
  assert.throws(() => {
    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      createGoogleAuth({ app: 'demo', appName: 'Demo', accessGrant: null, sessionSecret: SECRET, devLogin: true, config: {}, log: () => {} });
    } finally {
      if (prev === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = prev;
    }
  }, /AUTH_DEV_LOGIN is on in production; refusing to start/);

  const ctx = await setup({ auth: { devLogin: true } });
  const off = await setup();
  assert.equal((await off.auth.devLogin(req('/auth/dev'), 'family@example.com')).status, 404);
  const cf = await ctx.auth.devLogin(req('/auth/dev', { headers: { 'cf-ray': 'abc' } }), 'family@example.com');
  assert.equal(cf.status, 403);
  assert.deepEqual(cf.cookies, []);
  assert.equal((await ctx.auth.devLogin(req('/auth/dev', { headers: { 'x-forwarded-for': '1.2.3.4' } }), 'family@example.com')).status, 403);
  assert.equal((await ctx.auth.devLogin(req('/auth/dev'), 'nobody@example.com')).status, 404);
  const ok = await ctx.auth.devLogin(req('/auth/dev'), 'Family@Example.com');
  assert.equal(ok.status, 204);
  const cookies = jar(ok.cookies);
  const id = ctx.auth.identify(req('/x', { cookie: header(cookies) }));
  assert.equal(id.via, 'dev');
  assert.equal(id.sub, 'dev:family@example.com');
  assert.equal(id.name, 'Fam Ily');
  assert.ok(ctx.events.some((e) => e.type === 'auth.sign_in' && e.via === 'dev' && e.sub === 'dev:family@example.com'));
  assert.equal((await ctx.auth.devLogin(req('/auth/dev'), OWNER)).status, 204);
  assert.equal(off.auth.identify(req('/x', { cookie: header(cookies) })), null, 'dev tokens are refused when dev login is off');
});

test('passwordAllowed and break-glass; legacy session maps to the owner', async () => {
  const legacy = createSessionAuth({ cookieName: 'demo_session', secret: SECRET });
  const g = await setup({ auth: { mode: 'google', legacy } });
  assert.equal(g.auth.passwordAllowed(req('/x')), true);
  assert.equal(g.auth.passwordAllowed(req('/x', { headers: { 'x-forwarded-for': '1.1.1.1' } })), false);
  assert.equal(g.auth.passwordAllowed(req('/x', { remote: '203.0.113.9' })), false);
  assert.equal(isDirectLocal(req('/x', { headers: { via: '1.1 proxy' } })), false);
  const cookie = `demo_session=${legacy.issue()}`;
  assert.equal(g.auth.identify(req('/x', { cookie, headers: { 'x-forwarded-for': '1.1.1.1' } })), null);
  assert.equal(g.auth.me(req('/api/me', { headers: { 'x-forwarded-for': '1.1.1.1' } })).signIn.password, false);
  assert.equal(g.auth.me(req('/api/me')).signIn.password, true);
  const both = await setup({ auth: { legacy } });
  const id = both.auth.identify(req('/x', { cookie }));
  assert.equal(id.via, 'password');
  assert.equal(id.email, OWNER);
  assert.equal(id.sub, null);
  assert.equal(id.sid, 'password');
  assert.equal(id.iat, 0);
  assert.equal(id.exp, 0);
  assert.equal(id.uid, uidOf(UID_KEY, `owner:${OWNER}`));
  assert.deepEqual(id.grants, ['*']);
  const me = both.auth.me(req('/api/me', { cookie }));
  assert.equal(me.authed, true);
  assert.equal(me.user.via, 'password');
});

test('logout clears cookies, keeps the hint, fires sign_out with sub and sid', async () => {
  const legacy = createSessionAuth({ cookieName: 'demo_session', secret: SECRET });
  const ctx = await setup({ auth: { legacy } });
  const { cookies } = await signIn(ctx, { email: 'family@example.com' });
  const id = ctx.auth.identify(req('/x', { cookie: header(cookies) }));
  const out = ctx.auth.logout(req('/api/logout', { cookie: header(cookies) }));
  assert.equal(out.status, 204);
  assert.ok(out.cookies.some((c) => c.startsWith('demo_id=;')));
  assert.ok(out.cookies.some((c) => c.startsWith('demo_session=;')));
  assert.ok(!out.cookies.some((c) => c.startsWith('demo_hint=')));
  const ev = ctx.events.find((e) => e.type === 'auth.sign_out');
  assert.deepEqual(ev, { type: 'auth.sign_out', app: 'demo', uid: id.uid, sub: 'google-sub-1', sid: id.sid });
});

test('onSignIn: awaited before the cookie, refusal in the callback', async () => {
  const log = [];
  const ctx = await setup({
    auth: {
      onSignIn: async (identity, c) => {
        log.push('start');
        await new Promise((r) => setTimeout(r, 20));
        log.push('end');
        assert.equal(c.sub, identity.sub);
        assert.equal(c.sid, identity.sid);
      },
    },
  });
  const ok = await signIn(ctx, { email: 'family@example.com' });
  log.push('cookie');
  assert.deepEqual(log, ['start', 'end', 'cookie']);
  assert.equal(ok.r.headers.Location, '/');
  assert.ok(ok.cookies.has('demo_id'));
  const sid = ctx.auth.identify(req('/x', { cookie: header(ok.cookies) })).sid;
  assert.equal(ctx.events.find((e) => e.type === 'auth.sign_in').sid, sid);

  const bad = await setup({ auth: { onSignIn: () => { throw new Error('secret reason'); } } });
  const s = await signIn(bad, { email: 'family@example.com' });
  assert.equal(s.r.status, 302);
  assert.equal(s.r.headers.Location, '/?auth_error=refused');
  assert.ok(!s.r.cookies.some((c) => /^demo_(id|hint)=/.test(c)));
  assert.ok(s.r.cookies.some((c) => c.startsWith('demo_oauth=;')));
  assert.ok(bad.events.some((e) => e.type === 'auth.sign_in_failed' && e.code === 'refused'));
  assert.ok(bad.logs.includes('[auth] sign-in refused by the app'));
  assert.ok(!bad.logs.join('\n').includes('secret reason'));
});

test('onSignIn in devLogin: awaited before the response, refusal gives 403 and no cookie', async () => {
  const order = [];
  const ok = await setup({ auth: { devLogin: true, onSignIn: async () => { await new Promise((r) => setTimeout(r, 10)); order.push('hook'); } } });
  const r = await ok.auth.devLogin(req('/auth/dev'), 'family@example.com');
  order.push('response');
  assert.deepEqual(order, ['hook', 'response']);
  assert.equal(r.cookies.length, 1);
  const no = await setup({ auth: { devLogin: true, onSignIn: () => Promise.reject(new Error('no')) } });
  const d = await no.auth.devLogin(req('/auth/dev'), 'family@example.com');
  assert.equal(d.status, 403);
  assert.deepEqual(d.body, { error: 'Sign-in was refused.' });
  assert.deepEqual(d.cookies, []);
});

test('requestAccess: needs a no-access identity, rate limit, gate result, and 404 when off', async () => {
  const posts = [];
  const withGate = async (status, extra = {}) => {
    const ctx = await setup({});
    const fake = ctx.fake.fetch;
    ctx.auth = createGoogleAuth({
      app: 'demo', appName: 'Demo', accessGrant: 'jobs:view', sessionSecret: SECRET, mode: 'both', log: () => {},
      config: { clientId: FAKE_CLIENT_ID, clientSecret: 's', ownerEmail: OWNER, rolesFile: rolesPath(), uidKey: UID_KEY },
      fetch: async (u, i) => {
        if (!String(u).includes('8812')) return fake(u, i);
        posts.push({ url: String(u), body: JSON.parse(i.body) });
        return new Response('{}', { status });
      },
      jwks: ctx.fake.jwks,
      ...extra,
    });
    return ctx;
  };
  const ctx = await withGate(200);
  assert.equal((await ctx.auth.requestAccess(req('/auth/request-access'))).status, 400);
  const s = await signIn(ctx, { email: 'stranger@example.com' });
  const c = header(s.cookies);
  assert.equal((await ctx.auth.requestAccess(req('/auth/request-access', { cookie: c }))).status, 204);
  assert.equal(posts[0].url, 'http://127.0.0.1:8812/api/access-requests');
  assert.deepEqual(Object.keys(posts[0].body).sort(), ['app', 'appName', 'email', 'grant', 'name', 'uid']);
  const second = await ctx.auth.requestAccess(req('/auth/request-access', { cookie: c }));
  assert.equal(second.status, 429);
  assert.deepEqual(second.body, { error: 'You already asked. Nish will see it in the inbox.' });
  const fam = await signIn(ctx, { email: 'family@example.com' });
  assert.equal((await ctx.auth.requestAccess(req('/auth/request-access', { cookie: header(fam.cookies) }))).status, 400);

  const down = await withGate(500);
  const d = await signIn(down, { email: 'stranger@example.com' });
  const r = await down.auth.requestAccess(req('/auth/request-access', { cookie: header(d.cookies) }));
  assert.equal(r.status, 502);
  assert.deepEqual(r.body, { error: 'Could not send the request. Try again later.' });

  const off = await setup({ auth: { requestAccess: false } });
  assert.equal((await off.auth.requestAccess(req('/auth/request-access'))).status, 404);
  assert.equal(off.auth.requestAccessEnabled, false);
});

test('onEvent that throws does not break sign-in', async () => {
  const ctx = await setup({ auth: { onEvent: () => { throw new Error('boom'); } } });
  const s = await signIn(ctx, { email: 'family@example.com' });
  assert.ok(s.cookies.has('demo_id'));
  assert.ok(ctx.logs.includes('[auth] onEvent handler threw'));
});

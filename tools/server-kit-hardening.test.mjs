// Hardening tests for @nish/ui/server and @nish/ui/server/hono (dist/). Run after `npm run build`:
// node --test tools/server-kit-hardening.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Hono } from 'hono';
import { createGoogleAuth, createLimiter, createSessionAuth, createSessionToken, hashActionToken, isDirectLocal, newActionToken } from '../dist/server/index.js';
import { mountGoogleAuth, mountInboxAction, mountSessionRoutes, requireSession } from '../dist/server/hono.js';

const SECRET = 'test-secret-0123456789-abcdefghijklmn';
const NOW = 1_800_000_000_000;
const env = (remoteAddress = '203.0.113.5') => ({ incoming: { socket: { remoteAddress } } });
const json = (body, headers = {}) => ({ method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });

/** A chunked POST (no Content-Length) that would send `total` bytes, counting how many were pulled. */
function chunkedPost(url, total, headers = {}) {
  const chunk = new Uint8Array(64 * 1024).fill(0x61);
  const counter = { pulled: 0 };
  const body = new ReadableStream({
    pull(controller) {
      if (counter.pulled >= total) return controller.close();
      counter.pulled += chunk.byteLength;
      controller.enqueue(chunk);
    },
  });
  const req = new Request(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body, duplex: 'half' });
  assert.equal(req.headers.get('content-length'), null);
  return { req, counter };
}

test('login: a chunked body over 16 KB is refused without reading it all', async () => {
  const auth = createSessionAuth({ cookieName: 't_session', secret: SECRET });
  const app = new Hono();
  mountSessionRoutes(app, { auth, password: 'Hunter2', limiter: createLimiter(), secure: false });
  const { req, counter } = chunkedPost('http://localhost/api/login', 200 * 1024 * 1024);
  const res = await app.request(req, undefined, env());
  assert.equal(res.status, 413);
  assert.ok(counter.pulled < 1024 * 1024, `pulled ${counter.pulled} bytes`);
});

test('inbox action: a chunked body over the cap is refused without reading it all', async () => {
  const PORT = 8805;
  const stored = hashActionToken(newActionToken());
  const app = new Hono();
  mountInboxAction(app, {
    port: PORT,
    source: 'trackers',
    verify: (call) => hashActionToken(String(call.data.actionToken)) === stored,
    run: () => ({ status: 200, body: {} }),
    log: () => {},
  });
  const { req, counter } = chunkedPost('http://127.0.0.1:8805/api/inbox/action', 200 * 1024 * 1024, { host: `127.0.0.1:${PORT}`, 'x-inbox-action': '1' });
  const res = await app.request(req, undefined, env('127.0.0.1'));
  assert.equal(res.status, 413);
  assert.ok(counter.pulled < 1024 * 1024, `pulled ${counter.pulled} bytes`);
});

test('session: a token minted before a password change is refused after it', async () => {
  let password = 'Hunter2';
  const auth = createSessionAuth({ cookieName: 'p_session', secret: SECRET, password: () => password });
  const before = auth.issue(NOW);
  assert.equal(auth.verify(before, NOW), true);
  password = 'Hunter3';
  assert.equal(auth.verify(before, NOW), false);
  assert.equal(auth.verify(auth.issue(NOW), NOW), true);
});

test('session: loginHandler binds the app password, so changing it signs every session out', async () => {
  let password = 'Hunter2';
  const auth = createSessionAuth({ cookieName: 'p_session', secret: SECRET });
  const app = new Hono();
  mountSessionRoutes(app, { auth, password: () => password, limiter: createLimiter(), secure: false });
  app.get('/api/private', requireSession(auth), (c) => c.json({ ok: true }));
  const ok = await app.request('/api/login', json({ password: 'Hunter2' }), env());
  assert.equal(ok.status, 200);
  const cookie = ok.headers.get('set-cookie').split(';')[0];
  assert.equal((await app.request('/api/private', { headers: { cookie } }, env())).status, 200);
  password = 'Hunter3';
  assert.equal((await app.request('/api/private', { headers: { cookie } }, env())).status, 401);
});

test('session: tokens from before the upgrade (v1, raw secret) are refused', () => {
  const auth = createSessionAuth({ cookieName: 'p_session', secret: SECRET, password: 'Hunter2' });
  assert.equal(auth.verify(createSessionToken(SECRET, NOW), NOW), false);
  assert.match(auth.issue(NOW), /^v3\.\d+\.[0-9a-f]{24}\.[A-Za-z0-9_-]+$/);
});

test('session: previousSecrets keeps sessions through a secret rotation', () => {
  const OLD = 'old-secret-0123456789-abcdefghijklmnop';
  const old = createSessionAuth({ cookieName: 'p_session', secret: OLD, password: 'pw' });
  const token = old.issue(NOW);
  const rotated = createSessionAuth({ cookieName: 'p_session', secret: SECRET, password: 'pw', previousSecrets: [OLD] });
  assert.equal(rotated.verify(token, NOW), true);
  assert.equal(createSessionAuth({ cookieName: 'p_session', secret: SECRET, password: 'pw' }).verify(token, NOW), false);
  assert.match(rotated.issue(NOW), /^v3\./);
  assert.equal(old.verify(rotated.issue(NOW), NOW), false, 'new tokens use the current secret');
});

test('dev sign-in: a loopback peer with a foreign Host header is refused', async () => {
  const r = (host, url = 'http://127.0.0.1:9999/auth/dev') => ({
    url: new URL(url),
    header: (n) => (n === 'host' ? host : undefined),
    remoteAddress: '127.0.0.1',
    secure: false,
  });
  assert.equal(isDirectLocal(r('127.0.0.1:9999')), true);
  assert.equal(isDirectLocal(r('localhost:9999', 'http://localhost:9999/auth/dev')), true);
  assert.equal(isDirectLocal(r('[::1]:9999', 'http://[::1]:9999/auth/dev')), true);
  assert.equal(isDirectLocal(r('evil.example')), false);
  assert.equal(isDirectLocal(r('evil.example:9999')), false);
  assert.equal(isDirectLocal(r('127.0.0.1.evil.example:9999')), false);
  assert.equal(isDirectLocal(r(undefined, 'http://evil.example:9999/auth/dev')), false);

  const auth = createGoogleAuth({
    app: 'demo', appName: 'Demo', accessGrant: null, sessionSecret: SECRET, devLogin: true,
    config: { clientId: 'id.apps.googleusercontent.com', clientSecret: 'shh', ownerEmail: 'owner@example.com', uidKey: 'ab'.repeat(32) },
    log: () => {},
  });
  const app = new Hono();
  mountGoogleAuth(app, auth, { secure: false });
  const res = await app.request('http://evil.example/auth/dev', json({ email: 'owner@example.com' }, { host: 'evil.example' }), env('127.0.0.1'));
  assert.equal(res.status, 403);
});

test('session cookie: __Host- prefix when secure, and a shadowing plain cookie is ignored', () => {
  const auth = createSessionAuth({ cookieName: 'h_session', secret: SECRET, password: 'pw' });
  const set = auth.setCookie(true, NOW);
  assert.match(set, /^__Host-h_session=v3\.[^;]+; Max-Age=2592000; Path=\/; HttpOnly; SameSite=Lax; Secure$/);
  assert.doesNotMatch(set, /Domain/i);
  assert.equal(auth.cookieNameFor(true), '__Host-h_session');
  assert.equal(auth.cookieNameFor(false), 'h_session');
  const plain = auth.setCookie(false, NOW);
  assert.match(plain, /^h_session=v3\./);
  assert.doesNotMatch(plain, /Secure/);
  assert.match(auth.clearCookie(true), /^__Host-h_session=; Max-Age=0; Path=\/; .*; Secure$/);
  assert.match(auth.clearCookie(false), /^h_session=; Max-Age=0/);

  const good = set.split(';')[0].split('=')[1];
  const shadow = auth.issue(NOW);
  assert.equal(auth.isAuthed(`__Host-h_session=${good}`, NOW, true), true);
  assert.equal(auth.isAuthed(`h_session=${shadow}`, NOW, true), false, 'secure reads only the __Host- cookie');
  assert.equal(auth.isAuthed(`h_session=${shadow}; __Host-h_session=bad`, NOW), false, 'a present __Host- cookie wins over a plain one');
  assert.equal(auth.isAuthed(`h_session=${shadow}`, NOW, false), true);
});

test('session cookie: secure login routes set and read the __Host- cookie', async () => {
  const auth = createSessionAuth({ cookieName: 's_session', secret: SECRET });
  const app = new Hono();
  mountSessionRoutes(app, { auth, password: 'Hunter2', limiter: createLimiter(), secure: true });
  app.get('/api/private', requireSession(auth), (c) => c.json({ ok: true }));
  const ok = await app.request('https://app.example.com/api/login', json({ password: 'Hunter2' }), env());
  const set = ok.headers.get('set-cookie');
  assert.match(set, /^__Host-s_session=v3\./);
  const cookie = set.split(';')[0];
  assert.equal((await app.request('https://app.example.com/api/private', { headers: { cookie } }, env())).status, 200);
  const plain = `s_session=${cookie.split('=')[1]}`;
  assert.equal((await app.request('https://app.example.com/api/private', { headers: { cookie: plain } }, env())).status, 401);
  const out = await app.request('https://app.example.com/api/logout', { method: 'POST', headers: { cookie } }, env());
  assert.match(out.headers.get('set-cookie'), /^__Host-s_session=; Max-Age=0/);
});

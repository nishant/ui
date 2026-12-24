// @nish/ui/server/hono: Hono adapters over the framework-free @nish/ui/server code.
// Imports only types from 'hono', so there is no runtime dependency on it.
import type { Context, Env, ErrorHandler, Handler, Hono, MiddlewareHandler } from 'hono';
import { clientIp, type TrustProxy } from './client-ip';
import { isCrossSiteWrite, type CrossSiteOptions } from './cross-site';
import type { AuthRequest, AuthResponse, GoogleAuth, Identity } from './google-auth';
import { INBOX_ACTION_PATH, isInboxCall, parseInboxActionCall } from './inbox/action';
import type { InboxActionCall, InboxData } from './inbox/types';
import type { Limiter } from './limiter';
import { errorResponse } from './process';
import type { ManagedServiceTokens } from './service-tokens';
import type { SessionAuth } from './session';
import { passwordMatches } from './session';
import { createSpaHandler, type SpaOptions } from './spa';

/** Node socket peer from @hono/node-server's c.env.incoming, else undefined. */
export function remoteAddressOf(c: Context): string | undefined {
  const env = c.env as { incoming?: { socket?: { remoteAddress?: string } } } | undefined;
  const address = env?.incoming?.socket?.remoteAddress;
  return typeof address === 'string' ? address : undefined;
}

/** The client address for c (see clientIp), or null when there is none. `trust` defaults to 'none':
 *  forwarding headers are ignored and the socket address is used. */
export function clientIpOf(c: Context, trust: TrustProxy = 'none'): string | null {
  return clientIp((name) => c.req.header(name), remoteAddressOf(c), { trust });
}

/** The limiter bucket for an address. An IPv6 client usually owns a whole /64, so every address in it
 *  shares one bucket (written as its first four groups); ::ffff:a.b.c.d counts as the IPv4 a.b.c.d.
 *  Anything else (IPv4, a header value that is not an address) is used as is. */
function limiterBucket(address: string): string {
  let a = address.trim().toLowerCase();
  const zone = a.indexOf('%');
  if (zone >= 0) a = a.slice(0, zone);
  const mapped = /^::ffff:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/.exec(a);
  if (mapped) return mapped[1];
  if (!a.includes(':') || !/^[0-9a-f:.]+$/.test(a) || a.includes(':::')) return address;
  const halves = a.split('::');
  if (halves.length > 2) return address;
  const head = halves[0] === '' ? [] : halves[0].split(':');
  const tail = halves.length === 2 && halves[1] !== '' ? halves[1].split(':') : [];
  // An embedded IPv4 tail takes two groups; it only matters for the count.
  const groups = (list: string[]) => list.reduce((n, g) => n + (g.includes('.') ? 2 : 1), 0);
  const missing = 8 - groups(head) - groups(tail);
  if (halves.length === 2 ? missing < 1 : missing !== 0) return address;
  const full = [...head, ...Array<string>(halves.length === 2 ? missing : 0).fill('0'), ...tail];
  if (full.slice(0, 4).some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return address;
  return full.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':') + '::/64';
}

/** The limiter key of every request that has no address at all (no socket, nothing trusted). */
export const NO_ADDRESS_KEY = 'no-address';

/** The `secure` option each SessionAuth's login was mounted with, so the session helpers read the same cookie. */
const sessionSecure = new WeakMap<SessionAuth, boolean | ((c: Context) => boolean)>();
/** Same registered symbol as in ./session (each entry point is bundled with its own copy of it). */
const BIND_PASSWORD = Symbol.for('nish-ui.session.bindPassword');

const sessionSecureOf = (c: Context, auth: SessionAuth, secure: boolean | undefined): boolean | undefined => {
  if (secure !== undefined) return secure;
  const mounted = sessionSecure.get(auth);
  return typeof mounted === 'function' ? mounted(c) : mounted;
};

/** secure picks the cookie (`__Host-<name>` when true); left out, the login's `secure` option is used, and
 *  without a mounted login the `__Host-` cookie when present, else the plain one. */
export function isAuthed(c: Context, auth: SessionAuth, secure?: boolean): boolean {
  return auth.isAuthed(c.req.header('cookie'), undefined, sessionSecureOf(c, auth, secure));
}

export function startSession(c: Context, auth: SessionAuth, secure: boolean): void {
  c.header('Set-Cookie', auth.setCookie(secure), { append: true });
}

/** Clears the session cookie; left out, secure follows the login's option, and without one both names are cleared. */
export function endSession(c: Context, auth: SessionAuth, secure?: boolean): void {
  const s = sessionSecureOf(c, auth, secure);
  if (s === undefined) {
    c.header('Set-Cookie', auth.clearCookie(false), { append: true });
    c.header('Set-Cookie', auth.clearCookie(true), { append: true });
  } else {
    c.header('Set-Cookie', auth.clearCookie(s), { append: true });
  }
}

/** 401 `{ error: message }` (default 'Log in to see this.') unless authed. `secure` as in isAuthed. */
export function requireSession(auth: SessionAuth, opts?: { message?: string; secure?: boolean | ((c: Context) => boolean) }): MiddlewareHandler {
  const message = opts?.message ?? 'Log in to see this.';
  return async (c, next) => {
    const secure = typeof opts?.secure === 'function' ? opts.secure(c) : opts?.secure;
    if (!isAuthed(c, auth, secure)) return c.json({ error: message }, 401);
    await next();
  };
}

/** The most a login body may be, in bytes: a password is at most 1024 characters. */
const LOGIN_BODY_MAX = 16 * 1024;

export interface LoginOptions {
  auth: SessionAuth;
  password: string | (() => string);
  limiter: Limiter;
  secure: boolean | ((c: Context) => boolean);
  /** Trims and lowercases both sides before comparing. Default false: an exact match. */
  caseInsensitive?: boolean;
  /** Which forwarding headers name the client for rate limiting. Default 'none': only the socket. */
  trustProxy?: TrustProxy;
  failDelayMs?: number; // 0
  /** Failed logins allowed across every client inside windowMs before each further failure waits delayMs more (on top of failDelayMs). Adds delay, never locks anyone out. Off by default; for example { max: 200 } is 200 failures a minute. */
  failBudget?: { max: number; windowMs?: number; delayMs?: number };
  messages?: { tooMany?: string; wrong?: string }; // 'Too many tries. Wait a minute and try again.' / 'That password is not right.'
  /** Body of the 429 and 401 answers. Default (kind, message) => ({ error: message }). */
  errorBody?: (kind: 'tooMany' | 'wrong', message: string) => Record<string, unknown>;
  /** Default c.json({ authed: true }). */
  onSuccess?: (c: Context) => Response | Promise<Response>;
}

/** POST handler: limiter key clientIpOf(c, trustProxy) (an IPv6 address keys on its /64), or NO_ADDRESS_KEY (one shared bucket) when the
 *  request has no address; limiter.hit(key) first, before any await, false -> 429; body via
 *  a capped read of at most 16 KB (a larger Content-Length = 413 unread; a chunked body stops being read and is 413
 *  as soon as it passes 16 KB) then JSON.parse (failure = {}); password must be a string of at most 1024 chars and match (exact
 *  unless caseInsensitive), else wait failDelayMs (plus failBudget.delayMs once more than failBudget.max
 *  failures landed across all clients inside its window; delay only, never a lockout), 401; success -> limiter.reset, startSession,
 *  onSuccess. Binds `password` to the auth when it was made without one (so a new password signs every session
 *  out) and records `secure` for isAuthed, requireSession and endSession. */
export function loginHandler(o: LoginOptions): Handler {
  const tooMany = o.messages?.tooMany ?? 'Too many tries. Wait a minute and try again.';
  const wrong = o.messages?.wrong ?? 'That password is not right.';
  const errorBody = o.errorBody ?? ((_kind, message) => ({ error: message }));
  let budget = { count: 0, reset: 0 };
  const bind = (o.auth as { [BIND_PASSWORD]?: (p: string | (() => string)) => void })[BIND_PASSWORD];
  if (typeof bind === 'function') bind(o.password);
  if (!sessionSecure.has(o.auth)) sessionSecure.set(o.auth, o.secure);
  return async (c) => {
    const ip = clientIpOf(c, o.trustProxy);
    const key = ip === null ? NO_ADDRESS_KEY : limiterBucket(ip);
    if (!o.limiter.hit(key)) return c.json(errorBody('tooMany', tooMany), 429);
    let body: unknown = {};
    const declared = Number(c.req.header('content-length') ?? 0);
    if (declared > LOGIN_BODY_MAX) return c.json({ error: 'Request too large.' }, 413);
    try {
      const text = await readCapped(c.req.raw, LOGIN_BODY_MAX);
      if (text === null) return c.json({ error: 'Request too large.' }, 413);
      body = JSON.parse(text);
    } catch {
      body = {};
    }
    const provided = body && typeof body === 'object' ? (body as { password?: unknown }).password : undefined;
    const expected = typeof o.password === 'function' ? o.password() : o.password;
    const ok =
      typeof provided === 'string' &&
      provided.length <= 1024 &&
      passwordMatches(expected, provided, { caseInsensitive: o.caseInsensitive ?? false });
    if (!ok) {
      let delay = o.failDelayMs ?? 0;
      const b = o.failBudget;
      if (b && b.max >= 0) {
        const now = Date.now();
        if (now >= budget.reset) budget = { count: 0, reset: now + (b.windowMs ?? 60_000) };
        budget.count += 1;
        if (budget.count > b.max) delay += b.delayMs ?? 1_000;
      }
      if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
      return c.json(errorBody('wrong', wrong), 401);
    }
    o.limiter.reset(key);
    startSession(c, o.auth, typeof o.secure === 'function' ? o.secure(c) : o.secure);
    return o.onSuccess ? o.onSuccess(c) : c.json({ authed: true });
  };
}

/** GET <base>/me -> { authed }, POST <base>/login -> loginHandler, POST <base>/logout -> endSession + { authed: false }. base default '/api'. */
export function mountSessionRoutes<E extends Env>(app: Hono<E>, o: LoginOptions & { base?: string }): void {
  const base = o.base ?? '/api';
  app.get(`${base}/me`, (c) => c.json({ authed: isAuthed(c, o.auth) }));
  app.post(`${base}/login`, loginHandler(o));
  app.post(`${base}/logout`, (c) => {
    endSession(c, o.auth, typeof o.secure === 'function' ? o.secure(c) : o.secure);
    return c.json({ authed: false });
  });
}

/** app.use('*', crossSiteGuard()): isCrossSiteWrite -> 403 { error: message } (default
 *  'Cross-site request refused.'), before any route or login runs; everything else goes on. */
export function crossSiteGuard(opts?: CrossSiteOptions & { message?: string }): MiddlewareHandler {
  const message = opts?.message ?? 'Cross-site request refused.';
  return async (c, next) => {
    if (isCrossSiteWrite(c.req.method, (name) => c.req.header(name), opts)) return c.json({ error: message }, 403);
    await next();
  };
}

/** app.get('*', serveSpa(...)): createSpaHandler(o) on c.req.raw. */
export function serveSpa(o: SpaOptions): Handler {
  const handle = createSpaHandler(o);
  return (c) => handle(c.req.raw);
}

/** app.onError(...): an error with a getResponse() function (HTTPException) returns that response;
 *  anything else -> errorResponse(...) as JSON 500. */
export function onErrorHandler(log?: (line: string) => void): ErrorHandler {
  return (err, c) => {
    const withResponse = err as { getResponse?: unknown };
    if (typeof withResponse.getResponse === 'function') return (withResponse.getResponse as () => Response).call(err);
    const out = errorResponse(err, { method: c.req.method, path: c.req.path }, log);
    return c.json(out.body, out.status);
  };
}

/** The most an inbox action body may be, in bytes. */
const INBOX_BODY_MAX = 64 * 1024;

export interface InboxActionRouteOptions {
  port: number;
  source: string;
  path?: string; // INBOX_ACTION_PATH
  verify(call: InboxActionCall & { data: InboxData }): boolean | Promise<boolean>;
  run(call: InboxActionCall & { data: InboxData }): { status: number; body: unknown } | Promise<{ status: number; body: unknown }>;
  log(line: string): void;
  refused?: Record<string, unknown>; // { error: 'Log in to see this.' }
}

/** POST <path>: not isInboxCall -> 401 refused (body unread); a body over 64 KB -> 413 (read no further);
 *  parseInboxActionCall null -> 400
 *  { error: `Not an inbox action from ${source}.` }; verify false -> log
 *  `inbox action <actionId>: refused (no current action token)` (no dedupeKey) and 401 refused;
 *  else run, log `inbox action <actionId> on <dedupeKey>: <status>`, answer c.json(body, status).
 *  Mount before any login middleware covering the path. */
export function mountInboxAction<E extends Env>(app: Hono<E>, o: InboxActionRouteOptions): void {
  const refused = o.refused ?? { error: 'Log in to see this.' };
  app.post(o.path ?? INBOX_ACTION_PATH, async (c) => {
    if (!isInboxCall({ headers: c.req.raw.headers, remoteAddress: remoteAddressOf(c), port: o.port })) {
      return c.json(refused, 401);
    }
    let body: unknown = null;
    const declared = Number(c.req.header('content-length') ?? 0);
    if (declared > INBOX_BODY_MAX) return c.json({ error: 'Request too large.' }, 413);
    try {
      const text = await readCapped(c.req.raw, INBOX_BODY_MAX);
      if (text === null) return c.json({ error: 'Request too large.' }, 413);
      body = JSON.parse(text);
    } catch {
      body = null;
    }
    const call = parseInboxActionCall(body, o.source);
    if (!call) return c.json({ error: `Not an inbox action from ${o.source}.` }, 400);
    if (!(await o.verify(call))) {
      o.log(`inbox action ${call.actionId}: refused (no current action token)`);
      return c.json(refused, 401);
    }
    const result = await o.run(call);
    o.log(`inbox action ${call.actionId} on ${call.dedupeKey}: ${result.status}`);
    return c.json(result.body as never, result.status as never);
  });
}

export interface ServiceTokenRouteOptions {
  tokens: ManagedServiceTokens;
  base?: string; // '/api/service-tokens'
  log?: (line: string) => void; // console.log
}

/** GET <base> -> 200 { tokens: views() } with Cache-Control: no-store.
 *  POST <base>/:id/revoke -> 200 { tokens: views() } after revoke, logs
 *  `service token <id> revoked`; 404 { error: 'No service token with that id.' } when unknown.
 *  Mount behind the app's login (requireSession) and its cross-site write guard. */
export function mountServiceTokenRoutes<E extends Env>(app: Hono<E>, o: ServiceTokenRouteOptions): void {
  let base = o.base ?? '/api/service-tokens';
  while (base.endsWith('/')) base = base.slice(0, -1);
  const log = o.log ?? ((line: string) => console.log(line));
  app.get(base, (c) => {
    c.header('Cache-Control', 'no-store');
    return c.json({ tokens: o.tokens.views() });
  });
  app.post(`${base}/:id/revoke`, (c) => {
    const id = c.req.param('id');
    c.header('Cache-Control', 'no-store');
    if (!o.tokens.revoke(id)) return c.json({ error: 'No service token with that id.' }, 404);
    log(`service token ${id} revoked`);
    return c.json({ tokens: o.tokens.views() });
  });
}

/** The context variables the Google sign-in guards set: `c.var.identity` (null when signed out). Pass it as
 *  the `Variables` of the app's Env to type `c.get('identity')`. */
export type AuthVariables = { identity: Identity | null };

type SecureOption = boolean | ((c: Context) => boolean);

const secureOf = (c: Context, secure: SecureOption | undefined): boolean => (typeof secure === 'function' ? secure(c) : (secure ?? false));

/** The `secure` option each auth was mounted with, so the guards pick the same cookie names by default. */
const mountedSecure = new WeakMap<GoogleAuth, SecureOption>();

/** The framework-free request for c. `secure` is the app's decision (true on the live HTTPS site): it picks the
 *  `__Host-` cookie names, and the URL's scheme becomes https when it is true. */
export function authRequestOf(c: Context, secure: boolean): AuthRequest {
  const url = new URL(c.req.url);
  if (secure && url.protocol === 'http:') url.protocol = 'https:';
  return { url, header: (name) => c.req.header(name), remoteAddress: remoteAddressOf(c), secure };
}

/** Copies an AuthResponse onto c: status, headers, each cookie appended in order to Set-Cookie, and the JSON
 *  body when there is one (otherwise an empty body). */
export function sendAuth(c: Context, r: AuthResponse): Response {
  for (const [name, value] of Object.entries(r.headers)) c.header(name, value);
  for (const cookie of r.cookies) c.header('Set-Cookie', cookie, { append: true });
  if (r.body !== undefined) return c.json(r.body as never, r.status as never);
  return c.body(null, r.status as never);
}

/** The most POST /auth/dev may read, in bytes (declared) or characters (read). */
const DEV_BODY_MAX = 1024;

/** GET startPath, GET callbackPath, GET `${base}/me`, POST `${base}/logout`, POST `${base}/login` (only when
 *  `password` is given; 403 { error: 'Use Sign in with Google.' } when !passwordAllowed), POST /auth/dev
 *  (body { email }, at most 1 KB; 404 unless dev sign-in is on) and POST /auth/request-access (not registered
 *  when the auth was made with requestAccess: false). Mount after crossSiteGuard. base default '/api'. */
export function mountGoogleAuth<E extends Env>(
  app: Hono<E>,
  auth: GoogleAuth,
  o: {
    secure: SecureOption;
    base?: string;
    password?: Omit<LoginOptions, 'auth'> & { auth: SessionAuth };
  },
): void {
  const base = o.base ?? '/api';
  mountedSecure.set(auth, o.secure);
  const reqOf = (c: Context): AuthRequest => authRequestOf(c, secureOf(c, o.secure));
  app.get(auth.startPath, (c) => sendAuth(c, auth.start(reqOf(c))));
  app.get(auth.callbackPath, async (c) => sendAuth(c, await auth.callback(reqOf(c))));
  app.get(`${base}/me`, (c) => {
    c.header('Cache-Control', 'no-store');
    return c.json(auth.me(reqOf(c)));
  });
  app.post(`${base}/logout`, (c) => sendAuth(c, auth.logout(reqOf(c))));
  if (o.password) {
    const login = loginHandler(o.password);
    app.post(`${base}/login`, (c, next) => {
      if (!auth.passwordAllowed(reqOf(c))) return c.json({ error: 'Use Sign in with Google.' }, 403);
      return login(c, next);
    });
  }
  app.post('/auth/dev', async (c) => {
    if (!auth.devLoginEnabled) return c.json({ error: 'Not found.' }, 404);
    const declared = Number(c.req.header('content-length') ?? 0);
    if (declared > DEV_BODY_MAX) return c.json({ error: 'Request too large.' }, 413);
    let email = '';
    try {
      const text = await readCapped(c.req.raw, DEV_BODY_MAX);
      if (text === null) return c.json({ error: 'Request too large.' }, 413);
      const body: unknown = JSON.parse(text);
      const given = body && typeof body === 'object' ? (body as { email?: unknown }).email : undefined;
      if (typeof given === 'string') email = given;
    } catch {
      email = '';
    }
    return sendAuth(c, await auth.devLogin(reqOf(c), email));
  });
  if (auth.requestAccessEnabled) app.post('/auth/request-access', async (c) => sendAuth(c, await auth.requestAccess(reqOf(c))));
}

/** Reads a request body as text, stopping as soon as it passes max bytes (null). */
async function readCapped(req: Request, max: number): Promise<string | null> {
  if (!req.body) return '';
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    chunks.push(value);
  }
  const all = new Uint8Array(total);
  let at = 0;
  for (const chunk of chunks) {
    all.set(chunk, at);
    at += chunk.byteLength;
  }
  return new TextDecoder().decode(all);
}

function guard(auth: GoogleAuth, grant: string | null, o?: { secure?: SecureOption }): MiddlewareHandler<{ Variables: AuthVariables }> {
  return async (c, next) => {
    const identity = auth.identify(authRequestOf(c, secureOf(c, o?.secure ?? mountedSecure.get(auth))));
    c.set('identity', identity);
    if (!identity) return c.json({ error: 'Sign in first.', reason: 'signed_out' }, 401);
    if (grant !== null && !auth.can(identity, grant)) {
      auth.emit({ type: 'auth.denied', app: auth.app, uid: identity.uid, email: identity.email, grant });
      return c.json({ error: 'You do not have access to this.', reason: 'no_access', grant }, 403);
    }
    await next();
  };
}

/** Sets c.var.identity (Identity | null). 401 { error: 'Sign in first.', reason: 'signed_out' } when null;
 *  403 { error: 'You do not have access to this.', reason: 'no_access', grant } when the grant is missing
 *  (and fires auth.denied). `secure` defaults to the value given to mountGoogleAuth for this auth (false if
 *  it was never mounted). */
export function requireGrant(auth: GoogleAuth, grant: string, o?: { secure?: SecureOption }): MiddlewareHandler<{ Variables: AuthVariables }> {
  return guard(auth, grant, o);
}

/** Like requireGrant with no grant: any signed-in user passes. */
export function requireIdentity(auth: GoogleAuth, o?: { secure?: SecureOption }): MiddlewareHandler<{ Variables: AuthVariables }> {
  return guard(auth, null, o);
}

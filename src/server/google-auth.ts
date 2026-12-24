// Sign in with Google for an app: OpenID Connect Authorization Code flow with PKCE, a stateless identity cookie
// and grants from the shared roles file. Framework-free and Node only: it takes and returns plain objects, and
// adapters (hono.ts, or a few lines in a Fastify or Express app) map them onto a framework.
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';
import type { AuthErrorCode, AuthEvent, AuthMode, Identity, MeData } from '../auth-types';
import { authConfigFromEnv, checkAuthConfig, type AuthConfig } from './auth-env';
import { clientIp, isLoopback, type TrustProxy } from './client-ip';
import { createIdentityToken, IDENTITY_DAYS, uidOf, verifyIdentityToken, type IdentityClaims, type VerifiedIdentity } from './identity';
import { createLimiter, type Limiter } from './limiter';
import { createRolesStore, hasGrant, type ResolvedGrants, type RolesStore, type RolesUser } from './roles';
import { MIN_SECRET_BYTES, readCookie, type SessionAuth } from './session';

export type { AuthErrorCode, AuthEvent, AuthMode, Identity, IdentityView, MeData } from '../auth-types';
export type { AuthConfig } from './auth-env';
export { loadAuthConfig } from './auth-env';

export const GOOGLE_AUTHORIZE = 'https://accounts.google.com/o/oauth2/v2/auth';
export const GOOGLE_TOKEN = 'https://oauth2.googleapis.com/token';
export const GOOGLE_JWKS = 'https://www.googleapis.com/oauth2/v3/certs';
export const GOOGLE_ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];
/** Where the gate service takes access requests (phase 5). */
export const GATE_ACCESS_REQUESTS = 'http://127.0.0.1:8812/api/access-requests';

export interface AuthRequest {
  /** Full request URL (scheme from the app's `secure` decision). */
  url: URL;
  /** Lowercase header names. */
  header(name: string): string | undefined;
  remoteAddress: string | null | undefined;
  /** True on the live site (behind Caddy and Cloudflare HTTPS). */
  secure: boolean;
}

export interface AuthResponse {
  /** 200, 204, 302, 400, 401, 403, 404, 429, 502. */
  status: number;
  /** Location, Cache-Control, Referrer-Policy, Content-Type. */
  headers: Record<string, string>;
  /** Complete Set-Cookie values, in order. */
  cookies: string[];
  /** JSON body when the status has one. */
  body?: unknown;
}

export interface GoogleAuthOptions {
  /** Cookie and event prefix, e.g. 'status'. */
  app: string;
  /** Shown in copy, e.g. 'Status'. */
  appName: string;
  /** e.g. 'workflows:view'; null means any signed-in user has access. */
  accessGrant: string | null;
  sessionSecret: string | (() => string);
  /** Default: env AUTH_MODE, else 'both' when the config loads, else 'password'. */
  mode?: AuthMode;
  /** Overrides on top of the shared auth file and the environment. */
  config?: Partial<AuthConfig>;
  /** The app's existing password SessionAuth; its sessions map to the owner. */
  legacy?: SessionAuth;
  /** Default: env AUTH_DEV_LOGIN === '1'. Throws when NODE_ENV is 'production'. */
  devLogin?: boolean;
  callbackPath?: string;
  startPath?: string;
  /** Default `https://<host header>` when secure, else the request URL's origin. */
  publicOrigin?: string | ((req: AuthRequest) => string);
  /** Never awaited; exceptions are caught and logged. The kit never logs `sub` or `sid`, and a handler in a
   *  public app should not either. */
  onEvent?: (e: AuthEvent) => void;
  /** Awaited in the callback (and in devLogin) after every check passed and before any cookie is set. A throw or
   *  rejection refuses the sign-in. */
  onSignIn?: (identity: Identity, ctx: { sub: string; sid: string }) => void | Promise<void>;
  /** False: never `prompt=none`, never `login_hint`, no hint cookie, and `me().hint` is false. Default true. */
  allowSilent?: boolean;
  /** False: `requestAccess()` answers 404 (and adapters register no route). Default true. */
  requestAccess?: boolean;
  /** Default console.warn. */
  log?: (line: string) => void;
  /** Default createLimiter({ max: 30, windowMs: 60_000 }), keyed by client IP. */
  limiter?: Limiter;
  /** Default 'cloudflare'. */
  trustProxy?: TrustProxy;
  // Test seams.
  fetch?: typeof fetch;
  jwks?: JWTVerifyGetKey;
  now?: () => number;
  endpoints?: { authorize?: string; token?: string };
}

export interface GoogleAuth {
  readonly mode: AuthMode;
  readonly roles: RolesStore;
  /** For adapters. */
  readonly app: string;
  readonly appName: string;
  readonly accessGrant: string | null;
  readonly startPath: string;
  readonly callbackPath: string;
  /** False when the app turned access requests off. */
  readonly requestAccessEnabled: boolean;
  /** True when POST /auth/dev is on. */
  readonly devLoginEnabled: boolean;
  /** GET startPath. */
  start(req: AuthRequest): AuthResponse;
  /** GET callbackPath. */
  callback(req: AuthRequest): Promise<AuthResponse>;
  /** GET /api/me (each adapter picks its path). */
  me(req: AuthRequest): MeData;
  /** For guards: null when not signed in or disabled. */
  identify(req: AuthRequest): Identity | null;
  can(identity: Identity | null, grant: string): boolean;
  /** POST: clears the identity and legacy cookies (keeps the hint). */
  logout(req: AuthRequest): AuthResponse;
  /** The mode plus the break-glass rule. */
  passwordAllowed(req: AuthRequest): boolean;
  /** POST /auth/dev. */
  devLogin(req: AuthRequest, email: string): Promise<AuthResponse>;
  /** POST /auth/request-access. */
  requestAccess(req: AuthRequest): Promise<AuthResponse>;
  /** Fires an event through `onEvent` (adapters use it for `auth.denied`). Never throws. */
  emit(e: AuthEvent): void;
}

const NO_CACHE = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } as const;
const PROXY_HEADERS = ['cf-ray', 'cf-connecting-ip', 'x-forwarded-for', 'forwarded', 'via'];
const APP_RE = /^[a-z][a-z0-9-]*$/;
const OAUTH_SECONDS = 600;
const HINT_DAYS = 400;
const MAX_RETURN = 512;
const SILENT_ERRORS = ['login_required', 'interaction_required', 'consent_required', 'account_selection_required'];
const HOST_RE = /^[a-z0-9.-]+(:[0-9]{1,5})?$/i;
const ASK_WINDOW_MS = 24 * 3600 * 1000;
const ASK_CAP = 1000;

const LOCAL_HOST_RE = /^(127\.0\.0\.1|localhost|\[::1\])(:[0-9]{1,5})?$/i;

/** A loopback peer, none of the proxy headers, and a Host header (and request URL) naming this machine:
 *  `127.0.0.1`, `localhost` or `[::1]`, with or without a port. Behind Caddy every public request has
 *  `x-forwarded-for`, and the Host check refuses a page on another name that resolves to 127.0.0.1 (DNS
 *  rebinding), so this is true only for a request made on the PC itself. */
export function isDirectLocal(req: AuthRequest): boolean {
  if (!isLoopback(req.remoteAddress)) return false;
  if (!PROXY_HEADERS.every((h) => req.header(h) === undefined)) return false;
  const host = req.header('host');
  if (host !== undefined && !LOCAL_HOST_RE.test(host)) return false;
  return LOCAL_HOST_RE.test(req.url.host);
}

function hasControl(s: string): boolean {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x20 || c === 0x7f) return true;
  }
  return false;
}

/** The return path to remember, or '/' when it is not a safe same-site path. */
export function safeReturnPath(raw: string | null | undefined): string {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > MAX_RETURN) return '/';
  if (!raw.startsWith('/') || raw.startsWith('//')) return '/';
  if (raw.includes('\\') || hasControl(raw)) return '/';
  const slash = raw.indexOf('/', 1);
  if (raw.slice(1, slash < 0 ? raw.length : slash).includes('@')) return '/';
  let decoded: string;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return '/';
  }
  if (decoded.startsWith('//') || decoded.includes('\\') || hasControl(decoded)) return '/';
  if (raw === '/auth' || raw.startsWith('/auth/') || raw.startsWith('/auth?') || raw.startsWith('/auth#')) return '/';
  return raw;
}

function withParam(path: string, key: string, value: string): string {
  const hash = path.indexOf('#');
  const base = hash < 0 ? path : path.slice(0, hash);
  const tail = hash < 0 ? '' : path.slice(hash);
  return `${base}${base.includes('?') ? '&' : '?'}${key}=${encodeURIComponent(value)}${tail}`;
}

function equalStrings(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

const b64 = (s: string): string => Buffer.from(s).toString('base64url');
const sha256b64 = (s: string): string => createHash('sha256').update(s).digest('base64url');
const rand = (bytes: number): string => randomBytes(bytes).toString('base64url');

function errName(err: unknown): string {
  return err instanceof Error && err.name ? err.name : 'error';
}

interface OauthState {
  st: string;
  nn: string;
  cv: string;
  rt: string;
  pr: 'none' | 'select_account';
  ex: number;
}

interface Inspected {
  identity: Identity | null;
  /** The identity cookie verified but the user is disabled. */
  disabled: boolean;
}

export function createGoogleAuth(o: GoogleAuthOptions): GoogleAuth {
  if (!APP_RE.test(o.app)) throw new Error(`invalid auth app id: ${o.app}`);
  if (typeof o.sessionSecret === 'string' && Buffer.byteLength(o.sessionSecret) < MIN_SECRET_BYTES) {
    throw new Error(`session secret is too short: need at least ${MIN_SECRET_BYTES} bytes`);
  }
  const devLoginOn = o.devLogin ?? process.env.AUTH_DEV_LOGIN === '1';
  if (devLoginOn && process.env.NODE_ENV === 'production') throw new Error('AUTH_DEV_LOGIN is on in production; refusing to start');

  const log = o.log ?? ((line: string) => console.warn(line));
  const now = o.now ?? Date.now;
  const doFetch: typeof fetch = o.fetch ?? ((input, init) => fetch(input, init));
  const startPath = o.startPath ?? '/auth/google/start';
  const callbackPath = o.callbackPath ?? '/auth/google/callback';
  const allowSilent = o.allowSilent !== false;
  const askEnabled = o.requestAccess !== false;
  const trust: TrustProxy = o.trustProxy ?? 'cloudflare';
  const limiter = o.limiter ?? createLimiter({ max: 30, windowMs: 60_000 });
  const authorizeUrl = o.endpoints?.authorize ?? GOOGLE_AUTHORIZE;
  const tokenUrl = o.endpoints?.token ?? GOOGLE_TOKEN;
  const legacy = o.legacy;

  const checked = checkAuthConfig({ ...authConfigFromEnv(), ...o.config });
  const cfg: Partial<AuthConfig> = checked.ok ? checked.value : { ...authConfigFromEnv(), ...o.config };
  const configOk = checked.ok;
  if (!checked.ok) log(`[auth] Google sign-in is not configured (missing ${checked.missing.join(', ')})`);

  const envMode = process.env.AUTH_MODE;
  const mode: AuthMode =
    o.mode ?? (envMode === 'password' || envMode === 'both' || envMode === 'google' ? envMode : configOk ? 'both' : 'password');

  const secret = (): string => (typeof o.sessionSecret === 'function' ? o.sessionSecret() : o.sessionSecret);
  const ownerEmail = (cfg.ownerEmail ?? '').trim().toLowerCase();
  const uidKey = (): string => cfg.uidKey ?? secret();
  const roles = createRolesStore({ file: cfg.rolesFile ?? '', ownerEmail, log, now });
  let jwksCache: JWTVerifyGetKey | undefined = o.jwks;
  const jwks = (): JWTVerifyGetKey => (jwksCache ??= createRemoteJWKSet(new URL(GOOGLE_JWKS)));

  const idName = (secure: boolean): string => `${secure ? '__Host-' : ''}${o.app}_id`;
  const oauthName = (secure: boolean): string => `${secure ? '__Host-' : ''}${o.app}_oauth`;
  const hintName = (secure: boolean): string => `${secure ? '__Host-' : ''}${o.app}_hint`;
  const setCookie = (name: string, value: string, seconds: number, secure: boolean): string =>
    `${name}=${value}; Max-Age=${seconds}; Path=/; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`;
  const clearCookie = (name: string, secure: boolean): string =>
    `${name}=; Max-Age=0; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`;

  const emit = (e: AuthEvent): void => {
    if (!o.onEvent) return;
    try {
      const r: unknown = o.onEvent(e);
      if (r && typeof (r as Promise<unknown>).catch === 'function') (r as Promise<unknown>).catch(() => log('[auth] onEvent handler rejected'));
    } catch {
      log('[auth] onEvent handler threw');
    }
  };

  const json = (status: number, body: unknown, cookies: string[] = []): AuthResponse => ({
    status,
    headers: { 'Content-Type': 'application/json' },
    cookies,
    body,
  });
  const redirect = (to: string, cookies: string[]): AuthResponse => ({
    status: 302,
    headers: { Location: to, ...NO_CACHE },
    cookies,
  });
  const notSetUp = (): AuthResponse => json(404, { error: 'Google sign-in is not set up here.' });

  const originOf = (req: AuthRequest): string => {
    if (typeof o.publicOrigin === 'function') return o.publicOrigin(req);
    if (typeof o.publicOrigin === 'string') return o.publicOrigin;
    if (req.secure) {
      const host = req.header('host');
      return `https://${host && HOST_RE.test(host) ? host : req.url.host}`;
    }
    return req.url.origin;
  };

  const hintOf = (req: AuthRequest): string | null => {
    if (!allowSilent) return null;
    const v = readCookie(req.header('cookie'), hintName(req.secure));
    if (!v || v.length > 254 || !v.includes('@') || hasControl(v)) return null;
    return v;
  };

  const signOauth = (st: OauthState): string => {
    const body = b64(JSON.stringify(st));
    return `${body}.${createHmac('sha256', secret()).update(body).digest('base64url')}`;
  };
  const readOauth = (req: AuthRequest): OauthState | null => {
    const raw = readCookie(req.header('cookie'), oauthName(req.secure));
    if (!raw) return null;
    const dot = raw.indexOf('.');
    if (dot < 1 || dot !== raw.lastIndexOf('.')) return null;
    const body = raw.slice(0, dot);
    const expected = createHmac('sha256', secret()).update(body).digest('base64url');
    if (!equalStrings(expected, raw.slice(dot + 1))) return null;
    try {
      const v = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as Partial<OauthState>;
      if (
        typeof v.st !== 'string' || typeof v.nn !== 'string' || typeof v.cv !== 'string' || typeof v.rt !== 'string' ||
        (v.pr !== 'none' && v.pr !== 'select_account') || typeof v.ex !== 'number' || v.ex <= now()
      ) {
        return null;
      }
      return { st: v.st, nn: v.nn, cv: v.cv, rt: safeReturnPath(v.rt), pr: v.pr, ex: v.ex };
    } catch {
      return null;
    }
  };

  const fileUser = (email: string): RolesUser | undefined => {
    const file = roles.current();
    return file && Object.prototype.hasOwnProperty.call(file.users, email) ? file.users[email] : undefined;
  };

  const buildIdentity = (
    c: { sub: string; sid: string; iat: number; exp: number; email: string; name?: string; picture?: string; via: 'google' | 'dev' },
    r: ResolvedGrants,
  ): Identity => ({
    uid: uidOf(uidKey(), c.sub),
    sub: c.sub,
    sid: c.sid,
    iat: c.iat,
    exp: c.exp,
    email: c.email,
    name: c.name ?? null,
    picture: c.picture ?? null,
    roles: r.roles,
    grants: r.grants,
    owner: r.roles.includes('owner'),
    via: c.via,
  });

  const ownerIdentity = (): Identity => ({
    uid: uidOf(uidKey(), `owner:${ownerEmail}`),
    sub: null,
    sid: 'password',
    iat: 0,
    exp: 0,
    email: ownerEmail,
    name: null,
    picture: null,
    roles: ['owner'],
    grants: ['*'],
    owner: true,
    via: 'password',
  });

  const passwordAllowed = (req: AuthRequest): boolean => mode === 'password' || mode === 'both' || (mode === 'google' && isDirectLocal(req));

  const inspect = (req: AuthRequest): Inspected => {
    if (configOk) {
      const token = readCookie(req.header('cookie'), idName(req.secure));
      const claims: VerifiedIdentity | null = token ? verifyIdentityToken(secret(), token, now()) : null;
      if (claims && (claims.via !== 'dev' || devLoginOn)) {
        const r = roles.resolve(claims.e);
        const user = fileUser(claims.e);
        if (r.disabled) return { identity: null, disabled: true };
        if (claims.v !== (user?.sessionVersion ?? 0)) return { identity: null, disabled: false };
        const owner = r.roles.includes('owner');
        if (!owner && claims.via === 'google' && user?.sub !== undefined && user.sub !== claims.s) return { identity: null, disabled: false };
        return {
          identity: buildIdentity({ sub: claims.s, sid: claims.nonce, iat: claims.i, exp: claims.exp, email: claims.e, name: claims.n, picture: claims.p, via: claims.via }, r),
          disabled: false,
        };
      }
    }
    if (legacy && passwordAllowed(req) && legacy.isAuthed(req.header('cookie'), now(), req.secure)) {
      return { identity: ownerIdentity(), disabled: false };
    }
    return { identity: null, disabled: false };
  };

  const identify = (req: AuthRequest): Identity | null => inspect(req).identity;
  const can = (identity: Identity | null, grant: string): boolean => identity !== null && hasGrant(identity.grants, grant);

  const refused = async (identity: Identity, sub: string): Promise<boolean> => {
    if (!o.onSignIn) return false;
    try {
      await o.onSignIn(identity, { sub, sid: identity.sid });
      return false;
    } catch {
      log('[auth] sign-in refused by the app');
      return true;
    }
  };

  const issueToken = (claims: IdentityClaims, nonce: string, t: number): string =>
    createIdentityToken(secret(), claims, t, IDENTITY_DAYS, nonce);

  return {
    mode,
    roles,
    app: o.app,
    appName: o.appName,
    accessGrant: o.accessGrant,
    startPath,
    callbackPath,
    requestAccessEnabled: askEnabled,
    devLoginEnabled: devLoginOn,
    emit,
    can,
    identify,
    passwordAllowed,

    start(req) {
      if (mode === 'password' || !configOk) return notSetUp();
      const ip = clientIp((n) => req.header(n), req.remoteAddress, { trust }) ?? 'unknown';
      if (!limiter.hit(ip, now())) return redirect('/?auth_error=rate', []);
      const rt = safeReturnPath(req.url.searchParams.get('return'));
      const hint = hintOf(req);
      const pr: OauthState['pr'] = allowSilent && req.url.searchParams.get('prompt') === 'none' && hint ? 'none' : 'select_account';
      const state: OauthState = { st: rand(32), nn: rand(32), cv: rand(32), rt, pr, ex: now() + OAUTH_SECONDS * 1000 };
      const q = new URLSearchParams({
        client_id: cfg.clientId!,
        redirect_uri: originOf(req) + callbackPath,
        response_type: 'code',
        scope: 'openid email profile',
        state: state.st,
        nonce: state.nn,
        code_challenge: sha256b64(state.cv),
        code_challenge_method: 'S256',
        prompt: pr,
      });
      if (hint) q.set('login_hint', hint);
      q.set('access_type', 'online');
      q.set('include_granted_scopes', 'false');
      return redirect(`${authorizeUrl}?${q.toString()}`, [setCookie(oauthName(req.secure), signOauth(state), OAUTH_SECONDS, req.secure)]);
    },

    async callback(req) {
      if (mode === 'password' || !configOk) return notSetUp();
      const secure = req.secure;
      const clearOauth = clearCookie(oauthName(secure), secure);
      const oauth = readOauth(req);
      const back = oauth?.rt ?? '/';
      const fail = (code: AuthErrorCode, email?: string): AuthResponse => {
        if (code !== 'sso') emit(email ? { type: 'auth.sign_in_failed', app: o.app, code, email } : { type: 'auth.sign_in_failed', app: o.app, code });
        return redirect(withParam(back, 'auth_error', code), [clearOauth]);
      };
      const q = req.url.searchParams;

      const ip = clientIp((n) => req.header(n), req.remoteAddress, { trust }) ?? 'unknown';
      if (!limiter.hit(ip, now())) return redirect(withParam(back, 'auth_error', 'rate'), [clearOauth]);

      if (!oauth) return fail('state');
      const state = q.get('state');
      if (!state || !equalStrings(state, oauth.st)) return fail('state');

      const err = q.get('error');
      if (err) {
        if (oauth.pr === 'none' && SILENT_ERRORS.includes(err)) return fail('sso');
        return fail(err === 'access_denied' ? 'denied' : 'google');
      }
      const code = q.get('code');
      if (!code) return fail('google');

      let idToken: unknown;
      try {
        const res = await doFetch(tokenUrl, {
          method: 'POST',
          headers: { 'content-type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            code,
            client_id: cfg.clientId!,
            client_secret: cfg.clientSecret!,
            redirect_uri: originOf(req) + callbackPath,
            grant_type: 'authorization_code',
            code_verifier: oauth.cv,
          }).toString(),
          signal: AbortSignal.timeout(10_000),
        });
        if (res.status !== 200) {
          log(`[auth] token exchange failed: ${res.status}`);
          return fail('google');
        }
        idToken = ((await res.json()) as { id_token?: unknown }).id_token;
      } catch (e) {
        log(`[auth] token exchange failed: ${errName(e)}`);
        return fail('google');
      }
      if (typeof idToken !== 'string' || idToken === '') {
        log('[auth] token exchange failed: no id_token');
        return fail('google');
      }

      let payload: Record<string, unknown>;
      try {
        const v = await jwtVerify(idToken, jwks(), {
          issuer: GOOGLE_ISSUERS,
          audience: cfg.clientId!,
          algorithms: ['RS256'],
          clockTolerance: 60,
          currentDate: new Date(now()),
        });
        payload = v.payload as Record<string, unknown>;
      } catch (e) {
        const c = (e as { code?: unknown })?.code;
        log(`[auth] id_token rejected: ${typeof c === 'string' ? c : errName(e)}`);
        return fail('google');
      }

      if (typeof payload.nonce !== 'string' || !equalStrings(payload.nonce, oauth.nn)) return fail('state');
      if (payload.email_verified !== true || typeof payload.email !== 'string' || payload.email === '') return fail('unverified');
      if (typeof payload.sub !== 'string' || payload.sub === '' || payload.sub.length > 255) return fail('google');
      const sub = payload.sub;
      const email = payload.email.toLowerCase();

      const r = roles.resolve(email);
      const user = fileUser(email);
      const isOwner = r.roles.includes('owner');
      if (!isOwner && user?.sub !== undefined && user.sub !== sub) {
        log(`[auth] sub mismatch for ${email}`);
        return fail('mismatch', email);
      }
      if (r.disabled) return fail('disabled', email);

      const t = now();
      const iat = Math.floor(t / 1000);
      const sid = randomBytes(12).toString('hex');
      const name = typeof payload.name === 'string' && payload.name !== '' ? payload.name.slice(0, 80) : undefined;
      const picture = typeof payload.picture === 'string' ? payload.picture : undefined;
      const claims: IdentityClaims = { s: sub, e: email, v: user?.sessionVersion ?? 0, i: iat, via: 'google' };
      if (name) claims.n = name;
      if (picture) claims.p = picture;

      let token: string;
      try {
        token = issueToken(claims, sid, t);
      } catch {
        log('[auth] could not issue the identity cookie');
        return fail('google', email);
      }
      const verified = verifyIdentityToken(secret(), token, t);
      const identity = buildIdentity(
        { sub, sid, iat, exp: verified?.exp ?? iat + IDENTITY_DAYS * 86400, email, name: verified?.n, picture: verified?.p, via: 'google' },
        r,
      );
      if (await refused(identity, sub)) return fail('refused', email);

      const cookies = [setCookie(idName(secure), token, IDENTITY_DAYS * 86400, secure)];
      if (allowSilent) cookies.push(setCookie(hintName(secure), encodeURIComponent(email), HINT_DAYS * 86400, secure));
      cookies.push(clearOauth);
      if (legacy) cookies.push(legacy.clearCookie(req.secure));
      emit({ type: 'auth.sign_in', app: o.app, uid: identity.uid, sub, sid, email, via: 'google', listed: r.listed, silent: oauth.pr === 'none' });
      return redirect(oauth.rt, cookies);
    },

    me(req) {
      const { identity, disabled } = inspect(req);
      const authed = identity !== null;
      const access = authed && (o.accessGrant === null || hasGrant(identity.grants, o.accessGrant));
      const me: MeData = {
        authed,
        access,
        mode,
        signIn: {
          google: mode !== 'password' && configOk,
          password: legacy !== undefined && passwordAllowed(req),
        },
        hint: hintOf(req) !== null,
        user: null,
      };
      if (identity) {
        const { sub: _sub, sid: _sid, ...view } = identity;
        void _sub;
        void _sid;
        me.user = view;
      }
      if (disabled) me.reason = 'disabled';
      else if (authed && !access) me.reason = 'no_access';
      return me;
    },

    logout(req) {
      const { identity } = inspect(req);
      const cookies = [clearCookie(idName(req.secure), req.secure)];
      if (legacy) cookies.push(legacy.clearCookie(req.secure));
      if (identity) emit({ type: 'auth.sign_out', app: o.app, uid: identity.uid, sub: identity.sub, sid: identity.sid });
      return { status: 204, headers: {}, cookies };
    },

    async devLogin(req, email) {
      if (!devLoginOn) return json(404, { error: 'Not found.' });
      if (!isDirectLocal(req)) return json(403, { error: 'Dev sign-in works only from this machine.' });
      if (!configOk) return notSetUp();
      const e = typeof email === 'string' ? email.trim().toLowerCase() : '';
      const user = fileUser(e);
      if (e === '' || (e !== ownerEmail && !user)) return json(404, { error: 'That email is not in the roles file.' });
      const r = roles.resolve(e);
      const t = now();
      const iat = Math.floor(t / 1000);
      const sid = randomBytes(12).toString('hex');
      const sub = `dev:${e}`;
      const claims: IdentityClaims = { s: sub, e, v: user?.sessionVersion ?? 0, i: iat, via: 'dev' };
      if (user?.name) claims.n = user.name;
      let token: string;
      try {
        token = issueToken(claims, sid, t);
      } catch {
        return json(403, { error: 'Sign-in was refused.' });
      }
      const verified = verifyIdentityToken(secret(), token, t);
      const identity = buildIdentity({ sub, sid, iat, exp: verified?.exp ?? iat + IDENTITY_DAYS * 86400, email: e, name: verified?.n, via: 'dev' }, r);
      if (await refused(identity, sub)) {
        emit({ type: 'auth.sign_in_failed', app: o.app, code: 'refused', email: e });
        return json(403, { error: 'Sign-in was refused.' });
      }
      emit({ type: 'auth.sign_in', app: o.app, uid: identity.uid, sub, sid, email: e, via: 'dev', listed: r.listed, silent: false });
      return { status: 204, headers: {}, cookies: [setCookie(idName(req.secure), token, IDENTITY_DAYS * 86400, req.secure)] };
    },

    ...askAccess(),
  };

  function askAccess(): Pick<GoogleAuth, 'requestAccess'> {
    const asked = new Map<string, number>();
    return {
      async requestAccess(req) {
        if (!askEnabled) return json(404, { error: 'Not found.' });
        const { identity } = inspect(req);
        if (!identity || o.accessGrant === null || can(identity, o.accessGrant)) return json(400, { error: 'There is nothing to request.' });
        const t = now();
        const last = asked.get(identity.uid);
        if (last !== undefined && t - last < ASK_WINDOW_MS) return json(429, { error: 'You already asked. Nish will see it in the inbox.' });
        asked.delete(identity.uid);
        asked.set(identity.uid, t);
        while (asked.size > ASK_CAP) asked.delete(asked.keys().next().value as string);
        try {
          const res = await doFetch(GATE_ACCESS_REQUESTS, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              app: o.app,
              appName: o.appName,
              email: identity.email,
              name: identity.name,
              uid: identity.uid,
              grant: o.accessGrant,
            }),
            signal: AbortSignal.timeout(5000),
          });
          if (res.status >= 200 && res.status < 300) return { status: 204, headers: {}, cookies: [] };
        } catch {
          // fall through to the 502 below
        }
        asked.delete(identity.uid);
        return json(502, { error: 'Could not send the request. Try again later.' });
      },
    };
  }
}

// Session tokens, cookies and password checks shared by every app. Node only, no framework types.
import { createHmac, createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export const SESSION_DAYS = 30;
/** The shortest session secret accepted, in bytes. */
export const MIN_SECRET_BYTES = 32;

const COOKIE_NAME_RE = /^[A-Za-z0-9_-]+$/;
const NONCE_RE = /^[0-9a-f]{24}$/;
const HEX_RE = /^[0-9a-f]+$/;

function assertSecretLength(secret: string): void {
  if (Buffer.byteLength(secret) < MIN_SECRET_BYTES) {
    throw new Error(
      `session secret is too short: ${Buffer.byteLength(secret)} bytes, need at least ${MIN_SECRET_BYTES}. ` +
        `Generate one with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`,
    );
  }
}

function equalStrings(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Throws when the secret is empty or shorter than 32 bytes.
 *  `v1.<expires s>.<24 hex nonce>.<base64url hmac-sha256 of the first three parts>` */
export function createSessionToken(secret: string, now: number = Date.now(), days: number = SESSION_DAYS): string {
  if (secret === '') throw new Error('session secret is empty');
  assertSecretLength(secret);
  const expires = Math.floor(now / 1000) + Math.round(days * 86400);
  const body = `v1.${expires}.${randomBytes(12).toString('hex')}`;
  const sig = createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export interface VerifyOptions {
  now?: number;
  legacyHex?: boolean;
}

/** v1 as above. With legacyHex also job-apps' `v1.<exp>.<hex hmac>` (3 parts) and
 *  `v2.<exp>.<nonce>.<hex hmac>`; hex hmac is over every part but the last joined by '.'.
 *  False for: empty secret, missing token, wrong part count or prefix, non-finite or past expiry,
 *  signature length mismatch. Constant-time compare (timingSafeEqual on equal-length buffers). */
export function verifySessionToken(secret: string, token: string | null | undefined, opts: VerifyOptions = {}): boolean {
  if (!secret || !token || typeof token !== 'string') return false;
  const now = opts.now ?? Date.now();
  const parts = token.split('.');
  let signed: string;
  let sig: string;
  let encoding: 'base64url' | 'hex';
  if (parts.length === 4 && parts[0] === 'v1' && NONCE_RE.test(parts[2])) {
    signed = parts.slice(0, 3).join('.');
    sig = parts[3];
    encoding = 'base64url';
  } else if (opts.legacyHex && ((parts.length === 3 && parts[0] === 'v1') || (parts.length === 4 && parts[0] === 'v2'))) {
    signed = parts.slice(0, -1).join('.');
    sig = parts[parts.length - 1];
    encoding = 'hex';
    if (!HEX_RE.test(sig)) return false;
  } else {
    return false;
  }
  const expires = Number(parts[1]);
  if (!parts[1] || !Number.isFinite(expires) || expires * 1000 <= now) return false;
  const expected = createHmac('sha256', secret).update(signed).digest(encoding);
  return equalStrings(expected, sig);
}

/** sha256 both sides, timingSafeEqual. An exact match by default: no trimming, case matters.
 *  caseInsensitive: true trims and lowercases both sides first. Always false when expected is ''. */
export function passwordMatches(expected: string, provided: string, opts: { caseInsensitive?: boolean } = {}): boolean {
  if (typeof expected !== 'string' || typeof provided !== 'string' || expected === '') return false;
  const fold = opts.caseInsensitive ?? false;
  const a = fold ? expected.trim().toLowerCase() : expected;
  const b = fold ? provided.trim().toLowerCase() : provided;
  const ha = createHash('sha256').update(a).digest();
  const hb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ha, hb);
}

/** Value of cookie `name` in a Cookie header, or undefined. Splits on ';', trims, first match wins,
 *  decodeURIComponent in try/catch (raw value on failure). */
export function readCookie(header: string | null | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const piece of header.split(';')) {
    const part = piece.trim();
    const eq = part.indexOf('=');
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() !== name) continue;
    const raw = part.slice(eq + 1).trim();
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }
  return undefined;
}

/** The prefix of tokens issued by createSessionAuth. Older prefixes are refused by it. */
const AUTH_TOKEN_VERSION = 'v3';
const AUTH_TOKEN_RE = /^v3\.([0-9]+)\.([0-9a-f]{24})\.([A-Za-z0-9_-]+)$/;
/** Binds a password to a SessionAuth made without one. A registered symbol, because ./hono is bundled with its
 *  own copy of this module; loginHandler there uses the same key. */
const BIND_PASSWORD: unique symbol = Symbol.for('nish-ui.session.bindPassword');

/** Derived keys by secret and password, so scrypt runs once per pair rather than on every request. */
const keyCache = new Map<string, Buffer>();
const KEY_CACHE_MAX = 16;

/** The HMAC key of a SessionAuth: scrypt of the app password, salted with an HMAC of the session secret. A new
 *  password, or a new secret, gives a new key, so every token signed with the old one stops verifying. */
function sessionKey(secret: string, password: string): Buffer {
  const id = `${secret}\u0000${password}`;
  const cached = keyCache.get(id);
  if (cached) return cached;
  const salt = createHmac('sha256', secret).update(`nish-ui session ${AUTH_TOKEN_VERSION}`).digest();
  const key = scryptSync(password, salt, 32, { N: 16384, r: 8, p: 1 });
  if (keyCache.size >= KEY_CACHE_MAX) keyCache.delete(keyCache.keys().next().value as string);
  keyCache.set(id, key);
  return key;
}

export interface SessionAuth {
  /** The base name; on a secure site the cookie is `__Host-<cookieName>`. */
  readonly cookieName: string;
  readonly days: number;
  /** The cookie's name: `__Host-<cookieName>` when secure, else `<cookieName>`. Use it to read the cookie yourself. */
  cookieNameFor(secure: boolean): string;
  issue(now?: number): string;
  verify(token: string | null | undefined, now?: number): boolean;
  /** Reads the cookie from a Cookie header and verifies it. secure true reads only `__Host-<name>`, false only
   *  `<name>`; left out, `__Host-<name>` when it is present, else `<name>`. */
  isAuthed(cookieHeader: string | null | undefined, now?: number, secure?: boolean): boolean;
  /** A full Set-Cookie value with a fresh token:
   *  `<name>=<token>; Max-Age=<days*86400>; Path=/; HttpOnly; SameSite=Lax`; when secure the name is
   *  `__Host-<name>` and `; Secure` is added (never a Domain). */
  setCookie(secure: boolean, now?: number): string;
  /** `<name>=; Max-Age=0; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax`; when secure
   *  `__Host-<name>=...` with `; Secure`. */
  clearCookie(secure?: boolean): string;
}

export interface SessionAuthOptions {
  cookieName: string;
  secret: string | (() => string);
  /** Older secrets whose tokens still verify (new tokens always use `secret`), for a rotation. */
  previousSecrets?: readonly string[] | (() => readonly string[]);
  /** The app password. Sessions are signed with a key made from the secret and this password, so changing
   *  the password signs every session out. loginHandler and mountSessionRoutes bind their password when this
   *  is left out. */
  password?: string | (() => string);
  days?: number;
  /** Ignored since 3.22.0: tokens from before it are refused. Kept so old call sites still type-check. */
  legacyHex?: boolean;
}

/** Throws at setup for a bad cookie name or, when `secret` is a string, one shorter than 32 bytes.
 *  A function secret is checked each time a token is issued. Tokens are
 *  `v3.<expires s>.<24 hex nonce>.<base64url hmac-sha256>`, keyed by the secret and the app password. */
export function createSessionAuth(o: SessionAuthOptions): SessionAuth {
  if (!COOKIE_NAME_RE.test(o.cookieName)) throw new Error(`invalid cookie name: ${o.cookieName}`);
  if (typeof o.secret === 'string') assertSecretLength(o.secret);
  const days = o.days ?? SESSION_DAYS;
  const secret = (): string => (typeof o.secret === 'function' ? o.secret() : o.secret);
  let boundPassword: string | (() => string) | undefined = o.password;
  const password = (): string => {
    const p = typeof boundPassword === 'function' ? boundPassword() : boundPassword;
    return typeof p === 'string' ? p : '';
  };
  const previous = (): readonly string[] => {
    const list = typeof o.previousSecrets === 'function' ? o.previousSecrets() : o.previousSecrets;
    return Array.isArray(list) ? list : [];
  };
  const hostName = `__Host-${o.cookieName}`;
  const nameFor = (secure: boolean): string => (secure ? hostName : o.cookieName);
  const issue = (now: number = Date.now()): string => {
    const s = secret();
    if (s === '') throw new Error('session secret is empty');
    assertSecretLength(s);
    const expires = Math.floor(now / 1000) + Math.round(days * 86400);
    const body = `${AUTH_TOKEN_VERSION}.${expires}.${randomBytes(12).toString('hex')}`;
    return `${body}.${createHmac('sha256', sessionKey(s, password())).update(body).digest('base64url')}`;
  };
  const verify = (token: string | null | undefined, now: number = Date.now()): boolean => {
    if (!token || typeof token !== 'string') return false;
    const m = AUTH_TOKEN_RE.exec(token);
    if (!m) return false;
    const expires = Number(m[1]);
    if (!Number.isFinite(expires) || expires * 1000 <= now) return false;
    const signed = token.slice(0, token.length - m[3].length - 1);
    const pw = password();
    let ok = false;
    for (const s of [secret(), ...previous()]) {
      if (typeof s !== 'string' || Buffer.byteLength(s) < MIN_SECRET_BYTES) continue;
      // Every candidate is checked, so the time taken does not say which one matched.
      if (equalStrings(createHmac('sha256', sessionKey(s, pw)).update(signed).digest('base64url'), m[3])) ok = true;
    }
    return ok;
  };
  const auth: SessionAuth & { [BIND_PASSWORD]: (p: string | (() => string)) => void } = {
    cookieName: o.cookieName,
    days,
    cookieNameFor: nameFor,
    issue,
    verify,
    isAuthed: (header, now, secure) => {
      if (secure !== undefined) return verify(readCookie(header, nameFor(secure)), now);
      const prefixed = readCookie(header, hostName);
      return verify(prefixed !== undefined ? prefixed : readCookie(header, o.cookieName), now);
    },
    setCookie: (secure, now) =>
      `${nameFor(secure)}=${issue(now)}; Max-Age=${Math.round(days * 86400)}; Path=/; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`,
    clearCookie: (secure = false) =>
      `${nameFor(secure)}=; Max-Age=0; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`,
    [BIND_PASSWORD]: (p) => {
      if (boundPassword === undefined) boundPassword = p;
    },
  };
  return auth;
}

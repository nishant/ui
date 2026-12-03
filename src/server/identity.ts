// The identity cookie value (v2 token) and the pseudonymous uid. The v1 session functions in session.ts stay as they are.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { MIN_SECRET_BYTES } from './session';

export interface IdentityClaims {
  /** Google subject (or 'dev:<email>' for a dev sign-in). */
  s: string;
  /** Lowercased email. */
  e: string;
  /** Name, cut to 80 chars. */
  n?: string;
  /** Picture: kept only for an https://lh3.googleusercontent.com URL of at most 300 chars. */
  p?: string;
  /** The user's sessionVersion at sign-in. */
  v: number;
  /** Sign-in time in seconds. Written once at sign-in and copied by anything that re-issues the token. */
  i: number;
  via: 'google' | 'dev';
}

export type VerifiedIdentity = IdentityClaims & {
  /** The token's 24 hex nonce: the session id. */
  nonce: string;
  /** The token's expiry in seconds. */
  exp: number;
};

export const IDENTITY_DAYS = 30;
export const MAX_IDENTITY_TOKEN_BYTES = 1500;
const NONCE_RE = /^[0-9a-f]{24}$/;
const DIGITS_RE = /^[0-9]{1,15}$/;
const PICTURE_HOST = 'lh3.googleusercontent.com';
const MAX_NAME = 80;
const MAX_PICTURE = 300;

function goodPicture(p: string): boolean {
  if (p.length > MAX_PICTURE || !p.startsWith('https://')) return false;
  try {
    const u = new URL(p);
    return u.protocol === 'https:' && u.hostname === PICTURE_HOST && u.username === '' && u.password === '';
  } catch {
    return false;
  }
}

function sign(secret: string, body: string): string {
  return createHmac('sha256', secret).update(body).digest('base64url');
}

function equalStrings(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** `v2.<exp s>.<24 hex nonce>.<base64url(JSON claims)>.<base64url hmac-sha256 over the first four parts>`.
 *  `nonce` (24 hex) reuses a session id when a token is re-issued; without it a new one is made.
 *  Throws for a short secret, a bad nonce, bad claims or a token over 1500 bytes. */
export function createIdentityToken(
  secret: string,
  claims: IdentityClaims,
  now: number = Date.now(),
  days: number = IDENTITY_DAYS,
  nonce?: string,
): string {
  if (secret === '') throw new Error('session secret is empty');
  if (Buffer.byteLength(secret) < MIN_SECRET_BYTES) throw new Error(`session secret is too short: need at least ${MIN_SECRET_BYTES} bytes`);
  if (nonce !== undefined && !NONCE_RE.test(nonce)) throw new Error('identity nonce must be 24 hex chars');
  const exp = Math.floor(now / 1000) + Math.round(days * 86400);
  if (typeof claims.s !== 'string' || claims.s.length < 1 || claims.s.length > 255) throw new Error('identity subject must be 1 to 255 chars');
  if (typeof claims.e !== 'string' || !claims.e.includes('@') || claims.e.length > 254) throw new Error('identity email is invalid');
  if (!Number.isInteger(claims.v) || claims.v < 0 || claims.v > 1_000_000) throw new Error('identity sessionVersion must be an integer from 0 to 1000000');
  if (!Number.isInteger(claims.i) || claims.i < 0 || claims.i > exp) throw new Error('identity sign-in time is invalid');
  if (claims.via !== 'google' && claims.via !== 'dev') throw new Error('identity via is invalid');
  const payload: IdentityClaims = { s: claims.s, e: claims.e, v: claims.v, i: claims.i, via: claims.via };
  if (typeof claims.n === 'string' && claims.n !== '') payload.n = claims.n.slice(0, MAX_NAME);
  if (typeof claims.p === 'string' && goodPicture(claims.p)) payload.p = claims.p;
  const body = `v2.${exp}.${nonce ?? randomBytes(12).toString('hex')}.${Buffer.from(JSON.stringify(payload)).toString('base64url')}`;
  const token = `${body}.${sign(secret, body)}`;
  if (Buffer.byteLength(token) > MAX_IDENTITY_TOKEN_BYTES) throw new Error('identity token is too large');
  return token;
}

/** The claims plus `nonce` and `exp` (seconds), or null for anything wrong: part count, prefix, expiry, nonce,
 *  signature (constant time), JSON, or a claim of the wrong shape (including `i` outside [0, exp]). */
export function verifyIdentityToken(secret: string, token: string | null | undefined, now: number = Date.now()): VerifiedIdentity | null {
  if (!secret || Buffer.byteLength(secret) < MIN_SECRET_BYTES) return null;
  if (typeof token !== 'string' || token === '' || Buffer.byteLength(token) > MAX_IDENTITY_TOKEN_BYTES) return null;
  const parts = token.split('.');
  if (parts.length !== 5 || parts[0] !== 'v2') return null;
  if (!DIGITS_RE.test(parts[1])) return null;
  const exp = Number(parts[1]);
  if (!Number.isSafeInteger(exp) || exp * 1000 <= now) return null;
  if (!NONCE_RE.test(parts[2])) return null;
  const body = parts.slice(0, 4).join('.');
  if (!equalStrings(sign(secret, body), parts[4])) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(Buffer.from(parts[3], 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const c = raw as Record<string, unknown>;
  if (typeof c.s !== 'string' || c.s.length < 1 || c.s.length > 255) return null;
  if (typeof c.e !== 'string' || !c.e.includes('@') || c.e.length > 254) return null;
  if (typeof c.v !== 'number' || !Number.isInteger(c.v) || c.v < 0 || c.v > 1_000_000) return null;
  if (typeof c.i !== 'number' || !Number.isInteger(c.i) || c.i < 0 || c.i > exp) return null;
  if (c.via !== 'google' && c.via !== 'dev') return null;
  const out: VerifiedIdentity = { s: c.s, e: c.e, v: c.v, i: c.i, via: c.via, nonce: parts[2], exp };
  if (c.n !== undefined) {
    if (typeof c.n !== 'string' || c.n.length > MAX_NAME) return null;
    out.n = c.n;
  }
  if (c.p !== undefined) {
    if (typeof c.p !== 'string' || !goodPicture(c.p)) return null;
    out.p = c.p;
  }
  return out;
}

/** base64url(HMAC-SHA256(key, sub)).slice(0, 22): a stable id that does not reveal the Google subject. */
export function uidOf(key: string, sub: string): string {
  return createHmac('sha256', key).update(sub).digest('base64url').slice(0, 22);
}

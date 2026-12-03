// The shared auth file on the PC and the settings the Google sign-in kit reads from it. Node only.
import { readFileSync } from 'node:fs';

export interface AuthConfig {
  clientId: string;
  clientSecret: string;
  ownerEmail: string;
  rolesFile: string;
  uidKey: string;
}

export type AuthConfigResult = { ok: true; value: AuthConfig } | { ok: false; missing: string[] };

/** Where the Windows PC keeps the shared auth file. */
export const DEFAULT_AUTH_FILE = 'C:\\Apps\\.auth\\auth.env';

const KEYS: readonly [keyof AuthConfig, string][] = [
  ['clientId', 'GOOGLE_CLIENT_ID'],
  ['clientSecret', 'GOOGLE_CLIENT_SECRET'],
  ['ownerEmail', 'NISH_OWNER_EMAIL'],
  ['rolesFile', 'NISH_ROLES_FILE'],
  ['uidKey', 'NISH_UID_KEY'],
];

const KEY_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;

/** One `KEY=VALUE` per line. `#` starts a comment line, there are no quotes or escapes, CRLF is fine, and a byte
 *  order mark is dropped. The value is everything after the first `=`, trimmed. */
export function parseAuthEnv(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  const lines = (text.charCodeAt(0) === 0xfeff ? text.slice(1) : text).split('\n');
  for (const line of lines) {
    const t = line.trim();
    if (t === '' || t.startsWith('#')) continue;
    const eq = t.indexOf('=');
    if (eq < 1) continue;
    const key = t.slice(0, eq).trim();
    if (!KEY_RE.test(key)) continue;
    out[key] = t.slice(eq + 1).trim();
  }
  return out;
}

/** The parsed file, or null when it cannot be read. */
export function readAuthFile(path: string): Record<string, string> | null {
  try {
    return parseAuthEnv(readFileSync(path, 'utf8'));
  } catch {
    return null;
  }
}

/** `NISH_AUTH_FILE`, else the Windows default on win32, else null. */
export function authFilePath(env: NodeJS.ProcessEnv = process.env): string | null {
  const set = env.NISH_AUTH_FILE?.trim();
  if (set) return set;
  return process.platform === 'win32' ? DEFAULT_AUTH_FILE : null;
}

/** Every setting that is present: the auth file's values, with non-empty values in `env` winning. */
export function authConfigFromEnv(env: NodeJS.ProcessEnv = process.env): Partial<AuthConfig> {
  const path = authFilePath(env);
  const file = path ? readAuthFile(path) ?? {} : {};
  const out: Partial<AuthConfig> = {};
  for (const [field, name] of KEYS) {
    const fromEnv = env[name]?.trim();
    const value = fromEnv ? fromEnv : file[name]?.trim();
    if (value) out[field] = value;
  }
  return out;
}

const UID_KEY_RE = /^[0-9a-fA-F]{64,}$/;

/** Checks a set of settings. `missing` names every absent variable; a `NISH_UID_KEY` shorter than 64 hex chars
 *  (or not hex) is named there too. The owner email comes back lowercased. */
export function checkAuthConfig(c: Partial<AuthConfig>): AuthConfigResult {
  const missing: string[] = [];
  for (const [field, name] of KEYS) {
    const v = c[field];
    if (typeof v !== 'string' || v.trim() === '') missing.push(name);
    else if (field === 'uidKey' && !UID_KEY_RE.test(v.trim())) missing.push(name);
  }
  if (missing.length) return { ok: false, missing };
  return {
    ok: true,
    value: {
      clientId: c.clientId!.trim(),
      clientSecret: c.clientSecret!.trim(),
      ownerEmail: c.ownerEmail!.trim().toLowerCase(),
      rolesFile: c.rolesFile!.trim(),
      uidKey: c.uidKey!.trim(),
    },
  };
}

/** Reads the shared auth file (see `authFilePath`), lets `env` override it, and checks the five settings. */
export function loadAuthConfig(env: NodeJS.ProcessEnv = process.env): AuthConfigResult {
  return checkAuthConfig(authConfigFromEnv(env));
}

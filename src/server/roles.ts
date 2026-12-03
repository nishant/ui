// The roles file: who may sign in with Google and what they may do. Read by every app on the PC.
// Node only. Grants, not role names, are what apps check.
import { readFileSync, statSync } from 'node:fs';

export interface RolesFile {
  version: 1;
  /** role name -> grants. 'owner' is implicit ('*') and may not be redefined. 'guest' applies to any verified
   *  Google account that is not in `users` (and to listed users on top of their own roles). */
  roles: Record<string, string[]>;
  /** Keys are lowercased emails. */
  users: Record<string, RolesUser>;
}

export interface RolesUser {
  roles: string[];
  /** Extra grants on top of the roles. */
  grants?: string[];
  /** Shown on the People page; Google's name is used when absent. */
  name?: string;
  /** Google subject, recorded by the gate on first sign-in; once set it must match. */
  sub?: string;
  /** Default 0; bump to sign this person out of every app. */
  sessionVersion?: number;
  /** True: treated as not signed in, with the 'disabled' reason. */
  disabled?: boolean;
  /** Free text for the owner, at most 200 chars. */
  note?: string;
  /** ISO date, set by the gate. */
  added?: string;
}

/** `*`, `<app>:*`, `<app>:<permission>` or `<app>:<kind>:<id>`. No nested quantifiers. */
export const GRANT_RE = /^(\*|[a-z][a-z0-9-]{0,31}:(\*|[a-z0-9][a-z0-9_.-]{0,63}(:(\*|[a-z0-9][a-z0-9_.-]{0,63}))?))$/;

const ROLE_RE = /^[a-z][a-z0-9-]{0,31}$/;
export const MAX_ROLES_BYTES = 256 * 1024;
const MAX_USERS = 500;
const MAX_ROLES = 64;
const MAX_NOTE = 200;
const CHECK_EVERY_MS = 2000;

export type RolesParse = { ok: true; value: RolesFile } | { ok: false; error: string };

const has = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k);
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function hasSpace(s: string): boolean {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c <= 0x20 || c === 0x7f || c === 0xa0 || (c >= 0x2000 && c <= 0x200b) || c === 0x2028 || c === 0x2029 || c === 0x3000) return true;
  }
  return false;
}

function validEmailKey(k: string): boolean {
  if (k.length > 254 || k !== k.toLowerCase() || hasSpace(k)) return false;
  const at = k.indexOf('@');
  return at > 0 && at === k.lastIndexOf('@') && at < k.length - 1;
}

function grantList(v: unknown, where: string): string | string[] {
  if (!Array.isArray(v)) return `${where} must be a list of grants`;
  const out: string[] = [];
  for (const g of v) {
    if (typeof g !== 'string' || !GRANT_RE.test(g)) return `${where} has an invalid grant: ${typeof g === 'string' ? JSON.stringify(g.slice(0, 80)) : typeof g}`;
    out.push(g);
  }
  return out;
}

/** Validates the text of a roles file. The size is checked before the text is parsed. */
export function parseRolesFile(text: string): RolesParse {
  if (typeof text !== 'string') return { ok: false, error: 'not text' };
  if (Buffer.byteLength(text) > MAX_ROLES_BYTES) return { ok: false, error: 'file is larger than 256 KB' };
  let raw: unknown;
  try {
    raw = JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
  } catch {
    return { ok: false, error: 'not valid JSON' };
  }
  if (!isObject(raw)) return { ok: false, error: 'top level must be an object' };
  if (raw.version !== 1) return { ok: false, error: 'unsupported version' };
  if (!isObject(raw.roles)) return { ok: false, error: 'roles must be an object' };
  if (!isObject(raw.users)) return { ok: false, error: 'users must be an object' };

  const roleNames = Object.keys(raw.roles);
  if (roleNames.length > MAX_ROLES) return { ok: false, error: `more than ${MAX_ROLES} roles` };
  const roles: Record<string, string[]> = {};
  for (const name of roleNames) {
    if (name === 'owner') return { ok: false, error: '"owner" is built in' };
    if (!ROLE_RE.test(name)) return { ok: false, error: `invalid role name ${JSON.stringify(name.slice(0, 40))}` };
    const grants = grantList(raw.roles[name], `role ${name}`);
    if (typeof grants === 'string') return { ok: false, error: grants };
    roles[name] = grants;
  }

  const emails = Object.keys(raw.users);
  if (emails.length > MAX_USERS) return { ok: false, error: `more than ${MAX_USERS} users` };
  const users: Record<string, RolesUser> = {};
  for (const email of emails) {
    if (!validEmailKey(email)) return { ok: false, error: `invalid user key ${JSON.stringify(email.slice(0, 60))}` };
    const u = raw.users[email];
    if (!isObject(u)) return { ok: false, error: `user ${email} must be an object` };
    if (!Array.isArray(u.roles)) return { ok: false, error: `user ${email} needs a roles list` };
    const userRoles: string[] = [];
    for (const r of u.roles) {
      if (typeof r !== 'string' || (r !== 'owner' && !has(roles, r))) {
        return { ok: false, error: `user ${email} has an unknown role ${typeof r === 'string' ? JSON.stringify(r.slice(0, 40)) : typeof r}` };
      }
      userRoles.push(r);
    }
    const user: RolesUser = { roles: userRoles };
    if (u.grants !== undefined) {
      const grants = grantList(u.grants, `user ${email} grants`);
      if (typeof grants === 'string') return { ok: false, error: grants };
      user.grants = grants;
    }
    if (u.name !== undefined) {
      if (typeof u.name !== 'string') return { ok: false, error: `user ${email} name must be text` };
      user.name = u.name;
    }
    if (u.sub !== undefined) {
      if (typeof u.sub !== 'string' || u.sub.length < 1 || u.sub.length > 255) return { ok: false, error: `user ${email} sub must be 1 to 255 chars` };
      user.sub = u.sub;
    }
    if (u.sessionVersion !== undefined) {
      if (typeof u.sessionVersion !== 'number' || !Number.isInteger(u.sessionVersion) || u.sessionVersion < 0 || u.sessionVersion > 1_000_000) {
        return { ok: false, error: `user ${email} sessionVersion must be an integer from 0 to 1000000` };
      }
      user.sessionVersion = u.sessionVersion;
    }
    if (u.disabled !== undefined) {
      if (typeof u.disabled !== 'boolean') return { ok: false, error: `user ${email} disabled must be true or false` };
      user.disabled = u.disabled;
    }
    if (u.note !== undefined) {
      if (typeof u.note !== 'string' || u.note.length > MAX_NOTE) return { ok: false, error: `user ${email} note must be text of at most ${MAX_NOTE} chars` };
      user.note = u.note;
    }
    if (u.added !== undefined) {
      if (typeof u.added !== 'string' || u.added.length > 40) return { ok: false, error: `user ${email} added must be an ISO date` };
      user.added = u.added;
    }
    users[email] = user;
  }
  return { ok: true, value: { version: 1, roles, users } };
}

export interface ResolvedGrants {
  roles: string[];
  grants: string[];
  listed: boolean;
  disabled: boolean;
}

const uniqueSorted = (list: Iterable<string>): string[] => [...new Set(list)].sort();

/** The roles and grants of `email`. The owner (lowercased match) ignores the file entirely. A listed user gets
 *  the union of their roles' grants, their own grants and the guest role's. An unlisted user gets only guest's. */
export function resolveGrants(file: RolesFile | null, email: string, ownerEmail: string): ResolvedGrants {
  const e = email.trim().toLowerCase();
  const owner = ownerEmail.trim().toLowerCase();
  if (owner !== '' && e === owner) return { roles: ['owner'], grants: ['*'], listed: true, disabled: false };
  const guest = file && has(file.roles, 'guest') ? file.roles.guest : [];
  const user = file && has(file.users, e) ? file.users[e] : undefined;
  if (!file || !user) return { roles: ['guest'], grants: uniqueSorted(guest), listed: false, disabled: false };
  const grants: string[] = [...guest, ...(user.grants ?? [])];
  for (const r of user.roles) {
    if (r === 'owner') grants.push('*');
    else if (has(file.roles, r)) grants.push(...file.roles[r]);
  }
  return { roles: [...user.roles], grants: uniqueSorted(grants), listed: true, disabled: user.disabled === true };
}

/** True when any grant is `*`, equals `required`, or is `<prefix>:*` and `required` starts with `<prefix>:`. */
export function hasGrant(grants: readonly string[], required: string): boolean {
  for (const g of grants) {
    if (g === '*' || g === required) return true;
    if (g.endsWith(':*') && required.startsWith(g.slice(0, -1))) return true;
  }
  return false;
}

export interface RolesStore {
  /** The last good roles file, or null when there never was one (or the file is gone). */
  current(): RolesFile | null;
  /** The error of the file as it is now, or null when it is fine. */
  lastError(): string | null;
  resolve(email: string): ResolvedGrants;
}

/** Reads `file` and reloads it when it changes. The file is stat-ed at most once per 2000 ms (measured with `now`)
 *  and re-read only when its mtime or size changed. A missing file gives `null` (only the owner resolves to
 *  grants); an invalid one keeps the last good copy. Each problem is logged once. */
export function createRolesStore(o: { file: string; ownerEmail: string; log?: (line: string) => void; now?: () => number }): RolesStore {
  const now = o.now ?? Date.now;
  const log = o.log ?? ((line: string) => console.warn(line));
  let value: RolesFile | null = null;
  let error: string | null = null;
  let signature = '';
  let lastCheck = Number.NEGATIVE_INFINITY;
  let missingLogged = false;
  const loggedErrors = new Set<string>();

  const invalid = (message: string): void => {
    error = message;
    if (!loggedErrors.has(message)) {
      loggedErrors.add(message);
      log(`[auth] roles file invalid (${message}); keeping the last good copy`);
    }
  };

  const refresh = (): void => {
    const t = now();
    if (t - lastCheck < CHECK_EVERY_MS) return;
    lastCheck = t;
    let st;
    try {
      st = statSync(o.file);
    } catch (err) {
      if ((err as NodeJS.ErrnoException)?.code === 'ENOENT' || o.file === '') {
        value = null;
        error = null;
        signature = '';
        if (!missingLogged && o.file !== '') {
          missingLogged = true;
          log(`[auth] roles file not found: ${o.file}; only the owner can sign in`);
        }
        return;
      }
      invalid(`cannot read the file: ${(err as NodeJS.ErrnoException)?.code ?? 'error'}`);
      return;
    }
    missingLogged = false;
    const sig = `${st.mtimeMs}:${st.size}`;
    if (sig === signature) return;
    signature = sig;
    if (st.size > MAX_ROLES_BYTES) return invalid('file is larger than 256 KB');
    let text: string;
    try {
      text = readFileSync(o.file, 'utf8');
    } catch (err) {
      signature = '';
      return invalid(`cannot read the file: ${(err as NodeJS.ErrnoException)?.code ?? 'error'}`);
    }
    const parsed = parseRolesFile(text);
    if (parsed.ok) {
      value = parsed.value;
      error = null;
    } else {
      invalid(parsed.error);
    }
  };

  const store: RolesStore = {
    current() {
      refresh();
      return value;
    },
    lastError() {
      refresh();
      return error;
    },
    resolve(email) {
      return resolveGrants(store.current(), email, o.ownerEmail);
    },
  };
  return store;
}

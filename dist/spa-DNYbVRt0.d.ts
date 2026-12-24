import { JWTVerifyGetKey } from 'jose';

/** 127.0.0.0/8, ::1 and ::ffff:127.x. Not authentication: behind Caddy every public request arrives from loopback. */
declare function isLoopback(address: string | null | undefined): boolean;
/** Which forwarding headers `clientIp` believes.
 *  - 'none' (default): none. The socket address is the client. Right when the app is reached directly.
 *  - 'proxy': the rightmost `X-Forwarded-For` hop, which the nearest proxy appended itself. Use it
 *    when exactly one proxy you control sits in front of the app and no client can reach the app
 *    except through it.
 *  - 'cloudflare': `cf-connecting-ip`, then as 'proxy'. Use it only when every request really comes
 *    through Cloudflare (the origin refuses other traffic), or the header can be forged. */
type TrustProxy = 'none' | 'proxy' | 'cloudflare';
interface ClientIpOptions {
    trust?: TrustProxy;
}
/** The address a limiter should key on, or null when the request has none (no trusted header and
 *  no socket address). Callers that rate limit must still count a null request: the session
 *  routes in hono.ts put every address-less request into one shared bucket.
 *  'none' returns the socket address as is (a loopback peer too: behind a local proxy, set
 *  `trust`). 'proxy' returns the rightmost X-Forwarded-For hop, else the socket address.
 *  'cloudflare' returns cf-connecting-ip (trimmed, at most 64 chars, no comma), else as 'proxy'. */
declare function clientIp(get: (name: string) => string | null | undefined, remoteAddress?: string | null, opts?: ClientIpOptions): string | null;

interface CrossSiteOptions {
    /** Origins besides the request's own that may send writes, like 'https://start.nish.software'. */
    allowedOrigins?: Iterable<string>;
}
/** True when a POST, PUT, PATCH or DELETE (any method but GET, HEAD and OPTIONS) came from a page on
 *  another origin. Another *.nish.software subdomain counts: SameSite=Lax session cookies ride along
 *  from those, so the cookie alone does not stop them.
 *  - `Sec-Fetch-Site: same-origin` or `none` passes; `same-site` or `cross-site` passes only with an
 *    Origin in allowedOrigins.
 *  - No Sec-Fetch-Site (an older browser): an Origin must match the Host header or allowedOrigins.
 *  - Neither header: not a browser page (curl, a server, the inbox and MCP callers), so it passes. */
declare function isCrossSiteWrite(method: string, header: (name: string) => string | null | undefined, opts?: CrossSiteOptions): boolean;

type AuthMode = 'password' | 'both' | 'google';
type AuthErrorCode = 'state' | 'denied' | 'unverified' | 'google' | 'config' | 'disabled' | 'sso' | 'mismatch' | 'rate' | 'refused';
interface Identity {
    /** base64url(HMAC-SHA256(NISH_UID_KEY, sub)).slice(0, 22); for password sessions: the uid of 'owner:' + ownerEmail. */
    uid: string;
    /** Google subject; null for password sessions. Never sent to the browser. */
    sub: string | null;
    /** The token's nonce, one per sign-in; 'password' for a password session. Never sent to the browser. */
    sid: string;
    /** Sign-in time in seconds (0 for a password session). */
    iat: number;
    /** Expiry of the identity token in seconds (0 for a password session). */
    exp: number;
    /** Lowercased. */
    email: string;
    name: string | null;
    picture: string | null;
    roles: string[];
    grants: string[];
    owner: boolean;
    via: 'google' | 'password' | 'dev';
}
/** What the browser gets: the identity without the subject and the session id. */
type IdentityView = Omit<Identity, 'sub' | 'sid'>;
interface MeData {
    /** A valid, not disabled session exists. */
    authed: boolean;
    /** authed and the identity holds the app's access grant. */
    access: boolean;
    mode: AuthMode;
    /** Which sign-in options to show to this request. */
    signIn: {
        google: boolean;
        password: boolean;
    };
    /** A hint cookie exists, so the UI may try silent sign-in once. */
    hint: boolean;
    user: IdentityView | null;
    reason?: 'disabled' | 'no_access';
}
type AuthEvent = {
    type: 'auth.sign_in';
    app: string;
    uid: string;
    sub: string;
    sid: string;
    email: string;
    via: Identity['via'];
    listed: boolean;
    silent: boolean;
} | {
    type: 'auth.sign_in_failed';
    app: string;
    code: AuthErrorCode;
    email?: string;
} | {
    type: 'auth.sign_out';
    app: string;
    uid: string;
    sub: string | null;
    sid: string;
} | {
    type: 'auth.denied';
    app: string;
    uid: string;
    email: string;
    grant: string;
};

interface AuthConfig {
    clientId: string;
    clientSecret: string;
    ownerEmail: string;
    rolesFile: string;
    uidKey: string;
}
type AuthConfigResult = {
    ok: true;
    value: AuthConfig;
} | {
    ok: false;
    missing: string[];
};
/** Where the Windows PC keeps the shared auth file. */
declare const DEFAULT_AUTH_FILE = "C:\\Apps\\.auth\\auth.env";
/** One `KEY=VALUE` per line. `#` starts a comment line, there are no quotes or escapes, CRLF is fine, and a byte
 *  order mark is dropped. The value is everything after the first `=`, trimmed. */
declare function parseAuthEnv(text: string): Record<string, string>;
/** The parsed file, or null when it cannot be read. */
declare function readAuthFile(path: string): Record<string, string> | null;
/** `NISH_AUTH_FILE`, else the Windows default on win32, else null. */
declare function authFilePath(env?: NodeJS.ProcessEnv): string | null;
/** Every setting that is present: the auth file's values, with non-empty values in `env` winning. */
declare function authConfigFromEnv(env?: NodeJS.ProcessEnv): Partial<AuthConfig>;
/** Checks a set of settings. `missing` names every absent variable; a `NISH_UID_KEY` shorter than 64 hex chars
 *  (or not hex) is named there too. The owner email comes back lowercased. */
declare function checkAuthConfig(c: Partial<AuthConfig>): AuthConfigResult;
/** Reads the shared auth file (see `authFilePath`), lets `env` override it, and checks the five settings. */
declare function loadAuthConfig(env?: NodeJS.ProcessEnv): AuthConfigResult;

interface Limiter {
    /** Counts one attempt for key and says whether it may go ahead: true for the first `max`
     *  attempts inside the current window, false after. Synchronous, so check it before any
     *  `await` and parallel requests cannot all pass. When the table is full, expired keys go first,
     *  then the oldest unlocked keys, then the oldest locked keys, so a flood of locked keys can
     *  never lock out a new client. */
    hit(key: string, now?: number): boolean;
    /** False once `max` failures happened inside the current window for key. */
    allowed(key: string, now?: number): boolean;
    /** Records a failure. A missing or expired entry restarts at 1 with reset = now + windowMs. */
    fail(key: string, now?: number): void;
    reset(key: string): void;
    readonly size: number;
}
declare function createLimiter(o?: {
    max?: number;
    windowMs?: number;
    cap?: number;
}): Limiter;

interface RolesFile {
    version: 1;
    /** role name -> grants. 'owner' is implicit ('*') and may not be redefined. 'guest' applies to any verified
     *  Google account that is not in `users` (and to listed users on top of their own roles). */
    roles: Record<string, string[]>;
    /** Keys are lowercased emails. */
    users: Record<string, RolesUser>;
}
interface RolesUser {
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
declare const GRANT_RE: RegExp;
declare const MAX_ROLES_BYTES: number;
type RolesParse = {
    ok: true;
    value: RolesFile;
} | {
    ok: false;
    error: string;
};
/** Validates the text of a roles file. The size is checked before the text is parsed. */
declare function parseRolesFile(text: string): RolesParse;
interface ResolvedGrants {
    roles: string[];
    grants: string[];
    listed: boolean;
    disabled: boolean;
}
/** The roles and grants of `email`. The owner (lowercased match) ignores the file entirely. A listed user gets
 *  the union of their roles' grants, their own grants and the guest role's. An unlisted user gets only guest's. */
declare function resolveGrants(file: RolesFile | null, email: string, ownerEmail: string): ResolvedGrants;
/** True when any grant is `*`, equals `required`, or is `<prefix>:*` and `required` starts with `<prefix>:`. */
declare function hasGrant(grants: readonly string[], required: string): boolean;
interface RolesStore {
    /** The last good roles file, or null when there never was one (or the file is gone). */
    current(): RolesFile | null;
    /** The error of the file as it is now, or null when it is fine. */
    lastError(): string | null;
    resolve(email: string): ResolvedGrants;
}
/** Reads `file` and reloads it when it changes. The file is stat-ed at most once per 2000 ms (measured with `now`)
 *  and re-read only when its mtime or size changed. A missing file gives `null` (only the owner resolves to
 *  grants); an invalid one keeps the last good copy. Each problem is logged once. */
declare function createRolesStore(o: {
    file: string;
    ownerEmail: string;
    log?: (line: string) => void;
    now?: () => number;
}): RolesStore;

declare const SESSION_DAYS = 30;
/** The shortest session secret accepted, in bytes. */
declare const MIN_SECRET_BYTES = 32;
/** Throws when the secret is empty or shorter than 32 bytes.
 *  `v1.<expires s>.<24 hex nonce>.<base64url hmac-sha256 of the first three parts>` */
declare function createSessionToken(secret: string, now?: number, days?: number): string;
interface VerifyOptions {
    now?: number;
    legacyHex?: boolean;
}
/** v1 as above. With legacyHex also job-apps' `v1.<exp>.<hex hmac>` (3 parts) and
 *  `v2.<exp>.<nonce>.<hex hmac>`; hex hmac is over every part but the last joined by '.'.
 *  False for: empty secret, missing token, wrong part count or prefix, non-finite or past expiry,
 *  signature length mismatch. Constant-time compare (timingSafeEqual on equal-length buffers). */
declare function verifySessionToken(secret: string, token: string | null | undefined, opts?: VerifyOptions): boolean;
/** sha256 both sides, timingSafeEqual. An exact match by default: no trimming, case matters.
 *  caseInsensitive: true trims and lowercases both sides first. Always false when expected is ''. */
declare function passwordMatches(expected: string, provided: string, opts?: {
    caseInsensitive?: boolean;
}): boolean;
/** Value of cookie `name` in a Cookie header, or undefined. Splits on ';', trims, first match wins,
 *  decodeURIComponent in try/catch (raw value on failure). */
declare function readCookie(header: string | null | undefined, name: string): string | undefined;
interface SessionAuth {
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
interface SessionAuthOptions {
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
declare function createSessionAuth(o: SessionAuthOptions): SessionAuth;

declare const GOOGLE_AUTHORIZE = "https://accounts.google.com/o/oauth2/v2/auth";
declare const GOOGLE_TOKEN = "https://oauth2.googleapis.com/token";
declare const GOOGLE_JWKS = "https://www.googleapis.com/oauth2/v3/certs";
declare const GOOGLE_ISSUERS: string[];
/** Where the gate service takes access requests (phase 5). */
declare const GATE_ACCESS_REQUESTS = "http://127.0.0.1:8812/api/access-requests";
interface AuthRequest {
    /** Full request URL (scheme from the app's `secure` decision). */
    url: URL;
    /** Lowercase header names. */
    header(name: string): string | undefined;
    remoteAddress: string | null | undefined;
    /** True on the live site (behind Caddy and Cloudflare HTTPS). */
    secure: boolean;
}
interface AuthResponse {
    /** 200, 204, 302, 400, 401, 403, 404, 429, 502. */
    status: number;
    /** Location, Cache-Control, Referrer-Policy, Content-Type. */
    headers: Record<string, string>;
    /** Complete Set-Cookie values, in order. */
    cookies: string[];
    /** JSON body when the status has one. */
    body?: unknown;
}
interface GoogleAuthOptions {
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
    onSignIn?: (identity: Identity, ctx: {
        sub: string;
        sid: string;
    }) => void | Promise<void>;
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
    fetch?: typeof fetch;
    jwks?: JWTVerifyGetKey;
    now?: () => number;
    endpoints?: {
        authorize?: string;
        token?: string;
    };
}
interface GoogleAuth {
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
/** A loopback peer, none of the proxy headers, and a Host header (and request URL) naming this machine:
 *  `127.0.0.1`, `localhost` or `[::1]`, with or without a port. Behind Caddy every public request has
 *  `x-forwarded-for`, and the Host check refuses a page on another name that resolves to 127.0.0.1 (DNS
 *  rebinding), so this is true only for a request made on the PC itself. */
declare function isDirectLocal(req: AuthRequest): boolean;
/** The return path to remember, or '/' when it is not a safe same-site path. */
declare function safeReturnPath(raw: string | null | undefined): string;
declare function createGoogleAuth(o: GoogleAuthOptions): GoogleAuth;

/** How loud an event is: `info` is listed only, `normal` is pushed, `urgent` is pushed even in quiet hours. */
type InboxSeverity = 'info' | 'normal' | 'urgent';
/** Which list the Inbox page shows. */
type InboxView = 'open' | 'snoozed' | 'handled';
/** Flat extra data attached to an event. */
type InboxData = Record<string, string | number | boolean | null>;
/** A button on an inbox item. Tapping it makes the inbox service POST an {@link InboxActionCall} to `target`,
 *  server to server, and records the outcome on the item. */
interface InboxAction {
    /** Unique within the event, matching /^[a-z0-9][a-z0-9-]{0,31}$/, for example 'retry' or 'approve'. */
    id: string;
    /** Button text, trimmed, 1-40 characters. Longer text is cut to 39 plus an ellipsis. */
    label: string;
    /** Always 'POST'. May be left out when sending. */
    method: 'POST';
    /** Loopback only: `http://127.0.0.1:<port>/path`, with an explicit port, no credentials and no #hash. Up to 2000 characters. */
    target: string;
}
/** The outcome of the last action run on an item. */
interface InboxActionResult {
    /** Which action ran. */
    actionId: string;
    /** True when the target answered 2xx; the item is then handled by the user. */
    ok: boolean;
    /** The target's HTTP status, or null on a timeout or network error. */
    status: number | null;
    /** What went wrong, or null on success. */
    error: string | null;
    /** When it ran, ISO. */
    at: string;
}
/** The JSON body the inbox service POSTs to an action's target, with the header `X-Inbox-Action: 1`.
 *  Answer 2xx within {@link INBOX_ACTION_TIMEOUT_MS} for success; anything else is recorded as a failure. */
interface InboxActionCall {
    /** The inbox item's id. */
    itemId: number;
    /** Which action was tapped. */
    actionId: string;
    /** The item's source. */
    source: string;
    /** The item's kind. */
    kind: string;
    /** The item's dedupeKey, or null. */
    dedupeKey: string | null;
    /** The item's extra data, or null. */
    data: InboxData | null;
}
/** Header the inbox service sends on every action call, with the value '1'. */
declare const INBOX_ACTION_HEADER = "X-Inbox-Action";
/** How long the inbox service waits for an action's target before recording a timeout. */
declare const INBOX_ACTION_TIMEOUT_MS = 8000;
/** What a producer sends. `source` is filled in by the client. */
interface InboxEventInput {
    /** Which app sent it, matching /^[a-z0-9][a-z0-9-]{0,31}$/. */
    source: string;
    /** What happened, matching /^[a-z0-9][a-z0-9-]{0,47}$/, for example 'price-drop' or 'run-failed'. */
    kind: string;
    /** Headline, trimmed, 1-140 characters. Longer text is cut to 139 plus an ellipsis. */
    title: string;
    /** Details, trimmed, up to 2000 characters. Longer text is cut to 1999 plus an ellipsis; an empty string becomes null. */
    body?: string;
    /** Link opened when the notification or item is tapped. http: or https:, up to 2000 characters. */
    url?: string;
    /** Defaults to 'normal'. */
    severity?: InboxSeverity;
    /** Repeats with the same source and dedupeKey merge into the open item. 1-200 characters. */
    dedupeKey?: string;
    /** True marks the open item with this dedupeKey handled by the source. Needs dedupeKey. */
    resolve?: boolean;
    /** ISO 8601 time the event happened. Defaults to now; future times are clamped to now. */
    occurredAt?: string;
    /**
     * Flat extra data, JSON-encoded at most 4096 bytes. Only data.actionToken (ACTION_TOKEN_FIELD) is private
     * (stripped before the browser and /api/v1 see the item); every other key is visible in the inbox UI and API.
     * /ingest trusts every local caller, so action routes must verify actionToken (actionTokenMatches) on every call.
     */
    data?: InboxData;
    /** Up to 3 buttons shown on the item, ids unique. A repeat with the same dedupeKey replaces them. */
    actions?: Array<Omit<InboxAction, 'method'> & {
        method?: 'POST';
    }>;
}
/** A validated event (defaults applied). */
interface InboxEvent extends Required<Pick<InboxEventInput, 'source' | 'kind' | 'title' | 'severity' | 'occurredAt'>> {
    /** Details, or null when none. */
    body: string | null;
    /** Link, or null when none. */
    url: string | null;
    /** Merge key, or null when the event never merges. */
    dedupeKey: string | null;
    /** True when this event resolves the open item with the same dedupeKey. */
    resolve: boolean;
    /** Extra data, or null when none. */
    data: InboxData | null;
    /** Buttons, or null when none. */
    actions: InboxAction[] | null;
}
/** What the service did with an event. */
type InboxIngestAction = 'created' | 'updated' | 'resolved' | 'ignored';
/** What the service returns to the page. Times are ISO strings. */
interface InboxItem {
    /** Row id. */
    id: number;
    /** Which app sent it. */
    source: string;
    /** What happened. */
    kind: string;
    /** Headline. */
    title: string;
    /** Details, or null. */
    body: string | null;
    /** Link, or null. */
    url: string | null;
    /** Current severity (the highest seen while open). */
    severity: InboxSeverity;
    /** How many events merged into this item. */
    count: number;
    /** When the item was first created. */
    createdAt: string;
    /** When the item last changed. */
    updatedAt: string;
    /** When the latest event happened. */
    occurredAt: string;
    /** When the item was handled, or null while open. */
    handledAt: string | null;
    /** Who handled it, or null while open. */
    handledBy: 'user' | 'source' | 'expired' | null;
    /** When a snoozed item comes back, or null. */
    snoozedUntil: string | null;
    /** Extra data, or null. */
    data: InboxData | null;
    /** Buttons from the latest event. The service always sends this ([] when none); optional for older services. */
    actions?: InboxAction[];
    /** The last action run on this item, or null. */
    lastAction?: InboxActionResult | null;
}
/** Inbox settings, editable on the page. */
interface InboxSettings {
    /** IANA time zone used for quiet hours and the digest. */
    timezone: string;
    /** Normal pushes are held between start and end; urgent ones still go. Times are 'HH:MM' 24h. */
    quietHours: {
        enabled: boolean;
        start: string;
        end: string;
    };
    /** One summary push a day at `time` ('HH:MM' 24h). */
    digest: {
        enabled: boolean;
        time: string;
    };
    /** Sources that never push. */
    mutedSources: string[];
}
/** Settings used until they are changed on the Inbox page. */
declare const INBOX_DEFAULT_SETTINGS: InboxSettings;
/** Display names for known sources; unknown ids show as-is. */
declare const INBOX_SOURCE_LABELS: Record<string, string>;
/** One page of the item list plus counts for the tabs and source filter. */
interface InboxListResponse {
    /** Items in the requested view, newest first. */
    items: InboxItem[];
    /** Pass back to fetch the next page, or null at the end. */
    nextCursor: string | null;
    /** Item counts per view, and open items that are urgent. */
    counts: {
        open: number;
        snoozed: number;
        handled: number;
        urgent: number;
    };
    /** Every source with any item in the last 30 days, with its open count for the current view filter. */
    sources: Array<{
        id: string;
        open: number;
    }>;
}

/** A service token as the settings page sees it: never the hash. */
interface ServiceTokenView {
    id: string;
    name: string;
    scopes: string[];
    created: string;
    source: 'file' | 'env';
    revoked: boolean;
    revokedAt?: string;
}

interface ServiceTokenEntry {
    id: string;
    name: string;
    scopes: string[];
    /** sha256 (hex) of the raw token. */
    sha256: string;
    created: string;
}
type VerifyResult = {
    ok: true;
    entry: ServiceTokenEntry;
} | {
    ok: false;
    status: 401 | 403;
};
interface ServiceTokens {
    verify(authorization: string | undefined, scope: string): VerifyResult;
    /** The entries without their hashes, for a settings page or a `whoami`. */
    list(): Array<Omit<ServiceTokenEntry, 'sha256'>>;
}
declare const hashServiceToken: (token: string) => string;
/** A new raw token for `app` (lowercase letters, digits, dashes). Store only its hash in the app. */
declare function mintServiceToken(app: string): {
    token: string;
    sha256: string;
};
/**
 * Loads entries from `file` (missing file = no entries) and from `env` (the SERVICE_TOKENS value).
 * Read once at startup; a deploy restarts the app, which is when the file changes.
 */
declare function loadServiceTokens(o?: {
    file?: string;
    env?: string;
}): ServiceTokens;
interface RevokedToken {
    sha256: string;
    id: string;
    at: string;
}
interface RevocationStore {
    load(): RevokedToken[];
    save(list: RevokedToken[]): void;
}
/** JSON file store: missing file = []; any other read error throws (fail closed); invalid JSON or
 *  shape = warn once, file renamed to `<file>.bad-<timestamp>`, and every 64-hex hash found in it stays
 *  revoked (a corrupt, unparseable file with none to find, or a failed rename, throws and the file stays);
 *  invalid records without a readable hash are kept and written back unchanged on save.
 *  save writes `<file>.tmp` then renames, creating the directory. File shape:
 *  { "version": 1, "revoked": RevokedToken[] }. */
declare function jsonRevocationStore(file: string): RevocationStore;
interface ManagedServiceTokens extends ServiceTokens {
    /** Every entry (file first, then env) with its revoked state. */
    views(): ServiceTokenView[];
    /** Revokes every current entry with this id. Returns false when no entry has it.
     *  Idempotent: an already revoked entry keeps its first `at`. */
    revoke(id: string): boolean;
}
declare function loadManagedServiceTokens(o: {
    file?: string;
    env?: string;
    revocations: RevocationStore | string;
    now?: () => Date;
}): ManagedServiceTokens;
declare function createServiceTokens(entries: ServiceTokenEntry[]): ServiceTokens;
/**
 * Header-only check for a request made straight to the app: Host is 127.0.0.1, localhost or
 * [::1] with the app's port, there are no proxy headers and no Origin (browsers never get in).
 * Every header is client-controlled, so this does not prove the socket peer is loopback.
 * @deprecated Checks only headers; prefer isDirectCall, which also checks the socket peer.
 */
declare function isDirectLoopback(get: (name: string) => string | undefined, port: number): boolean;
/** Framework-free check: the status and body a guard should answer with, or null to continue.
 *  Apps should pass `remoteAddress`, the socket peer (hono: `remoteAddressOf(c)`): when the property is present
 *  the request is also refused with 403 unless the peer is 127.0.0.1, ::1 or ::ffff:127.0.0.1 (null or empty is
 *  refused). Omitting it keeps the old header-only check. */
declare function checkServiceRequest(get: (name: string) => string | undefined, o: {
    tokens: ServiceTokens;
    scope: string;
    port: number;
    remoteAddress?: string | null;
}): {
    status: 401 | 403;
    error: string;
} | null;

interface SpaOptions {
    dir: string;
    index?: string;
    immutable?: string[];
    maxAge?: number;
    notBuilt?: string;
    /** Sends `X-Frame-Options: SAMEORIGIN` unless false (for an app that is meant to be framed). */
    frameOptions?: false;
    /** Sends a Content-Security-Policy on HTML answers. Off by default. 'strict' or an object builds
     *  default-src 'self'; script-src 'self' <sha256 of every inline <script> in the HTML>; style-src 'self' 'unsafe-inline'; img-src 'self' data: <img>; connect-src 'self' <connect>; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self' (or <frameAncestors>).
     *  frame, media and worker add frame-src, media-src and worker-src with exactly the sources given
     *  (pass "'self'" to allow same-origin frames); left out, the directive is not sent and those loads
     *  fall back to default-src 'self'.
     *  reportOnly sends Content-Security-Policy-Report-Only instead, to try a policy first. */
    csp?: 'strict' | SpaCspOptions;
}
/** The object form of `SpaOptions.csp`. Every source is checked: one with `;`, `,` or a line break throws. */
interface SpaCspOptions {
    /** Extra connect-src sources after 'self'. */
    connect?: string[];
    /** Extra img-src sources after 'self' data:. */
    img?: string[];
    /** Extra script-src sources after 'self' and the inline script hashes. */
    script?: string[];
    /** frame-src sources, sent only when given (e.g. ["'self'"] for a same-origin frame). */
    frame?: string[];
    /** media-src sources, sent only when given. */
    media?: string[];
    /** worker-src sources, sent only when given. */
    worker?: string[];
    /** frame-ancestors sources. Default 'self'. */
    frameAncestors?: string[];
    /** Send Content-Security-Policy-Report-Only instead. */
    reportOnly?: boolean;
}
/**
 * Serves a built single-page app: files under `dir`, the index for any other extensionless path.
 *
 * `csp` adds a Content-Security-Policy to HTML answers only. Every inline script in the HTML being
 * served is hashed automatically, so the theme-init script that nishThemeInit() injects into the
 * built index.html is allowed without copying its hash. An app that uses the nonce placeholder
 * setup (`__NISH_CSP_NONCE__`) should leave `csp` off and send its own header.
 */
declare function createSpaHandler(o: SpaOptions): (req: Request) => Promise<Response>;

export { DEFAULT_AUTH_FILE as D, MAX_ROLES_BYTES as N, MIN_SECRET_BYTES as O, SESSION_DAYS as Z, authConfigFromEnv as a5, authFilePath as a6, checkAuthConfig as a7, checkServiceRequest as a8, clientIp as a9, createGoogleAuth as aa, createLimiter as ab, createRolesStore as ac, createServiceTokens as ad, createSessionAuth as ae, createSessionToken as af, createSpaHandler as ag, hasGrant as ah, hashServiceToken as ai, isCrossSiteWrite as aj, isDirectLocal as ak, isDirectLoopback as al, isLoopback as am, jsonRevocationStore as an, loadAuthConfig as ao, loadManagedServiceTokens as ap, loadServiceTokens as aq, mintServiceToken as ar, parseAuthEnv as as, parseRolesFile as at, passwordMatches as au, readAuthFile as av, readCookie as aw, resolveGrants as ax, safeReturnPath as ay, verifySessionToken as az, GATE_ACCESS_REQUESTS as o, GOOGLE_AUTHORIZE as p, GOOGLE_ISSUERS as q, GOOGLE_JWKS as r, GOOGLE_TOKEN as s, GRANT_RE as t, INBOX_ACTION_HEADER as v, INBOX_ACTION_TIMEOUT_MS as w, INBOX_DEFAULT_SETTINGS as x, INBOX_SOURCE_LABELS as y };
export type { ServiceTokenView as $, AuthRequest as A, InboxActionResult as B, CrossSiteOptions as C, InboxItem as E, InboxListResponse as F, GoogleAuth as G, InboxSettings as H, Identity as I, InboxSeverity as J, InboxView as K, Limiter as L, ManagedServiceTokens as M, MeData as P, RevocationStore as Q, ResolvedGrants as R, SessionAuth as S, TrustProxy as T, RevokedToken as U, RolesFile as V, RolesParse as W, RolesStore as X, RolesUser as Y, ServiceTokenEntry as _, InboxActionCall as a, ServiceTokens as a0, SessionAuthOptions as a1, SpaCspOptions as a2, VerifyOptions as a3, VerifyResult as a4, InboxData as b, AuthResponse as c, SpaOptions as d, InboxEventInput as e, InboxIngestAction as f, InboxEvent as g, InboxAction as h, AuthConfig as i, AuthConfigResult as j, AuthErrorCode as k, AuthEvent as l, AuthMode as m, ClientIpOptions as n, GoogleAuthOptions as u, IdentityView as z };

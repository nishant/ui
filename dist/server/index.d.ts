import { e as InboxEventInput, f as InboxIngestAction, g as InboxEvent, h as InboxAction, a as InboxActionCall, b as InboxData } from '../spa-DNYbVRt0.js';
export { i as AuthConfig, j as AuthConfigResult, k as AuthErrorCode, l as AuthEvent, m as AuthMode, A as AuthRequest, c as AuthResponse, n as ClientIpOptions, C as CrossSiteOptions, D as DEFAULT_AUTH_FILE, o as GATE_ACCESS_REQUESTS, p as GOOGLE_AUTHORIZE, q as GOOGLE_ISSUERS, r as GOOGLE_JWKS, s as GOOGLE_TOKEN, t as GRANT_RE, G as GoogleAuth, u as GoogleAuthOptions, v as INBOX_ACTION_HEADER, w as INBOX_ACTION_TIMEOUT_MS, x as INBOX_DEFAULT_SETTINGS, y as INBOX_SOURCE_LABELS, I as Identity, z as IdentityView, B as InboxActionResult, E as InboxItem, F as InboxListResponse, H as InboxSettings, J as InboxSeverity, K as InboxView, L as Limiter, N as MAX_ROLES_BYTES, O as MIN_SECRET_BYTES, M as ManagedServiceTokens, P as MeData, R as ResolvedGrants, Q as RevocationStore, U as RevokedToken, V as RolesFile, W as RolesParse, X as RolesStore, Y as RolesUser, Z as SESSION_DAYS, _ as ServiceTokenEntry, $ as ServiceTokenView, a0 as ServiceTokens, S as SessionAuth, a1 as SessionAuthOptions, a2 as SpaCspOptions, d as SpaOptions, T as TrustProxy, a3 as VerifyOptions, a4 as VerifyResult, a5 as authConfigFromEnv, a6 as authFilePath, a7 as checkAuthConfig, a8 as checkServiceRequest, a9 as clientIp, aa as createGoogleAuth, ab as createLimiter, ac as createRolesStore, ad as createServiceTokens, ae as createSessionAuth, af as createSessionToken, ag as createSpaHandler, ah as hasGrant, ai as hashServiceToken, aj as isCrossSiteWrite, ak as isDirectLocal, al as isDirectLoopback, am as isLoopback, an as jsonRevocationStore, ao as loadAuthConfig, ap as loadManagedServiceTokens, aq as loadServiceTokens, ar as mintServiceToken, as as parseAuthEnv, at as parseRolesFile, au as passwordMatches, av as readAuthFile, aw as readCookie, ax as resolveGrants, ay as safeReturnPath, az as verifySessionToken } from '../spa-DNYbVRt0.js';
import 'jose';

/** Folder `up` levels above the directory of `importMetaUrl` (dist/server/env.js, up 2 = repo root). */
declare function appRoot(importMetaUrl: string, up?: number): string;
/** Reads <root>/<file> (default '.env') when it exists, parsed with node:util parseEnv; sets only keys
 *  not already in process.env (the environment wins). Then throws
 *  Error(`${missing.join(' and ')} must be set - see .env.example`) when any `required` key is
 *  empty or unset. Returns the absolute path it read, or null. */
declare function loadAppEnv(o: {
    root: string;
    file?: string;
    required?: string[];
}): string | null;
/** Positive finite number from an env string, else fallback. */
declare function envNumber(value: string | undefined, fallback: number): number;

interface ProcessHandlerOptions {
    name: string;
    log?: (line: string) => void;
    server?: {
        close(cb?: (err?: Error) => void): unknown;
        closeAllConnections?: () => void;
    };
    onShutdown?: () => void | Promise<void>;
    graceMs?: number;
    exit?: (code: number) => void;
}
type Handle = {
    shutdown(signal: string): Promise<void>;
};
/** Installs once per process (a second call returns the first handle):
 *  - unhandledRejection: log `unhandled rejection: <stack or String(reason)>`, keep running.
 *  - uncaughtException: log `uncaught exception: <stack>`, then exit(1) (the supervisor restarts).
 *  - SIGINT, SIGTERM: shutdown(signal). Not SIGBREAK: a task stop sends CTRL+BREAK and the
 *    supervisor reads the child's 0xC000013A exit as "stopping"; a graceful exit 0 would be restarted.
 *  shutdown: runs once; logs `got <signal>, shutting down`; server.close(); closeAllConnections?.();
 *  awaits onShutdown (errors logged as `shutdown hook failed: <msg>`); exit(0). A graceMs timer
 *  (unref'd) logs `forced exit after <graceMs> ms` and exits 0 if that has not finished. */
declare function installProcessHandlers(o: ProcessHandlerOptions): Handle;
/** For any framework's error hook: logs `<method> <path> failed: <stack>` and returns the generic
 *  body. Never puts err.message in the response. */
declare function errorResponse(err: unknown, req: {
    method: string;
    path: string;
}, log?: (line: string) => void): {
    status: 500;
    body: {
        error: string;
    };
};

/** The one script the frame runs, as `sandboxFrameDocument()` inlines it. It posts
 *  `{ nishFrame: 1, h }` (the document height) on load and on resize, and on a click inside an
 *  `a[href]` prevents the navigation and posts `{ nishFrame: 1, link }`. It reads nothing else from
 *  the page. */
declare const SANDBOX_FRAME_SCRIPT: string;
interface SandboxFrameDocumentOptions {
    /** The untrusted HTML, as stored. It is not changed: the policy does the blocking. */
    html: string;
    /** Allow images from any https: URL (a sender the owner trusts). Default false: only data: URLs. */
    remoteImages?: boolean;
    /** Extra img-src sources, e.g. one host. Each is checked: `;`, `,` or a line break throws. */
    imgSources?: string[];
}
interface SandboxFrameDocument {
    /** The document: a charset meta, a no-referrer meta, the frame script and a default style, then the HTML. */
    body: string;
    /** Content-Type, Content-Security-Policy (with the frame script's sha256), Referrer-Policy,
     *  X-Content-Type-Options and Cache-Control: no-store. Send them all with `body`. */
    headers: Record<string, string>;
}
/**
 * Builds the answer for a SandboxFrame's `src`: the untrusted HTML behind a policy of
 * `sandbox allow-scripts`, `default-src 'none'`, only the frame script's hash in `script-src`,
 * inline styles, `img-src data:` (plus `https:` with `remoteImages`, and `imgSources`),
 * `font-src data:`, `form-action 'none'`, `base-uri 'none'` and `frame-ancestors 'self'`.
 * No script in the HTML runs, no form submits, nothing remote loads unless allowed, and the
 * frame can only be shown by a page on the same origin.
 */
declare function sandboxFrameDocument(o: SandboxFrameDocumentOptions): SandboxFrameDocument;

type HeaderBag = Headers | Record<string, string | string[] | undefined>;
/** The one shared "direct call to this app on this PC" check. True only when every rule holds:
 *  remoteAddress is 127.0.0.1, ::1 or ::ffff:127.0.0.1; header host === `127.0.0.1:${port}`;
 *  none of these headers is present: forwarded, via, x-real-ip, true-client-ip, cdn-loop, origin, and any name
 *  starting with x-forwarded- or cf-; no sec-fetch-* header (site, dest, user: browsers only) except
 *  sec-fetch-mode with the exact value 'cors', which Node's own fetch (undici) always sends.
 *  Header names compared lowercase; Headers and Node IncomingHttpHeaders both accepted. */
declare function isDirectCall(req: {
    headers: HeaderBag;
    remoteAddress: string | null | undefined;
    port: number;
}): boolean;

/** Whether `target` is an allowed action target: http://127.0.0.1 with an explicit port, no credentials,
 *  no #hash, at most 2000 characters. The inbox service re-checks this before every call. */
declare function isInboxActionTarget(target: unknown): target is string;
/** Validates a producer's event and applies defaults. Error strings are shown to producers as is. */
declare function parseInboxEvent(input: unknown): {
    ok: true;
    value: InboxEvent;
} | {
    ok: false;
    error: string;
};
/** Options for {@link createInboxClient}. */
interface InboxClientOptions {
    /** Which app is sending, for example 'trackers'. Same rules as `InboxEventInput.source`. */
    source: string;
    /** Service address. Defaults to `process.env.INBOX_URL`, then 'http://127.0.0.1:8805'; 'off' disables the client.
     *  A dev checkout (started by an npm script, NODE_ENV not 'production', no url and no INBOX_URL) is off too,
     *  so local runs and tests never post to the live inbox. */
    url?: string;
    /** Request timeout in milliseconds. Default 3000. */
    timeoutMs?: number;
    /** Replacement for `fetch`, for tests. */
    fetch?: typeof fetch;
    /** Where messages go. Default `console.warn` with the prefix '[inbox] '. */
    log?: (message: string) => void;
}
/** The outcome of one send. The client never throws; check `ok`. */
type InboxSendResult = {
    ok: true;
    id: number | null;
    action: InboxIngestAction;
} | {
    ok: false;
    error: string;
    queued: boolean;
};
/** A client bound to one source. */
interface InboxClient {
    /** Sends an event. Resolves with the result; network failures are queued and retried. */
    send(event: Omit<InboxEventInput, 'source'>): Promise<InboxSendResult>;
    /** Marks the open item with this dedupeKey handled by the source. Sends `{ kind: 'resolve', title: 'resolve', dedupeKey, resolve: true }`. */
    resolve(dedupeKey: string): Promise<InboxSendResult>;
    /** Retries the queue now; resolves when done. */
    flush(): Promise<void>;
    /** Number of queued events. */
    readonly pending: number;
}
/** Creates a client that sends events to the inbox service without ever throwing or blocking the caller's work. */
declare function createInboxClient(options: InboxClientOptions): InboxClient;

declare const INBOX_ACTION_PATH = "/api/inbox/action";
declare const ACTION_TOKEN_FIELD = "actionToken";
declare const inboxActionTarget: (port: number, path?: string) => string;

/** True only when isDirectCall holds (loopback peer, Host 127.0.0.1:port, no proxy/Origin/browser fetch-metadata
 *  headers; see isDirectCall for the full rules) and header x-inbox-action === '1'. */
declare function isInboxCall(req: {
    headers: HeaderBag;
    remoteAddress: string | null | undefined;
    port: number;
}): boolean;
/** The body as an InboxActionCall for `source`, or null: itemId a positive safe integer, actionId
 *  matching /^[a-z0-9][a-z0-9-]{0,31}$/, source === `source`, kind a string, dedupeKey null or a string of 1..200 chars with no control characters (below 0x20 or 0x7f),
 *  data a plain object or null (null becomes {}). */
declare function parseInboxActionCall(body: unknown, source: string): (InboxActionCall & {
    data: InboxData;
}) | null;
/** 32 random bytes, base64url. */
declare function newActionToken(): string;
/** sha256 hex (utf8). */
declare function hashActionToken(token: string): string;
/** Constant time. False when token is not a string of 1..128 chars, or storedHash is not 64 lowercase hex. */
declare function actionTokenMatches(token: unknown, storedHash: string | null | undefined): boolean;
/** An action button; throws Error(`not an inbox action target: ${target}`) when isInboxActionTarget fails. */
declare function inboxAction(id: string, label: string, target: string): InboxAction;

interface IdentityClaims {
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
type VerifiedIdentity = IdentityClaims & {
    /** The token's 24 hex nonce: the session id. */
    nonce: string;
    /** The token's expiry in seconds. */
    exp: number;
};
declare const IDENTITY_DAYS = 30;
declare const MAX_IDENTITY_TOKEN_BYTES = 1500;
/** `v2.<exp s>.<24 hex nonce>.<base64url(JSON claims)>.<base64url hmac-sha256 over the first four parts>`.
 *  `nonce` (24 hex) reuses a session id when a token is re-issued; without it a new one is made.
 *  Throws for a short secret, a bad nonce, bad claims or a token over 1500 bytes. */
declare function createIdentityToken(secret: string, claims: IdentityClaims, now?: number, days?: number, nonce?: string): string;
/** The claims plus `nonce` and `exp` (seconds), or null for anything wrong: part count, prefix, expiry, nonce,
 *  signature (constant time), JSON, or a claim of the wrong shape (including `i` outside [0, exp]). */
declare function verifyIdentityToken(secret: string, token: string | null | undefined, now?: number): VerifiedIdentity | null;
/** base64url(HMAC-SHA256(key, sub)).slice(0, 22): a stable id that does not reveal the Google subject. */
declare function uidOf(key: string, sub: string): string;

export { ACTION_TOKEN_FIELD, IDENTITY_DAYS, INBOX_ACTION_PATH, InboxAction, InboxActionCall, InboxData, InboxEvent, InboxEventInput, InboxIngestAction, MAX_IDENTITY_TOKEN_BYTES, SANDBOX_FRAME_SCRIPT, actionTokenMatches, appRoot, createIdentityToken, createInboxClient, envNumber, errorResponse, hashActionToken, inboxAction, inboxActionTarget, installProcessHandlers, isDirectCall, isInboxActionTarget, isInboxCall, loadAppEnv, newActionToken, parseInboxActionCall, parseInboxEvent, sandboxFrameDocument, uidOf, verifyIdentityToken };
export type { HeaderBag, IdentityClaims, InboxClient, InboxClientOptions, InboxSendResult, ProcessHandlerOptions, SandboxFrameDocument, SandboxFrameDocumentOptions, VerifiedIdentity };

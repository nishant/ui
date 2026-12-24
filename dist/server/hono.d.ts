import { Context, MiddlewareHandler, Handler, Env, Hono, ErrorHandler } from 'hono';
import { Identity, InboxActionCall, InboxData, SessionAuth, Limiter, TrustProxy, ManagedServiceTokens, AuthRequest, CrossSiteOptions, GoogleAuth, AuthResponse, SpaOptions } from './index.js';
import 'jose';

/** Node socket peer from @hono/node-server's c.env.incoming, else undefined. */
declare function remoteAddressOf(c: Context): string | undefined;
/** The client address for c (see clientIp), or null when there is none. `trust` defaults to 'none':
 *  forwarding headers are ignored and the socket address is used. */
declare function clientIpOf(c: Context, trust?: TrustProxy): string | null;
/** The limiter key of every request that has no address at all (no socket, nothing trusted). */
declare const NO_ADDRESS_KEY = "no-address";
/** secure picks the cookie (`__Host-<name>` when true); left out, the login's `secure` option is used, and
 *  without a mounted login the `__Host-` cookie when present, else the plain one. */
declare function isAuthed(c: Context, auth: SessionAuth, secure?: boolean): boolean;
declare function startSession(c: Context, auth: SessionAuth, secure: boolean): void;
/** Clears the session cookie; left out, secure follows the login's option, and without one both names are cleared. */
declare function endSession(c: Context, auth: SessionAuth, secure?: boolean): void;
/** 401 `{ error: message }` (default 'Log in to see this.') unless authed. `secure` as in isAuthed. */
declare function requireSession(auth: SessionAuth, opts?: {
    message?: string;
    secure?: boolean | ((c: Context) => boolean);
}): MiddlewareHandler;
interface LoginOptions {
    auth: SessionAuth;
    password: string | (() => string);
    limiter: Limiter;
    secure: boolean | ((c: Context) => boolean);
    /** Trims and lowercases both sides before comparing. Default false: an exact match. */
    caseInsensitive?: boolean;
    /** Which forwarding headers name the client for rate limiting. Default 'none': only the socket. */
    trustProxy?: TrustProxy;
    failDelayMs?: number;
    /** Failed logins allowed across every client inside windowMs before each further failure waits delayMs more (on top of failDelayMs). Adds delay, never locks anyone out. Off by default; for example { max: 200 } is 200 failures a minute. */
    failBudget?: {
        max: number;
        windowMs?: number;
        delayMs?: number;
    };
    messages?: {
        tooMany?: string;
        wrong?: string;
    };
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
declare function loginHandler(o: LoginOptions): Handler;
/** GET <base>/me -> { authed }, POST <base>/login -> loginHandler, POST <base>/logout -> endSession + { authed: false }. base default '/api'. */
declare function mountSessionRoutes<E extends Env>(app: Hono<E>, o: LoginOptions & {
    base?: string;
}): void;
/** app.use('*', crossSiteGuard()): isCrossSiteWrite -> 403 { error: message } (default
 *  'Cross-site request refused.'), before any route or login runs; everything else goes on. */
declare function crossSiteGuard(opts?: CrossSiteOptions & {
    message?: string;
}): MiddlewareHandler;
/** app.get('*', serveSpa(...)): createSpaHandler(o) on c.req.raw. */
declare function serveSpa(o: SpaOptions): Handler;
/** app.onError(...): an error with a getResponse() function (HTTPException) returns that response;
 *  anything else -> errorResponse(...) as JSON 500. */
declare function onErrorHandler(log?: (line: string) => void): ErrorHandler;
interface InboxActionRouteOptions {
    port: number;
    source: string;
    path?: string;
    verify(call: InboxActionCall & {
        data: InboxData;
    }): boolean | Promise<boolean>;
    run(call: InboxActionCall & {
        data: InboxData;
    }): {
        status: number;
        body: unknown;
    } | Promise<{
        status: number;
        body: unknown;
    }>;
    log(line: string): void;
    refused?: Record<string, unknown>;
}
/** POST <path>: not isInboxCall -> 401 refused (body unread); a body over 64 KB -> 413 (read no further);
 *  parseInboxActionCall null -> 400
 *  { error: `Not an inbox action from ${source}.` }; verify false -> log
 *  `inbox action <actionId>: refused (no current action token)` (no dedupeKey) and 401 refused;
 *  else run, log `inbox action <actionId> on <dedupeKey>: <status>`, answer c.json(body, status).
 *  Mount before any login middleware covering the path. */
declare function mountInboxAction<E extends Env>(app: Hono<E>, o: InboxActionRouteOptions): void;
interface ServiceTokenRouteOptions {
    tokens: ManagedServiceTokens;
    base?: string;
    log?: (line: string) => void;
}
/** GET <base> -> 200 { tokens: views() } with Cache-Control: no-store.
 *  POST <base>/:id/revoke -> 200 { tokens: views() } after revoke, logs
 *  `service token <id> revoked`; 404 { error: 'No service token with that id.' } when unknown.
 *  Mount behind the app's login (requireSession) and its cross-site write guard. */
declare function mountServiceTokenRoutes<E extends Env>(app: Hono<E>, o: ServiceTokenRouteOptions): void;
/** The context variables the Google sign-in guards set: `c.var.identity` (null when signed out). Pass it as
 *  the `Variables` of the app's Env to type `c.get('identity')`. */
type AuthVariables = {
    identity: Identity | null;
};
type SecureOption = boolean | ((c: Context) => boolean);
/** The framework-free request for c. `secure` is the app's decision (true on the live HTTPS site): it picks the
 *  `__Host-` cookie names, and the URL's scheme becomes https when it is true. */
declare function authRequestOf(c: Context, secure: boolean): AuthRequest;
/** Copies an AuthResponse onto c: status, headers, each cookie appended in order to Set-Cookie, and the JSON
 *  body when there is one (otherwise an empty body). */
declare function sendAuth(c: Context, r: AuthResponse): Response;
/** GET startPath, GET callbackPath, GET `${base}/me`, POST `${base}/logout`, POST `${base}/login` (only when
 *  `password` is given; 403 { error: 'Use Sign in with Google.' } when !passwordAllowed), POST /auth/dev
 *  (body { email }, at most 1 KB; 404 unless dev sign-in is on) and POST /auth/request-access (not registered
 *  when the auth was made with requestAccess: false). Mount after crossSiteGuard. base default '/api'. */
declare function mountGoogleAuth<E extends Env>(app: Hono<E>, auth: GoogleAuth, o: {
    secure: SecureOption;
    base?: string;
    password?: Omit<LoginOptions, 'auth'> & {
        auth: SessionAuth;
    };
}): void;
/** Sets c.var.identity (Identity | null). 401 { error: 'Sign in first.', reason: 'signed_out' } when null;
 *  403 { error: 'You do not have access to this.', reason: 'no_access', grant } when the grant is missing
 *  (and fires auth.denied). `secure` defaults to the value given to mountGoogleAuth for this auth (false if
 *  it was never mounted). */
declare function requireGrant(auth: GoogleAuth, grant: string, o?: {
    secure?: SecureOption;
}): MiddlewareHandler<{
    Variables: AuthVariables;
}>;
/** Like requireGrant with no grant: any signed-in user passes. */
declare function requireIdentity(auth: GoogleAuth, o?: {
    secure?: SecureOption;
}): MiddlewareHandler<{
    Variables: AuthVariables;
}>;

export { NO_ADDRESS_KEY, authRequestOf, clientIpOf, crossSiteGuard, endSession, isAuthed, loginHandler, mountGoogleAuth, mountInboxAction, mountServiceTokenRoutes, mountSessionRoutes, onErrorHandler, remoteAddressOf, requireGrant, requireIdentity, requireSession, sendAuth, serveSpa, startSession };
export type { AuthVariables, InboxActionRouteOptions, LoginOptions, ServiceTokenRouteOptions };

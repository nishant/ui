// src/server/client-ip.ts
function clientIp(get, remoteAddress, opts = {}) {
  const trust = opts.trust ?? "none";
  if (trust === "cloudflare") {
    const cf = get("cf-connecting-ip")?.trim();
    if (cf && cf.length <= 64 && !cf.includes(",")) return cf;
  }
  if (trust === "cloudflare" || trust === "proxy") {
    const xff = get("x-forwarded-for");
    if (xff) {
      const hop = xff.split(",").pop()?.trim();
      if (hop) return hop;
    }
  }
  return remoteAddress ? remoteAddress : null;
}

// src/server/cross-site.ts
var SAFE_METHODS = /* @__PURE__ */ new Set(["GET", "HEAD", "OPTIONS"]);
function originOf(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.origin : null;
  } catch {
    return null;
  }
}
function isCrossSiteWrite(method, header, opts = {}) {
  if (SAFE_METHODS.has(method.toUpperCase())) return false;
  const site = header("sec-fetch-site")?.toLowerCase() || void 0;
  if (site === "same-origin" || site === "none") return false;
  const rawOrigin = header("origin") || void 0;
  if (rawOrigin === void 0) return site !== void 0;
  const origin = originOf(rawOrigin);
  if (origin === null) return true;
  for (const allowed of opts.allowedOrigins ?? []) {
    if (originOf(allowed) === origin) return false;
  }
  if (site !== void 0) return true;
  const host = header("host")?.toLowerCase();
  return host === void 0 || new URL(origin).host !== host;
}

// src/server/inbox/action.ts
import { createHash, randomBytes, timingSafeEqual } from "crypto";

// src/server/direct-call.ts
var LOOPBACK_PEERS = /* @__PURE__ */ new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
var FORBIDDEN_HEADERS = ["forwarded", "via", "x-real-ip", "true-client-ip", "cdn-loop", "origin"];
var FORBIDDEN_PREFIXES = ["x-forwarded-", "cf-"];
function headerNames(headers) {
  if (typeof headers.forEach === "function" && typeof headers.get === "function") {
    const names = [];
    headers.forEach((_v, k) => names.push(k.toLowerCase()));
    return names;
  }
  return Object.entries(headers).filter(([, v]) => v !== void 0).map(([k]) => k.toLowerCase());
}
function headerValue(headers, name) {
  if (typeof headers.get === "function") return headers.get(name) ?? void 0;
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === name) return Array.isArray(v) ? v[0] : v;
  }
  return void 0;
}
function isDirectCall(req) {
  if (!req.remoteAddress || !LOOPBACK_PEERS.has(req.remoteAddress)) return false;
  if (headerValue(req.headers, "host") !== `127.0.0.1:${req.port}`) return false;
  for (const name of headerNames(req.headers)) {
    if (FORBIDDEN_HEADERS.includes(name)) return false;
    if (FORBIDDEN_PREFIXES.some((p) => name.startsWith(p))) return false;
    if (name.startsWith("sec-fetch-") && !(name === "sec-fetch-mode" && headerValue(req.headers, name) === "cors")) return false;
  }
  return true;
}

// src/server/inbox/action.ts
var INBOX_ACTION_PATH = "/api/inbox/action";
var ACTION_ID_RE = /^[a-z0-9][a-z0-9-]{0,31}$/;
function inboxHeader(headers) {
  if (typeof headers.get === "function") return headers.get("x-inbox-action") ?? void 0;
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === "x-inbox-action") return Array.isArray(v) ? v[0] : v;
  }
  return void 0;
}
function isInboxCall(req) {
  return isDirectCall(req) && inboxHeader(req.headers) === "1";
}
function validDedupeKey(k) {
  if (typeof k !== "string" || k.length < 1 || k.length > 200) return false;
  for (let i = 0; i < k.length; i++) {
    const c = k.charCodeAt(i);
    if (c < 32 || c === 127) return false;
  }
  return true;
}
function parseInboxActionCall(body, source) {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return null;
  const b = body;
  if (typeof b.itemId !== "number" || !Number.isSafeInteger(b.itemId) || b.itemId <= 0) return null;
  if (typeof b.actionId !== "string" || !ACTION_ID_RE.test(b.actionId)) return null;
  if (b.source !== source) return null;
  if (typeof b.kind !== "string") return null;
  if (b.dedupeKey !== null && !validDedupeKey(b.dedupeKey)) return null;
  const data = b.data;
  if (data !== null && data !== void 0 && (typeof data !== "object" || Array.isArray(data))) return null;
  return {
    itemId: b.itemId,
    actionId: b.actionId,
    source,
    kind: b.kind,
    dedupeKey: b.dedupeKey,
    data: data ?? {}
  };
}

// src/server/process.ts
function describe(err) {
  return err instanceof Error ? err.stack ?? err.message : String(err);
}
function errorResponse(err, req, log = (line) => console.error(line)) {
  log(`${req.method} ${req.path} failed: ${describe(err)}`);
  return { status: 500, body: { error: "Something went wrong." } };
}

// src/server/session.ts
import { createHmac, createHash as createHash2, randomBytes as randomBytes2, scryptSync, timingSafeEqual as timingSafeEqual2 } from "crypto";
function passwordMatches(expected, provided, opts = {}) {
  if (typeof expected !== "string" || typeof provided !== "string" || expected === "") return false;
  const fold = opts.caseInsensitive ?? false;
  const a = fold ? expected.trim().toLowerCase() : expected;
  const b = fold ? provided.trim().toLowerCase() : provided;
  const ha = createHash2("sha256").update(a).digest();
  const hb = createHash2("sha256").update(b).digest();
  return timingSafeEqual2(ha, hb);
}

// src/server/spa.ts
import { createHash as createHash3 } from "crypto";
import { readFile, stat } from "fs/promises";
import { resolve, sep } from "path";

// src/server/csp-sources.ts
function checkSources(list) {
  const out = list ?? [];
  for (const v of out) {
    if (/[;,\r\n]/.test(v)) throw new Error(`@nish/ui/server: bad csp source: ${v}`);
  }
  return out;
}

// src/server/spa.ts
var SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin"
};
var TYPES = {
  html: "text/html; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  mjs: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8",
  json: "application/json; charset=utf-8",
  map: "application/json; charset=utf-8",
  webmanifest: "application/manifest+json",
  svg: "image/svg+xml",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  ico: "image/x-icon",
  woff2: "font/woff2",
  woff: "font/woff",
  txt: "text/plain; charset=utf-8",
  xml: "application/xml"
};
function contentType(file) {
  const dot = file.lastIndexOf(".");
  const ext = dot < 0 ? "" : file.slice(dot + 1).toLowerCase();
  return TYPES[ext] ?? "application/octet-stream";
}
async function isFile(path) {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}
function inlineScriptHashes(html) {
  const lower = html.toLowerCase();
  const hashes = /* @__PURE__ */ new Set();
  let i = lower.indexOf("<script");
  while (i >= 0) {
    const tagEnd = lower.indexOf(">", i);
    if (tagEnd < 0) break;
    const next = lower.charAt(i + 7);
    const isTag = next === ">" || next === "/" || /\s/.test(next);
    const close = lower.indexOf("</script", tagEnd + 1);
    if (isTag) {
      const attrs = lower.slice(i + 7, tagEnd);
      if (!/(?:^|[\s"'/])src\s*=/.test(attrs) && close >= 0) {
        const content = html.slice(tagEnd + 1, close);
        if (content.length > 0) hashes.add(`'sha256-${createHash3("sha256").update(content, "utf8").digest("base64")}'`);
      }
    }
    if (close < 0) break;
    i = lower.indexOf("<script", close);
  }
  return [...hashes];
}
function createSpaHandler(o) {
  const dir = resolve(o.dir);
  const indexName = o.index ?? "index.html";
  const immutable = o.immutable ?? [];
  const maxAge = o.maxAge ?? 3600;
  const notBuilt = o.notBuilt ?? "UI not built: run npm run build";
  const indexPath = resolve(dir, indexName);
  const safety = { ...SECURITY_HEADERS };
  if (o.frameOptions !== false) safety["X-Frame-Options"] = "SAMEORIGIN";
  const cspOpt = o.csp === "strict" ? {} : o.csp;
  const cspConnect = checkSources(cspOpt?.connect);
  const cspImg = checkSources(cspOpt?.img);
  const cspScript = checkSources(cspOpt?.script);
  const cspAncestors = checkSources(cspOpt?.frameAncestors);
  const cspFrameSrc = checkSources(cspOpt?.frame);
  const cspMedia = checkSources(cspOpt?.media);
  const cspWorker = checkSources(cspOpt?.worker);
  const optional = (name, list) => list.length ? [[name, ...list].join(" ")] : [];
  const cspHeader = cspOpt?.reportOnly ? "Content-Security-Policy-Report-Only" : "Content-Security-Policy";
  const policies = /* @__PURE__ */ new Map();
  const buildPolicy = (html) => [
    "default-src 'self'",
    ["script-src", "'self'", ...inlineScriptHashes(html), ...cspScript].join(" "),
    "style-src 'self' 'unsafe-inline'",
    ["img-src", "'self'", "data:", ...cspImg].join(" "),
    ["connect-src", "'self'", ...cspConnect].join(" "),
    "font-src 'self'",
    ...optional("frame-src", cspFrameSrc),
    ...optional("media-src", cspMedia),
    ...optional("worker-src", cspWorker),
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    ["frame-ancestors", ...cspAncestors.length ? cspAncestors : ["'self'"]].join(" ")
  ].join("; ");
  const text = (body, status) => new Response(body, { status, headers: { "Content-Type": "text/plain; charset=utf-8", ...safety } });
  const send = async (file, cache, head) => {
    const type = contentType(file);
    const headers = { "Content-Type": type, "Cache-Control": cache, ...safety };
    if (cspOpt && type.startsWith("text/html")) {
      const mtimeMs = (await stat(file)).mtimeMs;
      const html = await readFile(file);
      let hit = policies.get(file);
      if (!hit || hit.mtimeMs !== mtimeMs) {
        hit = { mtimeMs, policy: buildPolicy(html.toString("utf8")) };
        policies.set(file, hit);
      }
      headers[cspHeader] = hit.policy;
      return new Response(head ? null : html, { status: 200, headers });
    }
    const body = head ? null : await readFile(file);
    return new Response(body, { status: 200, headers });
  };
  return async (req) => {
    const head = req.method === "HEAD";
    if (req.method !== "GET" && !head) return text("Not found.", 404);
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url).pathname);
    } catch {
      return text("Bad request.", 400);
    }
    if (pathname.includes("\0") || pathname.includes("\\")) return text("Not found.", 404);
    const segments = pathname.split("/");
    if (segments.some((s) => s.startsWith(".") && s !== ".well-known")) return text("Not found.", 404);
    if (segments.some((s) => /~[0-9]|:/.test(s))) return text("Not found.", 404);
    const target = resolve(dir, "." + pathname);
    if (target !== dir && !target.startsWith(dir + sep)) return text("Not found.", 404);
    if (target !== dir && await isFile(target)) {
      let cache = `public, max-age=${maxAge}`;
      if (immutable.some((p) => pathname.startsWith(p))) cache = "public, max-age=31536000, immutable";
      else if (target === indexPath) cache = "no-cache";
      return send(target, cache, head);
    }
    if (/\.[A-Za-z0-9]{1,8}$/.test(segments[segments.length - 1] ?? "")) return text("Not found.", 404);
    if (!await isFile(indexPath)) return text(notBuilt, 503);
    return send(indexPath, "no-cache", head);
  };
}

// src/server/hono.ts
function remoteAddressOf(c) {
  const env = c.env;
  const address = env?.incoming?.socket?.remoteAddress;
  return typeof address === "string" ? address : void 0;
}
function clientIpOf(c, trust = "none") {
  return clientIp((name) => c.req.header(name), remoteAddressOf(c), { trust });
}
function limiterBucket(address) {
  let a = address.trim().toLowerCase();
  const zone = a.indexOf("%");
  if (zone >= 0) a = a.slice(0, zone);
  const mapped = /^::ffff:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/.exec(a);
  if (mapped) return mapped[1];
  if (!a.includes(":") || !/^[0-9a-f:.]+$/.test(a) || a.includes(":::")) return address;
  const halves = a.split("::");
  if (halves.length > 2) return address;
  const head = halves[0] === "" ? [] : halves[0].split(":");
  const tail = halves.length === 2 && halves[1] !== "" ? halves[1].split(":") : [];
  const groups = (list) => list.reduce((n, g) => n + (g.includes(".") ? 2 : 1), 0);
  const missing = 8 - groups(head) - groups(tail);
  if (halves.length === 2 ? missing < 1 : missing !== 0) return address;
  const full = [...head, ...Array(halves.length === 2 ? missing : 0).fill("0"), ...tail];
  if (full.slice(0, 4).some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return address;
  return full.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":") + "::/64";
}
var NO_ADDRESS_KEY = "no-address";
var sessionSecure = /* @__PURE__ */ new WeakMap();
var BIND_PASSWORD = /* @__PURE__ */ Symbol.for("nish-ui.session.bindPassword");
var sessionSecureOf = (c, auth, secure) => {
  if (secure !== void 0) return secure;
  const mounted = sessionSecure.get(auth);
  return typeof mounted === "function" ? mounted(c) : mounted;
};
function isAuthed(c, auth, secure) {
  return auth.isAuthed(c.req.header("cookie"), void 0, sessionSecureOf(c, auth, secure));
}
function startSession(c, auth, secure) {
  c.header("Set-Cookie", auth.setCookie(secure), { append: true });
}
function endSession(c, auth, secure) {
  const s = sessionSecureOf(c, auth, secure);
  if (s === void 0) {
    c.header("Set-Cookie", auth.clearCookie(false), { append: true });
    c.header("Set-Cookie", auth.clearCookie(true), { append: true });
  } else {
    c.header("Set-Cookie", auth.clearCookie(s), { append: true });
  }
}
function requireSession(auth, opts) {
  const message = opts?.message ?? "Log in to see this.";
  return async (c, next) => {
    const secure = typeof opts?.secure === "function" ? opts.secure(c) : opts?.secure;
    if (!isAuthed(c, auth, secure)) return c.json({ error: message }, 401);
    await next();
  };
}
var LOGIN_BODY_MAX = 16 * 1024;
function loginHandler(o) {
  const tooMany = o.messages?.tooMany ?? "Too many tries. Wait a minute and try again.";
  const wrong = o.messages?.wrong ?? "That password is not right.";
  const errorBody = o.errorBody ?? ((_kind, message) => ({ error: message }));
  let budget = { count: 0, reset: 0 };
  const bind = o.auth[BIND_PASSWORD];
  if (typeof bind === "function") bind(o.password);
  if (!sessionSecure.has(o.auth)) sessionSecure.set(o.auth, o.secure);
  return async (c) => {
    const ip = clientIpOf(c, o.trustProxy);
    const key = ip === null ? NO_ADDRESS_KEY : limiterBucket(ip);
    if (!o.limiter.hit(key)) return c.json(errorBody("tooMany", tooMany), 429);
    let body = {};
    const declared = Number(c.req.header("content-length") ?? 0);
    if (declared > LOGIN_BODY_MAX) return c.json({ error: "Request too large." }, 413);
    try {
      const text = await readCapped(c.req.raw, LOGIN_BODY_MAX);
      if (text === null) return c.json({ error: "Request too large." }, 413);
      body = JSON.parse(text);
    } catch {
      body = {};
    }
    const provided = body && typeof body === "object" ? body.password : void 0;
    const expected = typeof o.password === "function" ? o.password() : o.password;
    const ok = typeof provided === "string" && provided.length <= 1024 && passwordMatches(expected, provided, { caseInsensitive: o.caseInsensitive ?? false });
    if (!ok) {
      let delay = o.failDelayMs ?? 0;
      const b = o.failBudget;
      if (b && b.max >= 0) {
        const now = Date.now();
        if (now >= budget.reset) budget = { count: 0, reset: now + (b.windowMs ?? 6e4) };
        budget.count += 1;
        if (budget.count > b.max) delay += b.delayMs ?? 1e3;
      }
      if (delay > 0) await new Promise((resolve2) => setTimeout(resolve2, delay));
      return c.json(errorBody("wrong", wrong), 401);
    }
    o.limiter.reset(key);
    startSession(c, o.auth, typeof o.secure === "function" ? o.secure(c) : o.secure);
    return o.onSuccess ? o.onSuccess(c) : c.json({ authed: true });
  };
}
function mountSessionRoutes(app, o) {
  const base = o.base ?? "/api";
  app.get(`${base}/me`, (c) => c.json({ authed: isAuthed(c, o.auth) }));
  app.post(`${base}/login`, loginHandler(o));
  app.post(`${base}/logout`, (c) => {
    endSession(c, o.auth, typeof o.secure === "function" ? o.secure(c) : o.secure);
    return c.json({ authed: false });
  });
}
function crossSiteGuard(opts) {
  const message = opts?.message ?? "Cross-site request refused.";
  return async (c, next) => {
    if (isCrossSiteWrite(c.req.method, (name) => c.req.header(name), opts)) return c.json({ error: message }, 403);
    await next();
  };
}
function serveSpa(o) {
  const handle = createSpaHandler(o);
  return (c) => handle(c.req.raw);
}
function onErrorHandler(log) {
  return (err, c) => {
    const withResponse = err;
    if (typeof withResponse.getResponse === "function") return withResponse.getResponse.call(err);
    const out = errorResponse(err, { method: c.req.method, path: c.req.path }, log);
    return c.json(out.body, out.status);
  };
}
var INBOX_BODY_MAX = 64 * 1024;
function mountInboxAction(app, o) {
  const refused = o.refused ?? { error: "Log in to see this." };
  app.post(o.path ?? INBOX_ACTION_PATH, async (c) => {
    if (!isInboxCall({ headers: c.req.raw.headers, remoteAddress: remoteAddressOf(c), port: o.port })) {
      return c.json(refused, 401);
    }
    let body = null;
    const declared = Number(c.req.header("content-length") ?? 0);
    if (declared > INBOX_BODY_MAX) return c.json({ error: "Request too large." }, 413);
    try {
      const text = await readCapped(c.req.raw, INBOX_BODY_MAX);
      if (text === null) return c.json({ error: "Request too large." }, 413);
      body = JSON.parse(text);
    } catch {
      body = null;
    }
    const call = parseInboxActionCall(body, o.source);
    if (!call) return c.json({ error: `Not an inbox action from ${o.source}.` }, 400);
    if (!await o.verify(call)) {
      o.log(`inbox action ${call.actionId}: refused (no current action token)`);
      return c.json(refused, 401);
    }
    const result = await o.run(call);
    o.log(`inbox action ${call.actionId} on ${call.dedupeKey}: ${result.status}`);
    return c.json(result.body, result.status);
  });
}
function mountServiceTokenRoutes(app, o) {
  let base = o.base ?? "/api/service-tokens";
  while (base.endsWith("/")) base = base.slice(0, -1);
  const log = o.log ?? ((line) => console.log(line));
  app.get(base, (c) => {
    c.header("Cache-Control", "no-store");
    return c.json({ tokens: o.tokens.views() });
  });
  app.post(`${base}/:id/revoke`, (c) => {
    const id = c.req.param("id");
    c.header("Cache-Control", "no-store");
    if (!o.tokens.revoke(id)) return c.json({ error: "No service token with that id." }, 404);
    log(`service token ${id} revoked`);
    return c.json({ tokens: o.tokens.views() });
  });
}
var secureOf = (c, secure) => typeof secure === "function" ? secure(c) : secure ?? false;
var mountedSecure = /* @__PURE__ */ new WeakMap();
function authRequestOf(c, secure) {
  const url = new URL(c.req.url);
  if (secure && url.protocol === "http:") url.protocol = "https:";
  return { url, header: (name) => c.req.header(name), remoteAddress: remoteAddressOf(c), secure };
}
function sendAuth(c, r) {
  for (const [name, value] of Object.entries(r.headers)) c.header(name, value);
  for (const cookie of r.cookies) c.header("Set-Cookie", cookie, { append: true });
  if (r.body !== void 0) return c.json(r.body, r.status);
  return c.body(null, r.status);
}
var DEV_BODY_MAX = 1024;
function mountGoogleAuth(app, auth, o) {
  const base = o.base ?? "/api";
  mountedSecure.set(auth, o.secure);
  const reqOf = (c) => authRequestOf(c, secureOf(c, o.secure));
  app.get(auth.startPath, (c) => sendAuth(c, auth.start(reqOf(c))));
  app.get(auth.callbackPath, async (c) => sendAuth(c, await auth.callback(reqOf(c))));
  app.get(`${base}/me`, (c) => {
    c.header("Cache-Control", "no-store");
    return c.json(auth.me(reqOf(c)));
  });
  app.post(`${base}/logout`, (c) => sendAuth(c, auth.logout(reqOf(c))));
  if (o.password) {
    const login = loginHandler(o.password);
    app.post(`${base}/login`, (c, next) => {
      if (!auth.passwordAllowed(reqOf(c))) return c.json({ error: "Use Sign in with Google." }, 403);
      return login(c, next);
    });
  }
  app.post("/auth/dev", async (c) => {
    if (!auth.devLoginEnabled) return c.json({ error: "Not found." }, 404);
    const declared = Number(c.req.header("content-length") ?? 0);
    if (declared > DEV_BODY_MAX) return c.json({ error: "Request too large." }, 413);
    let email = "";
    try {
      const text = await readCapped(c.req.raw, DEV_BODY_MAX);
      if (text === null) return c.json({ error: "Request too large." }, 413);
      const body = JSON.parse(text);
      const given = body && typeof body === "object" ? body.email : void 0;
      if (typeof given === "string") email = given;
    } catch {
      email = "";
    }
    return sendAuth(c, await auth.devLogin(reqOf(c), email));
  });
  if (auth.requestAccessEnabled) app.post("/auth/request-access", async (c) => sendAuth(c, await auth.requestAccess(reqOf(c))));
}
async function readCapped(req, max) {
  if (!req.body) return "";
  const reader = req.body.getReader();
  const chunks = [];
  let total = 0;
  for (; ; ) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel().catch(() => void 0);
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
function guard(auth, grant, o) {
  return async (c, next) => {
    const identity = auth.identify(authRequestOf(c, secureOf(c, o?.secure ?? mountedSecure.get(auth))));
    c.set("identity", identity);
    if (!identity) return c.json({ error: "Sign in first.", reason: "signed_out" }, 401);
    if (grant !== null && !auth.can(identity, grant)) {
      auth.emit({ type: "auth.denied", app: auth.app, uid: identity.uid, email: identity.email, grant });
      return c.json({ error: "You do not have access to this.", reason: "no_access", grant }, 403);
    }
    await next();
  };
}
function requireGrant(auth, grant, o) {
  return guard(auth, grant, o);
}
function requireIdentity(auth, o) {
  return guard(auth, null, o);
}
export {
  NO_ADDRESS_KEY,
  authRequestOf,
  clientIpOf,
  crossSiteGuard,
  endSession,
  isAuthed,
  loginHandler,
  mountGoogleAuth,
  mountInboxAction,
  mountServiceTokenRoutes,
  mountSessionRoutes,
  onErrorHandler,
  remoteAddressOf,
  requireGrant,
  requireIdentity,
  requireSession,
  sendAuth,
  serveSpa,
  startSession
};
//# sourceMappingURL=hono.js.map
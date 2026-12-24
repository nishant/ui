// src/server/session.ts
import { createHmac, createHash, randomBytes, scryptSync, timingSafeEqual } from "crypto";
var SESSION_DAYS = 30;
var MIN_SECRET_BYTES = 32;
var COOKIE_NAME_RE = /^[A-Za-z0-9_-]+$/;
var NONCE_RE = /^[0-9a-f]{24}$/;
var HEX_RE = /^[0-9a-f]+$/;
function assertSecretLength(secret) {
  if (Buffer.byteLength(secret) < MIN_SECRET_BYTES) {
    throw new Error(
      `session secret is too short: ${Buffer.byteLength(secret)} bytes, need at least ${MIN_SECRET_BYTES}. Generate one with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
    );
  }
}
function equalStrings(a, b) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
function createSessionToken(secret, now = Date.now(), days = SESSION_DAYS) {
  if (secret === "") throw new Error("session secret is empty");
  assertSecretLength(secret);
  const expires = Math.floor(now / 1e3) + Math.round(days * 86400);
  const body = `v1.${expires}.${randomBytes(12).toString("hex")}`;
  const sig = createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}
function verifySessionToken(secret, token, opts = {}) {
  if (!secret || !token || typeof token !== "string") return false;
  const now = opts.now ?? Date.now();
  const parts = token.split(".");
  let signed;
  let sig;
  let encoding;
  if (parts.length === 4 && parts[0] === "v1" && NONCE_RE.test(parts[2])) {
    signed = parts.slice(0, 3).join(".");
    sig = parts[3];
    encoding = "base64url";
  } else if (opts.legacyHex && (parts.length === 3 && parts[0] === "v1" || parts.length === 4 && parts[0] === "v2")) {
    signed = parts.slice(0, -1).join(".");
    sig = parts[parts.length - 1];
    encoding = "hex";
    if (!HEX_RE.test(sig)) return false;
  } else {
    return false;
  }
  const expires = Number(parts[1]);
  if (!parts[1] || !Number.isFinite(expires) || expires * 1e3 <= now) return false;
  const expected = createHmac("sha256", secret).update(signed).digest(encoding);
  return equalStrings(expected, sig);
}
function passwordMatches(expected, provided, opts = {}) {
  if (typeof expected !== "string" || typeof provided !== "string" || expected === "") return false;
  const fold = opts.caseInsensitive ?? false;
  const a = fold ? expected.trim().toLowerCase() : expected;
  const b = fold ? provided.trim().toLowerCase() : provided;
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}
function readCookie(header, name) {
  if (!header) return void 0;
  for (const piece of header.split(";")) {
    const part = piece.trim();
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() !== name) continue;
    const raw = part.slice(eq + 1).trim();
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }
  return void 0;
}
var AUTH_TOKEN_VERSION = "v3";
var AUTH_TOKEN_RE = /^v3\.([0-9]+)\.([0-9a-f]{24})\.([A-Za-z0-9_-]+)$/;
var BIND_PASSWORD = /* @__PURE__ */ Symbol.for("nish-ui.session.bindPassword");
var keyCache = /* @__PURE__ */ new Map();
var KEY_CACHE_MAX = 16;
function sessionKey(secret, password) {
  const id = `${secret}\0${password}`;
  const cached = keyCache.get(id);
  if (cached) return cached;
  const salt = createHmac("sha256", secret).update(`nish-ui session ${AUTH_TOKEN_VERSION}`).digest();
  const key = scryptSync(password, salt, 32, { N: 16384, r: 8, p: 1 });
  if (keyCache.size >= KEY_CACHE_MAX) keyCache.delete(keyCache.keys().next().value);
  keyCache.set(id, key);
  return key;
}
function createSessionAuth(o) {
  if (!COOKIE_NAME_RE.test(o.cookieName)) throw new Error(`invalid cookie name: ${o.cookieName}`);
  if (typeof o.secret === "string") assertSecretLength(o.secret);
  const days = o.days ?? SESSION_DAYS;
  const secret = () => typeof o.secret === "function" ? o.secret() : o.secret;
  let boundPassword = o.password;
  const password = () => {
    const p = typeof boundPassword === "function" ? boundPassword() : boundPassword;
    return typeof p === "string" ? p : "";
  };
  const previous = () => {
    const list = typeof o.previousSecrets === "function" ? o.previousSecrets() : o.previousSecrets;
    return Array.isArray(list) ? list : [];
  };
  const hostName = `__Host-${o.cookieName}`;
  const nameFor = (secure) => secure ? hostName : o.cookieName;
  const issue = (now = Date.now()) => {
    const s = secret();
    if (s === "") throw new Error("session secret is empty");
    assertSecretLength(s);
    const expires = Math.floor(now / 1e3) + Math.round(days * 86400);
    const body = `${AUTH_TOKEN_VERSION}.${expires}.${randomBytes(12).toString("hex")}`;
    return `${body}.${createHmac("sha256", sessionKey(s, password())).update(body).digest("base64url")}`;
  };
  const verify = (token, now = Date.now()) => {
    if (!token || typeof token !== "string") return false;
    const m = AUTH_TOKEN_RE.exec(token);
    if (!m) return false;
    const expires = Number(m[1]);
    if (!Number.isFinite(expires) || expires * 1e3 <= now) return false;
    const signed = token.slice(0, token.length - m[3].length - 1);
    const pw = password();
    let ok = false;
    for (const s of [secret(), ...previous()]) {
      if (typeof s !== "string" || Buffer.byteLength(s) < MIN_SECRET_BYTES) continue;
      if (equalStrings(createHmac("sha256", sessionKey(s, pw)).update(signed).digest("base64url"), m[3])) ok = true;
    }
    return ok;
  };
  const auth = {
    cookieName: o.cookieName,
    days,
    cookieNameFor: nameFor,
    issue,
    verify,
    isAuthed: (header, now, secure) => {
      if (secure !== void 0) return verify(readCookie(header, nameFor(secure)), now);
      const prefixed = readCookie(header, hostName);
      return verify(prefixed !== void 0 ? prefixed : readCookie(header, o.cookieName), now);
    },
    setCookie: (secure, now) => `${nameFor(secure)}=${issue(now)}; Max-Age=${Math.round(days * 86400)}; Path=/; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`,
    clearCookie: (secure = false) => `${nameFor(secure)}=; Max-Age=0; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`,
    [BIND_PASSWORD]: (p) => {
      if (boundPassword === void 0) boundPassword = p;
    }
  };
  return auth;
}

// src/server/client-ip.ts
function isLoopback(address) {
  if (!address) return false;
  const a = address.trim().toLowerCase();
  return a === "::1" || /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(a) || a.startsWith("::ffff:127.");
}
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

// src/server/limiter.ts
function createLimiter(o = {}) {
  const max = o.max ?? 10;
  const windowMs = o.windowMs ?? 6e4;
  const cap = o.cap ?? 1e4;
  const entries = /* @__PURE__ */ new Map();
  const makeRoom = (now) => {
    if (cap <= 0) return false;
    if (entries.size < cap) return true;
    for (const [k, v] of entries) if (v.reset <= now) entries.delete(k);
    for (const [k, v] of entries) {
      if (entries.size < cap) break;
      if (v.count < max) entries.delete(k);
    }
    for (const k of entries.keys()) {
      if (entries.size < cap) break;
      entries.delete(k);
    }
    return entries.size < cap;
  };
  const touch = (key, now) => {
    const e = entries.get(key);
    if (e && e.reset > now) return e;
    entries.delete(key);
    if (!makeRoom(now)) return null;
    const fresh = { count: 0, reset: now + windowMs };
    entries.set(key, fresh);
    return fresh;
  };
  return {
    hit(key, now = Date.now()) {
      const e = touch(key, now);
      if (!e) return false;
      e.count += 1;
      return e.count <= max;
    },
    allowed(key, now = Date.now()) {
      const e = entries.get(key);
      if (!e || e.reset <= now) return true;
      return e.count < max;
    },
    fail(key, now = Date.now()) {
      const e = touch(key, now);
      if (e) e.count += 1;
    },
    reset(key) {
      entries.delete(key);
    },
    get size() {
      return entries.size;
    }
  };
}

// src/server/env.ts
import { existsSync, readFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { parseEnv } from "util";
function appRoot(importMetaUrl, up = 2) {
  let dir = dirname(fileURLToPath(importMetaUrl));
  for (let i = 0; i < up; i++) dir = dirname(dir);
  return dir;
}
function loadAppEnv(o) {
  const path = resolve(o.root, o.file ?? ".env");
  let read = null;
  if (existsSync(path)) {
    const parsed = parseEnv(readFileSync(path, "utf8"));
    for (const [k, v] of Object.entries(parsed)) {
      if (process.env[k] === void 0) process.env[k] = v;
    }
    read = path;
  }
  const missing = (o.required ?? []).filter((k) => !process.env[k]);
  if (missing.length > 0) throw new Error(`${missing.join(" and ")} must be set - see .env.example`);
  return read;
}
function envNumber(value, fallback) {
  if (value === void 0 || value.trim() === "") return fallback;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

// src/server/process.ts
var installed = null;
function describe(err) {
  return err instanceof Error ? err.stack ?? err.message : String(err);
}
function installProcessHandlers(o) {
  if (installed) return installed;
  const log = o.log ?? ((line) => console.error(`[${(/* @__PURE__ */ new Date()).toISOString()}] ${o.name}: ${line}`));
  const exit = o.exit ?? ((code) => process.exit(code));
  const graceMs = o.graceMs ?? 5e3;
  let shuttingDown = null;
  const shutdown = (signal) => {
    if (shuttingDown) return shuttingDown;
    shuttingDown = (async () => {
      log(`got ${signal}, shutting down`);
      const timer = setTimeout(() => {
        log(`forced exit after ${graceMs} ms`);
        exit(0);
      }, graceMs);
      timer.unref();
      try {
        o.server?.close();
        o.server?.closeAllConnections?.();
      } catch (err) {
        log(`shutdown hook failed: ${err instanceof Error ? err.message : String(err)}`);
      }
      try {
        await o.onShutdown?.();
      } catch (err) {
        log(`shutdown hook failed: ${err instanceof Error ? err.message : String(err)}`);
      }
      clearTimeout(timer);
      exit(0);
    })();
    return shuttingDown;
  };
  process.on("unhandledRejection", (reason) => {
    log(`unhandled rejection: ${describe(reason)}`);
  });
  process.on("uncaughtException", (err) => {
    log(`uncaught exception: ${describe(err)}`);
    exit(1);
  });
  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  installed = { shutdown };
  return installed;
}
function errorResponse(err, req, log = (line) => console.error(line)) {
  log(`${req.method} ${req.path} failed: ${describe(err)}`);
  return { status: 500, body: { error: "Something went wrong." } };
}

// src/server/spa.ts
import { createHash as createHash2 } from "crypto";
import { readFile, stat } from "fs/promises";
import { resolve as resolve2, sep } from "path";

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
        if (content.length > 0) hashes.add(`'sha256-${createHash2("sha256").update(content, "utf8").digest("base64")}'`);
      }
    }
    if (close < 0) break;
    i = lower.indexOf("<script", close);
  }
  return [...hashes];
}
function createSpaHandler(o) {
  const dir = resolve2(o.dir);
  const indexName = o.index ?? "index.html";
  const immutable = o.immutable ?? [];
  const maxAge = o.maxAge ?? 3600;
  const notBuilt = o.notBuilt ?? "UI not built: run npm run build";
  const indexPath = resolve2(dir, indexName);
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
    const target = resolve2(dir, "." + pathname);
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

// src/server/sandbox-frame.ts
import { createHash as createHash3 } from "crypto";
var SANDBOX_FRAME_SCRIPT = [
  "(function(){",
  'var post=function(m){m.nishFrame=1;try{parent.postMessage(m,"*")}catch(e){}};',
  "var last=-1;",
  "var height=function(){var d=document.documentElement;if(!d)return;var h=Math.ceil(d.scrollHeight);if(h!==last){last=h;post({h:h})}};",
  'addEventListener("load",height);',
  'addEventListener("resize",height);',
  'if(typeof ResizeObserver==="function"){new ResizeObserver(height).observe(document.documentElement)}',
  'document.addEventListener("click",function(e){',
  'var t=e.target;var a=t&&t.closest?t.closest("a[href]"):null;if(!a)return;',
  "e.preventDefault();",
  'var u=a.href;if(typeof u!=="string")u=a.getAttribute("href")||"";',
  "if(u)post({link:String(u)})",
  "},true);",
  "})();"
].join("");
var FRAME_STYLE = "html{color-scheme:light;background:Canvas;color:CanvasText}body{margin:8px;overflow-wrap:anywhere}img{max-width:100%;height:auto}";
var scriptHash;
function frameScriptHash() {
  scriptHash ??= `'sha256-${createHash3("sha256").update(SANDBOX_FRAME_SCRIPT, "utf8").digest("base64")}'`;
  return scriptHash;
}
function sandboxFrameDocument(o) {
  const extraImg = checkSources(o.imgSources);
  const img = ["img-src", "data:", ...o.remoteImages ? ["https:"] : [], ...extraImg].join(" ");
  const policy = [
    "sandbox allow-scripts",
    "default-src 'none'",
    `script-src ${frameScriptHash()}`,
    "style-src 'unsafe-inline'",
    img,
    "font-src data:",
    "form-action 'none'",
    "base-uri 'none'",
    "frame-ancestors 'self'"
  ].join("; ");
  const body = `<meta charset="utf-8"><meta name="referrer" content="no-referrer"><script>${SANDBOX_FRAME_SCRIPT}</script><style>${FRAME_STYLE}</style>` + o.html;
  return {
    body,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": policy,
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store"
    }
  };
}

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

// src/server/inbox/types.ts
var INBOX_ACTION_HEADER = "X-Inbox-Action";
var INBOX_ACTION_TIMEOUT_MS = 8e3;
var INBOX_DEFAULT_SETTINGS = {
  timezone: "America/Chicago",
  quietHours: { enabled: true, start: "22:00", end: "07:00" },
  digest: { enabled: true, time: "08:00" },
  mutedSources: []
};
var INBOX_SOURCE_LABELS = {
  trading: "Trading",
  trackers: "Trackers",
  "job-apps": "Jobs",
  status: "Status",
  ci: "CI",
  "mc-packs": "Packs",
  workflows: "Workflows",
  hub: "Control Room"
};

// src/server/inbox/client.ts
var SOURCE_RE = /^[a-z0-9][a-z0-9-]{0,31}$/;
var KIND_RE = /^[a-z0-9][a-z0-9-]{0,47}$/;
var ISO_RE = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/;
var SEVERITIES = ["info", "normal", "urgent"];
var ACTION_ID_RE = /^[a-z0-9][a-z0-9-]{0,31}$/;
var ACTIONS_MAX = 3;
function cut(text, max) {
  const chars = [...text];
  return chars.length > max ? chars.slice(0, max - 1).join("") + "\u2026" : text;
}
function isPlainObject(v) {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
function isInboxActionTarget(target) {
  if (typeof target !== "string" || target.length > 2e3) return false;
  let u;
  try {
    u = new URL(target);
  } catch {
    return false;
  }
  return u.protocol === "http:" && u.hostname === "127.0.0.1" && u.port !== "" && u.username === "" && u.password === "" && u.hash === "" && !target.includes("#") && u.href.length <= 2e3;
}
function parseActions(input) {
  const fail = (error) => ({ ok: false, error });
  if (input === void 0 || input === null) return { ok: true, value: null };
  if (!Array.isArray(input) || input.length > ACTIONS_MAX) return fail(`actions must be a list of at most ${ACTIONS_MAX}`);
  const out = [];
  for (const a of input) {
    if (!isPlainObject(a)) return fail(`actions must be a list of at most ${ACTIONS_MAX}`);
    if (typeof a.id !== "string" || !ACTION_ID_RE.test(a.id)) return fail("action id must be lowercase letters, digits or dashes");
    if (out.some((o) => o.id === a.id)) return fail("action ids must be unique");
    const label = typeof a.label === "string" ? a.label.trim() : "";
    if (!label) return fail("action label is required");
    if (a.method !== void 0 && a.method !== "POST") return fail("action method must be 'POST'");
    if (!isInboxActionTarget(a.target)) return fail("action target must be http://127.0.0.1:<port>/\u2026");
    out.push({ id: a.id, label: cut(label, 40), method: "POST", target: new URL(a.target).href });
  }
  return { ok: true, value: out.length ? out : null };
}
function parseInboxEvent(input) {
  const fail = (error) => ({ ok: false, error });
  if (!isPlainObject(input)) return fail("event must be an object");
  const { source, kind } = input;
  if (typeof source !== "string" || !SOURCE_RE.test(source)) return fail("source must be lowercase letters, digits or dashes");
  if (typeof kind !== "string" || !KIND_RE.test(kind)) return fail("kind must be lowercase letters, digits or dashes");
  const rawTitle = typeof input.title === "string" ? input.title.trim() : "";
  if (!rawTitle) return fail("title is required");
  const title = cut(rawTitle, 140);
  let body = null;
  if (typeof input.body === "string") {
    const trimmed = input.body.trim();
    body = trimmed ? cut(trimmed, 2e3) : null;
  }
  let url = null;
  if (input.url !== void 0 && input.url !== null) {
    const bad = "url must be an http or https link";
    if (typeof input.url !== "string" || input.url.length > 2e3) return fail(bad);
    let parsed;
    try {
      parsed = new URL(input.url);
    } catch {
      return fail(bad);
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return fail(bad);
    url = parsed.href;
    if (url.length > 2e3) return fail(bad);
  }
  let severity = "normal";
  if (input.severity !== void 0 && input.severity !== null) {
    if (typeof input.severity !== "string" || !SEVERITIES.includes(input.severity)) {
      return fail("severity must be info, normal or urgent");
    }
    severity = input.severity;
  }
  let dedupeKey = null;
  if (input.dedupeKey !== void 0 && input.dedupeKey !== null) {
    if (typeof input.dedupeKey !== "string" || input.dedupeKey.length < 1 || input.dedupeKey.length > 200) {
      return fail("dedupeKey must be 1-200 characters");
    }
    dedupeKey = input.dedupeKey;
  }
  const resolve3 = input.resolve === true;
  if (resolve3 && dedupeKey === null) return fail("resolve needs a dedupeKey");
  const now = Date.now();
  let occurredMs = now;
  if (input.occurredAt !== void 0 && input.occurredAt !== null) {
    const bad = "occurredAt must be an ISO date";
    if (typeof input.occurredAt !== "string" || !ISO_RE.test(input.occurredAt)) return fail(bad);
    const ms = Date.parse(input.occurredAt);
    if (Number.isNaN(ms)) return fail(bad);
    occurredMs = Math.min(ms, now);
  }
  let data = null;
  if (input.data !== void 0 && input.data !== null) {
    const bad = "data must be a flat object of strings, numbers, booleans or null";
    if (!isPlainObject(input.data)) return fail(bad);
    for (const v of Object.values(input.data)) {
      const ok = v === null || typeof v === "string" || typeof v === "boolean" || typeof v === "number" && Number.isFinite(v);
      if (!ok) return fail(bad);
    }
    if (new TextEncoder().encode(JSON.stringify(input.data)).length > 4096) return fail("data is larger than 4 KB");
    data = input.data;
  }
  const actions = parseActions(input.actions);
  if (!actions.ok) return actions;
  return {
    ok: true,
    value: {
      source,
      kind,
      title,
      body,
      url,
      severity,
      dedupeKey,
      resolve: resolve3,
      occurredAt: new Date(occurredMs).toISOString(),
      data,
      actions: actions.value
    }
  };
}
var QUEUE_MAX = 200;
var RETRY_DELAYS_MS = [3e4, 6e4, 12e4, 3e5];
var DEFAULT_URL = "http://127.0.0.1:8805";
function createInboxClient(options) {
  const sourceId = options.source;
  const env = typeof process !== "undefined" ? process.env : void 0;
  const envUrl = env?.INBOX_URL;
  const devOff = options.url === void 0 && !envUrl && !!env?.npm_lifecycle_event && env?.NODE_ENV !== "production";
  const baseUrl = (options.url ?? (envUrl || DEFAULT_URL)).trim();
  const disabled = baseUrl === "off" || devOff;
  let trimmed = baseUrl;
  while (trimmed.endsWith("/")) trimmed = trimmed.slice(0, -1);
  const endpoint = `${trimmed}/ingest/events`;
  const timeoutMs = options.timeoutMs ?? 3e3;
  const log = options.log ?? ((message) => console.warn(`[inbox] ${message}`));
  if (devOff) log("off outside production; set INBOX_URL to send");
  const queue = [];
  const loggedInvalid = /* @__PURE__ */ new Set();
  let down = false;
  let sentSinceDown = 0;
  let lastFullLog = 0;
  let retryStep = 0;
  let timer = null;
  let flushing = null;
  let retryAfterMs = 0;
  let chain = Promise.resolve();
  function serial(fn) {
    const run = chain.then(fn, fn);
    chain = run.catch(() => void 0);
    return run;
  }
  async function attempt(event) {
    const doFetch = options.fetch ?? globalThis.fetch;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await doFetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Inbox-Client": "1" },
        body: JSON.stringify(event),
        signal: controller.signal
      });
      let body = null;
      try {
        body = await res.json();
      } catch {
        body = null;
      }
      if (res.status >= 200 && res.status < 300) {
        const first = isPlainObject(body) && Array.isArray(body.results) ? body.results[0] : void 0;
        const id = isPlainObject(first) && typeof first.id === "number" ? first.id : null;
        const action = isPlainObject(first) && typeof first.action === "string" ? first.action : "ignored";
        return { kind: "ok", id, action };
      }
      if (res.status === 429) {
        const ra = Number(res.headers?.get?.("retry-after"));
        return { kind: "failed", error: "HTTP 429", retryAfterMs: Number.isFinite(ra) && ra > 0 ? Math.min(ra, 3600) * 1e3 : void 0 };
      }
      if (res.status >= 400 && res.status < 500) {
        const message = isPlainObject(body) && typeof body.error === "string" ? body.error : `HTTP ${res.status}`;
        return { kind: "rejected", error: message };
      }
      return { kind: "failed", error: `HTTP ${res.status}` };
    } catch (err) {
      const message = controller.signal.aborted ? `timed out after ${timeoutMs} ms` : err instanceof Error ? err.message : String(err);
      return { kind: "failed", error: message };
    } finally {
      clearTimeout(timeout);
    }
  }
  function schedule() {
    if (timer !== null || queue.length === 0) return;
    const delay = Math.max(RETRY_DELAYS_MS[Math.min(retryStep, RETRY_DELAYS_MS.length - 1)], retryAfterMs);
    retryAfterMs = 0;
    timer = setTimeout(() => {
      timer = null;
      void flush();
    }, delay);
    timer.unref?.();
  }
  function enqueue(event) {
    if (queue.length >= QUEUE_MAX) {
      queue.shift();
      const now = Date.now();
      if (now - lastFullLog >= 6e4) {
        lastFullLog = now;
        log("queue full, dropped 1 event");
      }
    }
    queue.push(event);
    if (!down) {
      down = true;
      sentSinceDown = 0;
      log(`inbox unreachable, ${queue.length} queued`);
    }
    schedule();
  }
  async function drain() {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    while (queue.length > 0) {
      const head = queue[0];
      const result = await attempt(head);
      if (result.kind === "failed") {
        retryStep++;
        retryAfterMs = result.retryAfterMs ?? 0;
        schedule();
        return;
      }
      if (queue[0] === head) queue.shift();
      if (result.kind === "ok") sentSinceDown++;
      else if (!loggedInvalid.has(result.error)) {
        loggedInvalid.add(result.error);
        log(`queued event dropped: ${result.error}`);
      }
    }
    retryStep = 0;
    if (down) {
      down = false;
      log(`inbox back, sent ${sentSinceDown} queued`);
      sentSinceDown = 0;
    }
  }
  function flush() {
    if (!flushing) {
      flushing = serial(drain).catch(() => void 0).finally(() => {
        flushing = null;
      });
    }
    return flushing;
  }
  async function sendNow(event) {
    try {
      const parsed = parseInboxEvent({ ...event, source: sourceId });
      if (!parsed.ok) {
        if (!loggedInvalid.has(parsed.error)) {
          loggedInvalid.add(parsed.error);
          log(`invalid event from ${sourceId}: ${parsed.error}`);
        }
        return { ok: false, error: parsed.error, queued: false };
      }
      if (disabled) return { ok: false, error: "disabled", queued: false };
      if (queue.length > 0) {
        enqueue(parsed.value);
        if (timer === null) void flush();
        return { ok: false, error: "queued behind earlier events", queued: true };
      }
      const result = await attempt(parsed.value);
      if (result.kind === "ok") {
        return { ok: true, id: result.id, action: result.action };
      }
      if (result.kind === "rejected") return { ok: false, error: result.error, queued: false };
      retryAfterMs = result.retryAfterMs ?? 0;
      enqueue(parsed.value);
      return { ok: false, error: result.error, queued: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err), queued: false };
    }
  }
  const send = (event) => serial(() => sendNow(event));
  return {
    send,
    resolve: (dedupeKey) => send({ kind: "resolve", title: "resolve", dedupeKey, resolve: true }),
    flush,
    get pending() {
      return queue.length;
    }
  };
}

// src/server/inbox/action.ts
import { createHash as createHash4, randomBytes as randomBytes2, timingSafeEqual as timingSafeEqual2 } from "crypto";
var INBOX_ACTION_PATH = "/api/inbox/action";
var ACTION_TOKEN_FIELD = "actionToken";
var inboxActionTarget = (port, path) => `http://127.0.0.1:${port}${path ?? INBOX_ACTION_PATH}`;
var ACTION_ID_RE2 = /^[a-z0-9][a-z0-9-]{0,31}$/;
var HASH_RE = /^[0-9a-f]{64}$/;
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
  if (typeof b.actionId !== "string" || !ACTION_ID_RE2.test(b.actionId)) return null;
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
function newActionToken() {
  return randomBytes2(32).toString("base64url");
}
function hashActionToken(token) {
  return createHash4("sha256").update(token, "utf8").digest("hex");
}
function actionTokenMatches(token, storedHash) {
  if (typeof token !== "string" || token.length < 1 || token.length > 128) return false;
  if (typeof storedHash !== "string" || !HASH_RE.test(storedHash)) return false;
  return timingSafeEqual2(Buffer.from(hashActionToken(token), "hex"), Buffer.from(storedHash, "hex"));
}
function inboxAction(id, label, target) {
  if (!isInboxActionTarget(target)) throw new Error(`not an inbox action target: ${target}`);
  return { id, label, method: "POST", target };
}

// src/server/service-tokens.ts
import { createHash as createHash5, randomBytes as randomBytes3, timingSafeEqual as timingSafeEqual3 } from "crypto";
import { mkdirSync, readFileSync as readFileSync2, renameSync, writeFileSync } from "fs";
import { dirname as dirname2 } from "path";
var TOKEN_RE = /^nish_[a-z][a-z0-9-]*_[A-Za-z0-9_-]{43}$/;
var HEX_RE2 = /^[0-9a-f]{64}$/;
var hashServiceToken = (token) => createHash5("sha256").update(token, "utf8").digest("hex");
function mintServiceToken(app) {
  if (!/^[a-z][a-z0-9-]*$/.test(app)) throw new Error(`bad app name: ${app}`);
  const token = `nish_${app}_${randomBytes3(32).toString("base64url")}`;
  return { token, sha256: hashServiceToken(token) };
}
function parseEntries(raw, where) {
  if (!Array.isArray(raw)) {
    console.warn(`[service-tokens] ${where}: expected a JSON array, ignored`);
    return [];
  }
  const out = [];
  for (const e of raw) {
    const ok = e && typeof e === "object" && typeof e.id === "string" && e.id.length > 0 && typeof e.name === "string" && Array.isArray(e.scopes) && e.scopes.every((s) => typeof s === "string") && typeof e.sha256 === "string" && HEX_RE2.test(e.sha256) && typeof e.created === "string";
    if (!ok) {
      console.warn(`[service-tokens] ${where}: skipped an invalid entry${e && typeof e.id === "string" ? ` (${e.id})` : ""}`);
      continue;
    }
    out.push({ id: e.id, name: e.name, scopes: [...e.scopes], sha256: e.sha256, created: e.created });
  }
  return out;
}
function readSeed(o) {
  const out = [];
  if (o.file) {
    let text = null;
    try {
      text = readFileSync2(o.file, "utf8");
    } catch (err) {
      if (err.code !== "ENOENT") console.warn(`[service-tokens] ${o.file}: ${err.message}`);
    }
    if (text !== null) {
      try {
        for (const entry of parseEntries(JSON.parse(text), o.file)) out.push({ entry, source: "file" });
      } catch {
        console.warn(`[service-tokens] ${o.file}: not valid JSON, ignored`);
      }
    }
  }
  if (o.env && o.env.trim()) {
    try {
      for (const entry of parseEntries(JSON.parse(o.env), "SERVICE_TOKENS")) out.push({ entry, source: "env" });
    } catch {
      console.warn("[service-tokens] SERVICE_TOKENS: not valid JSON, ignored");
    }
  }
  return out;
}
function loadServiceTokens(o = {}) {
  return createServiceTokens(readSeed(o).map((s) => s.entry));
}
function jsonRevocationStore(file) {
  let warned = false;
  const kept = [];
  const warn = (why) => {
    if (warned) return;
    warned = true;
    console.warn(`[service-tokens] ${file}: ${why}, ignored`);
  };
  return {
    load() {
      kept.length = 0;
      let text;
      try {
        text = readFileSync2(file, "utf8");
      } catch (err) {
        if (err.code === "ENOENT") return [];
        throw err;
      }
      const salvage = (source) => [...new Set((source.match(/[0-9a-fA-F]{64}/g) ?? []).map((h) => h.toLowerCase()))].map((sha256) => ({
        sha256,
        id: "unknown",
        at: ""
      }));
      const setAside = (why, failIfNoHash = false) => {
        const found = salvage(text);
        if (failIfNoHash && found.length === 0 && text.trim() !== "") {
          throw new Error(`[service-tokens] ${file}: ${why} and no revoked token hash could be read; fix or remove the file`);
        }
        warn(why);
        renameSync(file, `${file}.bad-${Date.now()}`);
        return found;
      };
      let raw;
      try {
        raw = JSON.parse(text);
      } catch {
        return setAside("not valid JSON", true);
      }
      const list = raw?.revoked;
      if (!raw || typeof raw !== "object" || !Array.isArray(list)) return setAside("unexpected shape");
      const out = [];
      for (const r of list) {
        if (r && typeof r === "object" && typeof r.sha256 === "string" && HEX_RE2.test(r.sha256) && typeof r.id === "string" && typeof r.at === "string") {
          out.push({ sha256: r.sha256, id: r.id, at: r.at });
        } else {
          warn("unexpected shape");
          const hash = r && typeof r === "object" && typeof r.sha256 === "string" ? salvage(r.sha256)[0] : void 0;
          if (hash) {
            out.push({ sha256: hash.sha256, id: typeof r.id === "string" ? r.id : "unknown", at: typeof r.at === "string" ? r.at : "" });
          } else {
            kept.push(r);
          }
        }
      }
      return out;
    },
    save(list) {
      mkdirSync(dirname2(file), { recursive: true });
      const tmp = `${file}.tmp`;
      writeFileSync(tmp, `${JSON.stringify({ version: 1, revoked: [...list, ...kept] }, null, 2)}
`, "utf8");
      renameSync(tmp, file);
    }
  };
}
function loadManagedServiceTokens(o) {
  const seed = readSeed(o);
  const store = typeof o.revocations === "string" ? jsonRevocationStore(o.revocations) : o.revocations;
  const now = o.now ?? (() => /* @__PURE__ */ new Date());
  const revoked = /* @__PURE__ */ new Map();
  for (const r of store.load()) if (!revoked.has(r.sha256)) revoked.set(r.sha256, r);
  const base = createServiceTokens(seed.map((s) => s.entry));
  return {
    verify(authorization, scope) {
      const m = /^Bearer ([^\s]+)$/.exec(authorization ?? "");
      if (m && TOKEN_RE.test(m[1]) && revoked.has(hashServiceToken(m[1]))) return { ok: false, status: 401 };
      return base.verify(authorization, scope);
    },
    list: base.list,
    views() {
      return seed.map(({ entry, source }) => {
        const r = revoked.get(entry.sha256);
        const view = { id: entry.id, name: entry.name, scopes: [...entry.scopes], created: entry.created, source, revoked: !!r };
        if (r) view.revokedAt = r.at;
        return view;
      });
    },
    revoke(id) {
      const matches = seed.filter((s) => s.entry.id === id);
      if (matches.length === 0) return false;
      const at = now().toISOString();
      const added = [];
      for (const { entry } of matches) {
        if (revoked.has(entry.sha256) || added.some((a) => a.sha256 === entry.sha256)) continue;
        added.push({ sha256: entry.sha256, id: entry.id, at });
      }
      if (added.length > 0) {
        store.save([...revoked.values(), ...added]);
        for (const a of added) revoked.set(a.sha256, a);
      }
      return true;
    }
  };
}
function createServiceTokens(entries) {
  const byHash = /* @__PURE__ */ new Map();
  for (const e of entries) byHash.set(e.sha256, e);
  return {
    verify(authorization, scope) {
      const m = /^Bearer ([^\s]+)$/.exec(authorization ?? "");
      if (!m || !TOKEN_RE.test(m[1])) return { ok: false, status: 401 };
      const hash = hashServiceToken(m[1]);
      const entry = byHash.get(hash);
      if (!entry || !timingSafeEqual3(Buffer.from(entry.sha256, "hex"), Buffer.from(hash, "hex"))) return { ok: false, status: 401 };
      if (!entry.scopes.includes(scope)) return { ok: false, status: 403 };
      return { ok: true, entry };
    },
    list: () => entries.map(({ sha256: _h, ...rest }) => rest)
  };
}
var PROXY_HEADERS = ["x-forwarded-for", "x-forwarded-host", "x-forwarded-proto", "forwarded", "cf-connecting-ip", "cf-ray", "x-real-ip"];
function isDirectLoopback(get, port) {
  const host = (get("host") ?? "").toLowerCase();
  if (host !== `127.0.0.1:${port}` && host !== `localhost:${port}` && host !== `[::1]:${port}`) return false;
  if (get("origin") !== void 0) return false;
  return PROXY_HEADERS.every((h) => get(h) === void 0);
}
var LOOPBACK_PEERS2 = /* @__PURE__ */ new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
function checkServiceRequest(get, o) {
  if (!isDirectLoopback(get, o.port)) return { status: 403, error: "Forbidden" };
  if ("remoteAddress" in o && (!o.remoteAddress || !LOOPBACK_PEERS2.has(o.remoteAddress))) return { status: 403, error: "Forbidden" };
  const r = o.tokens.verify(get("authorization"), o.scope);
  if (!r.ok) return { status: r.status, error: r.status === 401 ? "Unauthorized" : "Forbidden" };
  return null;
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

// src/server/roles.ts
import { readFileSync as readFileSync3, statSync } from "fs";
var GRANT_RE = /^(\*|[a-z][a-z0-9-]{0,31}:(\*|[a-z0-9][a-z0-9_.-]{0,63}(:(\*|[a-z0-9][a-z0-9_.-]{0,63}))?))$/;
var ROLE_RE = /^[a-z][a-z0-9-]{0,31}$/;
var MAX_ROLES_BYTES = 256 * 1024;
var MAX_USERS = 500;
var MAX_ROLES = 64;
var MAX_NOTE = 200;
var CHECK_EVERY_MS = 2e3;
var has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
var isObject = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
function hasSpace(s) {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c <= 32 || c === 127 || c === 160 || c >= 8192 && c <= 8203 || c === 8232 || c === 8233 || c === 12288) return true;
  }
  return false;
}
function validEmailKey(k) {
  if (k.length > 254 || k !== k.toLowerCase() || hasSpace(k)) return false;
  const at = k.indexOf("@");
  return at > 0 && at === k.lastIndexOf("@") && at < k.length - 1;
}
function grantList(v, where) {
  if (!Array.isArray(v)) return `${where} must be a list of grants`;
  const out = [];
  for (const g of v) {
    if (typeof g !== "string" || !GRANT_RE.test(g)) return `${where} has an invalid grant: ${typeof g === "string" ? JSON.stringify(g.slice(0, 80)) : typeof g}`;
    out.push(g);
  }
  return out;
}
function parseRolesFile(text) {
  if (typeof text !== "string") return { ok: false, error: "not text" };
  if (Buffer.byteLength(text) > MAX_ROLES_BYTES) return { ok: false, error: "file is larger than 256 KB" };
  let raw;
  try {
    raw = JSON.parse(text.charCodeAt(0) === 65279 ? text.slice(1) : text);
  } catch {
    return { ok: false, error: "not valid JSON" };
  }
  if (!isObject(raw)) return { ok: false, error: "top level must be an object" };
  if (raw.version !== 1) return { ok: false, error: "unsupported version" };
  if (!isObject(raw.roles)) return { ok: false, error: "roles must be an object" };
  if (!isObject(raw.users)) return { ok: false, error: "users must be an object" };
  const roleNames = Object.keys(raw.roles);
  if (roleNames.length > MAX_ROLES) return { ok: false, error: `more than ${MAX_ROLES} roles` };
  const roles = {};
  for (const name of roleNames) {
    if (name === "owner") return { ok: false, error: '"owner" is built in' };
    if (!ROLE_RE.test(name)) return { ok: false, error: `invalid role name ${JSON.stringify(name.slice(0, 40))}` };
    const grants = grantList(raw.roles[name], `role ${name}`);
    if (typeof grants === "string") return { ok: false, error: grants };
    roles[name] = grants;
  }
  const emails = Object.keys(raw.users);
  if (emails.length > MAX_USERS) return { ok: false, error: `more than ${MAX_USERS} users` };
  const users = {};
  for (const email of emails) {
    if (!validEmailKey(email)) return { ok: false, error: `invalid user key ${JSON.stringify(email.slice(0, 60))}` };
    const u = raw.users[email];
    if (!isObject(u)) return { ok: false, error: `user ${email} must be an object` };
    if (!Array.isArray(u.roles)) return { ok: false, error: `user ${email} needs a roles list` };
    const userRoles = [];
    for (const r of u.roles) {
      if (typeof r !== "string" || r !== "owner" && !has(roles, r)) {
        return { ok: false, error: `user ${email} has an unknown role ${typeof r === "string" ? JSON.stringify(r.slice(0, 40)) : typeof r}` };
      }
      userRoles.push(r);
    }
    const user = { roles: userRoles };
    if (u.grants !== void 0) {
      const grants = grantList(u.grants, `user ${email} grants`);
      if (typeof grants === "string") return { ok: false, error: grants };
      user.grants = grants;
    }
    if (u.name !== void 0) {
      if (typeof u.name !== "string") return { ok: false, error: `user ${email} name must be text` };
      user.name = u.name;
    }
    if (u.sub !== void 0) {
      if (typeof u.sub !== "string" || u.sub.length < 1 || u.sub.length > 255) return { ok: false, error: `user ${email} sub must be 1 to 255 chars` };
      user.sub = u.sub;
    }
    if (u.sessionVersion !== void 0) {
      if (typeof u.sessionVersion !== "number" || !Number.isInteger(u.sessionVersion) || u.sessionVersion < 0 || u.sessionVersion > 1e6) {
        return { ok: false, error: `user ${email} sessionVersion must be an integer from 0 to 1000000` };
      }
      user.sessionVersion = u.sessionVersion;
    }
    if (u.disabled !== void 0) {
      if (typeof u.disabled !== "boolean") return { ok: false, error: `user ${email} disabled must be true or false` };
      user.disabled = u.disabled;
    }
    if (u.note !== void 0) {
      if (typeof u.note !== "string" || u.note.length > MAX_NOTE) return { ok: false, error: `user ${email} note must be text of at most ${MAX_NOTE} chars` };
      user.note = u.note;
    }
    if (u.added !== void 0) {
      if (typeof u.added !== "string" || u.added.length > 40) return { ok: false, error: `user ${email} added must be an ISO date` };
      user.added = u.added;
    }
    users[email] = user;
  }
  return { ok: true, value: { version: 1, roles, users } };
}
var uniqueSorted = (list) => [...new Set(list)].sort();
function resolveGrants(file, email, ownerEmail) {
  const e = email.trim().toLowerCase();
  const owner = ownerEmail.trim().toLowerCase();
  if (owner !== "" && e === owner) return { roles: ["owner"], grants: ["*"], listed: true, disabled: false };
  const guest = file && has(file.roles, "guest") ? file.roles.guest : [];
  const user = file && has(file.users, e) ? file.users[e] : void 0;
  if (!file || !user) return { roles: ["guest"], grants: uniqueSorted(guest), listed: false, disabled: false };
  const grants = [...guest, ...user.grants ?? []];
  for (const r of user.roles) {
    if (r === "owner") grants.push("*");
    else if (has(file.roles, r)) grants.push(...file.roles[r]);
  }
  return { roles: [...user.roles], grants: uniqueSorted(grants), listed: true, disabled: user.disabled === true };
}
function hasGrant(grants, required) {
  for (const g of grants) {
    if (g === "*" || g === required) return true;
    if (g.endsWith(":*") && required.startsWith(g.slice(0, -1))) return true;
  }
  return false;
}
function createRolesStore(o) {
  const now = o.now ?? Date.now;
  const log = o.log ?? ((line) => console.warn(line));
  let value = null;
  let error = null;
  let signature = "";
  let lastCheck = Number.NEGATIVE_INFINITY;
  let missingLogged = false;
  const loggedErrors = /* @__PURE__ */ new Set();
  const invalid = (message) => {
    error = message;
    if (!loggedErrors.has(message)) {
      loggedErrors.add(message);
      log(`[auth] roles file invalid (${message}); keeping the last good copy`);
    }
  };
  const refresh = () => {
    const t = now();
    if (t - lastCheck < CHECK_EVERY_MS) return;
    lastCheck = t;
    let st;
    try {
      st = statSync(o.file);
    } catch (err) {
      if (err?.code === "ENOENT" || o.file === "") {
        value = null;
        error = null;
        signature = "";
        if (!missingLogged && o.file !== "") {
          missingLogged = true;
          log(`[auth] roles file not found: ${o.file}; only the owner can sign in`);
        }
        return;
      }
      invalid(`cannot read the file: ${err?.code ?? "error"}`);
      return;
    }
    missingLogged = false;
    const sig = `${st.mtimeMs}:${st.size}`;
    if (sig === signature) return;
    signature = sig;
    if (st.size > MAX_ROLES_BYTES) return invalid("file is larger than 256 KB");
    let text;
    try {
      text = readFileSync3(o.file, "utf8");
    } catch (err) {
      signature = "";
      return invalid(`cannot read the file: ${err?.code ?? "error"}`);
    }
    const parsed = parseRolesFile(text);
    if (parsed.ok) {
      value = parsed.value;
      error = null;
    } else {
      invalid(parsed.error);
    }
  };
  const store = {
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
    }
  };
  return store;
}

// src/server/identity.ts
import { createHmac as createHmac2, randomBytes as randomBytes4, timingSafeEqual as timingSafeEqual4 } from "crypto";
var IDENTITY_DAYS = 30;
var MAX_IDENTITY_TOKEN_BYTES = 1500;
var NONCE_RE2 = /^[0-9a-f]{24}$/;
var DIGITS_RE = /^[0-9]{1,15}$/;
var PICTURE_HOST = "lh3.googleusercontent.com";
var MAX_NAME = 80;
var MAX_PICTURE = 300;
function goodPicture(p) {
  if (p.length > MAX_PICTURE || !p.startsWith("https://")) return false;
  try {
    const u = new URL(p);
    return u.protocol === "https:" && u.hostname === PICTURE_HOST && u.username === "" && u.password === "";
  } catch {
    return false;
  }
}
function sign(secret, body) {
  return createHmac2("sha256", secret).update(body).digest("base64url");
}
function equalStrings2(a, b) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual4(x, y);
}
function createIdentityToken(secret, claims, now = Date.now(), days = IDENTITY_DAYS, nonce) {
  if (secret === "") throw new Error("session secret is empty");
  if (Buffer.byteLength(secret) < MIN_SECRET_BYTES) throw new Error(`session secret is too short: need at least ${MIN_SECRET_BYTES} bytes`);
  if (nonce !== void 0 && !NONCE_RE2.test(nonce)) throw new Error("identity nonce must be 24 hex chars");
  const exp = Math.floor(now / 1e3) + Math.round(days * 86400);
  if (typeof claims.s !== "string" || claims.s.length < 1 || claims.s.length > 255) throw new Error("identity subject must be 1 to 255 chars");
  if (typeof claims.e !== "string" || !claims.e.includes("@") || claims.e.length > 254) throw new Error("identity email is invalid");
  if (!Number.isInteger(claims.v) || claims.v < 0 || claims.v > 1e6) throw new Error("identity sessionVersion must be an integer from 0 to 1000000");
  if (!Number.isInteger(claims.i) || claims.i < 0 || claims.i > exp) throw new Error("identity sign-in time is invalid");
  if (claims.via !== "google" && claims.via !== "dev") throw new Error("identity via is invalid");
  const payload = { s: claims.s, e: claims.e, v: claims.v, i: claims.i, via: claims.via };
  if (typeof claims.n === "string" && claims.n !== "") payload.n = claims.n.slice(0, MAX_NAME);
  if (typeof claims.p === "string" && goodPicture(claims.p)) payload.p = claims.p;
  const body = `v2.${exp}.${nonce ?? randomBytes4(12).toString("hex")}.${Buffer.from(JSON.stringify(payload)).toString("base64url")}`;
  const token = `${body}.${sign(secret, body)}`;
  if (Buffer.byteLength(token) > MAX_IDENTITY_TOKEN_BYTES) throw new Error("identity token is too large");
  return token;
}
function verifyIdentityToken(secret, token, now = Date.now()) {
  if (!secret || Buffer.byteLength(secret) < MIN_SECRET_BYTES) return null;
  if (typeof token !== "string" || token === "" || Buffer.byteLength(token) > MAX_IDENTITY_TOKEN_BYTES) return null;
  const parts = token.split(".");
  if (parts.length !== 5 || parts[0] !== "v2") return null;
  if (!DIGITS_RE.test(parts[1])) return null;
  const exp = Number(parts[1]);
  if (!Number.isSafeInteger(exp) || exp * 1e3 <= now) return null;
  if (!NONCE_RE2.test(parts[2])) return null;
  const body = parts.slice(0, 4).join(".");
  if (!equalStrings2(sign(secret, body), parts[4])) return null;
  let raw;
  try {
    raw = JSON.parse(Buffer.from(parts[3], "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const c = raw;
  if (typeof c.s !== "string" || c.s.length < 1 || c.s.length > 255) return null;
  if (typeof c.e !== "string" || !c.e.includes("@") || c.e.length > 254) return null;
  if (typeof c.v !== "number" || !Number.isInteger(c.v) || c.v < 0 || c.v > 1e6) return null;
  if (typeof c.i !== "number" || !Number.isInteger(c.i) || c.i < 0 || c.i > exp) return null;
  if (c.via !== "google" && c.via !== "dev") return null;
  const out = { s: c.s, e: c.e, v: c.v, i: c.i, via: c.via, nonce: parts[2], exp };
  if (c.n !== void 0) {
    if (typeof c.n !== "string" || c.n.length > MAX_NAME) return null;
    out.n = c.n;
  }
  if (c.p !== void 0) {
    if (typeof c.p !== "string" || !goodPicture(c.p)) return null;
    out.p = c.p;
  }
  return out;
}
function uidOf(key, sub) {
  return createHmac2("sha256", key).update(sub).digest("base64url").slice(0, 22);
}

// src/server/auth-env.ts
import { readFileSync as readFileSync4 } from "fs";
var DEFAULT_AUTH_FILE = "C:\\Apps\\.auth\\auth.env";
var KEYS = [
  ["clientId", "GOOGLE_CLIENT_ID"],
  ["clientSecret", "GOOGLE_CLIENT_SECRET"],
  ["ownerEmail", "NISH_OWNER_EMAIL"],
  ["rolesFile", "NISH_ROLES_FILE"],
  ["uidKey", "NISH_UID_KEY"]
];
var KEY_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
function parseAuthEnv(text) {
  const out = {};
  const lines = (text.charCodeAt(0) === 65279 ? text.slice(1) : text).split("\n");
  for (const line of lines) {
    const t = line.trim();
    if (t === "" || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq < 1) continue;
    const key = t.slice(0, eq).trim();
    if (!KEY_RE.test(key)) continue;
    out[key] = t.slice(eq + 1).trim();
  }
  return out;
}
function readAuthFile(path) {
  try {
    return parseAuthEnv(readFileSync4(path, "utf8"));
  } catch {
    return null;
  }
}
function authFilePath(env = process.env) {
  const set = env.NISH_AUTH_FILE?.trim();
  if (set) return set;
  return process.platform === "win32" ? DEFAULT_AUTH_FILE : null;
}
function authConfigFromEnv(env = process.env) {
  const path = authFilePath(env);
  const file = path ? readAuthFile(path) ?? {} : {};
  const out = {};
  for (const [field, name] of KEYS) {
    const fromEnv = env[name]?.trim();
    const value = fromEnv ? fromEnv : file[name]?.trim();
    if (value) out[field] = value;
  }
  return out;
}
var UID_KEY_RE = /^[0-9a-fA-F]{64,}$/;
function checkAuthConfig(c) {
  const missing = [];
  for (const [field, name] of KEYS) {
    const v = c[field];
    if (typeof v !== "string" || v.trim() === "") missing.push(name);
    else if (field === "uidKey" && !UID_KEY_RE.test(v.trim())) missing.push(name);
  }
  if (missing.length) return { ok: false, missing };
  return {
    ok: true,
    value: {
      clientId: c.clientId.trim(),
      clientSecret: c.clientSecret.trim(),
      ownerEmail: c.ownerEmail.trim().toLowerCase(),
      rolesFile: c.rolesFile.trim(),
      uidKey: c.uidKey.trim()
    }
  };
}
function loadAuthConfig(env = process.env) {
  return checkAuthConfig(authConfigFromEnv(env));
}

// src/server/google-auth.ts
import { createHash as createHash6, createHmac as createHmac3, randomBytes as randomBytes5, timingSafeEqual as timingSafeEqual5 } from "crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";
var GOOGLE_AUTHORIZE = "https://accounts.google.com/o/oauth2/v2/auth";
var GOOGLE_TOKEN = "https://oauth2.googleapis.com/token";
var GOOGLE_JWKS = "https://www.googleapis.com/oauth2/v3/certs";
var GOOGLE_ISSUERS = ["https://accounts.google.com", "accounts.google.com"];
var GATE_ACCESS_REQUESTS = "http://127.0.0.1:8812/api/access-requests";
var NO_CACHE = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };
var PROXY_HEADERS2 = ["cf-ray", "cf-connecting-ip", "x-forwarded-for", "forwarded", "via"];
var APP_RE = /^[a-z][a-z0-9-]*$/;
var OAUTH_SECONDS = 600;
var HINT_DAYS = 400;
var MAX_RETURN = 512;
var SILENT_ERRORS = ["login_required", "interaction_required", "consent_required", "account_selection_required"];
var HOST_RE = /^[a-z0-9.-]+(:[0-9]{1,5})?$/i;
var ASK_WINDOW_MS = 24 * 3600 * 1e3;
var ASK_CAP = 1e3;
var LOCAL_HOST_RE = /^(127\.0\.0\.1|localhost|\[::1\])(:[0-9]{1,5})?$/i;
function isDirectLocal(req) {
  if (!isLoopback(req.remoteAddress)) return false;
  if (!PROXY_HEADERS2.every((h) => req.header(h) === void 0)) return false;
  const host = req.header("host");
  if (host !== void 0 && !LOCAL_HOST_RE.test(host)) return false;
  return LOCAL_HOST_RE.test(req.url.host);
}
function hasControl(s) {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 32 || c === 127) return true;
  }
  return false;
}
function safeReturnPath(raw) {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > MAX_RETURN) return "/";
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/";
  if (raw.includes("\\") || hasControl(raw)) return "/";
  const slash = raw.indexOf("/", 1);
  if (raw.slice(1, slash < 0 ? raw.length : slash).includes("@")) return "/";
  let decoded;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return "/";
  }
  if (decoded.startsWith("//") || decoded.includes("\\") || hasControl(decoded)) return "/";
  if (raw === "/auth" || raw.startsWith("/auth/") || raw.startsWith("/auth?") || raw.startsWith("/auth#")) return "/";
  return raw;
}
function withParam(path, key, value) {
  const hash = path.indexOf("#");
  const base = hash < 0 ? path : path.slice(0, hash);
  const tail = hash < 0 ? "" : path.slice(hash);
  return `${base}${base.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(value)}${tail}`;
}
function equalStrings3(a, b) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual5(x, y);
}
var b64 = (s) => Buffer.from(s).toString("base64url");
var sha256b64 = (s) => createHash6("sha256").update(s).digest("base64url");
var rand = (bytes) => randomBytes5(bytes).toString("base64url");
function errName(err) {
  return err instanceof Error && err.name ? err.name : "error";
}
function createGoogleAuth(o) {
  if (!APP_RE.test(o.app)) throw new Error(`invalid auth app id: ${o.app}`);
  if (typeof o.sessionSecret === "string" && Buffer.byteLength(o.sessionSecret) < MIN_SECRET_BYTES) {
    throw new Error(`session secret is too short: need at least ${MIN_SECRET_BYTES} bytes`);
  }
  const devLoginOn = o.devLogin ?? process.env.AUTH_DEV_LOGIN === "1";
  if (devLoginOn && process.env.NODE_ENV === "production") throw new Error("AUTH_DEV_LOGIN is on in production; refusing to start");
  const log = o.log ?? ((line) => console.warn(line));
  const now = o.now ?? Date.now;
  const doFetch = o.fetch ?? ((input, init) => fetch(input, init));
  const startPath = o.startPath ?? "/auth/google/start";
  const callbackPath = o.callbackPath ?? "/auth/google/callback";
  const allowSilent = o.allowSilent !== false;
  const askEnabled = o.requestAccess !== false;
  const trust = o.trustProxy ?? "cloudflare";
  const limiter = o.limiter ?? createLimiter({ max: 30, windowMs: 6e4 });
  const authorizeUrl = o.endpoints?.authorize ?? GOOGLE_AUTHORIZE;
  const tokenUrl = o.endpoints?.token ?? GOOGLE_TOKEN;
  const legacy = o.legacy;
  const checked = checkAuthConfig({ ...authConfigFromEnv(), ...o.config });
  const cfg = checked.ok ? checked.value : { ...authConfigFromEnv(), ...o.config };
  const configOk = checked.ok;
  if (!checked.ok) log(`[auth] Google sign-in is not configured (missing ${checked.missing.join(", ")})`);
  const envMode = process.env.AUTH_MODE;
  const mode = o.mode ?? (envMode === "password" || envMode === "both" || envMode === "google" ? envMode : configOk ? "both" : "password");
  const secret = () => typeof o.sessionSecret === "function" ? o.sessionSecret() : o.sessionSecret;
  const ownerEmail = (cfg.ownerEmail ?? "").trim().toLowerCase();
  const uidKey = () => cfg.uidKey ?? secret();
  const roles = createRolesStore({ file: cfg.rolesFile ?? "", ownerEmail, log, now });
  let jwksCache = o.jwks;
  const jwks = () => jwksCache ??= createRemoteJWKSet(new URL(GOOGLE_JWKS));
  const idName = (secure) => `${secure ? "__Host-" : ""}${o.app}_id`;
  const oauthName = (secure) => `${secure ? "__Host-" : ""}${o.app}_oauth`;
  const hintName = (secure) => `${secure ? "__Host-" : ""}${o.app}_hint`;
  const setCookie = (name, value, seconds, secure) => `${name}=${value}; Max-Age=${seconds}; Path=/; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
  const clearCookie = (name, secure) => `${name}=; Max-Age=0; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
  const emit = (e) => {
    if (!o.onEvent) return;
    try {
      const r = o.onEvent(e);
      if (r && typeof r.catch === "function") r.catch(() => log("[auth] onEvent handler rejected"));
    } catch {
      log("[auth] onEvent handler threw");
    }
  };
  const json = (status, body, cookies = []) => ({
    status,
    headers: { "Content-Type": "application/json" },
    cookies,
    body
  });
  const redirect = (to, cookies) => ({
    status: 302,
    headers: { Location: to, ...NO_CACHE },
    cookies
  });
  const notSetUp = () => json(404, { error: "Google sign-in is not set up here." });
  const originOf2 = (req) => {
    if (typeof o.publicOrigin === "function") return o.publicOrigin(req);
    if (typeof o.publicOrigin === "string") return o.publicOrigin;
    if (req.secure) {
      const host = req.header("host");
      return `https://${host && HOST_RE.test(host) ? host : req.url.host}`;
    }
    return req.url.origin;
  };
  const hintOf = (req) => {
    if (!allowSilent) return null;
    const v = readCookie(req.header("cookie"), hintName(req.secure));
    if (!v || v.length > 254 || !v.includes("@") || hasControl(v)) return null;
    return v;
  };
  const signOauth = (st) => {
    const body = b64(JSON.stringify(st));
    return `${body}.${createHmac3("sha256", secret()).update(body).digest("base64url")}`;
  };
  const readOauth = (req) => {
    const raw = readCookie(req.header("cookie"), oauthName(req.secure));
    if (!raw) return null;
    const dot = raw.indexOf(".");
    if (dot < 1 || dot !== raw.lastIndexOf(".")) return null;
    const body = raw.slice(0, dot);
    const expected = createHmac3("sha256", secret()).update(body).digest("base64url");
    if (!equalStrings3(expected, raw.slice(dot + 1))) return null;
    try {
      const v = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
      if (typeof v.st !== "string" || typeof v.nn !== "string" || typeof v.cv !== "string" || typeof v.rt !== "string" || v.pr !== "none" && v.pr !== "select_account" || typeof v.ex !== "number" || v.ex <= now()) {
        return null;
      }
      return { st: v.st, nn: v.nn, cv: v.cv, rt: safeReturnPath(v.rt), pr: v.pr, ex: v.ex };
    } catch {
      return null;
    }
  };
  const fileUser = (email) => {
    const file = roles.current();
    return file && Object.prototype.hasOwnProperty.call(file.users, email) ? file.users[email] : void 0;
  };
  const buildIdentity = (c, r) => ({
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
    owner: r.roles.includes("owner"),
    via: c.via
  });
  const ownerIdentity = () => ({
    uid: uidOf(uidKey(), `owner:${ownerEmail}`),
    sub: null,
    sid: "password",
    iat: 0,
    exp: 0,
    email: ownerEmail,
    name: null,
    picture: null,
    roles: ["owner"],
    grants: ["*"],
    owner: true,
    via: "password"
  });
  const passwordAllowed = (req) => mode === "password" || mode === "both" || mode === "google" && isDirectLocal(req);
  const inspect = (req) => {
    if (configOk) {
      const token = readCookie(req.header("cookie"), idName(req.secure));
      const claims = token ? verifyIdentityToken(secret(), token, now()) : null;
      if (claims && (claims.via !== "dev" || devLoginOn)) {
        const r = roles.resolve(claims.e);
        const user = fileUser(claims.e);
        if (r.disabled) return { identity: null, disabled: true };
        if (claims.v !== (user?.sessionVersion ?? 0)) return { identity: null, disabled: false };
        const owner = r.roles.includes("owner");
        if (!owner && claims.via === "google" && user?.sub !== void 0 && user.sub !== claims.s) return { identity: null, disabled: false };
        return {
          identity: buildIdentity({ sub: claims.s, sid: claims.nonce, iat: claims.i, exp: claims.exp, email: claims.e, name: claims.n, picture: claims.p, via: claims.via }, r),
          disabled: false
        };
      }
    }
    if (legacy && passwordAllowed(req) && legacy.isAuthed(req.header("cookie"), now(), req.secure)) {
      return { identity: ownerIdentity(), disabled: false };
    }
    return { identity: null, disabled: false };
  };
  const identify = (req) => inspect(req).identity;
  const can = (identity, grant) => identity !== null && hasGrant(identity.grants, grant);
  const refused = async (identity, sub) => {
    if (!o.onSignIn) return false;
    try {
      await o.onSignIn(identity, { sub, sid: identity.sid });
      return false;
    } catch {
      log("[auth] sign-in refused by the app");
      return true;
    }
  };
  const issueToken = (claims, nonce, t) => createIdentityToken(secret(), claims, t, IDENTITY_DAYS, nonce);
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
      if (mode === "password" || !configOk) return notSetUp();
      const ip = clientIp((n) => req.header(n), req.remoteAddress, { trust }) ?? "unknown";
      if (!limiter.hit(ip, now())) return redirect("/?auth_error=rate", []);
      const rt = safeReturnPath(req.url.searchParams.get("return"));
      const hint = hintOf(req);
      const pr = allowSilent && req.url.searchParams.get("prompt") === "none" && hint ? "none" : "select_account";
      const state = { st: rand(32), nn: rand(32), cv: rand(32), rt, pr, ex: now() + OAUTH_SECONDS * 1e3 };
      const q = new URLSearchParams({
        client_id: cfg.clientId,
        redirect_uri: originOf2(req) + callbackPath,
        response_type: "code",
        scope: "openid email profile",
        state: state.st,
        nonce: state.nn,
        code_challenge: sha256b64(state.cv),
        code_challenge_method: "S256",
        prompt: pr
      });
      if (hint) q.set("login_hint", hint);
      q.set("access_type", "online");
      q.set("include_granted_scopes", "false");
      return redirect(`${authorizeUrl}?${q.toString()}`, [setCookie(oauthName(req.secure), signOauth(state), OAUTH_SECONDS, req.secure)]);
    },
    async callback(req) {
      if (mode === "password" || !configOk) return notSetUp();
      const secure = req.secure;
      const clearOauth = clearCookie(oauthName(secure), secure);
      const oauth = readOauth(req);
      const back = oauth?.rt ?? "/";
      const fail = (code2, email2) => {
        if (code2 !== "sso") emit(email2 ? { type: "auth.sign_in_failed", app: o.app, code: code2, email: email2 } : { type: "auth.sign_in_failed", app: o.app, code: code2 });
        return redirect(withParam(back, "auth_error", code2), [clearOauth]);
      };
      const q = req.url.searchParams;
      const ip = clientIp((n) => req.header(n), req.remoteAddress, { trust }) ?? "unknown";
      if (!limiter.hit(ip, now())) return redirect(withParam(back, "auth_error", "rate"), [clearOauth]);
      if (!oauth) return fail("state");
      const state = q.get("state");
      if (!state || !equalStrings3(state, oauth.st)) return fail("state");
      const err = q.get("error");
      if (err) {
        if (oauth.pr === "none" && SILENT_ERRORS.includes(err)) return fail("sso");
        return fail(err === "access_denied" ? "denied" : "google");
      }
      const code = q.get("code");
      if (!code) return fail("google");
      let idToken;
      try {
        const res = await doFetch(tokenUrl, {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            code,
            client_id: cfg.clientId,
            client_secret: cfg.clientSecret,
            redirect_uri: originOf2(req) + callbackPath,
            grant_type: "authorization_code",
            code_verifier: oauth.cv
          }).toString(),
          signal: AbortSignal.timeout(1e4)
        });
        if (res.status !== 200) {
          log(`[auth] token exchange failed: ${res.status}`);
          return fail("google");
        }
        idToken = (await res.json()).id_token;
      } catch (e) {
        log(`[auth] token exchange failed: ${errName(e)}`);
        return fail("google");
      }
      if (typeof idToken !== "string" || idToken === "") {
        log("[auth] token exchange failed: no id_token");
        return fail("google");
      }
      let payload;
      try {
        const v = await jwtVerify(idToken, jwks(), {
          issuer: GOOGLE_ISSUERS,
          audience: cfg.clientId,
          algorithms: ["RS256"],
          clockTolerance: 60,
          currentDate: new Date(now())
        });
        payload = v.payload;
      } catch (e) {
        const c = e?.code;
        log(`[auth] id_token rejected: ${typeof c === "string" ? c : errName(e)}`);
        return fail("google");
      }
      if (typeof payload.nonce !== "string" || !equalStrings3(payload.nonce, oauth.nn)) return fail("state");
      if (payload.email_verified !== true || typeof payload.email !== "string" || payload.email === "") return fail("unverified");
      if (typeof payload.sub !== "string" || payload.sub === "" || payload.sub.length > 255) return fail("google");
      const sub = payload.sub;
      const email = payload.email.toLowerCase();
      const r = roles.resolve(email);
      const user = fileUser(email);
      const isOwner = r.roles.includes("owner");
      if (!isOwner && user?.sub !== void 0 && user.sub !== sub) {
        log(`[auth] sub mismatch for ${email}`);
        return fail("mismatch", email);
      }
      if (r.disabled) return fail("disabled", email);
      const t = now();
      const iat = Math.floor(t / 1e3);
      const sid = randomBytes5(12).toString("hex");
      const name = typeof payload.name === "string" && payload.name !== "" ? payload.name.slice(0, 80) : void 0;
      const picture = typeof payload.picture === "string" ? payload.picture : void 0;
      const claims = { s: sub, e: email, v: user?.sessionVersion ?? 0, i: iat, via: "google" };
      if (name) claims.n = name;
      if (picture) claims.p = picture;
      let token;
      try {
        token = issueToken(claims, sid, t);
      } catch {
        log("[auth] could not issue the identity cookie");
        return fail("google", email);
      }
      const verified = verifyIdentityToken(secret(), token, t);
      const identity = buildIdentity(
        { sub, sid, iat, exp: verified?.exp ?? iat + IDENTITY_DAYS * 86400, email, name: verified?.n, picture: verified?.p, via: "google" },
        r
      );
      if (await refused(identity, sub)) return fail("refused", email);
      const cookies = [setCookie(idName(secure), token, IDENTITY_DAYS * 86400, secure)];
      if (allowSilent) cookies.push(setCookie(hintName(secure), encodeURIComponent(email), HINT_DAYS * 86400, secure));
      cookies.push(clearOauth);
      if (legacy) cookies.push(legacy.clearCookie(req.secure));
      emit({ type: "auth.sign_in", app: o.app, uid: identity.uid, sub, sid, email, via: "google", listed: r.listed, silent: oauth.pr === "none" });
      return redirect(oauth.rt, cookies);
    },
    me(req) {
      const { identity, disabled } = inspect(req);
      const authed = identity !== null;
      const access = authed && (o.accessGrant === null || hasGrant(identity.grants, o.accessGrant));
      const me = {
        authed,
        access,
        mode,
        signIn: {
          google: mode !== "password" && configOk,
          password: legacy !== void 0 && passwordAllowed(req)
        },
        hint: hintOf(req) !== null,
        user: null
      };
      if (identity) {
        const { sub: _sub, sid: _sid, ...view } = identity;
        void _sub;
        void _sid;
        me.user = view;
      }
      if (disabled) me.reason = "disabled";
      else if (authed && !access) me.reason = "no_access";
      return me;
    },
    logout(req) {
      const { identity } = inspect(req);
      const cookies = [clearCookie(idName(req.secure), req.secure)];
      if (legacy) cookies.push(legacy.clearCookie(req.secure));
      if (identity) emit({ type: "auth.sign_out", app: o.app, uid: identity.uid, sub: identity.sub, sid: identity.sid });
      return { status: 204, headers: {}, cookies };
    },
    async devLogin(req, email) {
      if (!devLoginOn) return json(404, { error: "Not found." });
      if (!isDirectLocal(req)) return json(403, { error: "Dev sign-in works only from this machine." });
      if (!configOk) return notSetUp();
      const e = typeof email === "string" ? email.trim().toLowerCase() : "";
      const user = fileUser(e);
      if (e === "" || e !== ownerEmail && !user) return json(404, { error: "That email is not in the roles file." });
      const r = roles.resolve(e);
      const t = now();
      const iat = Math.floor(t / 1e3);
      const sid = randomBytes5(12).toString("hex");
      const sub = `dev:${e}`;
      const claims = { s: sub, e, v: user?.sessionVersion ?? 0, i: iat, via: "dev" };
      if (user?.name) claims.n = user.name;
      let token;
      try {
        token = issueToken(claims, sid, t);
      } catch {
        return json(403, { error: "Sign-in was refused." });
      }
      const verified = verifyIdentityToken(secret(), token, t);
      const identity = buildIdentity({ sub, sid, iat, exp: verified?.exp ?? iat + IDENTITY_DAYS * 86400, email: e, name: verified?.n, via: "dev" }, r);
      if (await refused(identity, sub)) {
        emit({ type: "auth.sign_in_failed", app: o.app, code: "refused", email: e });
        return json(403, { error: "Sign-in was refused." });
      }
      emit({ type: "auth.sign_in", app: o.app, uid: identity.uid, sub, sid, email: e, via: "dev", listed: r.listed, silent: false });
      return { status: 204, headers: {}, cookies: [setCookie(idName(req.secure), token, IDENTITY_DAYS * 86400, req.secure)] };
    },
    ...askAccess()
  };
  function askAccess() {
    const asked = /* @__PURE__ */ new Map();
    return {
      async requestAccess(req) {
        if (!askEnabled) return json(404, { error: "Not found." });
        const { identity } = inspect(req);
        if (!identity || o.accessGrant === null || can(identity, o.accessGrant)) return json(400, { error: "There is nothing to request." });
        const t = now();
        const last = asked.get(identity.uid);
        if (last !== void 0 && t - last < ASK_WINDOW_MS) return json(429, { error: "You already asked. Nish will see it in the inbox." });
        asked.delete(identity.uid);
        asked.set(identity.uid, t);
        while (asked.size > ASK_CAP) asked.delete(asked.keys().next().value);
        try {
          const res = await doFetch(GATE_ACCESS_REQUESTS, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              app: o.app,
              appName: o.appName,
              email: identity.email,
              name: identity.name,
              uid: identity.uid,
              grant: o.accessGrant
            }),
            signal: AbortSignal.timeout(5e3)
          });
          if (res.status >= 200 && res.status < 300) return { status: 204, headers: {}, cookies: [] };
        } catch {
        }
        asked.delete(identity.uid);
        return json(502, { error: "Could not send the request. Try again later." });
      }
    };
  }
}
export {
  ACTION_TOKEN_FIELD,
  DEFAULT_AUTH_FILE,
  GATE_ACCESS_REQUESTS,
  GOOGLE_AUTHORIZE,
  GOOGLE_ISSUERS,
  GOOGLE_JWKS,
  GOOGLE_TOKEN,
  GRANT_RE,
  IDENTITY_DAYS,
  INBOX_ACTION_HEADER,
  INBOX_ACTION_PATH,
  INBOX_ACTION_TIMEOUT_MS,
  INBOX_DEFAULT_SETTINGS,
  INBOX_SOURCE_LABELS,
  MAX_IDENTITY_TOKEN_BYTES,
  MAX_ROLES_BYTES,
  MIN_SECRET_BYTES,
  SANDBOX_FRAME_SCRIPT,
  SESSION_DAYS,
  actionTokenMatches,
  appRoot,
  authConfigFromEnv,
  authFilePath,
  checkAuthConfig,
  checkServiceRequest,
  clientIp,
  createGoogleAuth,
  createIdentityToken,
  createInboxClient,
  createLimiter,
  createRolesStore,
  createServiceTokens,
  createSessionAuth,
  createSessionToken,
  createSpaHandler,
  envNumber,
  errorResponse,
  hasGrant,
  hashActionToken,
  hashServiceToken,
  inboxAction,
  inboxActionTarget,
  installProcessHandlers,
  isCrossSiteWrite,
  isDirectCall,
  isDirectLocal,
  isDirectLoopback,
  isInboxActionTarget,
  isInboxCall,
  isLoopback,
  jsonRevocationStore,
  loadAppEnv,
  loadAuthConfig,
  loadManagedServiceTokens,
  loadServiceTokens,
  mintServiceToken,
  newActionToken,
  parseAuthEnv,
  parseInboxActionCall,
  parseInboxEvent,
  parseRolesFile,
  passwordMatches,
  readAuthFile,
  readCookie,
  resolveGrants,
  safeReturnPath,
  sandboxFrameDocument,
  uidOf,
  verifyIdentityToken,
  verifySessionToken
};
//# sourceMappingURL=index.js.map
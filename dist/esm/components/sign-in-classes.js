// src/components/sign-in-classes.ts
var GOOGLE_BUTTON_VARS = {
  light: {
    "--nish-google-bg": "#FFFFFF",
    "--nish-google-line": "#747775",
    "--nish-google-text": "#1F1F1F"
  },
  dark: {
    "--nish-google-bg": "#131314",
    "--nish-google-line": "#8E918F",
    "--nish-google-text": "#E3E3E3"
  }
};
var GOOGLE_BUTTON_CLASS = "inline-flex min-h-11 w-full items-center justify-center gap-3 rounded-lg border border-[var(--nish-google-line)] bg-[var(--nish-google-bg)] px-4 py-2.5 text-sm font-medium text-[var(--nish-google-text)] no-underline outline-none transition-colors duration-150 hover:no-underline hover:opacity-90 focus-visible:ring-2 focus-visible:ring-th-accent forced-colors:border-[ButtonText]";
var AUTH_ACTION_CLASS = "min-h-11 w-full sm:w-auto";
var DEFAULT_START_PATH = "/auth/google/start";
function signInHref(startPath = DEFAULT_START_PATH, returnTo, prompt) {
  const q = new URLSearchParams();
  if (returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//")) q.set("return", returnTo);
  if (prompt) q.set("prompt", prompt);
  const s = q.toString();
  return s ? `${startPath}${startPath.includes("?") ? "&" : "?"}${s}` : startPath;
}
var CODES = ["state", "denied", "unverified", "google", "config", "disabled", "sso", "mismatch", "rate", "refused"];
function authErrorOf(search) {
  const v = new URLSearchParams(search).get("auth_error");
  return v !== null && CODES.includes(v) ? v : null;
}
function withoutAuthError(search) {
  const q = new URLSearchParams(search);
  q.delete("auth_error");
  const s = q.toString();
  return s ? `?${s}` : "";
}
export {
  AUTH_ACTION_CLASS,
  DEFAULT_START_PATH,
  GOOGLE_BUTTON_CLASS,
  GOOGLE_BUTTON_VARS,
  authErrorOf,
  signInHref,
  withoutAuthError
};

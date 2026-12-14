"use client";

// src/components/identity.tsx
import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_START_PATH, authErrorOf, signInHref as buildSignInHref, withoutAuthError } from "./sign-in-classes.js";
async function fetchMe(url, signal) {
  const res = await fetch(url, { credentials: "same-origin", headers: { accept: "application/json" }, signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json();
}
function claimSilentTry() {
  try {
    const key = `nish-sso:${location.host}`;
    if (sessionStorage.getItem(key)) return false;
    sessionStorage.setItem(key, "1");
    return true;
  } catch {
    return false;
  }
}
function useIdentity(o = {}) {
  const url = o.url ?? "/api/me";
  const startPath = o.startPath ?? DEFAULT_START_PATH;
  const silent = o.silent !== false;
  const [state, setState] = useState({
    me: null,
    loading: true,
    error: null
  });
  const first = useRef(true);
  const signInHref = useCallback(
    (returnTo, prompt) => buildSignInHref(startPath, returnTo, prompt),
    [startPath]
  );
  const load = useCallback(
    async (signal) => {
      try {
        const me = await fetchMe(url, signal);
        if (signal?.aborted) return;
        if (first.current) {
          first.current = false;
          if (silent && !me.authed && me.signIn.google && me.hint && claimSilentTry()) {
            window.location.assign(buildSignInHref(startPath, location.pathname + location.search, "none"));
            return;
          }
        }
        setState({ me, loading: false, error: null });
      } catch (e) {
        if (signal?.aborted) return;
        first.current = false;
        setState({ me: null, loading: false, error: e instanceof Error ? e.message : "Request failed" });
      }
    },
    [url, silent, startPath]
  );
  useEffect(() => {
    first.current = true;
    const ctl = new AbortController();
    void load(ctl.signal);
    return () => ctl.abort();
  }, [load]);
  const refresh = useCallback(() => load(), [load]);
  const signOut = useCallback(async () => {
    try {
      await fetch("/api/logout", { method: "POST", credentials: "same-origin" });
    } catch {
    }
    await load();
  }, [load]);
  return { me: state.me, loading: state.loading, error: state.error, refresh, signOut, signInHref };
}
function authErrorFromUrl() {
  if (typeof window === "undefined") return null;
  const code = authErrorOf(window.location.search);
  if (new URLSearchParams(window.location.search).has("auth_error")) {
    try {
      window.history.replaceState(window.history.state, "", window.location.pathname + withoutAuthError(window.location.search) + window.location.hash);
    } catch {
    }
  }
  return code;
}
export {
  authErrorFromUrl,
  useIdentity
};

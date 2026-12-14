"use client";

// src/components/sign-in.tsx
import { useState } from "react";
import { cn } from "../cn.js";
import { Avatar } from "./avatar.js";
import { Callout } from "./display.js";
import { Field } from "./forms.js";
import { GoogleMark } from "./google-mark.js";
import { DropdownMenu, MenuItem, MenuLabel, MenuSeparator } from "./menu.js";
import { Button, Card, Input } from "./primitives.js";
import { buttonClass } from "./primitives-classes.js";
import { useStrings } from "./provider.js";
import { AUTH_STRINGS } from "./strings.js";
import { useTheme } from "./theme-toggle.js";
import { AUTH_ACTION_CLASS, DEFAULT_START_PATH, GOOGLE_BUTTON_CLASS, GOOGLE_BUTTON_VARS, signInHref } from "./sign-in-classes.js";
import { jsx, jsxs } from "react/jsx-runtime";
function SignInCard({ appName, me, returnTo, startPath = DEFAULT_START_PATH, error, onPassword, className, ref }) {
  const strings = useStrings(AUTH_STRINGS);
  const { scheme } = useTheme();
  const google = me?.signIn.google ?? true;
  const password = !!onPassword && !!me?.signIn.password;
  const [shown, setShown] = useState(false);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const open = password && (shown || !google);
  const errorText = error && error !== "sso" ? strings.authError(error) : "";
  async function submit(e) {
    e.preventDefault();
    if (!onPassword || busy || value === "") return;
    setBusy(true);
    setMessage(null);
    try {
      setMessage(await onPassword(value));
    } catch {
      setMessage(strings.authError("google"));
    } finally {
      setBusy(false);
    }
  }
  return /* @__PURE__ */ jsx(Card, { ref, title: strings.signInTitle(appName), padding: "md", className: cn("w-full max-w-md", className), children: /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-4", children: [
    /* @__PURE__ */ jsx("p", { className: "text-sm text-th-hi2", children: strings.signInBody }),
    errorText ? /* @__PURE__ */ jsx(Callout, { tone: "loss", live: true, children: errorText }) : null,
    google ? /* @__PURE__ */ jsxs("a", { href: signInHref(startPath, returnTo), className: GOOGLE_BUTTON_CLASS, style: GOOGLE_BUTTON_VARS[scheme], children: [
      /* @__PURE__ */ jsx(GoogleMark, {}),
      /* @__PURE__ */ jsx("span", { children: strings.signInWithGoogle })
    ] }) : null,
    password && !open ? /* @__PURE__ */ jsx(Button, { variant: "link", className: cn("self-start", AUTH_ACTION_CLASS, "w-auto"), onClick: () => setShown(true), children: strings.usePassword }) : null,
    open ? /* @__PURE__ */ jsxs("form", { onSubmit: submit, className: "flex flex-col gap-3", noValidate: true, children: [
      /* @__PURE__ */ jsx(Field, { label: strings.password, error: message ?? void 0, children: /* @__PURE__ */ jsx(
        Input,
        {
          type: "password",
          name: "password",
          autoComplete: "current-password",
          value,
          onChange: (e) => setValue(e.target.value),
          disabled: busy
        }
      ) }),
      /* @__PURE__ */ jsx(Button, { type: "submit", variant: "primary", loading: busy, className: AUTH_ACTION_CLASS, children: busy ? strings.signingIn : strings.signIn })
    ] }) : null
  ] }) });
}
function NoAccessCard({ appName, me, onSignOut, onRequestAccess, startPath = DEFAULT_START_PATH, className, ref }) {
  const strings = useStrings(AUTH_STRINGS);
  const disabled = me.reason === "disabled";
  const [phase, setPhase] = useState("idle");
  const [message, setMessage] = useState(null);
  async function request() {
    if (!onRequestAccess || phase !== "idle") return;
    setPhase("sending");
    setMessage(null);
    try {
      const err = await onRequestAccess();
      setMessage(err);
      setPhase(err === null ? "sent" : "idle");
    } catch {
      setMessage(strings.authError("google"));
      setPhase("idle");
    }
  }
  return /* @__PURE__ */ jsx(Card, { ref, title: strings.noAccessTitle, padding: "md", className: cn("w-full max-w-md", className), children: /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-4", children: [
    /* @__PURE__ */ jsx("p", { className: "text-sm text-th-hi2", children: disabled ? strings.disabledBody : strings.noAccessBody(me.user?.email ?? "", appName) }),
    message ? /* @__PURE__ */ jsx(Callout, { tone: "loss", live: true, children: message }) : null,
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-2 sm:flex-row sm:flex-wrap", children: [
      onRequestAccess && !disabled ? phase === "sent" ? /* @__PURE__ */ jsx("p", { role: "status", className: "text-sm text-th-hi", children: strings.requestSent }) : /* @__PURE__ */ jsx(Button, { variant: "primary", loading: phase === "sending", className: AUTH_ACTION_CLASS, onClick: () => void request(), children: strings.requestAccess }) : null,
      /* @__PURE__ */ jsx("a", { href: signInHref(startPath, void 0, "select_account"), className: buttonClass({ variant: "secondary", className: cn("justify-center", AUTH_ACTION_CLASS) }), children: strings.switchAccount }),
      /* @__PURE__ */ jsx(Button, { variant: "ghost", className: AUTH_ACTION_CLASS, onClick: onSignOut, children: strings.signOut })
    ] })
  ] }) });
}
function UserMenu({ me, onSignOut, startPath = DEFAULT_START_PATH, className }) {
  const strings = useStrings(AUTH_STRINGS);
  const user = me.user;
  if (!user) return null;
  const label = user.name ?? user.email;
  return /* @__PURE__ */ jsxs(
    DropdownMenu,
    {
      align: "end",
      sheetBelow: "sm",
      sheetTitle: strings.accountMenu,
      className: "min-w-56",
      trigger: /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          "aria-label": strings.accountMenu,
          className: cn(
            "inline-flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-th-accent",
            className
          ),
          children: /* @__PURE__ */ jsx(Avatar, { src: user.picture, name: label, alt: "", className: "size-11" })
        }
      ),
      children: [
        /* @__PURE__ */ jsx(MenuLabel, { className: "truncate text-xs font-normal normal-case tracking-normal text-th-hi3", children: user.email }),
        user.roles.length > 0 ? /* @__PURE__ */ jsx(MenuLabel, { className: "pt-0 text-xs font-normal normal-case tracking-normal text-th-hi2", children: strings.rolesLabel(user.roles.join(", ")) }) : null,
        /* @__PURE__ */ jsx(MenuSeparator, {}),
        /* @__PURE__ */ jsx(MenuItem, { onSelect: () => window.location.assign(signInHref(startPath, void 0, "select_account")), children: strings.switchAccount }),
        /* @__PURE__ */ jsx(MenuItem, { onSelect: onSignOut, children: strings.signOut })
      ]
    }
  );
}
export {
  NoAccessCard,
  SignInCard,
  UserMenu
};

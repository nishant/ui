"use client";

// src/components/now-playing.tsx
import { useRef, useState } from "react";
import { cn } from "../cn.js";
import { useIsoLayoutEffect } from "./client.js";
import { MusicIcon, PauseIcon, PlayIcon, RepeatIcon, ShuffleIcon, SkipBackIcon, SkipForwardIcon } from "./icons.js";
import { MediaThumb } from "./media.js";
import { IconButton } from "./primitives.js";
import { Progress } from "./progress.js";
import { useStrings } from "./provider.js";
import { Slider } from "./slider.js";
import { PLAYER_STRINGS } from "./strings.js";
import { jsx, jsxs } from "react/jsx-runtime";
var NEXT_REPEAT = { off: "all", all: "one", one: "off" };
function clock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor(s % 3600 / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}
var usable = (n) => typeof n === "number" && Number.isFinite(n);
function usePosition(positionMs, positionAt, durationMs, playing) {
  const at = (ms) => Math.floor(Math.min(Math.max(ms, 0), durationMs) / 1e3);
  const [seconds, setSeconds] = useState(() => at(positionMs));
  const base = useRef(null);
  const now = () => {
    const b = base.current;
    if (!b) return positionMs;
    return b.ms + (b.playing ? Math.max(0, Date.now() - b.at) : 0);
  };
  useIsoLayoutEffect(() => {
    if (base.current) base.current = { ms: now(), at: Date.now(), playing };
  }, [playing]);
  useIsoLayoutEffect(() => {
    base.current = { ms: positionMs, at: positionAt ?? Date.now(), playing };
    setSeconds(at(now()));
  }, [positionMs, positionAt, durationMs]);
  useIsoLayoutEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setSeconds(at(now())), 500);
    return () => clearInterval(id);
  }, [playing, positionMs, positionAt, durationMs]);
  const jump = (ms) => {
    base.current = { ms, at: Date.now(), playing };
    setSeconds(at(ms));
  };
  return [seconds, jump];
}
function Position({
  positionMs,
  positionAt,
  durationMs,
  playing,
  onSeek,
  disabled,
  compact
}) {
  const t = useStrings(PLAYER_STRINGS);
  const [live, jump] = usePosition(positionMs, positionAt, durationMs, playing);
  const [drag, setDrag] = useState(null);
  const total = Math.floor(durationMs / 1e3);
  const shown = drag ?? live;
  const say = (v) => t.playerPositionOf(clock(v), clock(total));
  if (compact || !onSeek) {
    return /* @__PURE__ */ jsxs("div", { className: "grid gap-1", children: [
      /* @__PURE__ */ jsx(Progress, { value: Math.min(shown, total), max: total, size: "xs", "aria-label": t.playerPosition, formatValue: say }),
      compact ? null : /* @__PURE__ */ jsx(Times, { shown, total })
    ] });
  }
  return /* @__PURE__ */ jsxs("div", { className: "grid", children: [
    /* @__PURE__ */ jsx(
      Slider,
      {
        "aria-label": t.playerPosition,
        className: "-mx-2.5 w-auto",
        min: 0,
        max: total,
        value: Math.min(shown, total),
        disabled,
        formatValue: say,
        onValueChange: setDrag,
        onValueCommit: (v) => {
          if (drag === null && v === live) return;
          jump(v * 1e3);
          setDrag(null);
          onSeek(v * 1e3);
        }
      }
    ),
    /* @__PURE__ */ jsx(Times, { shown, total })
  ] });
}
function Times({ shown, total }) {
  return /* @__PURE__ */ jsxs("div", { "aria-hidden": "true", className: "flex justify-between text-xs tabular-nums text-th-hi3", children: [
    /* @__PURE__ */ jsx("span", { children: clock(shown) }),
    /* @__PURE__ */ jsx("span", { children: clock(total) })
  ] });
}
function NowPlaying({
  title,
  subtitle,
  detail,
  artUrl,
  artAlt,
  fallback,
  playing,
  positionMs,
  positionAt,
  durationMs,
  onSeek,
  onTogglePlay,
  onPrevious,
  onNext,
  shuffle = false,
  onShuffleChange,
  repeat = "off",
  onRepeatChange,
  disabled = false,
  device,
  actions,
  compact = false,
  className,
  ref,
  ...rest
}) {
  const t = useStrings(PLAYER_STRINGS);
  const position = usable(positionMs) && usable(durationMs) && durationMs >= 1e3 ? /* @__PURE__ */ jsx(
    Position,
    {
      positionMs,
      positionAt,
      durationMs,
      playing,
      onSeek,
      disabled,
      compact
    }
  ) : null;
  const root = {
    role: "group",
    "aria-label": t.player,
    "data-state": playing ? "playing" : "paused",
    "data-disabled": disabled ? "" : void 0,
    ...rest,
    ref
  };
  const toggle = onTogglePlay ? /* @__PURE__ */ jsx(
    IconButton,
    {
      label: playing ? t.playerPause : t.playerPlay,
      variant: compact ? "ghost" : "soft",
      disabled,
      onClick: onTogglePlay,
      className: compact ? "size-11" : "size-12 rounded-full",
      children: playing ? /* @__PURE__ */ jsx(PauseIcon, { size: compact ? 18 : 22 }) : /* @__PURE__ */ jsx(PlayIcon, { size: compact ? 18 : 22 })
    }
  ) : null;
  const next = onNext ? /* @__PURE__ */ jsx(IconButton, { label: t.playerNext, disabled, onClick: onNext, className: "size-11", children: /* @__PURE__ */ jsx(SkipForwardIcon, { size: compact ? 18 : 20, className: "rtl:-scale-x-100" }) }) : null;
  if (compact) {
    return /* @__PURE__ */ jsxs("div", { ...root, className: cn("grid w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-1.5", className), children: [
      /* @__PURE__ */ jsxs("div", { className: "flex min-w-0 items-center gap-2.5", children: [
        /* @__PURE__ */ jsx(MediaThumb, { src: artUrl, alt: artAlt, shape: "square", size: "md", fallback: fallback ?? /* @__PURE__ */ jsx(MusicIcon, { size: 20 }) }),
        /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1", children: [
          /* @__PURE__ */ jsx("div", { className: "truncate text-sm font-medium text-th-hi", children: /* @__PURE__ */ jsx("bdi", { children: title }) }),
          subtitle ? /* @__PURE__ */ jsx("div", { className: "truncate text-xs text-th-hi2", children: /* @__PURE__ */ jsx("bdi", { children: subtitle }) }) : null
        ] }),
        toggle || next ? /* @__PURE__ */ jsxs("div", { className: "flex shrink-0 items-center", children: [
          toggle,
          next
        ] }) : null
      ] }),
      position,
      device || actions ? /* @__PURE__ */ jsxs("div", { className: "flex min-w-0 flex-wrap items-center justify-between gap-2", children: [
        /* @__PURE__ */ jsx("div", { className: "min-w-0", children: device }),
        actions ? /* @__PURE__ */ jsx("div", { className: "flex shrink-0 items-center gap-1", children: actions }) : null
      ] }) : null
    ] });
  }
  return /* @__PURE__ */ jsxs("div", { ...root, className: cn("grid w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-3", className), children: [
    /* @__PURE__ */ jsxs("div", { className: "flex min-w-0 items-center gap-4", children: [
      /* @__PURE__ */ jsx(
        MediaThumb,
        {
          src: artUrl,
          alt: artAlt,
          shape: "square",
          fallback: fallback ?? /* @__PURE__ */ jsx(MusicIcon, { className: "size-8!" }),
          className: "size-24 min-[480px]:size-32"
        }
      ),
      /* @__PURE__ */ jsxs("div", { className: "grid min-w-0 flex-1 gap-0.5", children: [
        /* @__PURE__ */ jsx("div", { className: "line-clamp-2 text-lg font-semibold text-th-hi wrap-anywhere", children: /* @__PURE__ */ jsx("bdi", { children: title }) }),
        subtitle ? /* @__PURE__ */ jsx("div", { className: "line-clamp-2 text-sm text-th-hi2 wrap-anywhere", children: /* @__PURE__ */ jsx("bdi", { children: subtitle }) }) : null,
        detail ? /* @__PURE__ */ jsx("div", { className: "truncate text-xs text-th-hi3", children: /* @__PURE__ */ jsx("bdi", { children: detail }) }) : null
      ] })
    ] }),
    position,
    toggle || next || onPrevious || onShuffleChange || onRepeatChange ? /* @__PURE__ */ jsxs("div", { className: "mx-auto flex w-full max-w-xs items-center justify-evenly", children: [
      onShuffleChange ? /* @__PURE__ */ jsx(IconButton, { label: t.playerShuffle, active: shuffle, disabled, onClick: () => onShuffleChange(!shuffle), className: "size-11", children: /* @__PURE__ */ jsx(ShuffleIcon, { size: 18 }) }) : null,
      onPrevious ? /* @__PURE__ */ jsx(IconButton, { label: t.playerPrevious, disabled, onClick: onPrevious, className: "size-11", children: /* @__PURE__ */ jsx(SkipBackIcon, { size: 20, className: "rtl:-scale-x-100" }) }) : null,
      toggle,
      next,
      onRepeatChange ? /* @__PURE__ */ jsx(
        IconButton,
        {
          label: t.playerRepeat(repeat),
          active: repeat !== "off",
          disabled,
          onClick: () => onRepeatChange(NEXT_REPEAT[repeat]),
          className: "size-11",
          children: /* @__PURE__ */ jsx(RepeatIcon, { one: repeat === "one", size: 18 })
        }
      ) : null
    ] }) : null,
    device || actions ? /* @__PURE__ */ jsxs("div", { className: "flex min-w-0 flex-wrap items-center justify-between gap-2", children: [
      /* @__PURE__ */ jsx("div", { className: "min-w-0", children: device }),
      actions ? /* @__PURE__ */ jsx("div", { className: "flex shrink-0 items-center gap-1", children: actions }) : null
    ] }) : null
  ] });
}
export {
  NowPlaying
};

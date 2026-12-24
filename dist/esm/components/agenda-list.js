"use client";

// src/components/agenda-list.tsx
import { useId } from "react";
import { cn } from "../cn.js";
import { getDefaultLocale } from "../format.js";
import { addDays, resolveLocale } from "./calendar-classes.js";
import {
  calendarDays,
  calendarMarks,
  calendarToneColor,
  formatCalendarDay,
  formatCalendarTime,
  itemsOnDay,
  zonedDate
} from "./calendar-items.js";
import { CalendarMark } from "./calendar-mark.js";
import { useCalendarNow } from "./calendar-now.js";
import { Skeleton } from "./feedback.js";
import { useNishContext, useStrings } from "./provider.js";
import { CALENDAR_VIEW_STRINGS } from "./strings.js";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
function ToneBar({ item, className }) {
  const color = calendarToneColor(item.tone);
  const tentative = item.status === "tentative";
  const hatched = !!item.hatched && !tentative;
  return /* @__PURE__ */ jsx(
    "span",
    {
      "aria-hidden": "true",
      "data-hatched": hatched ? "" : void 0,
      className: cn(
        "w-1 shrink-0 self-stretch rounded-full forced-colors:bg-[color:CanvasText]",
        tentative && "border-2 border-dashed bg-transparent forced-colors:bg-transparent forced-colors:border-[color:CanvasText]",
        hatched && "w-1.5",
        item.status === "declined" && "opacity-50",
        className
      ),
      style: tentative ? { borderColor: color } : hatched ? { background: `repeating-linear-gradient(135deg, ${color} 0 3px, transparent 3px 6px)`, boxShadow: `inset 0 0 0 1px ${color}` } : { background: color }
    }
  );
}
function AgendaList({
  items,
  from,
  to,
  timeZone,
  locale,
  hourCycle,
  now: nowProp,
  onItemClick,
  showEmptyDays = false,
  emptyDay,
  label,
  loading,
  empty,
  className,
  ref,
  ...rest
}) {
  const t = useStrings(CALENDAR_VIEW_STRINGS);
  const config = useNishContext();
  const loc = resolveLocale(locale ?? config.locale ?? getDefaultLocale());
  const now = useCalendarNow(nowProp);
  const baseId = useId();
  if (loading) {
    return /* @__PURE__ */ jsx("div", { ...rest, ref, role: "group", "aria-busy": "true", "aria-label": label, className: cn("flex w-full flex-col gap-2", className), children: [0, 1, 2, 3].map((i) => /* @__PURE__ */ jsx(Skeleton, { className: "h-11 w-full rounded-lg" }, i)) });
  }
  const today = now != null ? zonedDate(now, timeZone) : null;
  const tomorrow = today ? addDays(today, 1) : null;
  const time = (ms) => formatCalendarTime(ms, timeZone, loc, hourCycle);
  const days = calendarDays(from, to).map((date) => ({ date, entries: itemsOnDay(items, date, timeZone) }));
  const total = days.reduce((n, d) => n + d.entries.length, 0);
  if (total === 0) {
    return /* @__PURE__ */ jsx(
      "div",
      {
        ...rest,
        ref,
        role: "group",
        "aria-label": label,
        className: cn("flex min-h-24 w-full items-center justify-center rounded-xl text-sm text-th-hi3", className),
        children: empty ?? t.calendarNothing
      }
    );
  }
  const shown = days.filter((d) => d.entries.length > 0 || showEmptyDays || d.date === today);
  const timeText = (e) => {
    if (e.allDayLike || !e.startsToday && !e.endsToday) return t.calendarAllDay;
    if (e.startsToday && e.endsToday) {
      return /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsx("span", { className: "block", children: time(e.item.start) }),
        /* @__PURE__ */ jsx("span", { className: "block text-th-hi3", children: time(e.item.end) })
      ] });
    }
    if (e.startsToday) return /* @__PURE__ */ jsxs("span", { className: "block", children: [
      time(e.item.start),
      " \u2013"
    ] });
    return /* @__PURE__ */ jsxs("span", { className: "block", children: [
      "\u2013 ",
      time(e.item.end)
    ] });
  };
  const nowMarker = (key) => /* @__PURE__ */ jsxs("li", { "data-now": "", className: "relative flex h-3 items-center", "aria-label": now != null ? t.calendarNow(time(now)) : void 0, children: [
    /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: "absolute start-0 size-2 -translate-x-1/2 rounded-full bg-th-loss rtl:translate-x-1/2 forced-colors:bg-[color:Highlight]" }),
    /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: "h-0.5 w-full bg-th-loss forced-colors:bg-[color:Highlight]" })
  ] }, key);
  return /* @__PURE__ */ jsx("div", { ...rest, ref, role: "group", "aria-label": label, className: cn("w-full min-w-0", className), children: shown.map(({ date, entries }) => {
    const headId = `${baseId}-${date}`;
    const head = date === today ? t.calendarToday : date === tomorrow ? t.calendarTomorrow : formatCalendarDay(date, loc, { weekday: "long" });
    const sub = formatCalendarDay(date, loc, { month: "short", day: "numeric" });
    const isToday = date === today;
    let nowAt = -1;
    if (isToday && now != null) {
      nowAt = entries.findIndex((e) => !e.allDayLike && e.startsToday && e.item.start > now);
      if (nowAt < 0) nowAt = entries.length;
    }
    return /* @__PURE__ */ jsxs("section", { "aria-labelledby": headId, "data-date": date, "data-today": isToday ? "" : void 0, children: [
      /* @__PURE__ */ jsxs(
        "h3",
        {
          id: headId,
          className: "sticky top-0 z-[var(--nish-z-sticky,1)] flex items-baseline gap-2 border-b border-th-line bg-th-surface px-1 py-1.5 text-sm font-semibold text-th-hi",
          children: [
            /* @__PURE__ */ jsx("span", { className: cn(isToday && "text-th-accent"), children: head }),
            /* @__PURE__ */ jsx("span", { className: "text-xs font-normal text-th-hi3", children: sub })
          ]
        }
      ),
      /* @__PURE__ */ jsxs("ul", { className: "py-1", children: [
        entries.length === 0 && /* @__PURE__ */ jsxs(Fragment, { children: [
          isToday && nowAt >= 0 && nowMarker("now"),
          /* @__PURE__ */ jsx("li", { className: "flex min-h-11 items-center px-1 text-sm text-th-hi3", children: emptyDay ?? t.calendarNothing })
        ] }),
        entries.map((e, i) => {
          const { item } = e;
          const declined = item.status === "declined";
          const note = item.status === "tentative" ? t.calendarTentative : declined ? t.calendarDeclined : null;
          const span = e.dayCount > 1 ? t.calendarDayOf(e.dayIndex, e.dayCount) : null;
          const metaLine = [item.meta, span].filter(Boolean).join(" \xB7 ");
          const marks = calendarMarks(item);
          const body = /* @__PURE__ */ jsxs(Fragment, { children: [
            /* @__PURE__ */ jsx("span", { className: "w-[4.75rem] shrink-0 text-xs leading-5 tabular-nums text-th-hi2", children: timeText(e) }),
            /* @__PURE__ */ jsx(ToneBar, { item }),
            /* @__PURE__ */ jsxs("span", { className: "flex min-w-0 flex-1 flex-col", children: [
              /* @__PURE__ */ jsx("span", { className: cn("truncate text-sm font-medium", declined ? "text-th-hi2 line-through" : "text-th-hi"), children: item.title }),
              marks.length > 0 ? /* @__PURE__ */ jsxs("span", { className: "flex min-w-0 items-center gap-1 text-xs text-th-hi3", "data-marks": "", children: [
                marks.map((m, j) => /* @__PURE__ */ jsx(CalendarMark, { mark: m }, j)),
                metaLine && /* @__PURE__ */ jsx("span", { className: "min-w-0 truncate", children: metaLine })
              ] }) : metaLine && /* @__PURE__ */ jsx("span", { className: "truncate text-xs text-th-hi3", children: metaLine }),
              note && /* @__PURE__ */ jsx("span", { className: "sr-only", children: note })
            ] })
          ] });
          const rowClass = "flex min-h-11 w-full items-start gap-2.5 rounded-lg px-1 py-1.5 text-start";
          return [
            i === nowAt ? nowMarker(`now-${i}`) : null,
            /* @__PURE__ */ jsx("li", { "data-item": item.id, "data-status": item.status ?? "confirmed", children: onItemClick ? /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                className: cn(
                  rowClass,
                  "cursor-pointer outline-none hover:bg-th-elevated focus-visible:ring-2 focus-visible:ring-th-accent forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-[Highlight]"
                ),
                onClick: () => onItemClick(item.id),
                children: body
              }
            ) : /* @__PURE__ */ jsx("div", { className: rowClass, children: body }) }, `${item.id}-${i}`)
          ];
        }),
        entries.length > 0 && nowAt === entries.length && nowMarker("now-end")
      ] })
    ] }, date);
  }) });
}
export {
  AgendaList,
  ToneBar
};

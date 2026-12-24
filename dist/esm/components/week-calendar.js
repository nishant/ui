"use client";

// src/components/week-calendar.tsx
import {
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { cn } from "../cn.js";
import { getDefaultLocale } from "../format.js";
import { AgendaList, ToneBar } from "./agenda-list.js";
import { addDays, resolveLocale, startOfWeek } from "./calendar-classes.js";
import {
  calendarHatch,
  calendarMarks,
  calendarToneColor,
  formatCalendarDay,
  formatCalendarTime,
  itemsOnDay,
  layoutDay,
  minuteText,
  zonedDate,
  zonedMinutes
} from "./calendar-items.js";
import { CalendarMark } from "./calendar-mark.js";
import { useCalendarNow } from "./calendar-now.js";
import { isRtl } from "./client.js";
import { mergeRefs } from "./data-classes.js";
import { Skeleton } from "./feedback.js";
import { useMediaQuery, useNarrow } from "./hooks.js";
import { useNishContext, useStrings } from "./provider.js";
import { CALENDAR_VIEW_STRINGS } from "./strings.js";
import { jsx, jsxs } from "react/jsx-runtime";
var ALL_DAY_ROWS = 2;
function WeekCalendar({
  items,
  start: startProp,
  days = 7,
  timeZone,
  locale,
  hourCycle,
  weekStartsOn,
  now: nowProp,
  scrollToHour = 8,
  slotMinutes = 30,
  onItemClick,
  onSlotClick,
  mode = "auto",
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
  const narrow = useNarrow();
  const coarse = useMediaQuery("(pointer: coarse)");
  const now = useCalendarNow(nowProp);
  const hourH = coarse ? 88 : 48;
  const scrollRef = useRef(null);
  const rootRef = useRef(null);
  const setRoot = useMemo(() => mergeRefs(rootRef, ref), [ref]);
  const [allDayOpen, setAllDayOpen] = useState(false);
  const [openMore, setOpenMore] = useState(null);
  const agenda = mode === "agenda" || mode === "auto" && narrow;
  const start = days === 7 && weekStartsOn !== void 0 ? startOfWeek(startProp, weekStartsOn) : startProp;
  const dates = Array.from({ length: Math.max(1, Math.min(7, days)) }, (_, i) => addDays(start, i));
  useEffect(() => {
    if (agenda || loading) return;
    const el = scrollRef.current;
    if (el) el.scrollTop = Math.max(0, Math.max(0, Math.min(24, scrollToHour)) * hourH - 10);
  }, [agenda, loading, hourH, scrollToHour, start]);
  if (agenda) {
    return /* @__PURE__ */ jsx(
      AgendaList,
      {
        ...rest,
        ref,
        items,
        from: dates[0],
        to: dates[dates.length - 1],
        timeZone,
        locale: loc,
        hourCycle,
        now: nowProp,
        onItemClick,
        label,
        loading,
        empty,
        className,
        "data-mode": "agenda"
      }
    );
  }
  if (loading) return /* @__PURE__ */ jsx(Skeleton, { className: cn("h-96 w-full rounded-xl", className) });
  const time = (ms) => formatCalendarTime(ms, timeZone, loc, hourCycle);
  const today = now != null ? zonedDate(now, timeZone) : null;
  const columns = dates.map((date) => {
    const entries = itemsOnDay(items, date, timeZone);
    const allDay = entries.filter((e) => e.allDayLike);
    return { date, allDay, ...layoutDay(entries, 30, 3) };
  });
  const anyAllDay = columns.some((c) => c.allDay.length > 0);
  const maxAllDay = Math.max(0, ...columns.map((c) => c.allDay.length));
  let order = 0;
  const orderOf = /* @__PURE__ */ new Map();
  for (const c of columns) {
    for (const e of c.allDay) orderOf.set(`${c.date}|a|${e.item.id}`, order++);
    for (const p of [...c.placed].sort((a, b) => a.top - b.top || a.col - b.col)) orderOf.set(`${c.date}|t|${p.entry.item.id}`, order++);
  }
  const itemLabel = (e) => {
    const { item } = e;
    const when = e.allDayLike || !e.startsToday && !e.endsToday ? t.calendarAllDay : `${e.startsToday ? time(item.start) : ""} \u2013 ${e.endsToday ? time(item.end) : ""}`.trim();
    const parts = [item.title, ...calendarMarks(item).map((m) => m.label), when];
    if (e.dayCount > 1) parts.push(t.calendarDayOf(e.dayIndex, e.dayCount));
    if (item.meta) parts.push(item.meta);
    if (item.status === "tentative") parts.push(t.calendarTentative);
    if (item.status === "declined") parts.push(t.calendarDeclined);
    return parts.join(", ");
  };
  const onKey = (e) => {
    if (e.key === "Escape" && openMore) {
      setOpenMore(null);
      return;
    }
    const target = e.target;
    const idx = target.getAttribute?.("data-order");
    if (idx == null) return;
    let step = 0;
    if (e.key === "ArrowDown") step = 1;
    else if (e.key === "ArrowUp") step = -1;
    else if (e.key === "ArrowRight" || e.key === "ArrowLeft") step = (e.key === "ArrowRight" ? 1 : -1) * (isRtl(e.currentTarget) ? -1 : 1);
    if (!step) return;
    const next = rootRef.current?.querySelector(`[data-order="${Number(idx) + step}"]`);
    if (next) {
      e.preventDefault();
      next.focus();
    }
  };
  const onColumnClick = (date) => (e) => {
    if (!onSlotClick || e.target !== e.currentTarget) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const minutes = (e.clientY - rect.top) / hourH * 60;
    onSlotClick(date, minuteText(Math.floor(minutes / slotMinutes) * slotMinutes));
  };
  const itemButtonClass = "cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-th-accent forced-colors:border forced-colors:border-[color:CanvasText] forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-[Highlight]";
  const fill = (e) => {
    const color = calendarToneColor(e.item.tone);
    const tentative = e.item.status === "tentative";
    const declined = e.item.status === "declined";
    return {
      background: tentative ? "var(--nish-surface)" : e.item.hatched ? calendarHatch(color, declined ? 12 : 30, declined ? 4 : 8) : `color-mix(in srgb, ${color} ${declined ? 8 : 22}%, var(--nish-surface))`,
      borderColor: color
    };
  };
  const markIcons = (item) => {
    const marks = calendarMarks(item);
    return marks.length === 0 ? null : /* @__PURE__ */ jsx("span", { className: "flex shrink-0 items-center gap-0.5", "data-marks": "", children: marks.map((m, j) => /* @__PURE__ */ jsx(CalendarMark, { mark: m, compact: true }, j)) });
  };
  const gutter = "w-12 shrink-0 pointer-coarse:w-11";
  return /* @__PURE__ */ jsx(
    "div",
    {
      ...rest,
      ref: setRoot,
      role: "group",
      "aria-label": label,
      "data-mode": "grid",
      "data-days": dates.length,
      className: cn("w-full min-w-0 overflow-hidden rounded-xl border border-th-line bg-th-surface", className),
      onKeyDown: onKey,
      children: /* @__PURE__ */ jsxs("div", { ref: scrollRef, className: "relative max-h-[min(70vh,40rem)] overflow-x-hidden overflow-y-auto overscroll-contain", "data-scroll": "", children: [
        /* @__PURE__ */ jsxs("div", { className: "sticky top-0 z-[var(--nish-z-sticky,20)] border-b border-th-line bg-th-surface", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex", children: [
            /* @__PURE__ */ jsx("div", { className: gutter }),
            dates.map((date) => {
              const isToday = date === today;
              return /* @__PURE__ */ jsxs("div", { className: "flex min-w-0 flex-1 flex-col items-center py-1.5", "data-date": date, "data-today": isToday ? "" : void 0, children: [
                /* @__PURE__ */ jsx("span", { className: "truncate text-2xs font-medium uppercase text-th-hi3", children: formatCalendarDay(date, loc, { weekday: "short" }) }),
                /* @__PURE__ */ jsx(
                  "span",
                  {
                    className: cn(
                      "flex size-7 items-center justify-center rounded-full text-sm font-semibold tabular-nums text-th-hi",
                      isToday && "bg-th-accent text-th-on-accent forced-colors:bg-[color:Highlight] forced-colors:text-[color:HighlightText]"
                    ),
                    "aria-current": isToday ? "date" : void 0,
                    children: formatCalendarDay(date, loc, { day: "numeric" })
                  }
                ),
                /* @__PURE__ */ jsx("span", { className: "sr-only", children: formatCalendarDay(date, loc, { weekday: "long", month: "long", day: "numeric" }) })
              ] }, date);
            })
          ] }),
          anyAllDay && /* @__PURE__ */ jsxs("div", { className: "flex border-t border-th-line", "data-allday": "", children: [
            /* @__PURE__ */ jsx("div", { className: cn(gutter, "flex items-start justify-end pe-1.5 pt-1 text-2xs text-th-hi3"), children: t.calendarAllDay }),
            columns.map((c) => {
              const visible = allDayOpen ? c.allDay : c.allDay.slice(0, maxAllDay > ALL_DAY_ROWS ? ALL_DAY_ROWS - 1 : ALL_DAY_ROWS);
              const hidden = c.allDay.length - visible.length;
              return /* @__PURE__ */ jsxs("div", { className: "flex min-w-0 flex-1 flex-col gap-0.5 border-s border-th-line p-0.5", children: [
                visible.map((e) => /* @__PURE__ */ jsxs(
                  "button",
                  {
                    type: "button",
                    "data-order": orderOf.get(`${c.date}|a|${e.item.id}`),
                    "data-item": e.item.id,
                    "data-status": e.item.status ?? "confirmed",
                    "data-hatched": e.item.hatched ? "" : void 0,
                    "aria-label": itemLabel(e),
                    onClick: () => onItemClick?.(e.item.id),
                    className: cn(
                      "flex h-6 min-w-0 items-center gap-1 rounded-md border-s-[3px] px-1 text-start text-xs text-th-hi pointer-coarse:h-11",
                      e.item.status === "tentative" && "border border-dashed",
                      e.item.status === "declined" && "text-th-hi2 line-through",
                      itemButtonClass
                    ),
                    style: fill(e),
                    children: [
                      markIcons(e.item),
                      /* @__PURE__ */ jsx("span", { className: "truncate", children: e.item.title })
                    ]
                  },
                  e.item.id
                )),
                (hidden > 0 || allDayOpen && maxAllDay > ALL_DAY_ROWS && c.allDay.length === maxAllDay) && /* @__PURE__ */ jsx(
                  "button",
                  {
                    type: "button",
                    "aria-expanded": allDayOpen,
                    onClick: () => setAllDayOpen((o) => !o),
                    className: cn(
                      "flex h-6 items-center rounded-md px-1 text-start text-xs font-medium text-th-hi2 hover:bg-th-elevated pointer-coarse:h-11",
                      itemButtonClass
                    ),
                    children: allDayOpen ? t.calendarShowLess : t.calendarMore(hidden)
                  }
                )
              ] }, c.date);
            })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex", style: { height: 24 * hourH }, children: [
          /* @__PURE__ */ jsx("div", { className: cn(gutter, "relative"), "aria-hidden": "true", children: Array.from({ length: 23 }, (_, i) => i + 1).map((h) => /* @__PURE__ */ jsx(
            "span",
            {
              className: "absolute end-1.5 -translate-y-1/2 text-2xs tabular-nums text-th-hi3",
              style: { top: h * hourH },
              children: formatCalendarTime(Date.UTC(2026, 0, 1, h), "UTC", loc, hourCycle).replace(/:00(?=\D|$)/, "")
            },
            h
          )) }),
          columns.map((c) => {
            const isToday = c.date === today;
            const nowMin = isToday && now != null ? zonedMinutes(now, timeZone) : null;
            return /* @__PURE__ */ jsxs(
              "div",
              {
                "data-date": c.date,
                "data-column": "",
                className: cn("relative min-w-0 flex-1 border-s border-th-line", onSlotClick && "cursor-cell"),
                onClick: onColumnClick(c.date),
                children: [
                  Array.from({ length: 23 }, (_, i) => /* @__PURE__ */ jsx("div", { "aria-hidden": "true", className: "pointer-events-none absolute inset-x-0 border-t border-th-line", style: { top: (i + 1) * hourH } }, i)),
                  c.placed.map((p) => {
                    const e = p.entry;
                    const h = Math.max((p.bottom - p.top) / 60 * hourH - 2, coarse ? 44 : 0);
                    const two = h >= 40;
                    return /* @__PURE__ */ jsxs(
                      "button",
                      {
                        type: "button",
                        "data-order": orderOf.get(`${c.date}|t|${e.item.id}`),
                        "data-item": e.item.id,
                        "data-status": e.item.status ?? "confirmed",
                        "data-hatched": e.item.hatched ? "" : void 0,
                        "aria-label": itemLabel(e),
                        onClick: () => onItemClick?.(e.item.id),
                        className: cn(
                          "absolute flex flex-col overflow-hidden rounded-md border-s-[3px] px-1 py-0.5 text-start text-xs leading-4 text-th-hi",
                          e.item.status === "tentative" && "border border-dashed",
                          e.item.status === "declined" && "text-th-hi2",
                          itemButtonClass
                        ),
                        style: {
                          ...fill(e),
                          top: p.top / 60 * hourH + 1,
                          height: h,
                          insetInlineStart: `calc(${p.col / p.cols * 100}% + 1px)`,
                          width: `calc(${100 / p.cols}% - 2px)`
                        },
                        children: [
                          /* @__PURE__ */ jsxs("span", { className: "flex min-w-0 items-center gap-0.5", children: [
                            markIcons(e.item),
                            /* @__PURE__ */ jsx("span", { className: cn("truncate font-medium", e.item.status === "declined" && "line-through"), children: e.item.title })
                          ] }),
                          two && /* @__PURE__ */ jsxs("span", { className: "truncate text-th-hi2", children: [
                            e.startsToday ? time(e.item.start) : "\u2026",
                            e.item.meta ? ` \xB7 ${e.item.meta}` : ""
                          ] })
                        ]
                      },
                      `${e.item.id}`
                    );
                  }),
                  c.more.map((m) => {
                    const key = `${c.date}|${m.top}`;
                    const open = openMore === key;
                    return /* @__PURE__ */ jsxs(
                      "div",
                      {
                        className: "absolute",
                        style: {
                          top: m.top / 60 * hourH + 1,
                          minHeight: Math.max((m.bottom - m.top) / 60 * hourH - 2, coarse ? 44 : 0),
                          insetInlineStart: `calc(${m.col / m.cols * 100}% + 1px)`,
                          width: `calc(${100 / m.cols}% - 2px)`
                        },
                        children: [
                          /* @__PURE__ */ jsx(
                            "button",
                            {
                              type: "button",
                              "aria-expanded": open,
                              onClick: () => setOpenMore(open ? null : key),
                              className: cn(
                                "flex h-full min-h-6 w-full items-start justify-center rounded-md bg-th-elevated px-0.5 py-0.5 text-xs font-medium text-th-hi2 pointer-coarse:min-h-11",
                                itemButtonClass
                              ),
                              style: { minHeight: Math.max((m.bottom - m.top) / 60 * hourH - 2, coarse ? 44 : 0) },
                              children: t.calendarMore(m.entries.length)
                            }
                          ),
                          open && /* @__PURE__ */ jsx("ul", { className: "absolute end-0 top-full z-[var(--nish-z-dropdown,40)] mt-1 w-48 max-w-[80vw] rounded-lg border border-th-line bg-th-elevated p-1 shadow-lg", children: m.entries.map((e) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs(
                            "button",
                            {
                              type: "button",
                              "data-item": e.item.id,
                              "aria-label": itemLabel(e),
                              onClick: () => {
                                setOpenMore(null);
                                onItemClick?.(e.item.id);
                              },
                              className: cn("flex min-h-9 w-full items-center gap-2 rounded-md px-2 text-start text-xs text-th-hi hover:bg-th-overlay pointer-coarse:min-h-11", itemButtonClass),
                              children: [
                                /* @__PURE__ */ jsx(ToneBar, { item: e.item, className: "h-4 self-center" }),
                                markIcons(e.item),
                                /* @__PURE__ */ jsx("span", { className: "min-w-0 flex-1 truncate", children: e.item.title }),
                                /* @__PURE__ */ jsx("span", { className: "shrink-0 tabular-nums text-th-hi3", children: e.startsToday ? time(e.item.start) : "" })
                              ]
                            }
                          ) }, e.item.id)) })
                        ]
                      },
                      key
                    );
                  }),
                  nowMin != null && /* @__PURE__ */ jsxs("div", { "aria-hidden": "true", "data-now": "", className: "pointer-events-none absolute inset-x-0 z-[1] flex items-center", style: { top: nowMin / 60 * hourH - 1 }, children: [
                    /* @__PURE__ */ jsx("span", { className: "size-2 -translate-x-1/2 rounded-full bg-th-loss rtl:translate-x-1/2 forced-colors:bg-[color:Highlight]" }),
                    /* @__PURE__ */ jsx("span", { className: "h-0.5 flex-1 bg-th-loss forced-colors:bg-[color:Highlight]" })
                  ] })
                ]
              },
              c.date
            );
          })
        ] })
      ] })
    }
  );
}
export {
  WeekCalendar
};

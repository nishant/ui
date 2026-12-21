"use client";

// src/components/month-calendar.tsx
import { useMemo, useRef, useState } from "react";
import { cn } from "../cn.js";
import { getDefaultLocale } from "../format.js";
import { addDays, calendarKeyTarget, firstOfMonth, fullDate, monthOf, monthTitle, parseMonth, resolveLocale, shiftMonth, startOfWeek, weekStartFor, weekdayNames } from "./calendar-classes.js";
import { CalendarMark } from "./calendar-mark.js";
import { calendarDays, calendarHatch, calendarItemDays, calendarMarks, calendarToneColor, formatCalendarDay, isAllDayLike, zonedDate } from "./calendar-items.js";
import { useCalendarNow } from "./calendar-now.js";
import { isRtl, useIsoLayoutEffect } from "./client.js";
import { mergeRefs } from "./data-classes.js";
import { Skeleton } from "./feedback.js";
import { useMediaQuery, useNarrow } from "./hooks.js";
import { ChevronLeftIcon, ChevronRightIcon } from "./icons.js";
import { Button, IconButton } from "./primitives.js";
import { useNishContext, useStrings } from "./provider.js";
import { CALENDAR_VIEW_STRINGS, PICKER_STRINGS } from "./strings.js";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
function clockDay(timeZone) {
  return zonedDate(Date.now(), timeZone);
}
function MonthCalendar({
  month,
  items,
  timeZone,
  locale,
  weekStartsOn,
  selected = null,
  onSelectDate,
  onItemClick,
  onMonthChange,
  maxPerDay = 3,
  now: nowProp,
  label,
  loading,
  className,
  ref,
  ...rest
}) {
  const t = useStrings(CALENDAR_VIEW_STRINGS, PICKER_STRINGS);
  const config = useNishContext();
  const loc = resolveLocale(locale ?? config.locale ?? getDefaultLocale());
  const ws = weekStartsOn ?? weekStartFor(loc);
  const narrow = useNarrow();
  const coarse = useMediaQuery("(pointer: coarse)");
  const now = useCalendarNow(nowProp);
  const rootRef = useRef(null);
  const setRoot = useMemo(() => mergeRefs(rootRef, ref), [ref]);
  const [focused, setFocused] = useState(null);
  const focusPending = useRef(false);
  useIsoLayoutEffect(() => {
    if (!focusPending.current || !focused) return;
    focusPending.current = false;
    rootRef.current?.querySelector(`[data-date="${focused}"]`)?.focus();
  });
  if (loading) return /* @__PURE__ */ jsx(Skeleton, { className: cn("h-96 w-full rounded-xl", className) });
  const today = now != null ? zonedDate(now, timeZone) : null;
  const valid = parseMonth(month) ? month : monthOf(today ?? "1970-01-01");
  const gridStart = startOfWeek(firstOfMonth(valid), ws);
  const days = calendarDays(gridStart, addDays(gridStart, 41));
  const gridEnd = days[days.length - 1];
  const byDay = /* @__PURE__ */ new Map();
  for (const item of items) {
    const span = calendarItemDays(item, timeZone);
    if (span.last < gridStart || span.first > gridEnd) continue;
    const from = span.first < gridStart ? gridStart : span.first;
    const to = span.last > gridEnd ? gridEnd : span.last;
    for (const d of calendarDays(from, to)) {
      const list = byDay.get(d);
      if (list) list.push(item);
      else byDay.set(d, [item]);
    }
  }
  for (const list of byDay.values()) list.sort((a, b) => Number(isAllDayLike(b)) - Number(isAllDayLike(a)) || a.start - b.start || a.title.localeCompare(b.title));
  const inMonth = (d) => monthOf(d) === valid;
  const tabStop = focused && days.includes(focused) ? focused : selected && days.includes(selected) && inMonth(selected) ? selected : today && inMonth(today) ? today : firstOfMonth(valid);
  const chips = !narrow;
  const chipButtons = chips && !coarse;
  const names = weekdayNames(loc, ws);
  const go = (m) => onMonthChange?.(m);
  const onGridKey = (e) => {
    const from = e.target.closest?.("[data-date]")?.getAttribute("data-date") ?? tabStop;
    const target = calendarKeyTarget(e.key, e.shiftKey, from, ws, isRtl(e.currentTarget));
    if (!target) return;
    e.preventDefault();
    setFocused(target);
    focusPending.current = true;
    if (monthOf(target) !== valid) go(monthOf(target));
  };
  const onRootKey = (e) => {
    if ((e.key === "PageUp" || e.key === "PageDown") && !e.target.closest?.("[data-date]")) {
      e.preventDefault();
      go(shiftMonth(valid, e.key === "PageUp" ? -1 : 1));
    }
  };
  const cellBase = "flex min-w-0 flex-col rounded-lg text-start outline-none focus-visible:ring-2 focus-visible:ring-th-accent forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-[Highlight]";
  const navBtn = "min-h-11 min-w-11";
  return /* @__PURE__ */ jsxs("div", { ...rest, ref: setRoot, "data-month": valid, className: cn("flex w-full min-w-0 flex-col gap-2", className), onKeyDown: onRootKey, children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-1", children: [
      /* @__PURE__ */ jsx("h2", { className: "flex-[1_0_auto] px-1 text-base font-semibold text-th-hi", "aria-live": "polite", children: monthTitle(valid, loc) }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1", children: [
        /* @__PURE__ */ jsx(IconButton, { label: t.previousMonth, className: navBtn, onClick: () => go(shiftMonth(valid, -1)), children: /* @__PURE__ */ jsx(ChevronLeftIcon, { className: "rtl:-scale-x-100" }) }),
        /* @__PURE__ */ jsx(
          Button,
          {
            variant: "secondary",
            className: navBtn,
            onClick: () => {
              const d = today ?? clockDay(timeZone);
              go(monthOf(d));
              onSelectDate?.(d);
            },
            children: t.calendarToday
          }
        ),
        /* @__PURE__ */ jsx(IconButton, { label: t.nextMonth, className: navBtn, onClick: () => go(shiftMonth(valid, 1)), children: /* @__PURE__ */ jsx(ChevronRightIcon, { className: "rtl:-scale-x-100" }) })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { role: "grid", "aria-label": label, className: "w-full min-w-0 overflow-hidden rounded-xl border border-th-line bg-th-surface", onKeyDown: onGridKey, children: [
      /* @__PURE__ */ jsx("div", { role: "row", className: "grid grid-cols-7 border-b border-th-line", children: names.map((n) => /* @__PURE__ */ jsx("div", { role: "columnheader", "aria-label": n.long, className: "truncate py-1.5 text-center text-2xs font-medium uppercase text-th-hi3", children: n.short }, n.long)) }),
      [0, 1, 2, 3, 4, 5].map((r) => /* @__PURE__ */ jsx("div", { role: "row", className: cn("grid grid-cols-7", r < 5 && "border-b border-th-line"), children: days.slice(r * 7, r * 7 + 7).map((date, c) => {
        const list = byDay.get(date) ?? [];
        const isToday = date === today;
        const isSel = date === selected;
        const outside = !inMonth(date);
        const dayName = t.calendarDayItems(fullDate(date, loc), list.length);
        const num = /* @__PURE__ */ jsx(
          "span",
          {
            className: cn(
              "flex size-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
              outside ? "text-th-hi3" : "text-th-hi",
              isToday && "bg-th-accent text-th-on-accent forced-colors:bg-[color:Highlight] forced-colors:text-[color:HighlightText]"
            ),
            children: formatCalendarDay(date, loc, { day: "numeric" })
          }
        );
        const cellClass = cn("relative min-w-0", c > 0 && "border-s border-th-line", outside && "bg-th-bg/40", isSel && "bg-th-accent-soft");
        const common = {
          "data-date": date,
          tabIndex: date === tabStop ? 0 : -1,
          "aria-current": isToday ? "date" : void 0,
          onFocus: () => setFocused(date)
        };
        const selectBtn = (content, cls) => /* @__PURE__ */ jsx("button", { type: "button", ...common, "aria-label": dayName, "aria-pressed": isSel, onClick: () => onSelectDate?.(date), className: cn(cellBase, cls), children: content });
        if (!chips) {
          return /* @__PURE__ */ jsx("div", { role: "gridcell", "aria-selected": isSel, className: cellClass, children: selectBtn(
            /* @__PURE__ */ jsxs(Fragment, { children: [
              num,
              list.length > 0 && /* @__PURE__ */ jsxs("span", { className: "mt-0.5 flex items-center gap-0.5", "aria-hidden": "true", children: [
                list.slice(0, 3).map((it) => /* @__PURE__ */ jsx(
                  "span",
                  {
                    className: cn("size-1.5 rounded-full forced-colors:bg-[color:CanvasText]", it.status === "tentative" && "border border-current bg-transparent"),
                    style: it.status === "tentative" ? { color: calendarToneColor(it.tone) } : { background: calendarToneColor(it.tone) }
                  },
                  it.id
                )),
                list.length > 1 && /* @__PURE__ */ jsx("span", { className: "ms-0.5 text-2xs leading-none tabular-nums text-th-hi3", children: list.length })
              ] })
            ] }),
            "min-h-12 w-full items-center p-1"
          ) }, date);
        }
        const shown = list.length > maxPerDay ? list.slice(0, Math.max(0, maxPerDay - 1)) : list;
        const extra = list.length - shown.length;
        const chip = (it) => {
          const declined = it.status === "declined";
          const tentative = it.status === "tentative";
          const color = calendarToneColor(it.tone);
          const cls = cn(
            "flex min-w-0 items-center gap-1 rounded px-1 text-start text-2xs leading-none text-th-hi",
            tentative ? "border border-dashed" : "",
            it.hatched && !tentative && "border border-solid",
            declined && "text-th-hi2 line-through"
          );
          const style = tentative ? { borderColor: color } : it.hatched ? { borderColor: color, background: calendarHatch(color, declined ? 12 : 30, declined ? 4 : 8) } : { background: `color-mix(in srgb, ${color} ${declined ? 8 : 22}%, var(--nish-surface))` };
          const marks = calendarMarks(it);
          const body = /* @__PURE__ */ jsxs(Fragment, { children: [
            marks.map((mk, j) => /* @__PURE__ */ jsx(CalendarMark, { mark: mk, compact: true }, j)),
            /* @__PURE__ */ jsx("span", { className: "truncate", children: it.title })
          ] });
          return chipButtons ? /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              "data-item": it.id,
              "data-hatched": it.hatched ? "" : void 0,
              onClick: () => onItemClick?.(it.id),
              className: cn(cls, "h-6 cursor-pointer outline-none hover:brightness-95 focus-visible:ring-2 focus-visible:ring-th-accent forced-colors:border forced-colors:border-[color:CanvasText]"),
              style,
              children: body
            },
            it.id
          ) : /* @__PURE__ */ jsx("span", { "data-item": it.id, className: cn(cls, "h-5"), style, children: body }, it.id);
        };
        const moreText = extra > 0 ? t.calendarMore(extra) : null;
        if (!chipButtons) {
          return /* @__PURE__ */ jsx("div", { role: "gridcell", "aria-selected": isSel, className: cellClass, children: selectBtn(
            /* @__PURE__ */ jsxs(Fragment, { children: [
              num,
              /* @__PURE__ */ jsxs("span", { className: "mt-0.5 flex w-full min-w-0 flex-col gap-0.5", "aria-hidden": "true", children: [
                shown.map(chip),
                moreText && /* @__PURE__ */ jsx("span", { className: "px-1 text-2xs font-medium text-th-hi2", children: moreText })
              ] })
            ] }),
            "min-h-24 w-full gap-0 p-1"
          ) }, date);
        }
        return /* @__PURE__ */ jsxs("div", { role: "gridcell", "aria-selected": isSel, className: cn(cellClass, "flex min-h-28 flex-col gap-0.5 p-1"), children: [
          selectBtn(num, "w-fit rounded-full"),
          shown.map(chip),
          moreText && /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: () => onSelectDate?.(date),
              className: "flex h-6 items-center rounded px-1 text-start text-2xs font-medium text-th-hi2 outline-none hover:bg-th-elevated focus-visible:ring-2 focus-visible:ring-th-accent",
              children: moreText
            }
          )
        ] }, date);
      }) }, r))
    ] })
  ] });
}
export {
  MonthCalendar
};

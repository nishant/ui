// src/components/calendar-items.ts
import { addDays, parseIso } from "./calendar-classes.js";
var CALENDAR_MAX_MARKS = 3;
function calendarMarks(item) {
  const out = [];
  for (const m of item.marks ?? []) {
    if (out.length >= CALENDAR_MAX_MARKS) break;
    if (m && typeof m.label === "string" && m.label.trim() !== "") out.push(m);
  }
  return out;
}
function calendarHatch(color, strong = 30, weak = 8) {
  const a = `color-mix(in srgb, ${color} ${strong}%, var(--nish-surface))`;
  const b = `color-mix(in srgb, ${color} ${weak}%, var(--nish-surface))`;
  return `repeating-linear-gradient(135deg, ${a} 0 5px, ${b} 5px 10px)`;
}
var MINUTE = 6e4;
var DAY = 864e5;
function calendarToneColor(tone) {
  const t = tone ?? "chart-1";
  if (t === "ok") return "var(--nish-ok-fill)";
  if (t === "loss") return "var(--nish-loss-fill)";
  if (t === "accent") return "var(--nish-accent)";
  return `var(--nish-${t})`;
}
var partFormatters = /* @__PURE__ */ new Map();
function partsFormatter(timeZone) {
  let f = partFormatters.get(timeZone);
  if (f === void 0) {
    try {
      f = new Intl.DateTimeFormat("en-US", {
        timeZone,
        hourCycle: "h23",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch {
      f = null;
    }
    partFormatters.set(timeZone, f);
  }
  return f;
}
function isTimeZone(timeZone) {
  return typeof timeZone === "string" && timeZone !== "" && partsFormatter(timeZone) !== null;
}
function wallClock(ms, timeZone) {
  const f = partsFormatter(timeZone) ?? partsFormatter("UTC");
  const out = { y: 1970, m: 1, d: 1, h: 0, mi: 0 };
  for (const p of f.formatToParts(ms)) {
    if (p.type === "year") out.y = Number(p.value);
    else if (p.type === "month") out.m = Number(p.value);
    else if (p.type === "day") out.d = Number(p.value);
    else if (p.type === "hour") out.h = Number(p.value) % 24;
    else if (p.type === "minute") out.mi = Number(p.value);
  }
  return out;
}
var pad = (n, w = 2) => String(n).padStart(w, "0");
function zonedDate(ms, timeZone) {
  const w = wallClock(ms, timeZone);
  return `${pad(w.y, 4)}-${pad(w.m)}-${pad(w.d)}`;
}
function zonedMinutes(ms, timeZone) {
  const w = wallClock(ms, timeZone);
  return w.h * 60 + w.mi;
}
function offsetAt(ms, timeZone) {
  const t = Math.floor(ms / MINUTE) * MINUTE;
  const w = wallClock(t, timeZone);
  const asUtc = /* @__PURE__ */ new Date(0);
  asUtc.setUTCFullYear(w.y, w.m - 1, w.d);
  asUtc.setUTCHours(w.h, w.mi, 0, 0);
  return asUtc.getTime() - t;
}
function zonedTime(date, time, timeZone) {
  const p = parseIso(date);
  const tm = /^(\d{2}):(\d{2})$/.exec(time || "00:00");
  if (!p || !tm || Number(tm[1]) > 23 || Number(tm[2]) > 59) return NaN;
  const naive = /* @__PURE__ */ new Date(0);
  naive.setUTCFullYear(p.y, p.m - 1, p.d);
  naive.setUTCHours(Number(tm[1]), Number(tm[2]), 0, 0);
  const guess = naive.getTime();
  const before = offsetAt(guess - DAY, timeZone);
  const after = offsetAt(guess + DAY, timeZone);
  const a = guess - before;
  const b = guess - after;
  const wants = `${date} ${pad(Number(tm[1]))}:${pad(Number(tm[2]))}`;
  const shows = (t) => `${zonedDate(t, timeZone)} ${pad(Math.floor(zonedMinutes(t, timeZone) / 60))}:${pad(zonedMinutes(t, timeZone) % 60)}`;
  const hitA = shows(a) === wants;
  const hitB = shows(b) === wants;
  if (hitA && hitB) return Math.min(a, b);
  if (hitA) return a;
  if (hitB) return b;
  return a;
}
function calendarDays(from, to) {
  const out = [];
  if (!parseIso(from) || !parseIso(to)) return out;
  for (let d = from; d <= to && out.length < 1e3; d = addDays(d, 1)) out.push(d);
  return out;
}
function isAllDayLike(item) {
  return !!item.allDay || item.end - item.start >= DAY;
}
function calendarItemDays(item, timeZone) {
  if (item.allDay && parseIso(item.startDate)) {
    const first2 = item.startDate;
    const end = parseIso(item.endDate) ? item.endDate : addDays(first2, 1);
    const last2 = end > first2 ? addDays(end, -1) : first2;
    return { first: first2, last: last2 };
  }
  const first = zonedDate(item.start, timeZone);
  const last = item.end > item.start ? zonedDate(item.end - 1, timeZone) : first;
  return { first, last: last < first ? first : last };
}
function dayDiff(a, b) {
  const pa = parseIso(a);
  const pb = parseIso(b);
  if (!pa || !pb) return 0;
  return Math.round((Date.UTC(pb.y, pb.m - 1, pb.d) - Date.UTC(pa.y, pa.m - 1, pa.d)) / DAY);
}
function itemsOnDay(items, date, timeZone) {
  const out = [];
  for (const item of items) {
    const { first, last } = calendarItemDays(item, timeZone);
    if (date < first || date > last) continue;
    const allDayLike = isAllDayLike(item);
    const startsToday = date === first;
    const endsToday = date === last;
    let startMin = 0;
    let endMin = 1440;
    if (!allDayLike) {
      if (startsToday) startMin = zonedMinutes(item.start, timeZone);
      if (endsToday) {
        const endDay = item.end > item.start ? zonedDate(item.end, timeZone) : date;
        endMin = endDay > date ? 1440 : zonedMinutes(item.end, timeZone);
        if (startsToday && endMin <= startMin) endMin = Math.min(1440, startMin + Math.max(0, Math.round((item.end - item.start) / MINUTE)));
      }
    }
    out.push({ item, dayIndex: dayDiff(first, date) + 1, dayCount: dayDiff(first, last) + 1, allDayLike, startsToday, endsToday, startMin, endMin });
  }
  return out.sort(
    (a, b) => Number(b.allDayLike) - Number(a.allDayLike) || a.startMin - b.startMin || a.item.start - b.item.start || b.endMin - b.startMin - (a.endMin - a.startMin) || a.item.title.localeCompare(b.item.title)
  );
}
function layoutDay(entries, minMinutes = 30, maxColumns = 3) {
  const timed = entries.filter((e) => !e.allDayLike).map((e) => {
    const bottom = Math.min(1440, Math.max(e.endMin, e.startMin + minMinutes));
    const top = Math.max(0, Math.min(e.startMin, bottom - minMinutes));
    return { entry: e, top, bottom };
  }).sort((a, b) => a.top - b.top || b.bottom - a.bottom);
  const placed = [];
  const more = [];
  let i = 0;
  while (i < timed.length) {
    const group = [];
    const colEnds = [];
    let groupEnd = -1;
    while (i < timed.length && (group.length === 0 || timed[i].top < groupEnd)) {
      const t = timed[i];
      let col = colEnds.findIndex((end) => end <= t.top);
      if (col < 0) {
        col = colEnds.length;
        colEnds.push(t.bottom);
      } else colEnds[col] = t.bottom;
      group.push({ ...t, col });
      groupEnd = Math.max(groupEnd, t.bottom);
      i++;
    }
    const cols = colEnds.length;
    if (cols <= maxColumns) {
      for (const g of group) placed.push({ entry: g.entry, top: g.top, bottom: g.bottom, col: g.col, cols });
    } else {
      const keep = Math.max(1, maxColumns - 1);
      const hidden = group.filter((g) => g.col >= keep);
      for (const g of group) if (g.col < keep) placed.push({ entry: g.entry, top: g.top, bottom: g.bottom, col: g.col, cols: keep + 1 });
      more.push({
        entries: hidden.map((g) => g.entry),
        top: Math.min(...hidden.map((g) => g.top)),
        bottom: Math.max(...hidden.map((g) => g.bottom)),
        col: keep,
        cols: keep + 1
      });
    }
  }
  return { placed, more };
}
var timeFormatters = /* @__PURE__ */ new Map();
function formatCalendarTime(ms, timeZone, locale, hourCycle) {
  const key = `${timeZone}|${locale}|${hourCycle ?? ""}`;
  let f = timeFormatters.get(key);
  if (!f) {
    const opts = { timeZone: isTimeZone(timeZone) ? timeZone : "UTC", hour: "numeric", minute: "2-digit" };
    if (hourCycle) opts.hourCycle = hourCycle === 12 ? "h12" : "h23";
    f = new Intl.DateTimeFormat(locale, opts);
    timeFormatters.set(key, f);
  }
  return f.format(ms);
}
var dayFormatters = /* @__PURE__ */ new Map();
function formatCalendarDay(date, locale, opts) {
  const p = parseIso(date);
  if (!p) return "";
  const key = `${locale}|${JSON.stringify(opts)}`;
  let f = dayFormatters.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(locale, { ...opts, timeZone: "UTC" });
    dayFormatters.set(key, f);
  }
  const t = /* @__PURE__ */ new Date(0);
  t.setUTCFullYear(p.y, p.m - 1, p.d);
  return f.format(t);
}
function minuteText(min) {
  const m = Math.max(0, Math.min(1439, Math.floor(min)));
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}
export {
  CALENDAR_MAX_MARKS,
  calendarDays,
  calendarHatch,
  calendarItemDays,
  calendarMarks,
  calendarToneColor,
  formatCalendarDay,
  formatCalendarTime,
  isAllDayLike,
  isTimeZone,
  itemsOnDay,
  layoutDay,
  minuteText,
  zonedDate,
  zonedMinutes,
  zonedTime
};

"use client";

// src/components/calendar-now.ts
import { useEffect, useState } from "react";
function useCalendarNow(now) {
  const [clock, setClock] = useState(null);
  useEffect(() => {
    if (now !== void 0) return;
    setClock(Date.now());
    const id = setInterval(() => setClock(Date.now()), 6e4);
    return () => clearInterval(id);
  }, [now]);
  return now ?? clock;
}
export {
  useCalendarNow
};

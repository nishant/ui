'use client';
import { useEffect, useState } from 'react';

/** @internal The time the calendar views draw "now" at: the prop when given, else the client's clock, read after
 *  mount and once a minute (null on the server and the first render, so hydration matches). */
export function useCalendarNow(now: number | undefined): number | null {
  const [clock, setClock] = useState<number | null>(null);
  useEffect(() => {
    if (now !== undefined) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the clock is read after mount so the first render matches the server
    setClock(Date.now());
    const id = setInterval(() => setClock(Date.now()), 60_000);
    return () => clearInterval(id);
  }, [now]);
  return now ?? clock;
}

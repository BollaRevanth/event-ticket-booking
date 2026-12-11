import { useEffect, useState } from 'react';

const maxDelay = 2_147_483_647;

export default function useCurrentTime(events) {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const nextStart = events.reduce((next, event) => {
      const startsAt = Date.parse(event.eventDate);
      return startsAt > now ? Math.min(next, startsAt) : next;
    }, Infinity);
    const timer = Number.isFinite(nextStart)
      ? window.setTimeout(refresh, Math.min(maxDelay, Math.max(1, nextStart - Date.now())))
      : undefined;
    window.addEventListener('focus', refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [events, now]);

  return now;
}

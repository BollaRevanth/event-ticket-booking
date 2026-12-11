import { CalendarDays, MapPin } from 'lucide-react';
import { formatDate } from '../utils/display.js';

export function EventTags({ event }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <span className="event-code">{event.eventCode}</span>
      <span className="truncate text-xs font-semibold capitalize text-muted">{event.category}</span>
    </div>
  );
}

export function EventDetails({ event }) {
  return (
    <div className="grid gap-2 text-sm text-muted">
      <p className="flex items-center gap-2">
        <MapPin size={16} className="shrink-0 text-accent" aria-hidden="true" />
        <span className="break-words">{event.venue}</span>
      </p>
      <p className="flex items-center gap-2">
        <CalendarDays size={16} className="shrink-0 text-accent" aria-hidden="true" />
        <time dateTime={event.eventDate}>{formatDate(event.eventDate)}</time>
      </p>
    </div>
  );
}

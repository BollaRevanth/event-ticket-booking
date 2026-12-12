import { ArrowUpRight, MapPin } from 'lucide-react';
import { formatDate, formatMoney } from '../utils/display.js';
import eventAvailability from '../utils/eventAvailability.js';
import EventPoster from './EventPoster.jsx';

function seatLabel(seats) {
  if (seats === 1) return 'Only 1 seat left';
  if (seats > 1 && seats <= 5) return 'Only ' + seats + ' seats left';
  return seats + ' seats available';
}

export default function EventCard({ event, now, onOpen }) {
  const status = eventAvailability(event, now);
  const seatTone = status.reason ? 'text-muted' : event.seatsAvailable <= 5 ? 'text-amber-900' : 'text-green-800';

  return (
    <article className="group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-panel shadow-[0_3px_10px_#26140b07]">
      <div className="relative">
        <EventPoster event={event} className="aspect-[3/4]" />
        {status.label && <span className={'state-pill absolute top-3 left-3 ' + status.tone}>{status.label}</span>}
      </div>
      <div className="flex grow flex-col p-4">
        <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-accent">
          <span className="capitalize">{event.category}</span>
          <span className="text-muted">{event.eventCode}</span>
        </div>
        <time dateTime={event.eventDate} className="text-xs text-muted">{formatDate(event.eventDate)}</time>
        <h3 className="mt-1 break-words font-display text-[1.4rem] leading-tight font-bold tracking-[-0.045em]">{event.name}</h3>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-muted"><MapPin size={14} className="shrink-0" aria-hidden="true" />{event.venue}</p>
        <div className="mt-auto pt-4">
          <div className="flex items-end justify-between gap-2 border-t border-line pt-3">
            <div>
              <p className="font-display text-xl font-bold">{formatMoney(event.ticketPrice)}</p>
              <p className={'mt-0.5 text-xs font-semibold ' + seatTone}>{seatLabel(event.seatsAvailable)}</p>
            </div>
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft text-accent group-hover:bg-accent group-hover:text-white">
              <ArrowUpRight size={16} aria-hidden="true" />
            </span>
          </div>
        </div>
      </div>
      <button className="absolute inset-0 rounded-2xl focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent"
        type="button" aria-label={'View details for ' + event.name} onClick={() => onOpen(event)} />
    </article>
  );
}

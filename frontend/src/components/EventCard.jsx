import { ArrowUpRight, Drama, Music2, Presentation, Ticket, Trophy } from 'lucide-react';
import { formatMoney, isUpcoming } from '../utils/display.js';
import { EventDetails, EventTags } from './EventDetails.jsx';

const categoryStyles = new Map([
  ['concert', { Icon: Music2, tone: 'bg-[#f8dfd4] text-[#8f311f]' }],
  ['conference', { Icon: Presentation, tone: 'bg-[#e2e9f7] text-[#34558a]' }],
  ['sports', { Icon: Trophy, tone: 'bg-[#e5eddb] text-[#41612b]' }],
  ['theatre', { Icon: Drama, tone: 'bg-[#eee4f5] text-[#68447f]' }],
]);

function availability(event, now) {
  if (!isUpcoming(event, now)) return { label: 'Event Started', tone: 'bg-stone-100 text-stone-700', disabled: true };
  if (event.seatsAvailable === 0) return { label: 'Sold Out', tone: 'bg-red-100 text-red-900', disabled: true };
  if (event.seatsAvailable <= 5) {
    const label = event.seatsAvailable === 1 ? 'Only 1 seat left' : 'Only ' + event.seatsAvailable + ' seats left';
    return { label, tone: 'bg-amber-100 text-amber-950', disabled: false };
  }
  return { label: event.seatsAvailable + ' seats available', tone: 'bg-green-100 text-green-900', disabled: false };
}

export default function EventCard({ event, now, onBook }) {
  const { Icon, tone } = categoryStyles.get(event.category.toLowerCase()) ?? {
    Icon: Ticket, tone: 'bg-accent-soft text-accent',
  };
  const status = availability(event, now);

  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-line bg-panel p-4 shadow-[0_3px_10px_#26140b07] sm:p-5">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <span className={'grid size-10 shrink-0 place-items-center rounded-xl ' + tone}>
          <Icon size={20} aria-hidden="true" />
        </span>
        <EventTags event={event} />
      </div>
      <h3 className="mb-3 break-words font-display text-[1.55rem] leading-tight font-bold tracking-[-0.045em]">
        {event.name}
      </h3>
      <EventDetails event={event} />
      <div className="mt-4">
        <span className={'state-pill ' + status.tone}>{status.label}</span>
      </div>
      <div className="mt-auto pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
          <p>
            <span className="font-display text-xl font-bold tracking-[-0.04em]">{formatMoney(event.ticketPrice)}</span>
            <span className="ml-1.5 text-xs text-muted">per ticket</span>
          </p>
          <button className="button button-primary min-h-10 px-3" type="button" disabled={status.disabled}
            aria-label={'Book tickets for ' + event.name} onClick={() => onBook(event)}>
            Book tickets
            <ArrowUpRight size={15} aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}

import { CalendarClock, Ticket } from 'lucide-react';
import { formatDate, formatMoney, isUpcoming, ticketLabel } from '../utils/display.js';
import { EventDetails, EventTags } from './EventDetails.jsx';

export default function BookingCard({ booking, now, onCancel }) {
  const confirmed = booking.status === 'confirmed';
  const canCancel = confirmed && isUpcoming(booking, now);

  return (
    <article className="grid min-w-0 gap-5 rounded-2xl border border-line bg-panel p-5 shadow-[0_3px_10px_#26140b07] sm:px-6 sm:py-5 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_minmax(8.5rem,auto)] md:items-center">
      <div className="min-w-0">
        <EventTags event={booking} />
        <h3 className="mt-2 mb-3 break-words font-display text-2xl font-bold tracking-[-0.045em]">{booking.name}</h3>
        <EventDetails event={booking} />
      </div>
      <dl className="grid gap-3 border-t border-line pt-4 text-sm md:border-t-0 md:border-l md:pt-0 md:pl-5">
        <div>
          <dt className="sr-only">Tickets and total price</dt>
          <dd className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold">
            <Ticket className="text-accent" size={17} aria-hidden="true" />
            {ticketLabel(booking.tickets)}
            <span className="text-muted" aria-hidden="true">·</span>
            {formatMoney(booking.totalPrice)}
          </dd>
        </div>
        <div>
          <dt className="mb-1 text-xs font-bold text-muted">Booked on</dt>
          <dd className="flex items-center gap-2 text-muted">
            <CalendarClock className="shrink-0 text-accent" size={16} aria-hidden="true" />
            <time dateTime={booking.bookedAt}>{formatDate(booking.bookedAt)}</time>
          </dd>
        </div>
      </dl>
      <div className="flex flex-wrap items-center justify-between gap-3 md:flex-col md:items-end">
        <span className={'state-pill ' + (confirmed ? 'bg-green-100 text-green-900' : 'bg-stone-100 text-stone-700')}>
          {confirmed ? 'Confirmed' : 'Cancelled'}
        </span>
        {canCancel && (
          <button className="button button-secondary min-h-10 text-danger" type="button"
            aria-label={'Cancel booking for ' + booking.name} onClick={() => onCancel(booking)}>
            Cancel Booking
          </button>
        )}
      </div>
    </article>
  );
}

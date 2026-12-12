import { useState } from 'react';
import { LoaderCircle, Minus, Plus, Ticket } from 'lucide-react';
import { formatDate, formatMoney } from '../utils/display.js';
import eventAvailability from '../utils/eventAvailability.js';
import Dialog from './Dialog.jsx';
import { EventDetails, EventTags } from './EventDetails.jsx';
import EventPoster from './EventPoster.jsx';

function Artist({ event }) {
  const [broken, setBroken] = useState(false);
  if (!event.artistName) return null;
  const initials = event.artistName.trim().split(/\s+/).slice(0, 2).map((name) => name[0]).join('').toUpperCase();
  return (
    <section className="mt-5 border-t border-line pt-4">
      <h3 className="mb-2 text-sm font-bold">Lead performer / artist</h3>
      <div className="flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-accent-soft font-bold text-accent" aria-hidden="true">
          {event.artistImageUrl && !broken ? <img src={event.artistImageUrl} alt="" decoding="async"
            className="size-full object-cover" onError={() => setBroken(true)} /> : initials}
        </span>
        <div>
          <p className="font-semibold">{event.artistName}</p>
          {event.artistRole && <p className="text-sm text-muted">{event.artistRole}</p>}
        </div>
      </div>
    </section>
  );
}

function RegistrationWindow({ event }) {
  if (!event.bookingStartDate && !event.bookingEndDate) return null;
  return (
    <dl className="mt-4 grid gap-1.5 text-sm">
      {event.bookingStartDate && <div><dt className="inline font-bold">Registration opens</dt>{' '}
        <dd className="inline text-muted"><time dateTime={event.bookingStartDate}>{formatDate(event.bookingStartDate)}</time></dd></div>}
      {event.bookingEndDate && <div><dt className="inline font-bold">Registration closes</dt>{' '}
        <dd className="inline text-muted"><time dateTime={event.bookingEndDate}>{formatDate(event.bookingEndDate)}</time></dd></div>}
    </dl>
  );
}

export default function EventDetailModal({ event, now, onBook, onClose }) {
  const [tickets, setTickets] = useState('1');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const quantity = Number(tickets);
  const validCount = /^\d+$/.test(tickets) && Number.isSafeInteger(quantity) && quantity >= 1 && quantity <= event.seatsAvailable;
  const unavailable = eventAvailability(event, now).reason;
  const estimate = Math.round(Number(event.ticketPrice) * 100) * quantity / 100;

  function changeTickets(value) {
    setTickets(String(value));
    setError('');
  }

  async function submit(formEvent) {
    formEvent.preventDefault();
    if (pending) return;
    const reason = eventAvailability(event).reason;
    if (reason || !validCount) {
      setError(reason || 'Enter a whole number from 1 to ' + event.seatsAvailable + '.');
      return;
    }
    setError('');
    setPending(true);
    try {
      await onBook(event, quantity);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog title={event.name} onClose={onClose} pending={pending} onSubmit={submit} wide footer={(
      <>
        {error && <p className="action-error w-full" role="alert">{error}</p>}
        {unavailable && <p className="w-full text-sm font-semibold text-danger" id="booking-unavailable">{unavailable}</p>}
        <div className="mr-auto flex flex-wrap items-baseline gap-x-2 text-sm font-bold">
          <span>Estimated total</span>
          <output htmlFor="ticket-count" className="font-display text-xl">{validCount ? formatMoney(estimate) : '—'}</output>
        </div>
        <button type="button" className="button button-secondary" onClick={onClose} disabled={pending}>Cancel</button>
        <button type="submit" className="button button-primary" disabled={pending || Boolean(unavailable)}
          aria-describedby={unavailable ? 'booking-unavailable' : undefined}>
          {pending ? <LoaderCircle size={17} className="animate-spin" aria-hidden="true" /> : <Ticket size={17} aria-hidden="true" />}
          {pending ? 'Booking…' : 'Book Tickets'}
        </button>
      </>
    )}>
      <div className="grid gap-6 sm:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)] sm:items-start">
        <EventPoster event={event} eager className="mx-auto aspect-[3/4] w-full max-w-52 self-start rounded-2xl sm:max-w-none" />
        <div className="min-w-0">
          <EventTags event={event} />
          {event.description && <p className="my-4 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted">{event.description}</p>}
          <div className="mt-3"><EventDetails event={event} /></div>
          <RegistrationWindow event={event} />
          <Artist key={event.artistImageUrl} event={event} />
          <div className="mt-5 grid gap-3 rounded-xl border border-line bg-paper p-4">
            <p className="text-sm font-semibold">{event.seatsAvailable} seats available · {formatMoney(event.ticketPrice)} per ticket</p>
            <fieldset disabled={pending || Boolean(unavailable)} className="min-w-0">
              <label className="mb-1 block text-sm font-bold" htmlFor="ticket-count">Number of tickets</label>
              <div className="flex items-center gap-2">
                <button type="button" aria-label="Remove one ticket" className="button button-secondary min-h-10 px-2.5"
                  disabled={quantity <= 1 || !validCount} onClick={() => changeTickets(quantity - 1)}><Minus size={16} /></button>
                <input className="auth-input h-10 max-w-24" id="ticket-count" type="number" min={1} max={event.seatsAvailable} step={1}
                  value={tickets} onChange={(change) => changeTickets(change.target.value)} />
                <button type="button" aria-label="Add one ticket" className="button button-secondary min-h-10 px-2.5"
                  disabled={quantity >= event.seatsAvailable || !validCount} onClick={() => changeTickets(quantity + 1)}><Plus size={16} /></button>
              </div>
            </fieldset>
          </div>
        </div>
      </div>
    </Dialog>
  );
}

import { useState } from 'react';
import { LoaderCircle, Ticket } from 'lucide-react';
import { formatMoney, isUpcoming } from '../utils/display.js';
import Dialog from './Dialog.jsx';

export default function BookTicketsDialog({ event, now, onBook, onClose }) {
  const [tickets, setTickets] = useState('1');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const amount = Number(tickets);
  const validCount = /^\d+$/.test(tickets) && Number.isSafeInteger(amount) && amount >= 1 && amount <= event.seatsAvailable;
  const started = !isUpcoming(event, now);
  const estimatedTotal = Math.round(Number(event.ticketPrice) * 100) * amount / 100;

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault();
    if (pending) return;
    if (!isUpcoming(event) || !validCount) {
      setError(!isUpcoming(event) ? 'This event has already started.'
        : 'Enter a whole number from 1 to ' + event.seatsAvailable + '.');
      return;
    }

    setError('');
    setPending(true);
    try {
      await onBook(event, amount);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog title="Book tickets" onClose={onClose} pending={pending}>
      <p className="mb-5 text-sm text-muted">{event.name}</p>
      <form className="grid gap-4" onSubmit={handleSubmit} noValidate aria-busy={pending}>
        {error && <p className="action-error" role="alert">{error}</p>}
        <div>
          <label className="mb-1.5 block text-sm font-bold" htmlFor="ticket-count">Number of tickets</label>
          <input className="auth-input max-w-40" id="ticket-count" type="number" min={1} max={event.seatsAvailable} step={1}
            aria-describedby="ticket-availability" value={tickets} disabled={pending || started || !event.seatsAvailable}
            onChange={(changeEvent) => { setTickets(changeEvent.target.value); setError(''); }} />
          <p id="ticket-availability" className="mt-1.5 text-sm text-muted">
            {started ? 'This event has started.' : event.seatsAvailable + ' available at ' + formatMoney(event.ticketPrice) + ' each'}
          </p>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-line bg-paper px-4 py-3">
          <span className="text-sm font-semibold">Estimated total</span>
          <output htmlFor="ticket-count" className="font-display text-xl font-bold">
            {validCount ? formatMoney(estimatedTotal) : '—'}
          </output>
        </div>
        <button type="submit" className="button button-primary w-full" disabled={pending || started || !event.seatsAvailable}>
          {pending ? <LoaderCircle className="animate-spin" size={17} aria-hidden="true" /> : <Ticket size={17} aria-hidden="true" />}
          {pending ? 'Booking…' : 'Confirm booking'}
        </button>
      </form>
    </Dialog>
  );
}

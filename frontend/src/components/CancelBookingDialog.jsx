import { useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { isUpcoming, ticketLabel } from '../utils/display.js';
import Dialog from './Dialog.jsx';

export default function CancelBookingDialog({ booking, now, onCancel, onClose }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const unavailable = booking.status !== 'confirmed' ? 'This booking is already cancelled.'
    : !isUpcoming(booking, now) ? 'This event has already started.' : '';

  async function handleConfirm() {
    if (pending || unavailable) return;
    if (!isUpcoming(booking)) {
      setError('This event has already started.');
      return;
    }
    setPending(true);
    setError('');
    try {
      await onCancel(booking);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog title="Cancel this booking?" onClose={onClose} pending={pending}>
      <p className="text-sm leading-relaxed text-muted">
        Cancelling releases {ticketLabel(booking.tickets)} for <strong className="text-ink">{booking.name}</strong>.
      </p>
      {error && <p className="action-error mt-4" role="alert">{error}</p>}
      {unavailable && !error && <p className="action-error mt-4" role="alert">{unavailable}</p>}
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button className="button button-secondary" type="button" onClick={onClose} disabled={pending}>Keep booking</button>
        <button className="button button-primary" type="button" onClick={handleConfirm} disabled={pending || Boolean(unavailable)}>
          {pending && <LoaderCircle className="animate-spin" size={17} aria-hidden="true" />}
          {pending ? 'Cancelling…' : 'Confirm cancellation'}
        </button>
      </div>
    </Dialog>
  );
}

import { useState } from 'react';
import { isUpcoming, ticketLabel } from '../utils/display.js';
import ConfirmModal from './ConfirmModal.jsx';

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
    <ConfirmModal title="Cancel this booking?" onCancel={onClose} onConfirm={handleConfirm}
      isLoading={pending} loadingLabel="Cancelling…" cancelLabel="Keep booking" confirmLabel="Confirm cancellation"
      error={error || unavailable} disabled={Boolean(unavailable)}>
      <p>
        Cancelling releases {ticketLabel(booking.tickets)} for <strong className="text-ink">{booking.name}</strong>.
      </p>
    </ConfirmModal>
  );
}

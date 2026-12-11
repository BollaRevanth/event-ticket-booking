import { useState } from 'react';
import { LoaderCircle, Plus } from 'lucide-react';
import useAdminAction from '../../hooks/useAdminAction.js';
import Dialog from '../Dialog.jsx';
import { parseSeatCount } from './eventFormValues.js';

export default function AddSeatsModal({ event, onSave, onClose }) {
  const [seats, setSeats] = useState('');
  const [invalid, setInvalid] = useState(false);
  const { pending, error, submit, clearError } = useAdminAction(onSave);

  function handleSubmit(submission) {
    submission.preventDefault();
    const count = parseSeatCount(seats);
    if (count === null || count < 1) {
      setInvalid(true);
      submission.currentTarget.elements.namedItem('seats')?.focus();
      return;
    }
    submit(count);
  }

  return (
    <Dialog title="Add seats" onClose={onClose} pending={pending}>
      <p className="text-sm leading-relaxed text-muted">
        Increase the available seats for <strong className="text-ink">{event.name}</strong>.
      </p>
      <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-line bg-paper px-4 py-3">
        <span className="text-sm font-semibold">Currently available</span>
        <span className="font-display text-xl font-bold">{event.seatsAvailable}</span>
      </div>
      <form className="mt-4 space-y-4" onSubmit={handleSubmit} noValidate aria-busy={pending}>
        {error && <p className="action-error" role="alert">{error}</p>}
        <div>
          <label className="mb-1.5 block text-sm font-bold" htmlFor="admin-add-seats">Seats to add</label>
          <input className="auth-input" id="admin-add-seats" name="seats" type="number" min={1} step={1}
            value={seats} disabled={pending} placeholder="e.g. 50" aria-invalid={invalid}
            aria-describedby={invalid ? 'add-seats-error' : undefined} required
            onChange={(change) => { setSeats(change.target.value); setInvalid(false); clearError(); }} />
          {invalid && <p id="add-seats-error" className="mt-1 text-xs text-danger">Enter a whole number from 1 to 2,147,483,647.</p>}
        </div>
        <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
          <button className="button button-secondary" type="button" onClick={onClose} disabled={pending}>Cancel</button>
          <button className="button button-primary" type="submit" disabled={pending}>
            {pending ? <LoaderCircle className="animate-spin" size={17} aria-hidden="true" /> : <Plus size={17} aria-hidden="true" />}
            {pending ? 'Adding seats…' : 'Add seats'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

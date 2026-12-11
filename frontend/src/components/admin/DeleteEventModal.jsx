import { LoaderCircle, Trash2 } from 'lucide-react';
import useAdminAction from '../../hooks/useAdminAction.js';
import Dialog from '../Dialog.jsx';

export default function DeleteEventModal({ event, onDelete, onClose }) {
  const { pending, error, submit } = useAdminAction(onDelete);

  return (
    <Dialog title="Delete this event?" onClose={onClose} pending={pending}>
      <p className="text-sm leading-relaxed text-muted">
        <strong className="text-ink">{event.name}</strong> ({event.eventCode}) will be permanently removed from the event listings.
      </p>
      {error && <p className="action-error mt-4" role="alert">{error}</p>}
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button className="button button-secondary" type="button" onClick={onClose} disabled={pending}>Keep event</button>
        <button className="button button-primary" type="button" onClick={() => submit()} disabled={pending}>
          {pending ? <LoaderCircle className="animate-spin" size={17} aria-hidden="true" /> : <Trash2 size={17} aria-hidden="true" />}
          {pending ? 'Deleting…' : 'Delete event'}
        </button>
      </div>
    </Dialog>
  );
}

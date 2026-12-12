import useAdminAction from '../../hooks/useAdminAction.js';
import ConfirmModal from '../ConfirmModal.jsx';

export default function DeleteEventModal({ event, onDelete, onClose }) {
  const { pending, error, submit } = useAdminAction(onDelete);

  return (
    <ConfirmModal title="Delete this event?" onCancel={onClose} onConfirm={() => submit()}
      cancelLabel="Keep event" confirmLabel="Delete event" loadingLabel="Deleting…"
      isLoading={pending} error={error}>
      <strong className="text-ink">{event.name}</strong> ({event.eventCode}) will be permanently removed from the event listings.
    </ConfirmModal>
  );
}

import { LoaderCircle } from 'lucide-react';
import Dialog from './Dialog.jsx';

export default function ConfirmModal({ title, children, onCancel, onConfirm, confirmLabel,
  cancelLabel = 'Cancel', loadingLabel, isLoading, error, disabled }) {
  return (
    <Dialog title={title} onClose={onCancel} pending={isLoading} blurred>
      {children && <div className="text-sm leading-relaxed text-muted">{children}</div>}
      {error && <p className="action-error mt-4" role="alert">{error}</p>}
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button className="button button-secondary" type="button" onClick={onCancel} disabled={isLoading}>{cancelLabel}</button>
        <button className="button button-primary" type="button" onClick={onConfirm} disabled={isLoading || disabled}>
          {isLoading && <LoaderCircle className="animate-spin" size={17} aria-hidden="true" />}
          {isLoading ? loadingLabel : confirmLabel}
        </button>
      </div>
    </Dialog>
  );
}

import { useId, useLayoutEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function Dialog({ title, children, onClose, pending }) {
  const titleId = useId();
  const ref = useRef(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    const trigger = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (trigger?.isConnected) trigger.focus();
    };
  }, []);

  function handleCancel(event) {
    event.preventDefault();
    if (!pending) onClose();
  }

  return (
    <dialog className="action-dialog" ref={ref} aria-labelledby={titleId} aria-modal="true" onCancel={handleCancel}>
      <div className="p-5 sm:p-7">
        <header className="mb-3 flex items-start justify-between gap-4">
          <h2 id={titleId} className="font-display text-3xl font-bold tracking-[-0.045em]">{title}</h2>
          <button className="focus-ring grid size-9 shrink-0 place-items-center rounded-lg border border-line text-muted hover:text-ink disabled:opacity-50"
            type="button" aria-label="Close dialog" onClick={onClose} disabled={pending}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

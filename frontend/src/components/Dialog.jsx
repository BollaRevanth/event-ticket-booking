import { useId, useLayoutEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function Dialog({ title, children, onClose, pending, blurred = false, wide = false }) {
  const titleId = useId();
  const ref = useRef(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    const trigger = document.activeElement;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      if (trigger?.isConnected) trigger.focus();
    };
  }, []);

  function handleCancel(event) {
    event.preventDefault();
    if (!pending) onClose();
  }

  return (
    <dialog className={'action-dialog' + (blurred ? ' blurred-dialog' : '') + (wide ? ' wide-dialog' : '')}
      ref={ref} role="dialog" aria-labelledby={titleId} aria-modal="true" onCancel={handleCancel}
      onClick={(event) => { if (event.target === event.currentTarget && !pending) onClose(); }}>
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

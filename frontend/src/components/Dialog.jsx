import { useId, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import '../index.css';

export default function Dialog({ title, children, footer, onSubmit, onClose, pending, wide = false }) {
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

  const Content = onSubmit ? 'form' : 'div';

  return createPortal(
    <dialog className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none items-center justify-center overflow-hidden bg-transparent p-4 backdrop:bg-transparent open:flex"
      ref={ref} role="dialog" aria-labelledby={titleId} aria-modal="true" onCancel={handleCancel}
      onClick={(event) => { if (event.target === event.currentTarget && !pending) onClose(); }}>
      <div className="modal-backdrop fixed inset-0 bg-stone-950/55" aria-hidden="true"
        onClick={pending ? undefined : onClose} />
      <div className={'relative z-10 flex max-h-[88vh] w-full flex-col rounded-2xl border border-stone-200 bg-white text-ink shadow-xl ' +
        (wide ? 'max-w-2xl' : 'max-w-lg')}>
        <header className="flex shrink-0 items-start justify-between gap-4 rounded-t-2xl border-b border-stone-200/80 px-6 py-4">
          <h2 id={titleId} className="min-w-0 break-words font-display text-3xl font-bold tracking-[-0.045em]">{title}</h2>
          <button className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-transparent text-stone-500 transition-colors duration-150 hover:border-[#B83B22]/25 hover:bg-[#B83B22]/10 hover:text-[#B83B22] focus:outline-none focus:ring-2 focus:ring-[#B83B22]/30 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
            type="button" aria-label="Close dialog" onClick={onClose} disabled={pending}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <Content className="flex min-h-0 flex-1 flex-col" onSubmit={onSubmit} noValidate={onSubmit ? true : undefined}
          aria-busy={pending}>
          <div className={'modal-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-auto px-6 py-5 [contain:content] [scrollbar-gutter:stable] [will-change:scroll-position] [transform:translateZ(0)]' +
            (footer ? '' : ' rounded-b-2xl')}>
            {children}
          </div>
          {footer && (
            <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 rounded-b-2xl border-t border-stone-200/80 bg-[#FBF8F3]/70 px-6 py-3">
              {footer}
            </footer>
          )}
        </Content>
      </div>
    </dialog>,
    document.body,
  );
}

import { CircleCheck, X } from 'lucide-react';

export default function SuccessNotice({ title, children, onDismiss }) {
  return (
    <div className="fixed inset-x-4 bottom-4 z-40 flex flex-wrap items-start gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-green-950 shadow-lg sm:right-6 sm:bottom-6 sm:left-auto sm:max-w-md">
      <CircleCheck className="mt-0.5 shrink-0 text-green-700" size={20} aria-hidden="true" />
      <div className="min-w-0 flex-1" role="status">
        <p className="font-bold">{title}</p>
        <p className="mt-0.5 text-sm">{children}</p>
      </div>
      <button type="button" onClick={onDismiss} aria-label="Dismiss notification"
        className="focus-ring grid size-8 place-items-center rounded-lg hover:bg-green-100">
        <X size={17} aria-hidden="true" />
      </button>
    </div>
  );
}

import { CircleAlert } from 'lucide-react';

export function ListSkeleton({ label, gridClass }) {
  return (
    <div className={gridClass} role="status">
      <span className="sr-only">{label}</span>
      {[1, 2, 3].map((index) => (
        <div key={index} className="animate-pulse rounded-2xl border border-line bg-panel p-5" aria-hidden="true">
          <div className="h-8 w-28 rounded-lg bg-line" />
          <div className="mt-5 h-5 w-44 max-w-full rounded bg-line" />
          <div className="mt-3 h-4 w-36 max-w-full rounded bg-line" />
          <div className="mt-8 h-9 w-full rounded-lg bg-line" />
        </div>
      ))}
    </div>
  );
}

export function ListError({ title, error, retry, loading }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-danger">
      <div className="flex items-start gap-3" role="alert">
        <CircleAlert size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
        <div><p className="font-bold">{title}</p><p className="mt-0.5 text-sm">{error}</p></div>
      </div>
      <button type="button" className="button button-secondary min-h-10" onClick={retry} disabled={loading}>
        {loading ? 'Retrying…' : 'Try again'}
      </button>
    </div>
  );
}

export function EmptyState({ title, description, Icon, children }) {
  return (
    <div className="rounded-[1.5rem] border border-dashed border-line bg-panel px-5 py-12 text-center">
      <span className="mx-auto mb-4 grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent">
        <Icon size={23} aria-hidden="true" />
      </span>
      <h2 className="font-display text-2xl font-bold tracking-[-0.04em]">{title}</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm text-muted">{description}</p>
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}

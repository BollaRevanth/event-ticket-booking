import { Armchair, CalendarDays, Pencil, Plus, Ticket, Trash2 } from 'lucide-react';
import { formatDate, formatMoney } from '../../utils/display.js';
import { EventTags } from '../EventDetails.jsx';
import EventPoster from '../EventPoster.jsx';

const columns = ['Event', 'Venue', 'Starts', 'Price', 'Seats', 'Actions'];
const actions = [
  { name: 'edit', label: 'Edit', Icon: Pencil },
  { name: 'seats', label: 'Add Seats', Icon: Plus },
  { name: 'delete', label: 'Delete', Icon: Trash2 },
];

export function EventInventorySummary({ events }) {
  const metrics = [
    { label: 'Upcoming events', count: events.length, Icon: CalendarDays },
    { label: 'Available seats', count: events.reduce((total, event) => total + event.seatsAvailable, 0), Icon: Armchair },
    { label: 'Sold out', count: events.filter((event) => event.seatsAvailable === 0).length, Icon: Ticket },
  ];

  return (
    <dl className="grid overflow-hidden rounded-2xl border border-line bg-panel sm:grid-cols-3">
      {metrics.map(({ label, count, Icon }) => (
        <div key={label} className="flex items-center gap-3 border-b border-line px-4 py-3.5 last:border-b-0 sm:border-r sm:border-b-0 sm:px-5 sm:last:border-r-0">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
            <Icon size={18} aria-hidden="true" />
          </span>
          <div>
            <dt className="text-xs font-semibold text-muted sm:text-sm">{label}</dt>
            <dd className="font-display text-xl leading-tight font-bold tracking-[-0.04em]">{count.toLocaleString('en-US')}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

export default function AdminEventsList({ events, onAction }) {
  return (
    <div className="overflow-hidden lg:rounded-2xl lg:border lg:border-line lg:bg-panel">
      <div className="admin-event-row hidden border-b border-line bg-[#f3eee7] text-xs font-bold text-muted lg:grid" aria-hidden="true">
        {columns.map((column) => <span key={column}>{column}</span>)}
      </div>
      <ul aria-label="Upcoming event inventory" className="grid gap-3 lg:gap-0 lg:divide-y lg:divide-line">
        {events.map((event) => (
          <li key={event.id} className="admin-event-row rounded-2xl border border-line bg-panel lg:rounded-none lg:border-0">
            <div className="col-span-2 flex min-w-0 items-center gap-3 lg:col-span-1">
              <EventPoster event={event} className="aspect-[3/4] w-10 shrink-0 rounded-md" />
              <div className="min-w-0">
                <h3 id={'managed-event-' + event.id} className="break-words font-display text-lg leading-tight font-bold tracking-[-0.025em]">{event.name}</h3>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <EventTags event={event} />
                  {event.isFeatured && <span className="state-pill bg-accent-soft text-accent">Featured</span>}
                </div>
              </div>
            </div>
            <div className="min-w-0">
              <span className="admin-mobile-label">Venue</span>
              <span className="break-words text-sm text-muted">{event.venue}</span>
            </div>
            <div className="min-w-0">
              <span className="admin-mobile-label">Starts</span>
              <time className="text-sm text-muted" dateTime={event.eventDate}>{formatDate(event.eventDate)}</time>
              <div className="mt-1"><span className="state-pill bg-sky-100 text-sky-950">Upcoming</span></div>
            </div>
            <div>
              <span className="admin-mobile-label">Ticket price</span>
              <span className="text-sm font-bold">{formatMoney(event.ticketPrice)}</span>
            </div>
            <div>
              <span className="admin-mobile-label">Seats available</span>
              <span className={'state-pill tabular-nums ' + (
                event.seatsAvailable === 0 ? 'bg-red-100 text-red-900'
                  : event.seatsAvailable <= 5 ? 'bg-amber-100 text-amber-950' : 'bg-green-100 text-green-900'
              )}>
                {event.seatsAvailable === 0 ? '0 · Sold out' : event.seatsAvailable.toLocaleString('en-US')}
              </span>
            </div>
            <div className="col-span-2 flex flex-wrap items-center gap-1.5 border-t border-line pt-3 lg:col-span-1 lg:flex-nowrap lg:border-t-0 lg:pt-0">
              {actions.map(({ name, label, Icon }) => (
                <button key={name} type="button" aria-describedby={'managed-event-' + event.id}
                  className={'button button-secondary min-h-9 gap-1.5 px-2 text-xs ' + (name === 'delete' ? 'text-danger' : '')}
                  onClick={() => onAction(name, event)}>
                  <Icon size={14} aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

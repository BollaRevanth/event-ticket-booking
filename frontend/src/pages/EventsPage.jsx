import { useEffect, useState } from 'react';
import { CalendarSearch } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { bookEvent, getEvents, searchEvents } from '../api/eventsApi.js';
import BookTicketsDialog from '../components/BookTicketsDialog.jsx';
import EventCard from '../components/EventCard.jsx';
import EventFilters, { eventQueryFrom } from '../components/EventFilters.jsx';
import { EmptyState, ListError, ListSkeleton } from '../components/ListFeedback.jsx';
import SuccessNotice from '../components/SuccessNotice.jsx';
import useCurrentTime from '../hooks/useCurrentTime.js';
import useRemoteList from '../hooks/useRemoteList.js';
import { formatMoney, ticketLabel } from '../utils/display.js';

const cardGrid = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3';

function loadEvents({ key, signal }) {
  return key ? searchEvents(key, signal) : getEvents(signal);
}

export default function EventsPage() {
  const [params, setParams] = useSearchParams();
  const query = eventQueryFrom(params);
  const [appliedQuery, setAppliedQuery] = useState(query);
  const [selected, setSelected] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const list = useRemoteList(loadEvents, appliedQuery);
  const now = useCurrentTime(list.items);

  useEffect(() => {
    if (query === appliedQuery) return;
    const timer = window.setTimeout(() => setAppliedQuery(query), 300);
    return () => window.clearTimeout(timer);
  }, [query, appliedQuery]);

  function changeFilter(name, value) {
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      if (value) next.set(name, value);
      else next.delete(name);
      return next;
    }, { replace: true });
  }

  function clearFilters() {
    setParams({}, { replace: true });
    setAppliedQuery('');
  }

  async function handleBooking(event, tickets) {
    let booking;
    try {
      booking = await bookEvent(event.id, tickets);
    } catch (error) {
      if ([400, 404, 409].includes(error.status)) list.refresh();
      throw error;
    }

    list.updateItems((events) => events.map((item) => (
      item.id === event.id ? { ...item, seatsAvailable: Math.max(0, item.seatsAvailable - booking.tickets) } : item
    )));
    setConfirmation({ booking, eventName: event.name });
    setSelected(null);
    list.refresh();
  }

  const selectedEvent = selected && (list.items.find((event) => event.id === selected.id) ?? selected);
  const searching = query !== appliedQuery || list.loading;

  return (
    <main className="workspace-page">
      <section className="browse-hero relative isolate overflow-hidden rounded-[1.75rem] bg-[#271814] text-white">
        <img className="absolute inset-y-0 right-0 -z-20 h-full w-4/5 object-cover object-[center_48%] sm:w-3/5"
          src="/images/encore-concert.webp" alt="" />
        <div className="browse-hero-overlay absolute inset-0 -z-10" />
        <div className="max-w-xl px-6 py-8 sm:px-10 sm:py-10">
          <h1 className="font-display text-[clamp(2.85rem,6vw,5.2rem)] leading-none font-bold tracking-[-0.065em]">Events</h1>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-orange-50/90 sm:max-w-md sm:text-base">
            Explore upcoming concerts, conferences, sports and theatre.
          </p>
        </div>
      </section>

      <div className="mt-5">
        <EventFilters params={params} onChange={changeFilter} onApply={() => setAppliedQuery(query)} onClear={clearFilters} />
      </div>

      {confirmation && (
        <SuccessNotice title="Booking confirmed" onDismiss={() => setConfirmation(null)}>
          {ticketLabel(confirmation.booking.tickets)} for {confirmation.eventName} · {formatMoney(confirmation.booking.totalPrice)}.{' '}
          <Link className="focus-ring rounded-sm font-bold underline" to="/bookings">View My Bookings</Link>
        </SuccessNotice>
      )}

      <section className="mt-7 space-y-4" aria-labelledby="event-results">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="event-results" className="font-display text-[1.75rem] font-bold tracking-[-0.045em]">
            {appliedQuery ? 'Search results' : 'Upcoming events'}
          </h2>
          <span className="text-sm text-muted" role="status">
            {searching ? 'Updating events…' : !list.error && (list.items.length === 1 ? '1 event' : list.items.length + ' events')}
          </span>
        </div>
        {list.error && <ListError title="Could not load events" error={list.error} retry={list.refresh} loading={list.loading} />}
        {list.loading && !list.items.length && !list.error && <ListSkeleton label="Loading events" gridClass={cardGrid} />}
        {!list.loading && !list.items.length && !list.error && (
          <EmptyState title={appliedQuery ? 'No matching events' : 'No upcoming events'} Icon={CalendarSearch}
            description={appliedQuery ? 'Try a different name, date or price range.' : 'New events will appear here as soon as they are scheduled.'}>
            {appliedQuery && <button className="button button-secondary" type="button" onClick={clearFilters}>Show all events</button>}
          </EmptyState>
        )}
        {list.items.length > 0 && (
          <div className={cardGrid}>
            {list.items.map((event) => <EventCard key={event.id} event={event} now={now} onBook={setSelected} />)}
          </div>
        )}
      </section>

      {selectedEvent && <BookTicketsDialog key={selectedEvent.id} event={selectedEvent} now={now}
        onBook={handleBooking} onClose={() => setSelected(null)} />}
    </main>
  );
}

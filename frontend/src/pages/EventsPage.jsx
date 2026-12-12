import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarSearch } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { bookEvent, getEvents, searchEvents } from '../api/eventsApi.js';
import EventCard from '../components/EventCard.jsx';
import EventDetailModal from '../components/EventDetailModal.jsx';
import EventFilters, { eventQueryFrom } from '../components/EventFilters.jsx';
import FeaturedHeroCarousel from '../components/FeaturedHeroCarousel.jsx';
import { EmptyState, ListError, ListSkeleton } from '../components/ListFeedback.jsx';
import SuccessNotice from '../components/SuccessNotice.jsx';
import useCurrentTime from '../hooks/useCurrentTime.js';
import useRemoteList from '../hooks/useRemoteList.js';
import { formatMoney, isUpcoming, ticketLabel } from '../utils/display.js';

const cardGrid = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';

function loadEvents({ signal }) {
  return getEvents(signal);
}

function loadSearch({ key, signal }) {
  return searchEvents(key, signal);
}

export default function EventsPage() {
  const [params, setParams] = useSearchParams();
  const appliedQuery = eventQueryFrom(params);
  const [draftFilters, setDraftFilters] = useState(() => new URLSearchParams(appliedQuery));
  const [selected, setSelected] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const reconcileInventory = useRef(false);
  const catalogue = useRemoteList(loadEvents);
  const search = useRemoteList(loadSearch, appliedQuery, { enabled: Boolean(appliedQuery), keepPrevious: true });
  const list = appliedQuery ? search : catalogue;
  const items = appliedQuery && search.loading && !search.hasResult ? catalogue.items : list.items;
  const clockEvents = useMemo(() => [...catalogue.items, ...items], [catalogue.items, items]);
  const now = useCurrentTime(clockEvents);
  const updateSearchItems = search.updateItems;

  useEffect(() => {
    setDraftFilters(new URLSearchParams(appliedQuery));
  }, [appliedQuery]);

  useEffect(() => {
    if (!catalogue.loadedItems || !reconcileInventory.current) return;
    reconcileInventory.current = false;
    const inventory = new Map(catalogue.loadedItems.map((event) => [event.id, event.seatsAvailable]));
    updateSearchItems((events) => events.map((event) => (
      inventory.has(event.id) ? { ...event, seatsAvailable: inventory.get(event.id) } : event
    )));
  }, [catalogue.loadedItems, updateSearchItems]);

  function refreshInventory() {
    reconcileInventory.current = true;
    catalogue.refresh();
  }

  function changeFilter(name, value) {
    setDraftFilters((previous) => {
      const next = new URLSearchParams(previous);
      if (value) next.set(name, value);
      else next.delete(name);
      return next;
    });
  }

  function applyFilters(filters) {
    const next = eventQueryFrom(filters);
    setDraftFilters(new URLSearchParams(next));
    if (next !== appliedQuery || params.toString() !== next) setParams(next);
    if (next && next === appliedQuery) search.refresh();
    if (!next) catalogue.refresh();
  }

  function chooseCategory(category) {
    const next = new URLSearchParams(appliedQuery);
    if (category) next.set('category', category);
    else next.delete('category');
    applyFilters(next);
  }

  async function handleBooking(event, tickets) {
    let booking;
    try {
      booking = await bookEvent(event.id, tickets);
    } catch (error) {
      if ([400, 404, 409].includes(error.status)) refreshInventory();
      throw error;
    }

    const subtractSeats = (events) => events.map((item) => (
      item.id === event.id ? { ...item, seatsAvailable: Math.max(0, item.seatsAvailable - booking.tickets) } : item
    ));
    catalogue.updateItems(subtractSeats);
    search.updateItems(subtractSeats);
    setConfirmation({ booking, eventName: event.name });
    setSelected(null);
    refreshInventory();
  }

  const selectedEvent = selected && (items.find((event) => event.id === selected.id)
    ?? catalogue.items.find((event) => event.id === selected.id) ?? selected);
  const featured = catalogue.items.filter((event) => event.isFeatured === true && isUpcoming(event, now));
  const clearFilters = () => applyFilters(new URLSearchParams());

  return (
    <main className="workspace-page">
      <header className="mb-5">
        <h1 className="font-display text-[clamp(2.55rem,6vw,4.25rem)] leading-none font-bold tracking-[-0.065em]">Events</h1>
        <p className="mt-2 text-sm text-muted sm:text-base">Find live music, comedy, talks, and more.</p>
      </header>
      <FeaturedHeroCarousel events={featured} now={now} onOpen={setSelected} />

      <div className="mt-5">
        <EventFilters params={draftFilters} category={params.get('category') ?? ''} onChange={changeFilter}
          onApply={() => applyFilters(draftFilters)} onClear={clearFilters} onCategory={chooseCategory} />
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
            {list.loading && items.length > 0 ? <span className="state-pill bg-accent-soft text-accent">Updating...</span>
              : !list.loading && !list.error && (items.length === 1 ? '1 event' : items.length + ' events')}
          </span>
        </div>
        {list.error && (appliedQuery ? <p className="action-error" role="alert">{list.error}</p>
          : <ListError title="Could not load events" error={list.error} retry={list.refresh} loading={list.loading} />)}
        {list.loading && !items.length && !list.error && <ListSkeleton label="Loading events" gridClass={cardGrid} />}
        {!list.loading && !items.length && !list.error && (
          <EmptyState title={appliedQuery ? 'No matching events' : 'No upcoming events'} Icon={CalendarSearch}
            description={appliedQuery ? 'Try a different name, date or price range.' : 'New events will appear here as soon as they are scheduled.'}>
            {appliedQuery && <button className="button button-secondary" type="button" onClick={clearFilters}>Show all events</button>}
          </EmptyState>
        )}
        {items.length > 0 && (
          <div className={cardGrid + ' transition-opacity ' + (list.loading ? 'opacity-70' : 'opacity-100')}>
            {items.map((event) => <EventCard key={event.id} event={event} now={now} onOpen={setSelected} />)}
          </div>
        )}
      </section>

      {selectedEvent && <EventDetailModal key={selectedEvent.id} event={selectedEvent} now={now}
        onBook={handleBooking} onClose={() => setSelected(null)} />}
    </main>
  );
}

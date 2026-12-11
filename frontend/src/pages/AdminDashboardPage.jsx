import { useState } from 'react';
import { CalendarPlus, Plus } from 'lucide-react';
import { addSeats, createEvent, deleteEvent, getEvents, updateEvent } from '../api/eventsApi.js';
import AdminEventsList, { EventInventorySummary } from '../components/admin/AdminEventsList.jsx';
import AddSeatsModal from '../components/admin/AddSeatsModal.jsx';
import DeleteEventModal from '../components/admin/DeleteEventModal.jsx';
import EventFormModal from '../components/admin/EventFormModal.jsx';
import { EmptyState, ListError, ListSkeleton } from '../components/ListFeedback.jsx';
import SuccessNotice from '../components/SuccessNotice.jsx';
import useCurrentTime from '../hooks/useCurrentTime.js';
import useRemoteList from '../hooks/useRemoteList.js';
import { isUpcoming } from '../utils/display.js';

function loadEvents({ signal }) {
  return getEvents(signal);
}

function replaceEvent(events, saved) {
  const next = events.filter((event) => event.id !== saved.id);
  if (isUpcoming(saved)) next.push(saved);
  return next.sort((first, second) => Date.parse(first.eventDate) - Date.parse(second.eventDate) || first.id - second.id);
}

export default function AdminDashboardPage() {
  const list = useRemoteList(loadEvents);
  const now = useCurrentTime(list.items);
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState(null);
  const events = list.items.filter((event) => isUpcoming(event, now));

  function finishAction(update, title, message) {
    list.updateItems(update);
    setDialog(null);
    setNotice({ title, message });
    list.refresh();
  }

  async function saveEvent(details) {
    const editing = dialog.type === 'edit';
    const saved = editing ? await updateEvent(dialog.event.id, details) : await createEvent(details);
    finishAction((items) => replaceEvent(items, saved), editing ? 'Event updated' : 'Event created', saved.name);
  }

  async function saveSeats(seats) {
    const saved = await addSeats(dialog.event.id, seats);
    finishAction((items) => replaceEvent(items, saved), 'Seats added', saved.name + ' now has ' + saved.seatsAvailable + ' seats available.');
  }

  async function removeEvent() {
    const { id, name } = dialog.event;
    await deleteEvent(id);
    finishAction((items) => items.filter((event) => event.id !== id), 'Event deleted', name);
  }

  const openCreate = () => setDialog({ type: 'create' });
  const closeDialog = () => setDialog(null);

  return (
    <main className="workspace-page">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <h1 className="font-display text-[clamp(2.6rem,6vw,4.55rem)] leading-none font-bold tracking-[-0.065em]">
            Admin Dashboard
          </h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
            Manage event listings, ticket prices, and seat availability.
          </p>
        </div>
        <button className="button button-primary" type="button" onClick={openCreate} disabled={list.loading && !list.items.length}>
          <Plus size={18} aria-hidden="true" />
          Create event
        </button>
      </header>

      <section className="mt-6 space-y-4" aria-labelledby="managed-events">
        {events.length > 0 && <EventInventorySummary events={events} />}
        <div className="flex flex-wrap items-baseline justify-between gap-1 pt-1">
          <h2 id="managed-events" className="font-display text-[1.7rem] font-bold tracking-[-0.045em]">Upcoming events</h2>
          {list.loading && <span role="status" className="text-xs text-muted">Updating inventory…</span>}
        </div>
        {list.error && <ListError title="Could not load events" error={list.error} retry={list.refresh} loading={list.loading} />}
        {list.loading && !events.length && !list.error && <ListSkeleton label="Loading event inventory" gridClass="grid gap-3" />}
        {!list.loading && !events.length && !list.error && (
          <EmptyState title="No upcoming events" description="Use Create event to add a listing to the calendar." Icon={CalendarPlus} />
        )}
        {events.length > 0 && <AdminEventsList events={events} onAction={(type, event) => setDialog({ type, event })} />}
      </section>

      {notice && <SuccessNotice title={notice.title} onDismiss={() => setNotice(null)}>{notice.message}</SuccessNotice>}
      {(dialog?.type === 'create' || dialog?.type === 'edit') && (
        <EventFormModal event={dialog.event} onSave={saveEvent} onClose={closeDialog} />
      )}
      {dialog?.type === 'seats' && <AddSeatsModal event={dialog.event} onSave={saveSeats} onClose={closeDialog} />}
      {dialog?.type === 'delete' && <DeleteEventModal event={dialog.event} onDelete={removeEvent} onClose={closeDialog} />}
    </main>
  );
}

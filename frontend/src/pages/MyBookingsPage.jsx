import { useState } from 'react';
import { ArrowUpRight, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cancelBooking, getMyBookings } from '../api/bookingsApi.js';
import BookingCard from '../components/BookingCard.jsx';
import CancelBookingDialog from '../components/CancelBookingDialog.jsx';
import { EmptyState, ListError, ListSkeleton } from '../components/ListFeedback.jsx';
import SuccessNotice from '../components/SuccessNotice.jsx';
import useCurrentTime from '../hooks/useCurrentTime.js';
import useRemoteList from '../hooks/useRemoteList.js';

export default function MyBookingsPage() {
  const list = useRemoteList(getMyBookings);
  const now = useCurrentTime(list.items);
  const [selected, setSelected] = useState(null);
  const [confirmation, setConfirmation] = useState('');
  const selectedBooking = selected && (list.items.find((booking) => booking.id === selected.id) ?? selected);

  async function handleCancellation(booking) {
    let updated;
    try {
      updated = await cancelBooking(booking.id);
    } catch (error) {
      if ([400, 404, 409].includes(error.status)) list.refresh();
      throw error;
    }
    list.updateItems((bookings) => bookings.map((item) => item.id === booking.id ? { ...item, ...updated } : item));
    setConfirmation(booking.name);
    setSelected(null);
    list.refresh();
  }

  return (
    <main className="workspace-page">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6 sm:pb-7">
        <div>
          <h1 className="font-display text-[clamp(2.65rem,6vw,4.65rem)] leading-none font-bold tracking-[-0.065em]">My Bookings</h1>
          <p className="mt-3 text-sm text-muted sm:text-base">View your tickets and manage upcoming bookings.</p>
        </div>
        <Link className="button button-secondary min-h-10" to="/events">
          Browse events
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </header>
      {confirmation && (
        <SuccessNotice title="Booking cancelled" onDismiss={() => setConfirmation('')}>
          Your tickets for {confirmation} were released.
        </SuccessNotice>
      )}
      <section className="mt-6 space-y-4" aria-labelledby="booking-list">
        <h2 id="booking-list" className="sr-only">Booking history</h2>
        {list.error && <ListError title="Could not load bookings" error={list.error} retry={list.refresh} loading={list.loading} />}
        {list.loading && !list.items.length && !list.error && <ListSkeleton label="Loading bookings" gridClass="grid gap-4" />}
        {!list.loading && !list.items.length && !list.error && (
          <EmptyState title="No bookings yet" description="When you reserve tickets, you’ll find them here." Icon={Ticket} />
        )}
        {list.items.map((booking) => <BookingCard key={booking.id} booking={booking} now={now} onCancel={setSelected} />)}
      </section>

      {selectedBooking && <CancelBookingDialog key={selectedBooking.id} booking={selectedBooking} now={now}
        onCancel={handleCancellation} onClose={() => setSelected(null)} />}
    </main>
  );
}

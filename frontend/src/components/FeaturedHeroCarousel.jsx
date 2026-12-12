import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, MapPin } from 'lucide-react';
import { formatDate, formatMoney } from '../utils/display.js';
import eventAvailability from '../utils/eventAvailability.js';
import EventPoster from './EventPoster.jsx';

export default function FeaturedHeroCarousel({ events, now, onOpen }) {
  const [index, setIndex] = useState(0);
  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  const count = events.length;
  const current = count ? index % count : 0;
  const event = events[current];

  useEffect(() => {
    if (count < 2 || hovering || focused || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setTimeout(() => setIndex((value) => (value + 1) % count), 6000);
    return () => window.clearTimeout(timer);
  }, [count, hovering, focused, index]);

  if (!event) return null;

  return (
    <section className="relative isolate overflow-hidden rounded-[1.75rem] bg-[#221719] text-white"
      aria-label="Featured events" aria-roledescription="carousel"
      onMouseEnter={() => setHovering(true)} onMouseLeave={() => setHovering(false)}
      onFocus={() => setFocused(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
      <EventPoster key={'background-' + event.id} event={event} eager background
        className="absolute inset-0 -z-20 scale-110 opacity-25 blur-2xl" />
      <div className="absolute inset-0 -z-10 bg-linear-to-r from-[#24191c] via-[#24191c]/55 to-transparent" />
      <div className="featured-hero-content grid grid-cols-[minmax(0,1fr)_minmax(5.75rem,34%)] items-center gap-3 p-5 sm:gap-10 sm:px-10 sm:py-8 lg:px-14">
        <div key={event.id} className="featured-slide min-w-0">
          <p className="mb-3 text-xs font-bold tracking-wide text-orange-200">Featured event</p>
          <time dateTime={event.eventDate} className="text-xs font-medium text-white/80 sm:text-sm">{formatDate(event.eventDate)}</time>
          <h2 className="mt-2 break-words font-display text-[clamp(1.6rem,5vw,4.4rem)] leading-[1.02] font-bold tracking-[-0.06em]">{event.name}</h2>
          <p className="mt-3 flex items-center gap-1.5 text-sm text-white/85"><MapPin size={15} aria-hidden="true" />{event.venue}</p>
          <p className="mt-2 text-sm font-semibold">{formatMoney(event.ticketPrice)} <span className="font-normal text-white/75">per ticket</span></p>
          <button type="button" className="button mt-5 min-h-10 bg-white px-3 text-ink hover:bg-orange-100 sm:px-4" onClick={() => onOpen(event)}>
            {eventAvailability(event, now).reason ? 'View details' : 'Book tickets'}
            <ArrowUpRight size={16} aria-hidden="true" />
          </button>
        </div>
        <EventPoster key={'poster-' + event.id} event={event} eager
          className="featured-slide aspect-[3/4] w-full max-w-[15rem] justify-self-end rounded-xl border border-white/20 shadow-xl sm:rounded-2xl lg:justify-self-center" />
      </div>
      {count > 1 && (
        <div className="flex items-center gap-3 px-5 pb-5 sm:px-10 lg:px-14" aria-label="Featured event controls">
          <button type="button" aria-label="Previous featured event" onClick={() => setIndex((current + count - 1) % count)}
            className="focus-ring grid size-9 place-items-center rounded-full border border-white/35 hover:bg-white/15"><ArrowLeft size={16} /></button>
          {events.map(({ id, name }, dot) => (
            <button key={id} type="button" aria-label={'Show ' + name} aria-current={dot === current ? 'true' : undefined}
              className="focus-ring grid size-6 place-items-center rounded-full" onClick={() => setIndex(dot)}>
              <span className={'size-2 rounded-full ' + (dot === current ? 'bg-white' : 'bg-white/45')} />
            </button>
          ))}
          <button type="button" aria-label="Next featured event" onClick={() => setIndex((current + 1) % count)}
            className="focus-ring grid size-9 place-items-center rounded-full border border-white/35 hover:bg-white/15"><ArrowRight size={16} /></button>
        </div>
      )}
    </section>
  );
}

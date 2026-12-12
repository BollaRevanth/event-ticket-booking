import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, MapPin } from 'lucide-react';
import { formatDate, formatMoney } from '../utils/display.js';
import eventAvailability from '../utils/eventAvailability.js';
import EventPoster from './EventPoster.jsx';

const slideDuration = 4500;
const arrowStyle = 'focus-ring grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-white/15 bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/70';
const detailsStyle = 'button min-h-10 border border-white/15 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20';

export default function FeaturedHeroCarousel({ events, now, onOpen }) {
  const count = events.length;
  const [slide, setSlide] = useState({ count, index: 0, cycle: 0 });
  const [hovering, setHovering] = useState(false);
  const countdown = useRef({ cycle: -1, remaining: slideDuration });
  const { cycle } = slide;
  const activeIndex = slide.count === count ? slide.index : 0;
  const event = events[activeIndex];

  if (slide.count !== count) {
    setSlide({ count, index: 0, cycle: cycle + 1 });
  }

  useEffect(() => {
    const clock = countdown.current;
    if (clock.cycle !== cycle) {
      clock.cycle = cycle;
      clock.remaining = slideDuration;
    }
    if (count < 2 || hovering) return;

    const start = Date.now();
    const timer = window.setTimeout(() => {
      setSlide((previous) => ({ count, index: (previous.index + 1) % count, cycle: previous.cycle + 1 }));
    }, clock.remaining);
    return () => {
      window.clearTimeout(timer);
      clock.remaining = Math.max(0, clock.remaining - (Date.now() - start));
    };
  }, [count, cycle, hovering]);

  if (!event) return null;

  function selectSlide(index) {
    setSlide((previous) => ({ count, index, cycle: previous.cycle + 1 }));
  }

  const canBook = !eventAvailability(event, now).reason;
  return (
    <section className="relative isolate overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#090D16] text-white shadow-xl shadow-slate-950/20"
      aria-label="Featured events" aria-roledescription="carousel"
      onMouseEnter={() => setHovering(true)} onMouseLeave={() => setHovering(false)}>
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        {event.imageUrl && (
          <div key={event.id} className="featured-ambient absolute inset-0">
            <EventPoster event={event} eager background className="absolute inset-0 scale-125 opacity-45 blur-3xl saturate-150" />
          </div>
        )}
        <div className="absolute inset-0 bg-linear-to-t from-slate-950 via-slate-950/85 to-slate-950/35 sm:bg-linear-to-r" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_82%_14%,#6366f141,transparent_52%),radial-gradient(ellipse_at_100%_96%,#f59e0b28,transparent_48%),radial-gradient(ellipse_at_15%_5%,#8b5cf626,transparent_50%)]" />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(5rem,34%)] items-center gap-4 p-5 sm:gap-10 sm:px-10 sm:py-8 lg:px-14">
        <div className="min-w-0">
          <div className="grid">
            {events.map((featured, index) => (
              <div key={featured.id} aria-hidden={index !== activeIndex}
                className={'col-start-1 row-start-1 min-w-0 ' + (index === activeIndex ? 'featured-slide' : 'invisible')}>
                <p className="mb-3 inline-flex rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[0.65rem] font-bold tracking-widest text-amber-300 uppercase shadow-[0_0_1.25rem_#fbbf241a] backdrop-blur-sm">
                  Featured event
                </p>
                <time dateTime={featured.eventDate} className="block text-xs font-medium text-slate-300 sm:text-sm">{formatDate(featured.eventDate)}</time>
                <h2 className="mt-2 break-words font-display text-[clamp(1.65rem,5vw,4.4rem)] leading-[1.02] font-bold tracking-tight text-white">{featured.name}</h2>
                <p className="mt-3 flex items-start gap-1.5 text-sm text-slate-200">
                  <MapPin className="mt-0.5 shrink-0 text-slate-400" size={15} aria-hidden="true" />
                  <span className="min-w-0 break-words">{featured.venue}</span>
                </p>
                <p className="mt-2 inline-flex flex-wrap items-center gap-x-1.5 rounded-full border border-amber-300/20 bg-amber-300/10 px-2.5 py-1 text-xs font-semibold text-amber-200 sm:text-sm">
                  {formatMoney(featured.ticketPrice)} <span className="font-normal text-slate-300">per ticket</span>
                </p>
              </div>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" className="button min-h-10 bg-white text-slate-950 shadow-lg shadow-black/25 transition-transform hover:bg-amber-50 motion-safe:hover:-translate-y-0.5"
              disabled={!canBook} onClick={() => onOpen(event)}>
              Book tickets <ArrowUpRight size={16} aria-hidden="true" />
            </button>
            <button type="button" className={detailsStyle} onClick={() => onOpen(event)}>View details</button>
          </div>
        </div>
        <EventPoster key={event.id} event={event} eager
          className="featured-slide aspect-[3/4] w-full max-w-[15rem] justify-self-end rounded-xl shadow-2xl shadow-black/60 ring-1 ring-white/15 sm:rounded-2xl lg:justify-self-center" />
      </div>
      {count > 1 && (
        <div className="flex items-center gap-2 px-5 pb-5 sm:px-10 lg:px-14" role="group" aria-label="Featured event controls">
          <button type="button" aria-label="Previous featured event" onClick={() => selectSlide((activeIndex + count - 1) % count)}
            className={arrowStyle}><ArrowLeft size={16} aria-hidden="true" /></button>
          <div className="flex flex-wrap items-center">
            {events.map(({ id, name }, index) => (
              <button key={id} type="button" aria-label={'Show ' + name} aria-current={index === activeIndex ? 'true' : undefined}
                className="focus-ring grid h-8 w-8 cursor-pointer place-items-center rounded-full" onClick={() => selectSlide(index)}>
                {index === activeIndex ? (
                  <span className="h-1.5 w-6 overflow-hidden rounded-full bg-white/25">
                    <span key={cycle} className="featured-progress block h-full origin-left rounded-full bg-amber-300"
                      style={{ animationDuration: slideDuration + 'ms', animationPlayState: hovering ? 'paused' : 'running' }} />
                  </span>
                ) : <span className="size-1.5 rounded-full bg-white/45" />}
              </button>
            ))}
          </div>
          <button type="button" aria-label="Next featured event" onClick={() => selectSlide((activeIndex + 1) % count)}
            className={arrowStyle}><ArrowRight size={16} aria-hidden="true" /></button>
        </div>
      )}
    </section>
  );
}

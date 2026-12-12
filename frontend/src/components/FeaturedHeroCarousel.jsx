import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, MapPin } from 'lucide-react';
import { formatDate, formatMoney } from '../utils/display.js';
import eventAvailability from '../utils/eventAvailability.js';
import EventPoster from './EventPoster.jsx';

const slideDuration = 4500;
const glassSurface = 'border border-white/80 bg-white/80 shadow-sm backdrop-blur-md';
const arrowStyle = glassSurface + ' focus-ring grid size-10 shrink-0 cursor-pointer place-items-center rounded-full text-stone-800 transition-colors hover:bg-white';
const detailsStyle = glassSurface + ' button min-h-10 rounded-full text-stone-800 hover:bg-white';

function AmbientPoster({ imageUrl }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <img src={imageUrl} alt="" decoding="async" onLoad={() => setLoaded(true)}
      className={'pointer-events-none absolute inset-0 h-full w-full scale-115 object-cover object-center blur-2xl saturate-[1.85] brightness-110 transition-opacity duration-700 motion-reduce:transition-none ' +
        (loaded ? 'opacity-85' : 'opacity-0')} />
  );
}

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
    <section className="relative isolate overflow-hidden rounded-3xl border border-stone-300/60 bg-linear-to-br from-[#F2E5D7] via-[#ECE0D3] to-[#E5D3C5] text-stone-900 shadow-[0_20px_50px_-18px_rgba(58,36,24,0.20)] ring-1 ring-white/70 ring-inset"
      aria-label="Featured events" aria-roledescription="carousel"
      onMouseEnter={() => setHovering(true)} onMouseLeave={() => setHovering(false)}>
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_30%,rgba(184,59,34,0.38),transparent_55%),radial-gradient(circle_at_60%_85%,rgba(234,158,76,0.35),transparent_55%)]" />
        {event.imageUrl && <AmbientPoster key={event.imageUrl} imageUrl={event.imageUrl} />}
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(105deg,rgba(255,251,246,0.92)_0%,rgba(255,251,246,0.74)_38%,rgba(255,251,246,0.18)_68%,rgba(255,251,246,0.04)_100%)]" />
        <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#FAF5EE]/75 via-transparent to-transparent" />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(5rem,34%)] items-center gap-4 p-5 sm:gap-10 sm:px-10 sm:py-8 lg:px-14">
        <div className="min-w-0">
          <div className="grid">
            {events.map((featured, index) => (
              <div key={featured.id} aria-hidden={index !== activeIndex}
                className={'col-start-1 row-start-1 min-w-0 ' + (index === activeIndex ? 'featured-slide' : 'invisible')}>
                <p className={glassSurface + ' mb-3 inline-flex rounded-full px-2.5 py-1 text-[0.65rem] font-bold tracking-widest text-[#9F2F1A] uppercase'}>
                  Featured event
                </p>
                <time dateTime={featured.eventDate} className="block text-xs font-medium text-stone-600 sm:text-sm">{formatDate(featured.eventDate)}</time>
                <h2 className="mt-2 break-words font-display text-[clamp(1.65rem,5vw,4.4rem)] leading-[1.02] font-bold tracking-tight text-stone-900">{featured.name}</h2>
                <p className="mt-3 flex items-start gap-1.5 text-sm text-stone-600">
                  <MapPin className="mt-0.5 shrink-0" size={15} aria-hidden="true" />
                  <span className="min-w-0 break-words">{featured.venue}</span>
                </p>
                <p className={glassSurface + ' mt-2 inline-flex flex-wrap items-center gap-x-1.5 rounded-full px-2.5 py-1 text-xs font-semibold text-stone-900 sm:text-sm'}>
                  {formatMoney(featured.ticketPrice)} <span className="font-normal text-stone-600">per ticket</span>
                </p>
              </div>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" className="button min-h-10 rounded-full bg-[#B83B22] text-white shadow-sm transition-[background-color,translate] enabled:hover:bg-[#9F2F1A] motion-safe:enabled:hover:-translate-y-0.5"
              disabled={!canBook} onClick={() => onOpen(event)}>
              Book tickets <ArrowUpRight size={16} aria-hidden="true" />
            </button>
            <button type="button" className={detailsStyle} onClick={() => onOpen(event)}>View details</button>
          </div>
        </div>
        <EventPoster key={event.id} event={event} eager
          className="featured-slide aspect-[3/4] w-full max-w-[15rem] justify-self-end rounded-xl shadow-[0_24px_48px_-12px_rgba(20,14,10,0.42)] ring-2 ring-white/60 sm:rounded-2xl lg:justify-self-center" />
      </div>
      {count > 1 && (
        <div className="flex items-center gap-2 px-5 pb-5 sm:px-10 lg:px-14" role="group" aria-label="Featured event controls">
          <button type="button" aria-label="Previous featured event" onClick={() => selectSlide((activeIndex + count - 1) % count)}
            className={arrowStyle}><ArrowLeft size={16} aria-hidden="true" /></button>
          <div className="flex flex-wrap items-center">
            {events.map(({ id, name }, index) => (
              <button key={id} type="button" aria-label={'Show ' + name} aria-current={index === activeIndex ? 'true' : undefined}
                className="focus-ring group grid h-8 w-9 cursor-pointer place-items-center rounded-full" onClick={() => selectSlide(index)}>
                {index === activeIndex ? (
                  <span className="h-2 w-7 overflow-hidden rounded-full bg-[#B83B22]">
                    <span key={cycle} className="featured-progress block h-full origin-left rounded-full bg-[#9F2F1A]"
                      style={{ animationDuration: slideDuration + 'ms', animationPlayState: hovering ? 'paused' : 'running' }} />
                  </span>
                ) : <span className="size-2 rounded-full bg-stone-800/25 group-hover:bg-stone-800/50" />}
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

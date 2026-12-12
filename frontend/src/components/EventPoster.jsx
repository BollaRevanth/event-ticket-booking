import { useState } from 'react';
import { Drama, Mic2, Music2, Presentation, Ticket, Trophy } from 'lucide-react';

const music = { Icon: Music2, gradient: 'from-[#4f2030] to-[#bd5438]' };
const tech = { Icon: Presentation, gradient: 'from-[#18293e] to-[#487788]' };
const theater = { Icon: Drama, gradient: 'from-[#44223e] to-[#a96376]' };
const categories = new Map([
  ['music', music], ['concert', music], ['tech', tech], ['conference', tech],
  ['theater', theater], ['theatre', theater],
  ['comedy', { Icon: Mic2, gradient: 'from-[#6c2b16] to-[#cf8050]' }],
  ['sports', { Icon: Trophy, gradient: 'from-[#203c32] to-[#69865e]' }],
]);

export default function EventPoster({ event, className = '', eager = false, background = false, contain = false }) {
  const [brokenUrl, setBrokenUrl] = useState(null);
  const { Icon, gradient } = categories.get(event.category?.toLowerCase()) ?? {
    Icon: Ticket, gradient: 'from-[#3a2930] to-[#976b61]',
  };
  const showImage = event.imageUrl && event.imageUrl !== brokenUrl;
  return (
    <div className={'relative isolate overflow-hidden bg-linear-to-br ' + gradient + ' ' + className}>
      {!background && !showImage && (
        <div className="poster-placeholder grid size-full place-items-center text-white/65" aria-hidden="true">
          <Icon className="size-[22%] max-w-24" strokeWidth={1.25} />
        </div>
      )}
      {showImage && (
        <img src={event.imageUrl} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async"
          className={'absolute inset-0 size-full ' + (contain ? 'object-contain' : 'object-cover')}
          onError={() => setBrokenUrl(event.imageUrl)} />
      )}
    </div>
  );
}

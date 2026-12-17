'use client';
import Image from 'next/image';
import { useState } from 'react';
import { ChevronLeft, ChevronRight, Expand } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

type Img = { url: string; alt: string; credit: string | null };

export function VehicleGallery({ images, name }: { images: Img[]; name: string }) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(false);
  const list = images.length ? images : [{ url: '/vehicles/fallback/economy.svg', alt: name, credit: null }];
  const cur = list[i];
  const fallback = cur.url.includes('/fallback/');
  const go = (d: number) => setI((x) => (x + d + list.length) % list.length);

  return (
    <div onKeyDown={(e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }}>
      <div className="group relative aspect-[16/10] overflow-hidden rounded-[var(--radius-card)] bg-ivory-200 shadow-soft">
        <Image key={cur.url} src={cur.url} alt={cur.alt} fill priority sizes="(min-width:1024px) 62vw, 100vw" unoptimized={fallback} className={cn('animate-[fadeIn_.5s_ease]', fallback ? 'object-contain p-10' : 'object-cover')} />
        {!fallback && (
          <button onClick={() => setZoom(true)} aria-label="Agrandir la photo" className="absolute right-4 bottom-4 grid size-11 place-items-center rounded-full bg-ink-900/80 text-ivory-50 backdrop-blur transition hover:bg-ink-900"><Expand className="size-4" /></button>
        )}
        {list.length > 1 && (
          <>
            <button onClick={() => go(-1)} aria-label="Photo précédente" className="absolute top-1/2 left-3 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 opacity-100 shadow transition hover:bg-white sm:opacity-0 sm:group-hover:opacity-100"><ChevronLeft className="size-5" /></button>
            <button onClick={() => go(1)} aria-label="Photo suivante" className="absolute top-1/2 right-3 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 opacity-100 shadow transition hover:bg-white sm:opacity-0 sm:group-hover:opacity-100"><ChevronRight className="size-5" /></button>
          </>
        )}
      </div>
      {list.length > 1 && (
        <ul className="mt-3 flex gap-3" aria-label="Miniatures">
          {list.map((im, k) => (
            <li key={im.url}>
              <button onClick={() => setI(k)} aria-label={`Voir la photo ${k + 1}`} aria-current={k === i} className={cn('relative block h-20 w-28 overflow-hidden rounded-xl ring-2 ring-offset-2 ring-offset-ivory-100 transition', k === i ? 'ring-ink-900' : 'ring-transparent opacity-70 hover:opacity-100')}>
                <Image src={im.url} alt="" fill sizes="112px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {cur.credit && <p className="mt-2 text-[11px] text-ink-400">Photo : {cur.credit}</p>}
      <Dialog open={zoom} onClose={() => setZoom(false)} title={name} className="max-w-5xl">
        <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-ink-900"><Image src={cur.url} alt={cur.alt} fill sizes="90vw" className="object-contain" /></div>
      </Dialog>
    </div>
  );
}

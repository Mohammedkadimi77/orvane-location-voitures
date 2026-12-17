import Link from 'next/link';
import { ArrowUpRight, Cog, Fuel, Leaf, Star, Users, Zap } from 'lucide-react';
import type { VehicleCard as Card } from '@/lib/queries/vehicles';
import { FUEL_LABELS, TRANSMISSION_LABELS, formatEURRound, isGreen } from '@/lib/format';
import { cn } from '@/lib/utils';
import { VehicleImage } from './vehicle-image';
import { FavoriteButton } from './favorite-button';
import { CompareToggle } from './compare-toggle';

export function VehicleCard({ v, view = 'grid', isFavorite = false, query = '', priority = false }: {
  v: Card; view?: 'grid' | 'list'; isFavorite?: boolean; query?: string; priority?: boolean;
}) {
  const href = `/vehicules/${v.slug}${query ? `?${query}` : ''}`;
  const name = `${v.brand} ${v.model}`;
  const list = view === 'list';
  return (
    <article className={cn('group relative overflow-hidden rounded-[var(--radius-card)] border border-ink-900/10 bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lift', list && 'sm:grid sm:grid-cols-[minmax(0,320px)_1fr]')}>
      <div className="relative">
        <VehicleImage src={v.image?.url} alt={v.image?.alt ?? name} priority={priority} className={cn('aspect-[4/3]', list && 'sm:h-full')} sizes={list ? '(min-width:640px) 320px, 100vw' : '(min-width:1280px) 420px, (min-width:640px) 45vw, 100vw'} />
        <span className="absolute top-3 left-3 rounded-full bg-ink-900/80 px-3 py-1 text-[11px] font-semibold tracking-wide text-ivory-50 backdrop-blur">{v.category}</span>
        <FavoriteButton vehicleId={v.id} initial={isFavorite} name={name} className="absolute top-3 right-3 z-10" />
        {!v.available && (
          <div className="absolute inset-0 grid place-items-center bg-ink-950/55 backdrop-blur-[2px]"><span className="rounded-full bg-ivory-50 px-4 py-2 text-xs font-bold text-ink-900">Indisponible sur ces dates</span></div>
        )}
      </div>
      <div className="flex flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-400">{v.brand}</p>
            <h3 className="display mt-0.5 truncate text-[1.7rem] leading-tight"><Link href={href} className="after:absolute after:inset-0 after:content-['']">{v.model}</Link></h3>
            {v.version && <p className="truncate text-xs text-ink-400">{v.version}</p>}
          </div>
          {v.rating && (
            <span className="mt-1 inline-flex shrink-0 items-center gap-1 text-xs font-bold"><Star className="size-3.5 fill-bronze-400 text-bronze-400" aria-hidden />{v.rating.toFixed(1)}<span className="sr-only"> sur 5</span></span>
          )}
        </div>
        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[13px] text-ink-500">
          <li className="inline-flex items-center gap-1.5"><Users className="size-4" aria-hidden />{v.seats} places</li>
          <li className="inline-flex items-center gap-1.5"><Cog className="size-4" aria-hidden />{TRANSMISSION_LABELS[v.transmission]}</li>
          <li className="inline-flex items-center gap-1.5">{v.fuel === 'ELECTRIC' ? <Zap className="size-4" aria-hidden /> : <Fuel className="size-4" aria-hidden />}{FUEL_LABELS[v.fuel]}</li>
          {isGreen(v.fuel) && <li className="inline-flex items-center gap-1.5 text-success-700"><Leaf className="size-4" aria-hidden />Éco</li>}
        </ul>
        <div className="mt-5 flex items-end justify-between gap-3 border-t border-ink-900/10 pt-4">
          <div>
            <p className="text-[11px] text-ink-400">à partir de</p>
            <p className="text-2xl leading-none font-extrabold">{formatEURRound(v.dailyPrice)}<span className="ml-1 text-xs font-medium text-ink-400">/ jour</span></p>
          </div>
          <div className="relative z-10 flex items-center gap-2">
            <CompareToggle slug={v.slug} name={name} />
            <span className="grid size-10 place-items-center rounded-full bg-ink-900 text-ivory-50 transition group-hover:bg-bronze-500" aria-hidden><ArrowUpRight className="size-4" /></span>
          </div>
        </div>
      </div>
    </article>
  );
}

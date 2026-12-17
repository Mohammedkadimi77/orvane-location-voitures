import type { Metadata } from 'next';
import Link from 'next/link';
import { CarFront, CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth/session';
import { getBookingReferenceData, getFavoriteIds, getFilterOptions, searchVehicles } from '@/lib/queries/vehicles';
import { parseCatalogParams, tripQuery } from '@/lib/queries/params';
import { formatDateLong } from '@/lib/format';
import { VehicleCard } from '@/components/vehicle/vehicle-card';
import { CatalogFilters, SortAndView } from '@/components/catalog/filters';
import { EmptyState } from '@/components/ui/misc';
import { ButtonLink, buttonClass } from '@/components/ui/button';
import { SearchForm } from '@/components/home/search-form';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Nos véhicules à louer',
  description: 'Citadines, SUV, berlines de luxe, sportives, électriques et familiales : comparez notre flotte et réservez en ligne avec disponibilité en temps réel.',
  alternates: { canonical: '/vehicules' },
};

export default async function CatalogPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const params = parseCatalogParams(sp);
  const user = await getCurrentUser();
  const [result, options, ref, favs] = await Promise.all([searchVehicles(params), getFilterOptions(), getBookingReferenceData(), getFavoriteIds(user?.id)]);
  const query = tripQuery(params);
  const hasDates = Boolean(params.du && params.au);
  const activeCount = ['q', 'marque', 'modele', 'categorie', 'energie', 'boite', 'places', 'portes', 'min', 'max', 'eco'].filter((k) => sp[k]).length;
  const pageHref = (n: number) => { const p = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (typeof v === 'string' ? [[k, v]] : []))); p.set('page', String(n)); return `/vehicules?${p}`; };

  return (
    <div className="pt-28 pb-24">
      <div className="container-x">
        <p className="eyebrow">Catalogue</p>
        <h1 className="display mt-2 text-5xl sm:text-6xl">Choisissez votre <em>véhicule</em></h1>

        <details className="group mt-8 rounded-[var(--radius-card)] border border-ink-900/10 bg-white shadow-soft" open={!hasDates}>
          <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 text-sm font-semibold">
            <CalendarDays className="size-4 text-bronze-600" aria-hidden />
            {hasDates ? <span>Du {formatDateLong(`${params.du}T${params.hdu ?? '10:00'}:00`)} au {formatDateLong(`${params.au}T${params.hau ?? '10:00'}:00`)} · {params.hdu ?? '10:00'} → {params.hau ?? '10:00'}</span> : <span>Renseignez vos dates pour afficher les disponibilités</span>}
            <span className="ml-auto text-xs font-bold text-bronze-700 underline underline-offset-4">Modifier</span>
          </summary>
          <div className="border-t border-ink-900/10 p-4"><SearchForm locations={ref.locations.map((l) => ({ id: l.id, name: l.name, city: l.city }))} defaults={{ retrait: params.retrait, retour: params.retour, du: params.du, au: params.au, hdu: params.hdu, hau: params.hau }} className="!rounded-2xl !p-0 !shadow-none !ring-0" /></div>
        </details>

        <div className="mt-8 grid gap-8 lg:grid-cols-[300px_1fr]">
          <div><CatalogFilters options={options} activeCount={activeCount} /></div>
          <div className="min-w-0 space-y-6">
            <SortAndView total={result.total} />
            {result.items.length === 0 ? (
              <EmptyState icon={<CarFront className="size-6" />} title="Aucun véhicule ne correspond" action={<ButtonLink href="/vehicules" variant="primary">Réinitialiser la recherche</ButtonLink>}>
                Essayez d’élargir votre budget, de retirer un filtre ou de modifier vos dates : plusieurs modèles similaires sont peut-être disponibles.
              </EmptyState>
            ) : (
              <div className={cn('grid gap-6', params.view === 'list' ? 'grid-cols-1' : 'sm:grid-cols-2 2xl:grid-cols-3')}>
                {result.items.map((v, i) => <VehicleCard key={v.id} v={v} view={params.view} isFavorite={favs.has(v.id)} query={query} priority={i < 3} />)}
              </div>
            )}
            {result.pages > 1 && (
              <nav aria-label="Pagination" className="flex items-center justify-center gap-2 pt-4">
                {result.page > 1 && <Link href={pageHref(result.page - 1)} className={buttonClass({ variant: 'outline', size: 'sm' })}><ChevronLeft className="size-4" />Précédent</Link>}
                <span className="px-3 text-sm font-semibold">Page {result.page} / {result.pages}</span>
                {result.page < result.pages && <Link href={pageHref(result.page + 1)} className={buttonClass({ variant: 'outline', size: 'sm' })}>Suivant<ChevronRight className="size-4" /></Link>}
              </nav>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

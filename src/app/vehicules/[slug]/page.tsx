import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Calendar, Cog, DoorOpen, Fuel, Gauge, Leaf, Luggage, Palette, Star, Users, Zap, BatteryCharging, ShieldCheck, Check } from 'lucide-react';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { getBookingReferenceData, getFavoriteIds, getSimilar, getVehicleBySlug } from '@/lib/queries/vehicles';
import { busyRanges } from '@/lib/booking/availability';
import { parseCatalogParams } from '@/lib/queries/params';
import { FUEL_LABELS, TRANSMISSION_LABELS, formatEURRound, formatDate } from '@/lib/format';
import { VehicleGallery } from '@/components/vehicle/gallery';
import { BookingPanel } from '@/components/vehicle/booking-panel';
import { VehicleCard } from '@/components/vehicle/vehicle-card';
import { FavoriteButton } from '@/components/vehicle/favorite-button';
import { CompareToggle } from '@/components/vehicle/compare-toggle';
import { AvailabilityCalendar } from '@/components/vehicle/availability-calendar';
import { Badge } from '@/components/ui/misc';
import { ButtonLink } from '@/components/ui/button';
import { addDaysISO, todayISO, utcToZoned, horizon } from '@/lib/dates';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const v = await getVehicleBySlug((await params).slug);
  if (!v) return { title: 'Véhicule introuvable' };
  const title = `Location ${v.brand.name} ${v.model} ${v.version ?? ''}`.trim();
  const description = `Louez une ${v.brand.name} ${v.model} dès ${formatEURRound(v.dailyPrice)} par jour : ${v.seats} places, ${FUEL_LABELS[v.fuel].toLowerCase()}, ${TRANSMISSION_LABELS[v.transmission].toLowerCase()}. Kilométrage illimité, annulation flexible.`;
  return { title, description, alternates: { canonical: `/vehicules/${v.slug}` }, openGraph: { title, description, images: v.images[0] && !v.images[0].url.endsWith('.svg') ? [v.images[0].url] : undefined } };
}

export default async function VehiclePage({ params, searchParams }: Props) {
  const { slug } = await params;
  const v = await getVehicleBySlug(slug);
  if (!v || v.status !== 'ACTIVE') notFound();
  const sp = parseCatalogParams(await searchParams);
  const user = await getCurrentUser();
  const { from, to } = horizon(120);
  const [ref, similar, favs, ranges, ratingAgg] = await Promise.all([
    getBookingReferenceData(), getSimilar(v), getFavoriteIds(user?.id), busyRanges(v.id, from, to),
    db.review.aggregate({ where: { vehicleId: v.id }, _avg: { rating: true }, _count: true }),
  ]);

  // Jours entièrement ou partiellement occupés (heure de Paris) pour le calendrier.
  const blocked = new Set<string>();
  for (const r of ranges) {
    let d = utcToZoned(r.start).date;
    const last = utcToZoned(new Date(new Date(r.end).getTime() - 1)).date;
    for (let i = 0; d <= last && i < 400; i++) { blocked.add(d); d = addDaysISO(d, 1); }
  }
  const name = `${v.brand.name} ${v.model}`;
  const specs = [
    { icon: Gauge, label: 'Puissance', value: `${v.powerHp} ch` },
    { icon: Cog, label: 'Boîte', value: TRANSMISSION_LABELS[v.transmission] },
    { icon: v.fuel === 'ELECTRIC' ? Zap : Fuel, label: 'Énergie', value: FUEL_LABELS[v.fuel] },
    { icon: Users, label: 'Places', value: String(v.seats) },
    { icon: DoorOpen, label: 'Portes', value: String(v.doors) },
    { icon: Luggage, label: 'Valises', value: String(v.luggage) },
    ...(v.rangeKm ? [{ icon: BatteryCharging, label: 'Autonomie', value: `${v.rangeKm} km` }] : []),
    ...(v.consumption ? [{ icon: Leaf, label: 'Consommation', value: v.consumption }] : []),
    { icon: Calendar, label: 'Année', value: String(v.year) },
    { icon: Palette, label: 'Couleur', value: v.color },
  ];
  const trip = { du: sp.du, au: sp.au, hdu: sp.hdu, hau: sp.hau, retrait: sp.retrait, retour: sp.retour };
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Product', name: `${name} ${v.version ?? ''}`.trim(), brand: { '@type': 'Brand', name: v.brand.name },
    description: v.description, image: v.images.map((i) => i.url),
    offers: { '@type': 'Offer', priceCurrency: 'EUR', price: (v.dailyPrice / 100).toFixed(2), availability: 'https://schema.org/InStock' },
    ...(ratingAgg._count ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: ratingAgg._avg.rating?.toFixed(1), reviewCount: ratingAgg._count } } : {}),
  };

  return (
    <div className="pt-28 pb-28 lg:pb-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <div className="container-x">
        <nav aria-label="Fil d’Ariane" className="text-xs text-ink-400"><Link href="/" className="hover:text-ink-900">Accueil</Link> / <Link href="/vehicules" className="hover:text-ink-900">Véhicules</Link> / <Link href={`/vehicules?categorie=${v.category.slug}`} className="hover:text-ink-900">{v.category.name}</Link> / <span className="text-ink-700">{name}</span></nav>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2"><Badge tone="dark">{v.category.name}</Badge>{(v.fuel === 'ELECTRIC' || v.fuel.includes('HYBRID')) && <Badge tone="success"><Leaf className="size-3" />{FUEL_LABELS[v.fuel]}</Badge>}</div>
            <h1 className="display mt-3 text-5xl sm:text-6xl">{v.brand.name} <em>{v.model}</em></h1>
            <p className="mt-1 text-ink-500">{v.version}</p>
          </div>
          <div className="flex items-center gap-3">
            {ratingAgg._count > 0 && <span className="inline-flex items-center gap-1.5 text-sm font-bold"><Star className="size-4 fill-bronze-400 text-bronze-400" />{ratingAgg._avg.rating?.toFixed(1)} <span className="font-normal text-ink-400">({ratingAgg._count} avis de démonstration)</span></span>}
            <CompareToggle slug={v.slug} name={name} className="!py-2.5" />
            <FavoriteButton vehicleId={v.id} initial={favs.has(v.id)} name={name} className="!bg-white shadow" />
          </div>
        </div>

        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_400px]">
          <div className="min-w-0 space-y-14">
            <VehicleGallery images={v.images.map((i) => ({ url: i.url, alt: i.alt, credit: i.credit }))} name={name} />

            <section aria-labelledby="specs"><h2 id="specs" className="display text-3xl">Caractéristiques</h2>
              <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
                {specs.map((s) => <div key={s.label} className="rounded-2xl border border-ink-900/10 bg-white p-4"><s.icon className="size-5 text-bronze-600" aria-hidden /><dt className="mt-3 text-xs text-ink-400">{s.label}</dt><dd className="text-[15px] font-bold">{s.value}</dd></div>)}
              </dl>
            </section>

            <section aria-labelledby="desc"><h2 id="desc" className="display text-3xl">Description</h2><p className="mt-4 max-w-2xl leading-7 text-ink-600">{v.description}</p></section>

            <section aria-labelledby="equip"><h2 id="equip" className="display text-3xl">Équipements</h2>
              <ul className="mt-5 grid gap-x-8 gap-y-3 sm:grid-cols-2">{v.features.map((f) => <li key={f} className="flex items-center gap-3 text-[15px]"><span className="grid size-5 place-items-center rounded-full bg-bronze-300/40"><Check className="size-3 text-bronze-700" /></span>{f}</li>)}</ul>
            </section>

            <section aria-labelledby="dispo"><h2 id="dispo" className="display text-3xl">Disponibilités</h2><p className="mt-2 text-sm text-ink-500">Les jours barrés sont déjà réservés ou en maintenance. Sélectionnez vos dates directement ici.</p>
              <AvailabilityCalendar blocked={[...blocked]} />
            </section>

            <section aria-labelledby="cond"><h2 id="cond" className="display text-3xl">Conditions de location</h2>
              <dl className="mt-5 grid gap-px overflow-hidden rounded-2xl bg-ink-900/10 text-sm sm:grid-cols-2">
                {[['Âge minimum', `${v.minAge} ans`], ['Permis', 'Depuis au moins 1 an'], ['Caution', `${formatEURRound(v.deposit)} (empreinte bancaire)`], ['Kilométrage', 'Illimité'], ['Carburant', 'Restituer au même niveau'], ['Annulation', 'Gratuite jusqu’à 48 h avant le départ']].map(([k, val]) => <div key={k} className="flex justify-between gap-4 bg-white p-4"><dt className="text-ink-500">{k}</dt><dd className="text-right font-semibold">{val}</dd></div>)}
              </dl>
            </section>

            <section aria-labelledby="ins"><h2 id="ins" className="display text-3xl">Assurances</h2>
              <div className="mt-5 grid gap-4 md:grid-cols-3">
                {ref.insurances.map((i) => (
                  <div key={i.id} className={`rounded-2xl border p-5 ${i.recommended ? 'border-bronze-500 bg-bronze-300/10' : 'border-ink-900/10 bg-white'}`}>
                    <ShieldCheck className="size-5 text-bronze-600" /><h3 className="mt-3 font-bold">{i.name}</h3><p className="text-sm text-ink-500">{i.dailyPrice ? `+${formatEURRound(i.dailyPrice)} / jour` : 'Incluse'} · franchise {formatEURRound(i.deductible)}</p>
                    <ul className="mt-3 space-y-1.5 text-xs text-ink-600">{i.coverage.map((c) => <li key={c} className="flex gap-2"><Check className="mt-0.5 size-3 shrink-0 text-success-700" />{c}</li>)}</ul>
                  </div>
                ))}
              </div>
            </section>

            {v.reviews.length > 0 && (
              <section aria-labelledby="avis"><h2 id="avis" className="display text-3xl">Avis clients</h2><p className="mt-1 text-xs text-ink-400">Avis de démonstration, fictifs.</p>
                <ul className="mt-5 grid gap-4 md:grid-cols-2">{v.reviews.slice(0, 4).map((r) => (
                  <li key={r.id} className="rounded-2xl border border-ink-900/10 bg-white p-5"><div className="flex items-center justify-between"><strong className="text-sm">{r.authorName}</strong><span className="flex gap-0.5" role="img" aria-label={`Note : ${r.rating} sur 5`}>{Array.from({ length: r.rating }, (_, k) => <Star key={k} className="size-3.5 fill-bronze-400 text-bronze-400" />)}</span></div><p className="mt-2 text-sm leading-6 text-ink-600">{r.comment}</p><p className="mt-2 text-xs text-ink-400">{formatDate(r.createdAt)}</p></li>
                ))}</ul>
              </section>
            )}
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start" aria-label="Réservation">
            <BookingPanel vehicle={{ id: v.id, slug: v.slug, dailyPrice: v.dailyPrice, deposit: v.deposit }} insurances={ref.insurances.map((i) => ({ id: i.id, name: i.name, dailyPrice: i.dailyPrice, deductible: i.deductible, recommended: i.recommended }))} blocked={[...blocked]} initial={trip} />
          </aside>
        </div>

        {similar.length > 0 && (
          <section className="mt-24" aria-labelledby="sim"><h2 id="sim" className="display text-4xl">Dans la même <em>catégorie</em></h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{similar.map((s) => <VehicleCard key={s.id} v={s} isFavorite={favs.has(s.id)} />)}</div>
          </section>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-ink-900/10 bg-ivory-50/95 px-5 py-3 backdrop-blur lg:hidden">
        <div><p className="text-[11px] text-ink-400">à partir de</p><p className="text-xl font-extrabold">{formatEURRound(v.dailyPrice)}<span className="text-xs font-medium text-ink-400"> /jour</span></p></div>
        <ButtonLink href="#reserver" size="md">Réserver</ButtonLink>
      </div>
      <span hidden>{todayISO()}</span>
    </div>
  );
}

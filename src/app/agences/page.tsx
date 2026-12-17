import type { Metadata } from 'next';
import { Clock, MapPin, Phone, Plane, TrainFront } from 'lucide-react';
import { getBookingReferenceData } from '@/lib/queries/vehicles';
import { PageHero } from '@/components/layout/page-hero';
import { ButtonLink } from '@/components/ui/button';
import { addDaysISO, todayISO } from '@/lib/dates';

export const metadata: Metadata = { title: 'Nos agences', description: 'Retrait et retour dans 9 agences ORVANE : gares et aéroports de Paris, Lyon, Marseille, Nice, Bordeaux, Toulouse et Lille.', alternates: { canonical: '/agences' } };

export default async function AgenciesPage() {
  const { locations } = await getBookingReferenceData();
  const t = todayISO();
  return (
    <>
      <PageHero eyebrow="Agences" title={<>9 agences, <em className="text-bronze-300">au plus près de vos trajets</em></>}>En gare et en aéroport, avec des horaires étendus. Retour possible dans une autre agence.</PageHero>
      <section className="container-x grid gap-5 py-16 md:grid-cols-2 xl:grid-cols-3">
        {locations.map((l) => (
          <article key={l.id} className="flex flex-col rounded-[var(--radius-card)] border border-ink-900/10 bg-white p-6 shadow-soft">
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-ink-900/[0.06] px-3 py-1 text-xs font-semibold">{l.type === 'AEROPORT' ? <Plane className="size-3.5" /> : <TrainFront className="size-3.5" />}{l.type === 'AEROPORT' ? 'Aéroport' : 'Gare'}</span>
            <h2 className="display mt-4 text-3xl">{l.name.split(' — ')[1] ?? l.name}</h2><p className="text-sm font-semibold text-ink-500">{l.city}</p>
            <ul className="mt-5 flex-1 space-y-2 text-sm text-ink-600">
              <li className="flex gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-bronze-600" />{l.address}</li>
              <li className="flex gap-2"><Clock className="mt-0.5 size-4 shrink-0 text-bronze-600" />Tous les jours, {l.hours}</li>
              <li className="flex gap-2"><Phone className="mt-0.5 size-4 shrink-0 text-bronze-600" /><a href={`tel:${l.phone.replace(/\s/g, '')}`} className="hover:underline">{l.phone}</a></li>
            </ul>
            <ButtonLink href={`/vehicules?retrait=${l.id}&retour=${l.id}&du=${addDaysISO(t, 2)}&au=${addDaysISO(t, 5)}&hdu=10:00&hau=10:00&dispo=1`} variant="outline" size="sm" className="mt-6 self-start">Réserver dans cette agence</ButtonLink>
          </article>
        ))}
      </section>
    </>
  );
}

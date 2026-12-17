import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { PageHero } from '@/components/layout/page-hero';

export const metadata: Metadata = { title: 'Crédits photographiques', alternates: { canonical: '/credits-photos' } };

export default async function Credits() {
  const vehicles = await db.vehicle.findMany({ where: { images: { some: { credit: { not: null } } } }, include: { brand: true, images: { where: { credit: { not: null } }, orderBy: { position: 'asc' } } }, orderBy: [{ brand: { name: 'asc' } }, { model: 'asc' }] });
  return (
    <>
      <PageHero eyebrow="Crédits" title={<>Crédits <em className="text-bronze-300">photographiques</em></>}>Les photographies de véhicules proviennent de Wikimedia Commons et sont utilisées conformément à leurs licences libres (CC0, CC BY, CC BY-SA, domaine public). Les images ont été redimensionnées. Les véhicules sans photo libre disponible sont représentés par une illustration ORVANE.</PageHero>
      <section className="container-x py-16">
        <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
          {vehicles.map((v) => (
            <div key={v.id}>
              <h2 className="font-bold">{v.brand.name} {v.model}</h2>
              <ul className="mt-2 space-y-1 text-sm text-ink-600">
                {v.images.map((im) => <li key={im.id}>{im.credit} — <a className="underline" href={`https://commons.wikimedia.org/wiki/Special:Search?search=${encodeURIComponent(`${v.brand.name} ${v.model}`)}`} rel="noopener noreferrer" target="_blank">source</a></li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

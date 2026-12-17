import type { Metadata } from 'next';
import Link from 'next/link';
import { db } from '@/lib/db';
import { PageHero } from '@/components/layout/page-hero';

export const metadata: Metadata = { title: 'Plan du site', alternates: { canonical: '/plan-du-site' } };

const SECTIONS: [string, [string, string][]][] = [
  ['Louer', [['/vehicules', 'Tous les véhicules'], ['/offres', 'Offres'], ['/agences', 'Agences'], ['/comparer', 'Comparateur']]],
  ['ORVANE', [['/a-propos', 'À propos'], ['/contact', 'Contact'], ['/credits-photos', 'Crédits photographiques']]],
  ['Aide', [['/aide', 'Centre d’aide'], ['/faq', 'FAQ'], ['/conditions-de-location', 'Conditions de location']]],
  ['Compte', [['/connexion', 'Connexion'], ['/inscription', 'Créer un compte'], ['/compte', 'Mon espace'], ['/compte/reservations', 'Mes réservations']]],
  ['Légal', [['/conditions-generales', 'Conditions générales'], ['/confidentialite', 'Confidentialité']]],
];

export default async function SiteMapPage() {
  const vehicles = await db.vehicle.findMany({ where: { status: 'ACTIVE' }, include: { brand: true }, orderBy: [{ brand: { name: 'asc' } }, { model: 'asc' }] });
  return (
    <>
      <PageHero eyebrow="Navigation" title={<>Plan <em className="text-bronze-300">du site</em></>} />
      <section className="container-x grid gap-10 py-16 sm:grid-cols-2 lg:grid-cols-3">
        {SECTIONS.map(([t, links]) => <nav key={t} aria-label={t}><h2 className="font-bold">{t}</h2><ul className="mt-3 space-y-2 text-sm">{links.map(([h, l]) => <li key={h}><Link href={h} className="text-ink-600 hover:underline">{l}</Link></li>)}</ul></nav>)}
        <nav aria-label="Véhicules" className="sm:col-span-2 lg:col-span-3"><h2 className="font-bold">Véhicules</h2><ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">{vehicles.map((v) => <li key={v.id}><Link href={`/vehicules/${v.slug}`} className="text-ink-600 hover:underline">{v.brand.name} {v.model}</Link></li>)}</ul></nav>
      </section>
    </>
  );
}

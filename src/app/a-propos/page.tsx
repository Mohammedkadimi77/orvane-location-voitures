import type { Metadata } from 'next';
import Image from 'next/image';
import { PageHero } from '@/components/layout/page-hero';
import { ButtonLink } from '@/components/ui/button';

export const metadata: Metadata = { title: 'À propos', description: 'ORVANE, la location de voitures premium pensée pour la sérénité : flotte récente, prix transparents, service humain.', alternates: { canonical: '/a-propos' } };

const VALUES = [
  ['Exigence', 'Chaque véhicule est inspecté en 42 points avant chaque départ. Nous refusons de louer une voiture que nous n’aimerions pas conduire.'],
  ['Transparence', 'Le prix affiché est le prix payé. Pas de frais cachés au comptoir, pas de vente forcée d’assurance.'],
  ['Disponibilité', 'Une équipe joignable 24h/24, et des agences ouvertes de 6h à 23h30 dans les gares et aéroports.'],
  ['Responsabilité', 'Plus d’un tiers de notre flotte est électrique ou hybride, et nous renouvelons nos véhicules tous les 24 mois.'],
];

export default function AboutPage() {
  return (
    <>
      <PageHero eyebrow="À propos" title={<>Nous louons des voitures <em className="text-bronze-300">comme nous aimerions qu’on nous les loue.</em></>} />
      <section className="container-x grid items-center gap-12 py-20 lg:grid-cols-2">
        <div className="prose-orvane">
          <p className="display !text-3xl !leading-snug text-ink-900">ORVANE est née d’un constat simple : louer une belle voiture reste trop souvent une expérience frustrante.</p>
          <p>Files d’attente, frais découverts au comptoir, véhicules fatigués : nous avons voulu faire l’inverse. Une flotte sélectionnée avec soin, de la citadine hybride à la grande sportive, un parcours de réservation limpide et des équipes formées à l’accueil haut de gamme.</p>
          <p>Aujourd’hui, ORVANE accompagne voyageurs d’affaires, familles et passionnés dans neuf agences en France, avec une conviction : le luxe, c’est d’abord la sérénité.</p>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-[28px]"><Image src="/vehicles/mercedes-benz-classe-s/1.jpg" alt="Mercedes-Benz Classe S noire" fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" /></div>
      </section>
      <section className="bg-ivory-200/60 py-20">
        <div className="container-x"><h2 className="display text-5xl">Nos <em>engagements</em></h2>
          <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-4">{VALUES.map(([t, d], i) => <div key={t} className="rounded-[var(--radius-card)] bg-white p-6 shadow-soft"><p className="display text-4xl text-bronze-600">0{i + 1}</p><h3 className="mt-3 text-lg font-bold">{t}</h3><p className="mt-2 text-sm leading-6 text-ink-500">{d}</p></div>)}</div>
        </div>
      </section>
      <section className="container-x py-20 text-center"><h2 className="display text-5xl">Prêt à prendre <em>la route ?</em></h2><div className="mt-8 flex justify-center gap-3"><ButtonLink href="/vehicules" size="lg">Voir la flotte</ButtonLink><ButtonLink href="/contact" size="lg" variant="outline">Nous contacter</ButtonLink></div></section>
    </>
  );
}

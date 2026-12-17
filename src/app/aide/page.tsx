import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarCog, CreditCard, FileText, KeyRound, LifeBuoy, ShieldCheck } from 'lucide-react';
import { PageHero } from '@/components/layout/page-hero';
import { Card } from '@/components/ui/misc';

export const metadata: Metadata = { title: 'Centre d’aide', description: 'Guides pratiques ORVANE : réserver, modifier, annuler, payer, retirer et restituer votre véhicule.', alternates: { canonical: '/aide' } };

const TOPICS = [
  { icon: CalendarCog, t: 'Modifier ou annuler', d: 'Depuis « Mes réservations », modifiez vos dates ou l’agence de retour jusqu’à 48 h avant le départ. L’annulation est gratuite jusqu’à 48 h avant.', href: '/compte/reservations', cta: 'Mes réservations' },
  { icon: CreditCard, t: 'Paiement & facture', d: 'Le paiement est débité à la réservation. La facture PDF est téléchargeable immédiatement depuis la confirmation ou votre espace.', href: '/compte', cta: 'Mon espace' },
  { icon: KeyRound, t: 'Retrait du véhicule', d: 'Présentez permis, pièce d’identité et carte bancaire du conducteur. Comptez 10 minutes pour l’état des lieux et la remise des clés.', href: '/agences', cta: 'Nos agences' },
  { icon: ShieldCheck, t: 'Assurances & caution', d: 'Trois niveaux de protection, de la formule incluse à la franchise zéro. La caution est une simple empreinte bancaire.', href: '/conditions-de-location', cta: 'Conditions de location' },
  { icon: LifeBuoy, t: 'Panne ou accident', d: 'Appelez l’assistance 24h/24 au 01 84 60 12 00. Sécurisez le véhicule, remplissez un constat amiable et photographiez les dégâts.', href: '/contact', cta: 'Nous contacter' },
  { icon: FileText, t: 'Compte & données', d: 'Modifiez vos informations, votre mot de passe ou supprimez votre compte depuis les paramètres de votre espace.', href: '/compte/parametres', cta: 'Paramètres' },
];

export default function HelpPage() {
  return (
    <>
      <PageHero eyebrow="Centre d’aide" title={<>Comment pouvons-nous <em className="text-bronze-300">vous aider ?</em></>} />
      <section className="container-x grid gap-5 py-16 md:grid-cols-2 xl:grid-cols-3">
        {TOPICS.map((x) => <Card key={x.t} className="flex flex-col p-6"><x.icon className="size-6 text-bronze-600" /><h2 className="mt-4 text-lg font-bold">{x.t}</h2><p className="mt-2 flex-1 text-sm leading-6 text-ink-500">{x.d}</p><Link href={x.href} className="mt-5 text-sm font-bold text-bronze-700 underline underline-offset-4">{x.cta}</Link></Card>)}
      </section>
      <p className="container-x pb-16 text-sm text-ink-500">Consultez aussi les <Link href="/faq" className="font-semibold underline">questions fréquentes</Link>.</p>
    </>
  );
}

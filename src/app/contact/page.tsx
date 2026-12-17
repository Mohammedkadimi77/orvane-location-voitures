import type { Metadata } from 'next';
import { Clock, Mail, MessageCircle, Phone } from 'lucide-react';
import { PageHero } from '@/components/layout/page-hero';
import { ContactForm } from '@/components/forms/contact-form';
import { Card } from '@/components/ui/misc';

export const metadata: Metadata = { title: 'Contact', description: 'Contactez le service client ORVANE : téléphone, e-mail ou formulaire. Réponse sous 24 heures ouvrées.', alternates: { canonical: '/contact' } };

export default function ContactPage() {
  return (
    <>
      <PageHero eyebrow="Contact" title={<>Parlons de <em className="text-bronze-300">votre trajet</em></>}>Une question, un besoin particulier, une demande entreprise ? Notre équipe vous répond sous 24 heures ouvrées.</PageHero>
      <section className="container-x grid gap-8 py-16 lg:grid-cols-[1fr_380px]">
        <Card className="p-6 sm:p-10"><h2 className="display mb-6 text-3xl">Écrivez-nous</h2><ContactForm /></Card>
        <div className="space-y-4">
          {[
            { icon: Phone, t: 'Téléphone', d: <a href="tel:+33184601200" className="font-bold hover:underline">01 84 60 12 00</a>, s: 'Assistance 24h/24 et 7j/7' },
            { icon: Mail, t: 'E-mail', d: <a href="mailto:contact@orvane.fr" className="font-bold hover:underline">contact@orvane.fr</a>, s: 'Réponse sous 24 h ouvrées' },
            { icon: Clock, t: 'Service client', d: <span className="font-bold">Lun.–sam. 8h–20h</span>, s: 'Dimanche 9h–18h' },
            { icon: MessageCircle, t: 'Entreprises', d: <a href="mailto:pro@orvane.fr" className="font-bold hover:underline">pro@orvane.fr</a>, s: 'Comptes professionnels et flottes' },
          ].map((c) => <Card key={c.t} className="flex gap-4 p-5"><span className="grid size-11 shrink-0 place-items-center rounded-full bg-ink-900 text-bronze-300"><c.icon className="size-5" /></span><div><p className="text-xs font-semibold tracking-wide text-ink-500 uppercase">{c.t}</p><p className="mt-0.5">{c.d}</p><p className="text-sm text-ink-500">{c.s}</p></div></Card>)}
        </div>
      </section>
    </>
  );
}

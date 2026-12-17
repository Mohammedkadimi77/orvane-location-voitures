import type { Metadata } from 'next';
import Link from 'next/link';
import { FAQ } from '@/lib/content';
import { PageHero } from '@/components/layout/page-hero';
import { Faq } from '@/components/home/faq';

export const metadata: Metadata = { title: 'Questions fréquentes', description: 'Documents, âge minimum, caution, annulation, kilométrage, recharge électrique : toutes les réponses sur la location ORVANE.', alternates: { canonical: '/faq' } };

export default function FaqPage() {
  const jsonLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <PageHero eyebrow="FAQ" title={<>Questions <em className="text-bronze-300">fréquentes</em></>}>Vous ne trouvez pas votre réponse ? <Link href="/contact" className="underline">Contactez-nous</Link>.</PageHero>
      <section className="container-x py-16"><Faq items={FAQ} className="max-w-4xl" /></section>
    </>
  );
}

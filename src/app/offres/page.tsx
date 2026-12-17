import type { Metadata } from 'next';
import { TicketPercent } from 'lucide-react';
import { db } from '@/lib/db';
import { PageHero } from '@/components/layout/page-hero';
import { CopyCode } from '@/components/ui/copy-code';
import { EmptyState } from '@/components/ui/misc';
import { ButtonLink } from '@/components/ui/button';
import { formatDate, formatEUR } from '@/lib/format';

export const metadata: Metadata = { title: 'Offres et codes promo', description: 'Codes promotionnels et remises longue durée ORVANE : jusqu’à -20 % sur votre location de voiture.', alternates: { canonical: '/offres' } };

export default async function OffersPage() {
  const now = new Date();
  const promos = await db.promotion.findMany({ where: { active: true, startsAt: { lte: now }, endsAt: { gte: now } }, orderBy: [{ highlight: 'desc' }, { endsAt: 'asc' }] });
  return (
    <>
      <PageHero eyebrow="Offres" title={<>Des remises <em className="text-bronze-300">bien réelles</em></>}>Saisissez le code à l’étape « Options » de votre réservation. Les remises longue durée s’appliquent automatiquement.</PageHero>
      <section className="container-x py-16">
        {promos.length === 0 ? <EmptyState icon={<TicketPercent className="size-6" />} title="Aucune offre en ce moment">Revenez bientôt ou inscrivez-vous à la newsletter pour être prévenu(e).</EmptyState> : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {promos.map((p) => (
              <article key={p.id} className="flex flex-col rounded-[var(--radius-card)] border border-ink-900/10 bg-white p-7 shadow-soft">
                <p className="display text-6xl text-bronze-600">{p.type === 'PERCENT' ? `-${p.value} %` : `-${formatEUR(p.value).replace(',00', '')}`}</p>
                <h2 className="mt-4 text-lg font-bold">{p.label}</h2>
                <p className="mt-2 flex-1 text-sm leading-6 text-ink-500">{p.description}</p>
                <p className="mt-4 text-xs text-ink-500">Jusqu’au {formatDate(p.endsAt)}{p.minDays > 1 ? ` · dès ${p.minDays} jours de location` : ''}{p.maxUses ? ` · ${Math.max(0, p.maxUses - p.usedCount)} utilisations restantes` : ''}</p>
                <CopyCode code={p.code} className="mt-5 self-start text-ink-900" />
              </article>
            ))}
          </div>
        )}
        <div className="mt-16 grid gap-6 rounded-[28px] bg-ink-950 p-8 text-ivory-50 md:grid-cols-4 md:p-12">
          <div><p className="eyebrow-dark">Automatique</p><h2 className="display mt-2 text-4xl">Remises longue durée</h2></div>
          {[['3 jours et +', '-5 %'], ['7 jours et +', '-10 %'], ['28 jours et +', '-20 %']].map(([d, v]) => <div key={d} className="border-l border-ivory-50/15 pl-6"><p className="display text-5xl text-bronze-300">{v}</p><p className="mt-1 text-sm text-ivory-300/80">{d}, sur le prix de location</p></div>)}
        </div>
        <div className="mt-10 text-center"><ButtonLink href="/vehicules" size="lg">Choisir un véhicule</ButtonLink></div>
      </section>
    </>
  );
}

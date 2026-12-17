import type { Metadata } from 'next';
import Link from 'next/link';
import { GitCompareArrows } from 'lucide-react';
import { db } from '@/lib/db';
import { PageHero } from '@/components/layout/page-hero';
import { VehicleImage } from '@/components/vehicle/vehicle-image';
import { EmptyState } from '@/components/ui/misc';
import { ButtonLink } from '@/components/ui/button';
import { FUEL_LABELS, TRANSMISSION_LABELS, formatEURRound, formatNumber } from '@/lib/format';

export const metadata: Metadata = { title: 'Comparer des véhicules', robots: { index: false } };

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  const { v } = await searchParams;
  const slugs = (v ?? '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 3);
  const found = slugs.length ? await db.vehicle.findMany({ where: { slug: { in: slugs }, status: 'ACTIVE' }, include: { brand: true, category: true, images: { orderBy: { position: 'asc' }, take: 1 } } }) : [];
  const vehicles = slugs.map((s) => found.find((f) => f.slug === s)).filter((x): x is NonNullable<typeof x> => Boolean(x));
  const rows: [string, (x: (typeof vehicles)[number]) => string][] = [
    ['Prix / jour', (x) => formatEURRound(x.dailyPrice)], ['Catégorie', (x) => x.category.name], ['Année', (x) => String(x.year)],
    ['Énergie', (x) => FUEL_LABELS[x.fuel]], ['Boîte', (x) => TRANSMISSION_LABELS[x.transmission]], ['Puissance', (x) => `${x.powerHp} ch`],
    ['Autonomie électrique', (x) => (x.rangeKm ? `${formatNumber(x.rangeKm)} km` : '—')], ['Consommation', (x) => x.consumption ?? '—'],
    ['Places', (x) => String(x.seats)], ['Portes', (x) => String(x.doors)], ['Valises', (x) => String(x.luggage)],
    ['Âge minimum', (x) => `${x.minAge} ans`], ['Caution', (x) => formatEURRound(x.deposit)],
  ];
  return (
    <>
      <PageHero eyebrow="Comparateur" title={<>Comparez <em className="text-bronze-300">côte à côte</em></>}>Jusqu’à trois véhicules. Ajoutez-les depuis le catalogue avec le bouton « Comparer ».</PageHero>
      <section className="container-x py-16">
        {vehicles.length < 2 ? (
          <EmptyState icon={<GitCompareArrows className="size-6" />} title="Sélectionnez au moins deux véhicules" action={<ButtonLink href="/vehicules">Parcourir le catalogue</ButtonLink>}>Utilisez le bouton « Comparer » sur les fiches du catalogue.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-separate border-spacing-0 text-sm">
              <caption className="sr-only">Comparaison de {vehicles.length} véhicules</caption>
              <thead><tr><th scope="col" className="w-44" /><>{vehicles.map((x) => (
                <th key={x.id} scope="col" className="p-3 text-left align-top font-normal">
                  <VehicleImage src={x.images[0]?.url} alt={x.images[0]?.alt ?? ''} sizes="400px" className="aspect-[16/10] rounded-2xl" />
                  <p className="mt-3 text-xs font-semibold tracking-wide text-ink-500 uppercase">{x.brand.name}</p>
                  <Link href={`/vehicules/${x.slug}`} className="display text-2xl hover:underline">{x.model}</Link>
                </th>
              ))}</></tr></thead>
              <tbody>{rows.map(([label, fn]) => (
                <tr key={label} className="odd:bg-white"><th scope="row" className="p-3 text-left font-semibold text-ink-500">{label}</th>{vehicles.map((x) => <td key={x.id} className="p-3 font-semibold">{fn(x)}</td>)}</tr>
              ))}
                <tr><td /><>{vehicles.map((x) => <td key={x.id} className="p-3"><ButtonLink href={`/reservation?v=${x.slug}`} size="sm">Réserver</ButtonLink></td>)}</></tr>
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

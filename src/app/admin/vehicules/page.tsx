import Link from 'next/link';
import Image from 'next/image';
import { Plus } from 'lucide-react';
import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { FilterBar, PageHeader, Table, filterInput, td } from '@/components/admin/ui';
import { Badge } from '@/components/ui/misc';
import { Button, ButtonLink } from '@/components/ui/button';
import { FUEL_LABELS, formatEURRound, formatNumber } from '@/lib/format';

export const metadata = { title: 'Véhicules' };

export default async function AdminVehicles({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const q = sp.q?.trim();
  const where: Prisma.VehicleWhereInput = {
    ...(sp.categorie ? { categoryId: sp.categorie } : {}),
    ...(sp.statut === 'ACTIVE' || sp.statut === 'INACTIVE' ? { status: sp.statut } : {}),
    ...(q ? { OR: [{ model: { contains: q, mode: 'insensitive' } }, { plate: { contains: q, mode: 'insensitive' } }, { brand: { name: { contains: q, mode: 'insensitive' } } }] } : {}),
  };
  const [vehicles, categories] = await Promise.all([
    db.vehicle.findMany({ where, include: { brand: true, category: true, images: { orderBy: { position: 'asc' }, take: 1 }, _count: { select: { reservations: true } } }, orderBy: [{ category: { position: 'asc' } }, { dailyPrice: 'asc' }] }),
    db.vehicleCategory.findMany({ orderBy: { position: 'asc' } }),
  ]);
  return (
    <>
      <PageHeader title="Véhicules" subtitle={`${vehicles.length} véhicule(s)`} actions={<ButtonLink href="/admin/vehicules/nouveau" size="sm"><Plus className="size-4" />Ajouter un véhicule</ButtonLink>} />
      {sp.supprime && <p role="status" className="mb-4 rounded-xl bg-success-100 px-4 py-3 text-sm font-medium text-success-700">Véhicule supprimé.</p>}
      <FilterBar>
        <label className="text-xs font-semibold text-ink-500">Recherche<input name="q" defaultValue={q} placeholder="Marque, modèle, immatriculation" className={`${filterInput} mt-1 block w-64`} /></label>
        <label className="text-xs font-semibold text-ink-500">Catégorie<select name="categorie" defaultValue={sp.categorie ?? ''} className={`${filterInput} mt-1 block`}><option value="">Toutes</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label className="text-xs font-semibold text-ink-500">Statut<select name="statut" defaultValue={sp.statut ?? ''} className={`${filterInput} mt-1 block`}><option value="">Tous</option><option value="ACTIVE">Actifs</option><option value="INACTIVE">Inactifs</option></select></label>
        <Button type="submit" size="sm">Filtrer</Button>
      </FilterBar>
      <Table head={['', 'Véhicule', 'Catégorie', 'Énergie', 'Immat.', 'Km', 'Prix / jour', 'Réservations', 'Statut']}>
        {vehicles.length === 0 && <tr><td colSpan={9} className="px-4 py-12 text-center text-ink-500">Aucun véhicule.</td></tr>}
        {vehicles.map((v) => (
          <tr key={v.id} className="hover:bg-ivory-50">
            <td className={`${td} w-20`}><div className="relative h-10 w-16 overflow-hidden rounded-lg bg-ivory-200">{v.images[0] && <Image src={v.images[0].url} alt="" fill sizes="64px" className="object-cover" unoptimized={v.images[0].url.endsWith('.svg')} />}</div></td>
            <td className={td}><Link href={`/admin/vehicules/${v.id}`} className="font-semibold hover:underline">{v.brand.name} {v.model}</Link>{v.featured && <Badge tone="bronze" className="ml-2">Vedette</Badge>}<span className="block text-xs text-ink-500">{v.version}</span></td>
            <td className={td}>{v.category.name}</td>
            <td className={td}>{FUEL_LABELS[v.fuel]}</td>
            <td className={`${td} font-mono text-xs`}>{v.plate}</td>
            <td className={td}>{formatNumber(v.mileageKm)}</td>
            <td className={`${td} font-bold`}>{formatEURRound(v.dailyPrice)}</td>
            <td className={td}>{v._count.reservations}</td>
            <td className={td}><Badge tone={v.status === 'ACTIVE' ? 'success' : 'neutral'}>{v.status === 'ACTIVE' ? 'Actif' : 'Inactif'}</Badge></td>
          </tr>
        ))}
      </Table>
    </>
  );
}

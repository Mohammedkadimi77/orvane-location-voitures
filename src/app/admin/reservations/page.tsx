import Link from 'next/link';
import type { Prisma, ReservationStatus } from '@prisma/client';
import { db } from '@/lib/db';
import { ExportLink, FilterBar, PageHeader, Pager, Table, filterInput, td } from '@/components/admin/ui';
import { Badge, statusTone } from '@/components/ui/misc';
import { Button } from '@/components/ui/button';
import { RESERVATION_STATUS_LABELS, formatDateTime, formatEUR } from '@/lib/format';

export const metadata = { title: 'Réservations' };
const SIZE = 20;

export default async function AdminReservations({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const q = sp.q?.trim();
  const where: Prisma.ReservationWhereInput = {
    ...(sp.statut && sp.statut in RESERVATION_STATUS_LABELS ? { status: sp.statut as ReservationStatus } : {}),
    ...(sp.periode === 'a-venir' ? { startAt: { gte: new Date() } } : sp.periode === 'passees' ? { endAt: { lt: new Date() } } : {}),
    ...(q ? { OR: [{ reference: { contains: q, mode: 'insensitive' } }, { driverLastName: { contains: q, mode: 'insensitive' } }, { driverEmail: { contains: q, mode: 'insensitive' } }, { vehicle: { model: { contains: q, mode: 'insensitive' } } }] } : {}),
  };
  const [total, rows] = await Promise.all([
    db.reservation.count({ where }),
    db.reservation.findMany({ where, include: { vehicle: { include: { brand: true } }, pickupLocation: true }, orderBy: { startAt: sp.periode === 'a-venir' ? 'asc' : 'desc' }, skip: (page - 1) * SIZE, take: SIZE }),
  ]);
  const href = (n: number) => `?${new URLSearchParams({ ...Object.fromEntries(Object.entries(sp).filter(([, v]) => v)) as Record<string, string>, page: String(n) })}`;
  return (
    <>
      <PageHeader title="Réservations" subtitle={`${total} réservation(s)`} actions={<ExportLink type="reservations" />} />
      <FilterBar>
        <label className="text-xs font-semibold text-ink-500">Recherche<input name="q" defaultValue={q} placeholder="Réf., nom, e-mail, modèle" className={`${filterInput} mt-1 block w-64`} /></label>
        <label className="text-xs font-semibold text-ink-500">Statut<select name="statut" defaultValue={sp.statut ?? ''} className={`${filterInput} mt-1 block`}><option value="">Tous</option>{Object.entries(RESERVATION_STATUS_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label className="text-xs font-semibold text-ink-500">Période<select name="periode" defaultValue={sp.periode ?? ''} className={`${filterInput} mt-1 block`}><option value="">Toutes</option><option value="a-venir">À venir</option><option value="passees">Passées</option></select></label>
        <Button type="submit" size="sm">Filtrer</Button>
        <Link href="/admin/reservations" className="text-sm font-semibold text-ink-500 underline">Réinitialiser</Link>
      </FilterBar>
      <Table head={['Référence', 'Conducteur', 'Véhicule', 'Retrait', 'Retour', 'Statut', 'Total']}>
        {rows.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-ink-500">Aucune réservation ne correspond à ces critères.</td></tr>}
        {rows.map((r) => (
          <tr key={r.id} className="hover:bg-ivory-50">
            <td className={td}><Link href={`/admin/reservations/${r.reference}`} className="font-mono font-semibold hover:underline">{r.reference}</Link></td>
            <td className={td}>{r.driverFirstName} {r.driverLastName}<span className="block text-xs text-ink-500">{r.driverEmail}</span></td>
            <td className={td}>{r.vehicle.brand.name} {r.vehicle.model}</td>
            <td className={td}>{formatDateTime(r.startAt)}<span className="block text-xs text-ink-500">{r.pickupLocation.city}</span></td>
            <td className={td}>{formatDateTime(r.endAt)}</td>
            <td className={td}><Badge tone={statusTone(r.status)}>{RESERVATION_STATUS_LABELS[r.status]}</Badge></td>
            <td className={`${td} font-bold`}>{formatEUR(r.total)}</td>
          </tr>
        ))}
      </Table>
      <Pager page={page} pages={Math.ceil(total / SIZE)} href={href} />
    </>
  );
}

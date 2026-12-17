import Link from 'next/link';
import type { PaymentStatus, Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { ExportLink, FilterBar, PageHeader, Pager, Stat, Table, filterInput, td } from '@/components/admin/ui';
import { Badge, statusTone } from '@/components/ui/misc';
import { Button } from '@/components/ui/button';
import { PAYMENT_STATUS_LABELS, formatDateTime, formatEUR } from '@/lib/format';

export const metadata = { title: 'Paiements' };
const SIZE = 25;

export default async function AdminPayments({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.PaymentWhereInput = sp.statut && sp.statut in PAYMENT_STATUS_LABELS ? { status: sp.statut as PaymentStatus } : {};
  const [total, rows, sums] = await Promise.all([
    db.payment.count({ where }),
    db.payment.findMany({ where, include: { reservation: { select: { reference: true, driverFirstName: true, driverLastName: true } } }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * SIZE, take: SIZE }),
    db.payment.groupBy({ by: ['status'], _sum: { amount: true }, _count: true }),
  ]);
  const sum = (s: string) => sums.find((x) => x.status === s);
  const collected = sum('SUCCEEDED')?._sum.amount ?? 0, refunded = sum('REFUNDED')?._sum.amount ?? 0;
  return (
    <>
      <PageHeader title="Paiements" subtitle="Transactions de la passerelle de test" actions={<ExportLink type="paiements" />} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Encaissé" value={formatEUR(collected)} sub={`${sum('SUCCEEDED')?._count ?? 0} paiements`} />
        <Stat label="Remboursé" value={formatEUR(refunded)} sub={`${sum('REFUNDED')?._count ?? 0} remboursements`} />
        <Stat label="Net" value={formatEUR(collected - refunded)} />
        <Stat label="Échecs" value={String(sum('FAILED')?._count ?? 0)} sub="Cartes refusées (test)" />
      </div>
      <FilterBar>
        <label className="text-xs font-semibold text-ink-500">Statut<select name="statut" defaultValue={sp.statut ?? ''} className={`${filterInput} mt-1 block`}><option value="">Tous</option>{Object.entries(PAYMENT_STATUS_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <Button type="submit" size="sm">Filtrer</Button>
      </FilterBar>
      <Table head={['Date', 'Réservation', 'Client', 'Moyen', 'Référence', 'Statut', 'Montant']}>
        {rows.map((p) => (
          <tr key={p.id} className="hover:bg-ivory-50">
            <td className={td}>{formatDateTime(p.createdAt)}</td>
            <td className={td}><Link href={`/admin/reservations/${p.reservation.reference}`} className="font-mono font-semibold hover:underline">{p.reservation.reference}</Link></td>
            <td className={td}>{p.reservation.driverFirstName} {p.reservation.driverLastName}</td>
            <td className={td}>{p.cardBrand ?? '—'} {p.last4 ? `••${p.last4}` : ''}</td>
            <td className={`${td} font-mono text-xs text-ink-500`}>{p.providerRef ?? '—'}{p.failureReason && <span className="block font-sans text-danger-700">{p.failureReason}</span>}</td>
            <td className={td}><Badge tone={statusTone(p.status)}>{PAYMENT_STATUS_LABELS[p.status]}</Badge></td>
            <td className={`${td} font-bold`}>{p.status === 'REFUNDED' ? '-' : ''}{formatEUR(p.amount)}</td>
          </tr>
        ))}
      </Table>
      <Pager page={page} pages={Math.ceil(total / SIZE)} href={(n) => `?${new URLSearchParams({ ...(sp.statut ? { statut: sp.statut } : {}), page: String(n) })}`} />
    </>
  );
}

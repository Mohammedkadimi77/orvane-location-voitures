import Link from 'next/link';
import { ArrowDownRight, ArrowUpRight, CalendarCheck, Car, Gauge, Users } from 'lucide-react';
import { dashboardData } from '@/lib/queries/admin';
import { PageHeader, Stat, Table, td } from '@/components/admin/ui';
import { BarList, ColumnChart } from '@/components/admin/charts';
import { Badge, Card, statusTone } from '@/components/ui/misc';
import { RESERVATION_STATUS_LABELS, formatDateTime, formatEUR, formatEURRound } from '@/lib/format';

export const metadata = { title: 'Tableau de bord' };

export default async function AdminDashboard() {
  const d = await dashboardData();
  const delta = d.revenuePrev ? ((d.revenueMonth - d.revenuePrev) / d.revenuePrev) * 100 : 0;
  return (
    <>
      <PageHeader title="Tableau de bord" subtitle="Vue d’ensemble de l’activité ORVANE (données de démonstration)." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Chiffre d’affaires du mois" value={formatEURRound(d.revenueMonth)} icon={delta >= 0 ? <ArrowUpRight className="size-4 text-success-700" /> : <ArrowDownRight className="size-4 text-danger-700" />}
          sub={<>{delta >= 0 ? '+' : ''}{delta.toFixed(0)} % vs mois précédent ({formatEURRound(d.revenuePrev)})</>} />
        <Stat label="Réservations à venir" value={String(d.upcomingCount)} icon={<CalendarCheck className="size-4" />} sub={`${d.activeCount} location(s) en cours · ${d.totalReservations} au total`} />
        <Stat label="Taux d’occupation (30 j)" value={`${d.utilization.toFixed(0)} %`} icon={<Gauge className="size-4" />} sub={`${d.activeVehicles} véhicules actifs`} />
        <Stat label="Clients" value={String(d.customers)} icon={<Users className="size-4" />} sub={`+${d.newCustomers} sur 30 jours`} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card className="p-6"><h2 className="text-sm font-bold">Chiffre d’affaires net mensuel (paiements − remboursements)</h2><p className="mb-4 text-xs text-ink-500">12 derniers mois, en euros TTC</p><ColumnChart data={d.months} money title="Chiffre d’affaires net par mois" /></Card>
        <Card className="p-6"><h2 className="mb-5 text-sm font-bold">Réservations par catégorie</h2><BarList data={d.byCategory} /></Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1fr]">
        <Card className="p-6"><h2 className="mb-5 text-sm font-bold">Véhicules les plus rentables</h2><BarList data={d.topVehicles} money /></Card>
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-bold">Départs des 3 prochains jours</h2><Link href="/admin/reservations?statut=CONFIRMED" className="text-xs font-bold text-bronze-700 underline">Tout voir</Link></div>
          {d.upcoming.length === 0 ? <p className="text-sm text-ink-500">Aucun départ prévu.</p> : (
            <ul className="divide-y divide-ink-900/10 text-sm">{d.upcoming.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2.5"><span><Link href={`/admin/reservations/${r.reference}`} className="font-semibold hover:underline">{r.vehicle.brand.name} {r.vehicle.model}</Link><span className="block text-xs text-ink-500">{r.driverFirstName} {r.driverLastName} · {r.pickupLocation.name}</span></span><span className="text-right text-xs font-semibold">{formatDateTime(r.startAt)}</span></li>
            ))}</ul>
          )}
        </Card>
      </div>

      <h2 className="mt-10 mb-4 text-sm font-bold">Dernières réservations</h2>
      <Table head={['Référence', 'Client', 'Véhicule', 'Créée le', 'Statut', 'Montant']}>
        {d.recent.map((r) => (
          <tr key={r.id} className="hover:bg-ivory-50">
            <td className={td}><Link href={`/admin/reservations/${r.reference}`} className="font-mono font-semibold hover:underline">{r.reference}</Link></td>
            <td className={td}>{r.user.firstName} {r.user.lastName}</td>
            <td className={td}><span className="inline-flex items-center gap-2"><Car className="size-4 text-ink-400" />{r.vehicle.brand.name} {r.vehicle.model}</span></td>
            <td className={td}>{formatDateTime(r.createdAt)}</td>
            <td className={td}><Badge tone={statusTone(r.status)}>{RESERVATION_STATUS_LABELS[r.status]}</Badge></td>
            <td className={`${td} font-bold`}>{formatEUR(r.total)}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}

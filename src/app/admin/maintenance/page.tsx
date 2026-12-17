import { db } from '@/lib/db';
import { deleteMaintenanceAction } from '@/app/actions/admin';
import { ActionButton } from '@/components/admin/action-button';
import { MaintenanceDialog } from '@/components/admin/forms';
import { PageHeader, Stat, Table, td } from '@/components/admin/ui';
import { Badge, statusTone } from '@/components/ui/misc';
import { MAINTENANCE_STATUS_LABELS, formatDate, formatEUR } from '@/lib/format';
import { utcToZoned } from '@/lib/dates';

export const metadata = { title: 'Maintenance' };

export default async function AdminMaintenance() {
  const [records, vehicles] = await Promise.all([
    db.maintenanceRecord.findMany({ include: { vehicle: { include: { brand: true } } }, orderBy: [{ status: 'asc' }, { startsAt: 'asc' }] }),
    db.vehicle.findMany({ include: { brand: true }, orderBy: [{ brand: { name: 'asc' } }, { model: 'asc' }] }),
  ]);
  const vlist = vehicles.map((v) => ({ id: v.id, name: `${v.brand.name} ${v.model} — ${v.plate}` }));
  const open = records.filter((r) => r.status !== 'DONE');
  const yearCost = records.filter((r) => r.startsAt.getFullYear() === new Date().getFullYear()).reduce((s, r) => s + r.cost, 0);
  return (
    <>
      <PageHeader title="Maintenance de la flotte" subtitle="Les interventions non terminées bloquent la réservation du véhicule." actions={<MaintenanceDialog vehicles={vlist} />} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Interventions ouvertes" value={String(open.length)} />
        <Stat label="En cours" value={String(records.filter((r) => r.status === 'IN_PROGRESS').length)} />
        <Stat label="Coût de l’année" value={formatEUR(yearCost)} />
      </div>
      <Table head={['Véhicule', 'Intervention', 'Période', 'Coût', 'Statut', '']}>
        {records.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-ink-500">Aucune intervention enregistrée.</td></tr>}
        {records.map((r) => (
          <tr key={r.id} className="hover:bg-ivory-50">
            <td className={td}>{r.vehicle.brand.name} {r.vehicle.model}<span className="block font-mono text-xs text-ink-500">{r.vehicle.plate}</span></td>
            <td className={td}>{r.type}{r.notes && <span className="block text-xs text-ink-500">{r.notes}</span>}</td>
            <td className={td}>{formatDate(r.startsAt)} → {formatDate(r.endsAt)}</td>
            <td className={`${td} font-bold`}>{formatEUR(r.cost)}</td>
            <td className={td}><Badge tone={statusTone(r.status)}>{MAINTENANCE_STATUS_LABELS[r.status]}</Badge></td>
            <td className={`${td} text-right whitespace-nowrap`}>
              <MaintenanceDialog vehicles={vlist} record={{ id: r.id, vehicleId: r.vehicleId, type: r.type, startsAt: utcToZoned(r.startsAt).date, endsAt: utcToZoned(r.endsAt).date, cost: r.cost, notes: r.notes, status: r.status }} />
              <ActionButton variant="ghost" confirm="Supprimer cette intervention ?" action={deleteMaintenanceAction.bind(null, r.id)}>Supprimer</ActionButton>
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}

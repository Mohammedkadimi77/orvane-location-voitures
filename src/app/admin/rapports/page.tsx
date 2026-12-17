import { Download, FileSpreadsheet } from 'lucide-react';
import { db } from '@/lib/db';
import { PageHeader, Table, td } from '@/components/admin/ui';
import { Card } from '@/components/ui/misc';
import { formatEUR } from '@/lib/format';

export const metadata = { title: 'Rapports & exports' };

const EXPORTS = [
  ['reservations', 'Réservations', 'Toutes les réservations avec montants, TVA et codes promo.'],
  ['paiements', 'Paiements', 'Encaissements, remboursements et échecs.'],
  ['clients', 'Clients', 'Comptes, rôles et consentements newsletter.'],
  ['vehicules', 'Flotte', 'Inventaire, tarifs et nombre de réservations.'],
];

export default async function AdminReports() {
  const byLocation = await db.$queryRaw<{ name: string; n: bigint; revenue: bigint }[]>`
    SELECT l.name, COUNT(r.id)::bigint AS n, COALESCE(SUM(r.total), 0)::bigint AS revenue
    FROM "Location" l LEFT JOIN "Reservation" r ON r."pickupLocationId" = l.id AND r.status <> 'CANCELLED'
    GROUP BY l.name ORDER BY revenue DESC`;
  const byFuel = await db.$queryRaw<{ fuel: string; n: bigint }[]>`
    SELECT v.fuel::text AS fuel, COUNT(r.id)::bigint AS n FROM "Reservation" r JOIN "Vehicle" v ON v.id = r."vehicleId" WHERE r.status <> 'CANCELLED' GROUP BY 1 ORDER BY 2 DESC`;
  return (
    <>
      <PageHeader title="Rapports & exports" subtitle="Exports CSV compatibles Excel (séparateur point-virgule)." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {EXPORTS.map(([k, t, d]) => (
          <Card key={k} className="flex flex-col p-6"><FileSpreadsheet className="size-6 text-bronze-600" /><h2 className="mt-4 font-bold">{t}</h2><p className="mt-1 flex-1 text-sm text-ink-500">{d}</p>
            <a href={`/api/admin/export/${k}`} className="mt-5 inline-flex h-9 items-center justify-center gap-2 rounded-full bg-ink-900 px-4 text-[13px] font-semibold text-ivory-50"><Download className="size-4" />Télécharger</a></Card>
        ))}
      </div>
      <div className="mt-8 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <div><h2 className="mb-3 text-sm font-bold">Performance par agence de retrait</h2>
          <Table head={['Agence', 'Réservations', 'Chiffre d’affaires']}>{byLocation.map((l) => <tr key={l.name}><td className={td}>{l.name}</td><td className={td}>{Number(l.n)}</td><td className={`${td} font-bold`}>{formatEUR(Number(l.revenue))}</td></tr>)}</Table></div>
        <div><h2 className="mb-3 text-sm font-bold">Réservations par énergie</h2>
          <Table head={['Énergie', 'Réservations']} className="[&_table]:min-w-0">{byFuel.map((f) => <tr key={f.fuel}><td className={td}>{({ PETROL: 'Essence', DIESEL: 'Diesel', HYBRID: 'Hybride', PLUGIN_HYBRID: 'Hybride rechargeable', ELECTRIC: 'Électrique' } as Record<string, string>)[f.fuel]}</td><td className={td}>{Number(f.n)}</td></tr>)}</Table></div>
      </div>
    </>
  );
}

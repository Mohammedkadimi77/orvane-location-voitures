import Link from 'next/link';
import { db } from '@/lib/db';
import { PageHeader } from '@/components/admin/ui';
import { addDaysISO, todayISO, utcToZoned, zonedToUtc } from '@/lib/dates';
import { cn } from '@/lib/utils';

export const metadata = { title: 'Disponibilités' };
const DAYS = 28;
const dayFmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'narrow', day: 'numeric', timeZone: 'UTC' });

/** Planning de la flotte sur 4 semaines : réservations (bronze) et maintenance (hachuré). */
export default async function AdminAvailability({ searchParams }: { searchParams: Promise<{ debut?: string }> }) {
  const { debut } = await searchParams;
  const start = debut && /^\d{4}-\d{2}-\d{2}$/.test(debut) ? debut : todayISO();
  const days = Array.from({ length: DAYS }, (_, i) => addDaysISO(start, i));
  const from = zonedToUtc(start, '00:00'), to = zonedToUtc(addDaysISO(start, DAYS), '00:00');
  const vehicles = await db.vehicle.findMany({
    where: { status: 'ACTIVE' }, orderBy: [{ category: { position: 'asc' } }, { dailyPrice: 'asc' }],
    include: {
      brand: true,
      reservations: { where: { status: { in: ['PENDING', 'CONFIRMED', 'ACTIVE'] }, startAt: { lt: to }, endAt: { gt: from } }, select: { reference: true, startAt: true, endAt: true, driverLastName: true } },
      maintenance: { where: { status: { not: 'DONE' }, startsAt: { lt: to }, endsAt: { gt: from } }, select: { type: true, startsAt: true, endsAt: true } },
    },
  });
  const cellOf = (d: Date | string, endExclusive = false) => {
    const z = utcToZoned(endExclusive ? new Date(new Date(d).getTime() - 1) : d).date;
    return days.indexOf(z) === -1 ? (z < start ? 0 : DAYS - 1) : days.indexOf(z);
  };
  const busyCount = vehicles.filter((v) => v.reservations.some((r) => r.startAt <= new Date() && r.endAt > new Date())).length;

  return (
    <>
      <PageHeader title="Disponibilités" subtitle={`${vehicles.length} véhicules actifs · ${busyCount} en location aujourd’hui`} actions={
        <div className="flex gap-2 text-sm font-semibold">
          <Link className="rounded-full bg-white px-4 py-2 shadow-soft" href={`?debut=${addDaysISO(start, -14)}`}>← 2 semaines</Link>
          <Link className="rounded-full bg-white px-4 py-2 shadow-soft" href="?">Aujourd’hui</Link>
          <Link className="rounded-full bg-white px-4 py-2 shadow-soft" href={`?debut=${addDaysISO(start, 14)}`}>2 semaines →</Link>
        </div>
      } />
      <div className="mb-4 flex gap-5 text-xs text-ink-600"><span className="flex items-center gap-2"><span className="h-3 w-6 rounded bg-bronze-500" />Réservé</span><span className="flex items-center gap-2"><span className="h-3 w-6 rounded bg-[repeating-linear-gradient(45deg,#343B47_0_3px,#9AA1AD_3px_6px)]" />Maintenance</span></div>
      <div className="overflow-x-auto rounded-[var(--radius-card)] border border-ink-900/10 bg-white shadow-soft">
        <div className="min-w-[1100px]">
          <div className="grid border-b border-ink-900/10 bg-ivory-50 text-[10px] font-bold text-ink-500" style={{ gridTemplateColumns: `200px repeat(${DAYS}, 1fr)` }}>
            <div className="px-3 py-2">Véhicule</div>
            {days.map((d) => <div key={d} className={cn('py-2 text-center capitalize', d === todayISO() && 'bg-bronze-300/30 text-ink-900')}>{dayFmt.format(new Date(d))}</div>)}
          </div>
          {vehicles.map((v) => (
            <div key={v.id} className="relative grid h-10 border-b border-ink-900/5 text-sm" style={{ gridTemplateColumns: `200px repeat(${DAYS}, 1fr)` }}>
              <Link href={`/admin/vehicules/${v.id}`} className="truncate px-3 py-2.5 font-medium hover:underline">{v.brand.name} {v.model}</Link>
              {days.map((d) => <div key={d} className={cn('border-l border-ink-900/5', d === todayISO() && 'bg-bronze-300/10')} />)}
              {v.reservations.map((r) => {
                const a = cellOf(r.startAt), b = cellOf(r.endAt, true);
                return <Link key={r.reference} href={`/admin/reservations/${r.reference}`} title={`${r.reference} · ${r.driverLastName}`} className="absolute top-1.5 bottom-1.5 truncate rounded-md bg-bronze-500 px-1.5 text-[10px] leading-7 font-bold text-ink-950 hover:bg-bronze-400" style={{ left: `calc(200px + (100% - 200px) * ${a / DAYS} + 2px)`, width: `calc((100% - 200px) * ${(b - a + 1) / DAYS} - 4px)` }}>{r.driverLastName}</Link>;
              })}
              {v.maintenance.map((m, i) => {
                const a = cellOf(m.startsAt), b = cellOf(m.endsAt, true);
                return <span key={i} title={m.type} className="absolute top-1.5 bottom-1.5 rounded-md bg-[repeating-linear-gradient(45deg,#343B47_0_3px,#9AA1AD_3px_6px)]" style={{ left: `calc(200px + (100% - 200px) * ${a / DAYS} + 2px)`, width: `calc((100% - 200px) * ${(b - a + 1) / DAYS} - 4px)` }}><span className="sr-only">Maintenance : {m.type}</span></span>;
              })}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

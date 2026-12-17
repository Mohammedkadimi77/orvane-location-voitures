import 'server-only';
import { db } from '../db';

const monthFmt = new Intl.DateTimeFormat('fr-FR', { month: 'short', year: '2-digit', timeZone: 'Europe/Paris' });

export async function dashboardData() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const yearAgo = new Date(now.getFullYear(), now.getMonth() - 11, 1);
  const d30 = new Date(now.getTime() - 30 * 86_400_000);

  const [revenueRows, thisMonth, prevMonth, resCount, activeVehicles, customers, newCustomers, byCategory, topVehicles, busy, upcoming, recent] = await Promise.all([
    db.$queryRaw<{ m: Date; net: bigint }[]>`
      SELECT date_trunc('month', "createdAt") AS m,
             SUM(CASE WHEN status = 'SUCCEEDED' THEN amount WHEN status = 'REFUNDED' THEN -amount ELSE 0 END)::bigint AS net
      FROM "Payment" WHERE "createdAt" >= ${yearAgo} GROUP BY 1 ORDER BY 1`,
    db.$queryRaw<{ net: bigint | null }[]>`SELECT SUM(CASE WHEN status='SUCCEEDED' THEN amount WHEN status='REFUNDED' THEN -amount ELSE 0 END)::bigint AS net FROM "Payment" WHERE "createdAt" >= ${monthStart}`,
    db.$queryRaw<{ net: bigint | null }[]>`SELECT SUM(CASE WHEN status='SUCCEEDED' THEN amount WHEN status='REFUNDED' THEN -amount ELSE 0 END)::bigint AS net FROM "Payment" WHERE "createdAt" >= ${prevMonthStart} AND "createdAt" < ${monthStart}`,
    db.reservation.groupBy({ by: ['status'], _count: true }),
    db.vehicle.count({ where: { status: 'ACTIVE' } }),
    db.user.count({ where: { role: 'CUSTOMER', isActive: true } }),
    db.user.count({ where: { role: 'CUSTOMER', createdAt: { gte: d30 } } }),
    db.$queryRaw<{ name: string; n: bigint }[]>`
      SELECT c.name, COUNT(r.id)::bigint AS n FROM "VehicleCategory" c
      LEFT JOIN "Vehicle" v ON v."categoryId" = c.id LEFT JOIN "Reservation" r ON r."vehicleId" = v.id AND r.status <> 'CANCELLED'
      GROUP BY c.name, c.position ORDER BY n DESC`,
    db.$queryRaw<{ name: string; revenue: bigint }[]>`
      SELECT b.name || ' ' || v.model AS name, SUM(r.total)::bigint AS revenue FROM "Reservation" r
      JOIN "Vehicle" v ON v.id = r."vehicleId" JOIN "VehicleBrand" b ON b.id = v."brandId"
      WHERE r.status <> 'CANCELLED' GROUP BY 1 ORDER BY 2 DESC LIMIT 6`,
    db.$queryRaw<{ hours: number | null }[]>`
      SELECT SUM(EXTRACT(EPOCH FROM (LEAST("endAt", ${now}) - GREATEST("startAt", ${d30}))) / 3600)::float AS hours
      FROM "Reservation" WHERE status IN ('CONFIRMED','ACTIVE','COMPLETED') AND "startAt" < ${now} AND "endAt" > ${d30}`,
    db.reservation.findMany({
      where: { status: { in: ['CONFIRMED', 'ACTIVE'] }, startAt: { gte: now, lte: new Date(now.getTime() + 3 * 86_400_000) } },
      include: { vehicle: { include: { brand: true } }, pickupLocation: true }, orderBy: { startAt: 'asc' }, take: 6,
    }),
    db.reservation.findMany({ include: { vehicle: { include: { brand: true } }, user: true }, orderBy: { createdAt: 'desc' }, take: 6 }),
  ]);

  const months: { label: string; value: number }[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const row = revenueRows.find((r) => new Date(r.m).getFullYear() === d.getFullYear() && new Date(r.m).getMonth() === d.getMonth());
    months.push({ label: monthFmt.format(d), value: Math.round(Number(row?.net ?? 0) / 100) });
  }
  const count = (s: string) => resCount.find((r) => r.status === s)?._count ?? 0;
  const utilization = activeVehicles ? Math.min(100, ((busy[0]?.hours ?? 0) / (activeVehicles * 30 * 24)) * 100) : 0;

  return {
    revenueMonth: Number(thisMonth[0]?.net ?? 0), revenuePrev: Number(prevMonth[0]?.net ?? 0), months,
    upcomingCount: count('CONFIRMED'), activeCount: count('ACTIVE'), totalReservations: resCount.reduce((s, r) => s + r._count, 0),
    cancelled: count('CANCELLED'), activeVehicles, customers, newCustomers, utilization,
    byCategory: byCategory.map((c) => ({ label: c.name, value: Number(c.n) })),
    topVehicles: topVehicles.map((t) => ({ label: t.name, value: Math.round(Number(t.revenue) / 100) })),
    upcoming, recent,
  };
}

export function csvEscape(v: unknown) {
  const s = v === null || v === undefined ? '' : String(v);
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s; // anti-injection de formules
  return /[";\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}
export const toCsv = (rows: unknown[][]) => '\uFEFF' + rows.map((r) => r.map(csvEscape).join(';')).join('\r\n');

import { afterAll, describe, expect, it } from 'vitest';
import { PrismaClient } from '@prisma/client';

/** Test d'intégration : nécessite la base locale (npm run db:start) et le seed. */
const db = new PrismaClient();
const created: string[] = [];

afterAll(async () => {
  await db.reservation.deleteMany({ where: { id: { in: created } } });
  await db.$disconnect();
});

describe('contrainte d’exclusion PostgreSQL (anti double-réservation)', () => {
  it('refuse deux réservations actives qui se chevauchent, même en parallèle', async () => {
    const [user, vehicle, loc, ins] = await Promise.all([db.user.findFirstOrThrow(), db.vehicle.findFirstOrThrow({ where: { slug: 'audi-r8' } }), db.location.findFirstOrThrow(), db.insurance.findFirstOrThrow()]);
    const start = new Date('2030-03-01T09:00:00Z');
    const mk = (offsetH: number, ref: string) => db.reservation.create({
      data: {
        reference: ref, userId: user.id, vehicleId: vehicle.id, pickupLocationId: loc.id, returnLocationId: loc.id, insuranceId: ins.id,
        startAt: new Date(start.getTime() + offsetH * 3_600_000), endAt: new Date(start.getTime() + (offsetH + 48) * 3_600_000),
        status: 'CONFIRMED', days: 2, baseTotal: 1, insuranceTotal: 0, extrasTotal: 0, feesTotal: 0, discountTotal: 0, total: 1, taxIncluded: 0, depositAmount: 0,
        driverFirstName: 'T', driverLastName: 'T', driverEmail: 't@example.com', driverPhone: '0600000000', driverBirthDate: new Date('1990-01-01'), driverLicense: 'X',
      },
    });
    const results = await Promise.allSettled([mk(0, `TST-${Date.now()}A`), mk(12, `TST-${Date.now()}B`)]);
    results.forEach((r) => r.status === 'fulfilled' && created.push(r.value.id));
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    // une réservation contiguë (commence à la fin de la précédente) est autorisée : intervalle [début, fin)
    const ok = await mk(48 + (results[0].status === 'fulfilled' ? 0 : 12), `TST-${Date.now()}C`);
    created.push(ok.id);
    expect(ok.id).toBeTruthy();
  });
});

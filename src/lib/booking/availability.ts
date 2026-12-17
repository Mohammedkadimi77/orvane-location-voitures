import 'server-only';
import type { Prisma, PrismaClient } from '@prisma/client';
import { db } from '../db';

export const ACTIVE_STATUSES = ['PENDING', 'CONFIRMED', 'ACTIVE'] as const;
type Client = PrismaClient | Prisma.TransactionClient;

/** Un créneau [start, end[ chevauche [a, b[ si start < b && end > a. */
export async function hasConflict(client: Client, vehicleId: string, start: Date, end: Date, excludeReservationId?: string) {
  const [reservation, maintenance] = await Promise.all([
    client.reservation.findFirst({
      where: {
        vehicleId,
        status: { in: [...ACTIVE_STATUSES] },
        startAt: { lt: end },
        endAt: { gt: start },
        ...(excludeReservationId ? { id: { not: excludeReservationId } } : {}),
      },
      select: { id: true },
    }),
    client.maintenanceRecord.findFirst({
      where: { vehicleId, status: { not: 'DONE' }, startsAt: { lt: end }, endsAt: { gt: start } },
      select: { id: true },
    }),
  ]);
  return Boolean(reservation || maintenance);
}

/** Identifiants des véhicules occupés (réservation ou maintenance) sur la période. */
export async function busyVehicleIds(start: Date, end: Date): Promise<Set<string>> {
  const [res, mnt] = await Promise.all([
    db.reservation.findMany({
      where: { status: { in: [...ACTIVE_STATUSES] }, startAt: { lt: end }, endAt: { gt: start } },
      select: { vehicleId: true },
    }),
    db.maintenanceRecord.findMany({
      where: { status: { not: 'DONE' }, startsAt: { lt: end }, endsAt: { gt: start } },
      select: { vehicleId: true },
    }),
  ]);
  return new Set([...res, ...mnt].map((r) => r.vehicleId));
}

/** Plages occupées d'un véhicule (pour le calendrier de disponibilité). */
export async function busyRanges(vehicleId: string, from: Date, to: Date) {
  const [res, mnt] = await Promise.all([
    db.reservation.findMany({
      where: { vehicleId, status: { in: [...ACTIVE_STATUSES] }, startAt: { lt: to }, endAt: { gt: from } },
      select: { startAt: true, endAt: true },
    }),
    db.maintenanceRecord.findMany({
      where: { vehicleId, status: { not: 'DONE' }, startsAt: { lt: to }, endsAt: { gt: from } },
      select: { startsAt: true, endsAt: true },
    }),
  ]);
  return [
    ...res.map((r) => ({ start: r.startAt.toISOString(), end: r.endAt.toISOString(), kind: 'reservation' as const })),
    ...mnt.map((m) => ({ start: m.startsAt.toISOString(), end: m.endsAt.toISOString(), kind: 'maintenance' as const })),
  ];
}

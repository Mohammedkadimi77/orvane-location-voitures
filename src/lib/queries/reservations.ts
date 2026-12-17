import 'server-only';
import { db } from '../db';
import type { ReservationRow } from '@/components/account/reservation-card';

export const reservationInclude = {
  vehicle: { include: { brand: true, images: { orderBy: { position: 'asc' as const }, take: 1 } } },
  pickupLocation: true, returnLocation: true, invoice: true, insurance: true, promotion: true,
  extras: { include: { extra: true } }, payments: { orderBy: { createdAt: 'asc' as const } },
};

export async function userReservations(userId: string) {
  return db.reservation.findMany({ where: { userId }, include: reservationInclude, orderBy: { startAt: 'desc' } });
}

type Full = Awaited<ReturnType<typeof userReservations>>[number];
export const toRow = (r: Full): ReservationRow => ({
  reference: r.reference, status: r.status, startAt: r.startAt, endAt: r.endAt, total: r.total, hasInvoice: Boolean(r.invoice),
  vehicle: { name: `${r.vehicle.brand.name} ${r.vehicle.model}`, image: r.vehicle.images[0]?.url ?? null }, pickup: r.pickupLocation.name,
});

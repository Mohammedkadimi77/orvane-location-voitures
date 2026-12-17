'use server';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { AppError, fail, ok, toActionError, type ActionState } from '@/lib/actions';
import { getCurrentUser } from '@/lib/auth/session';
import { limitOrMessage } from '@/lib/rate-limit';
import { bookingSchema, cardSchema } from '@/lib/validation';
import { cancelReservation, createBooking, modifyReservation, prepareBooking } from '@/lib/booking/service';
import { hasConflict } from '@/lib/booking/availability';
import { zonedToUtc } from '@/lib/dates';

/** Vérifie la disponibilité d'un véhicule sur une période (étape « dates » du tunnel). */
export async function checkAvailabilityAction(vehicleId: string, startDate: string, startTime: string, endDate: string, endTime: string): Promise<ActionState<{ available: boolean }>> {
  try {
    const start = zonedToUtc(startDate, startTime);
    const end = zonedToUtc(endDate, endTime);
    if (!(end > start)) return fail('La date de retour doit suivre la date de retrait.');
    const available = !(await hasConflict(db, vehicleId, start, end));
    return ok(undefined, { available });
  } catch (e) {
    return toActionError(e);
  }
}

/** Vérifie l'ensemble de la demande sans rien créer (étape « récapitulatif »). */
export async function validateBookingAction(input: unknown): Promise<ActionState> {
  try {
    const data = bookingSchema.parse(input);
    const prep = await prepareBooking(data);
    if (await hasConflict(db, prep.vehicle.id, prep.start, prep.end)) throw new AppError('Ce véhicule n’est plus disponible sur ces dates.');
    return ok();
  } catch (e) {
    return toActionError(e);
  }
}

export async function submitBookingAction(input: unknown, card: unknown): Promise<ActionState<{ reference: string }>> {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('Votre session a expiré. Reconnectez-vous pour finaliser la réservation.');
    const limited = await limitOrMessage('pay', 10, 10 * 60_000, user.id);
    if (limited) return fail(limited);
    const data = bookingSchema.parse(input);
    const cardData = cardSchema.parse(card);
    const r = await createBooking(user.id, data, cardData);
    revalidatePath('/compte', 'layout');
    return ok('Réservation confirmée', { reference: r.reference });
  } catch (e) {
    return toActionError(e);
  }
}

export async function modifyReservationAction(reference: string, input: { startDate: string; startTime: string; endDate: string; endTime: string; returnLocationId: string }): Promise<ActionState<{ delta: number }>> {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('Session expirée.');
    const res = await modifyReservation(user.id, reference, input, false);
    revalidatePath('/compte', 'layout');
    return ok('Votre réservation a été modifiée.', { delta: res.delta });
  } catch (e) {
    return toActionError(e);
  }
}

export async function cancelReservationAction(reference: string): Promise<ActionState<{ refund: number }>> {
  try {
    const user = await getCurrentUser();
    if (!user) return fail('Session expirée.');
    const res = await cancelReservation(user.id, reference);
    revalidatePath('/compte', 'layout');
    return ok('Votre réservation a été annulée.', { refund: res.refund });
  } catch (e) {
    return toActionError(e);
  }
}

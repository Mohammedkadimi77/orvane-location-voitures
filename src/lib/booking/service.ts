import 'server-only';
import { randomInt } from 'node:crypto';
import { Prisma, type PrismaClient } from '@prisma/client';
import { db } from '../db';
import { AppError } from '../actions';
import { ageAt, zonedToUtc, utcToZoned } from '../dates';
import { computeQuote, checkPromo, refundFor, MAX_RENTAL_DAYS, MIN_RENTAL_MS, rentalDays, type Quote } from '../pricing';
import { hasConflict } from './availability';
import { charge } from '../payments/test-gateway';
import { sendConfirmationMail, sendCancellationMail } from './emails';
import type { BookingInput, CardInput } from '../validation';

type Tx = Prisma.TransactionClient | PrismaClient;

const REF_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newReference = () => 'ORV-' + Array.from({ length: 6 }, () => REF_ALPHABET[randomInt(REF_ALPHABET.length)]).join('');

const FRIENDLY_CONFLICT = 'Ce véhicule n’est plus disponible sur ces dates. Modifiez vos dates ou choisissez un autre véhicule.';

/** Valide la demande et calcule le devis à partir des données serveur (jamais celles du client). */
export async function prepareBooking(input: BookingInput, client: Tx = db) {
  const start = zonedToUtc(input.startDate, input.startTime);
  const end = zonedToUtc(input.endDate, input.endTime);
  const now = new Date();

  if (start.getTime() < now.getTime() + 30 * 60_000) throw new AppError('Le retrait doit être programmé au moins 30 minutes à l’avance.');
  if (end.getTime() - start.getTime() < MIN_RENTAL_MS) throw new AppError('La durée minimale de location est d’une heure.');
  if (rentalDays(start, end) > MAX_RENTAL_DAYS) throw new AppError(`La durée maximale de location est de ${MAX_RENTAL_DAYS} jours.`);

  const [vehicle, pickup, ret, insurance, extras] = await Promise.all([
    client.vehicle.findUnique({ where: { id: input.vehicleId }, include: { brand: true } }),
    client.location.findFirst({ where: { id: input.pickupLocationId, active: true } }),
    client.location.findFirst({ where: { id: input.returnLocationId, active: true } }),
    client.insurance.findFirst({ where: { id: input.insuranceId, active: true } }),
    client.extra.findMany({ where: { id: { in: input.extras.map((e) => e.id) }, active: true } }),
  ]);
  if (!vehicle || vehicle.status !== 'ACTIVE') throw new AppError('Ce véhicule n’est pas disponible à la location.');
  if (!pickup || !ret) throw new AppError('Agence de retrait ou de retour invalide.');
  if (!insurance) throw new AppError('Formule d’assurance invalide.');

  const age = ageAt(input.driver.birthDate);
  if (age < vehicle.minAge) throw new AppError(`Ce véhicule est réservé aux conducteurs de ${vehicle.minAge} ans et plus.`);
  if (age > 100 || age < 18) throw new AppError('Date de naissance invalide.');

  const chosenExtras = input.extras.map((sel) => {
    const extra = extras.find((e) => e.id === sel.id);
    if (!extra) throw new AppError('Option invalide.');
    if (sel.quantity > extra.maxQuantity) throw new AppError(`Quantité maximale pour « ${extra.name} » : ${extra.maxQuantity}.`);
    return { extra, quantity: sel.quantity };
  });

  const days = rentalDays(start, end);
  let promo = null;
  if (input.promoCode) {
    promo = await client.promotion.findUnique({ where: { code: input.promoCode.toUpperCase() } });
    if (!promo) throw new AppError('Code promotionnel inconnu.');
    const check = checkPromo(promo, days);
    if (!check.ok) throw new AppError(check.reason);
  }

  const quote = computeQuote({
    dailyPrice: vehicle.dailyPrice, deposit: vehicle.deposit, start, end,
    insuranceDailyPrice: insurance.dailyPrice,
    extras: chosenExtras.map((c) => ({ price: c.extra.price, pricingType: c.extra.pricingType, quantity: c.quantity })),
    oneWay: pickup.id !== ret.id, driverAge: age, promo,
  });
  return { start, end, vehicle, pickup, ret, insurance, chosenExtras, promo, quote };
}

const isOverlapError = (e: unknown) =>
  (e instanceof Prisma.PrismaClientKnownRequestError && (e.code === 'P2010' || e.code === 'P2004')) ||
  String((e as Error)?.message ?? '').includes('Reservation_no_overlap');

/**
 * Parcours complet : réservation PENDING (créneau verrouillé), paiement test,
 * puis confirmation + facture — ou annulation automatique si le paiement échoue.
 */
export async function createBooking(userId: string, input: BookingInput, card: CardInput) {
  const prep = await prepareBooking(input);

  // 1) Verrouille le véhicule, vérifie les conflits, crée la réservation en attente.
  let reservation;
  try {
    reservation = await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Vehicle" WHERE id = ${prep.vehicle.id} FOR UPDATE`;
      // Libère les créneaux restés « en attente » après une interruption (paiement jamais finalisé).
      await tx.reservation.updateMany({
        where: { vehicleId: prep.vehicle.id, status: 'PENDING', createdAt: { lt: new Date(Date.now() - PENDING_TTL_MS) } },
        data: { status: 'CANCELLED', cancelledAt: new Date() },
      });
      if (await hasConflict(tx, prep.vehicle.id, prep.start, prep.end)) throw new AppError(FRIENDLY_CONFLICT, 'CONFLICT');
      if (prep.promo) {
        const used = await tx.promotion.updateMany({
          where: { id: prep.promo.id, ...(prep.promo.maxUses !== null ? { usedCount: { lt: prep.promo.maxUses } } : {}) },
          data: { usedCount: { increment: 1 } },
        });
        if (used.count === 0) throw new AppError('Ce code a atteint sa limite d’utilisation.');
      }
      const q = prep.quote;
      return tx.reservation.create({
        data: {
          reference: newReference(), userId, vehicleId: prep.vehicle.id,
          pickupLocationId: prep.pickup.id, returnLocationId: prep.ret.id,
          startAt: prep.start, endAt: prep.end, status: 'PENDING', insuranceId: prep.insurance.id, promotionId: prep.promo?.id,
          days: q.days, baseTotal: q.baseTotal, insuranceTotal: q.insuranceTotal, extrasTotal: q.extrasTotal,
          feesTotal: q.feesTotal, discountTotal: q.discountTotal, total: q.total, taxIncluded: q.taxIncluded, depositAmount: q.deposit,
          driverFirstName: input.driver.firstName, driverLastName: input.driver.lastName, driverEmail: input.driver.email,
          driverPhone: input.driver.phone, driverBirthDate: new Date(input.driver.birthDate), driverLicense: input.driver.license,
          notes: input.notes || null,
          extras: { create: prep.chosenExtras.map((c) => ({
            extraId: c.extra.id, quantity: c.quantity, unitPrice: c.extra.price,
            total: c.extra.price * c.quantity * (c.extra.pricingType === 'PER_DAY' ? q.days : 1),
          })) },
        },
      });
    });
  } catch (e) {
    if (isOverlapError(e)) throw new AppError(FRIENDLY_CONFLICT, 'CONFLICT');
    throw e;
  }

  // 2) Paiement (passerelle de test).
  const result = await charge(card, prep.quote.total);

  if (!result.ok) {
    await db.$transaction([
      db.payment.create({
        data: { reservationId: reservation.id, amount: prep.quote.total, status: 'FAILED', cardBrand: result.brand, last4: result.last4, failureReason: result.reason },
      }),
      db.reservation.update({ where: { id: reservation.id }, data: { status: 'CANCELLED', cancelledAt: new Date() } }),
      ...(prep.promo ? [db.promotion.update({ where: { id: prep.promo.id }, data: { usedCount: { decrement: 1 } } })] : []),
    ]);
    throw new AppError(result.reason, 'PAYMENT_FAILED');
  }

  // 3) Confirmation + facture. En cas d'échec technique après encaissement, on rembourse et on libère le créneau.
  let confirmed;
  try {
    confirmed = await confirmBooking(reservation.id, prep.quote.total, result);
  } catch (e) {
    console.error('confirmation', e);
    await db.$transaction([
      db.payment.create({ data: { reservationId: reservation.id, amount: prep.quote.total, status: 'REFUNDED', cardBrand: result.brand, last4: result.last4, providerRef: result.ref, failureReason: 'Erreur technique : paiement remboursé automatiquement.' } }),
      db.reservation.update({ where: { id: reservation.id }, data: { status: 'CANCELLED', cancelledAt: new Date() } }),
      ...(prep.promo ? [db.promotion.update({ where: { id: prep.promo.id }, data: { usedCount: { decrement: 1 } } })] : []),
    ]);
    throw new AppError('La réservation n’a pas pu être finalisée ; votre paiement a été remboursé. Veuillez réessayer.');
  }

  sendConfirmationMail(confirmed.id).catch((e) => console.error('mail', e));
  return confirmed;
}

const PENDING_TTL_MS = 15 * 60_000;

async function confirmBooking(reservationId: string, total: number, result: { ref: string; brand: string; last4: string }) {
  return db.$transaction(async (tx) => {
    await tx.payment.create({
      data: { reservationId, amount: total, status: 'SUCCEEDED', cardBrand: result.brand, last4: result.last4, providerRef: result.ref },
    });
    await tx.invoice.create({ data: { number: await nextInvoiceNumber(tx), reservationId, total } });
    return tx.reservation.update({ where: { id: reservationId }, data: { status: 'CONFIRMED' } });
  });
}

/** Numérotation continue F-AAAA-NNNNN, sans trou ni doublon (verrou de ligne via upsert, rattrapage sur l'existant). */
async function nextInvoiceNumber(tx: Prisma.TransactionClient) {
  const year = new Date().getFullYear();
  const [row] = await tx.$queryRaw<{ last: number }[]>`
    INSERT INTO "InvoiceCounter" ("year", "last")
    VALUES (${year}, COALESCE((SELECT MAX(CAST(SPLIT_PART("number", '-', 3) AS INTEGER)) FROM "Invoice" WHERE "number" LIKE ${`F-${year}-%`}), 0) + 1)
    ON CONFLICT ("year") DO UPDATE SET "last" = GREATEST("InvoiceCounter"."last", COALESCE((SELECT MAX(CAST(SPLIT_PART("number", '-', 3) AS INTEGER)) FROM "Invoice" WHERE "number" LIKE ${`F-${year}-%`}), 0)) + 1
    RETURNING "last"`;
  return `F-${year}-${String(row.last).padStart(5, '0')}`;
}

export type ModifyInput = { startDate: string; startTime: string; endDate: string; endTime: string; returnLocationId: string };

/** Modification de dates / agence de retour (réservation confirmée, départ à plus de 48 h). */
export async function modifyReservation(userId: string, reference: string, input: ModifyInput, isAdmin = false) {
  const r = await db.reservation.findUnique({
    where: { reference },
    include: { vehicle: true, insurance: true, promotion: true, extras: { include: { extra: true } }, pickupLocation: true, payments: true },
  });
  if (!r || (!isAdmin && r.userId !== userId)) throw new AppError('Réservation introuvable.');
  if (r.status !== 'CONFIRMED') throw new AppError('Seule une réservation confirmée peut être modifiée.');
  if (!isAdmin && r.startAt.getTime() - Date.now() < 48 * 3_600_000) {
    throw new AppError('Une réservation ne peut plus être modifiée moins de 48 h avant le départ. Contactez-nous.');
  }
  const start = zonedToUtc(input.startDate, input.startTime);
  const end = zonedToUtc(input.endDate, input.endTime);
  if (start.getTime() < Date.now() + 24 * 3_600_000 && !isAdmin) throw new AppError('Le nouveau départ doit être dans plus de 24 h.');
  if (end.getTime() - start.getTime() < MIN_RENTAL_MS) throw new AppError('La durée minimale de location est d’une heure.');
  if (rentalDays(start, end) > MAX_RENTAL_DAYS) throw new AppError(`La durée maximale de location est de ${MAX_RENTAL_DAYS} jours.`);
  const ret = await db.location.findFirst({ where: { id: input.returnLocationId, active: true } });
  if (!ret) throw new AppError('Agence de retour invalide.');

  const days = rentalDays(start, end);
  const promo = r.promotion && days >= r.promotion.minDays ? r.promotion : null;
  const age = ageAt(r.driverBirthDate);
  const q: Quote = computeQuote({
    dailyPrice: r.vehicle.dailyPrice, deposit: r.depositAmount, start, end, insuranceDailyPrice: r.insurance.dailyPrice,
    extras: r.extras.map((e) => ({ price: e.unitPrice, pricingType: e.extra.pricingType, quantity: e.quantity })),
    oneWay: r.pickupLocationId !== ret.id, driverAge: age, promo,
  });

  try {
    await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Vehicle" WHERE id = ${r.vehicleId} FOR UPDATE`;
      if (await hasConflict(tx, r.vehicleId, start, end, r.id)) throw new AppError('Le véhicule n’est pas disponible sur les nouvelles dates.', 'CONFLICT');
      await tx.reservation.update({
        where: { id: r.id },
        data: {
          startAt: start, endAt: end, returnLocationId: ret.id, days: q.days, baseTotal: q.baseTotal, insuranceTotal: q.insuranceTotal,
          extrasTotal: q.extrasTotal, feesTotal: q.feesTotal, discountTotal: q.discountTotal, total: q.total, taxIncluded: q.taxIncluded,
          promotionId: promo?.id ?? null,
        },
      });
      for (const e of r.extras) {
        await tx.reservationExtra.update({
          where: { id: e.id },
          data: { total: e.unitPrice * e.quantity * (e.extra.pricingType === 'PER_DAY' ? q.days : 1) },
        });
      }
      const delta = q.total - r.total;
      const last = r.payments.find((p) => p.status === 'SUCCEEDED');
      if (delta !== 0) {
        await tx.payment.create({
          data: {
            reservationId: r.id, amount: Math.abs(delta), status: delta > 0 ? 'SUCCEEDED' : 'REFUNDED',
            method: delta > 0 ? 'card_test_supplement' : 'refund', cardBrand: last?.cardBrand, last4: last?.last4,
            providerRef: `test_adj_${Date.now().toString(36)}`,
          },
        });
      }
      await tx.invoice.update({ where: { reservationId: r.id }, data: { total: q.total } }).catch(() => undefined);
    });
  } catch (e) {
    if (isOverlapError(e)) throw new AppError('Le véhicule n’est pas disponible sur les nouvelles dates.', 'CONFLICT');
    throw e;
  }
  return { quote: q, delta: q.total - r.total };
}

/** Annulation avec remboursement selon la politique (ou intégral si forcé par l'administration). */
export async function cancelReservation(userId: string, reference: string, opts: { admin?: boolean } = {}) {
  const r = await db.reservation.findUnique({ where: { reference }, include: { payments: true } });
  if (!r || (!opts.admin && r.userId !== userId)) throw new AppError('Réservation introuvable.');
  if (r.status !== 'CONFIRMED' && r.status !== 'PENDING') throw new AppError('Cette réservation ne peut plus être annulée.');
  if (!opts.admin && r.startAt <= new Date()) throw new AppError('Le départ est déjà passé : contactez notre service client.');

  const paid = r.payments.filter((p) => p.status === 'SUCCEEDED').reduce((s, p) => s + p.amount, 0);
  const alreadyRefunded = r.payments.filter((p) => p.status === 'REFUNDED').reduce((s, p) => s + p.amount, 0);
  const policy = opts.admin ? { percent: 100, amount: r.total } : refundFor(r.startAt, r.total);
  const refund = Math.max(0, Math.min(policy.amount, paid - alreadyRefunded));
  const last = r.payments.find((p) => p.status === 'SUCCEEDED');

  await db.$transaction(async (tx) => {
    await tx.reservation.update({ where: { id: r.id }, data: { status: 'CANCELLED', cancelledAt: new Date() } });
    if (refund > 0) {
      await tx.payment.create({
        data: { reservationId: r.id, amount: refund, status: 'REFUNDED', method: 'refund', cardBrand: last?.cardBrand, last4: last?.last4, providerRef: `test_re_${Date.now().toString(36)}` },
      });
    }
  });
  sendCancellationMail(r.id, refund).catch((e) => console.error('mail', e));
  return { refund, percent: policy.percent };
}

export { utcToZoned };

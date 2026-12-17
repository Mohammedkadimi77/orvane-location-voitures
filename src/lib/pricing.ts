import { DAY_MS } from './dates';

export const VAT_RATE = 0.2;
export const ONE_WAY_FEE = 4900; // centimes
export const YOUNG_DRIVER_FEE_PER_DAY = 1500;
export const YOUNG_DRIVER_AGE = 25;
export const MIN_RENTAL_MS = 60 * 60 * 1000;
export const MAX_RENTAL_DAYS = 60;
const GRACE_MS = 59 * 60 * 1000;

export type PromoRule = {
  type: 'PERCENT' | 'FIXED';
  value: number;
  minDays: number;
};

export type QuoteInput = {
  dailyPrice: number;
  deposit: number;
  start: Date;
  end: Date;
  insuranceDailyPrice: number;
  extras: { price: number; pricingType: 'PER_DAY' | 'PER_RENTAL'; quantity: number }[];
  oneWay: boolean;
  driverAge?: number;
  promo?: PromoRule | null;
};

export type Quote = {
  days: number;
  baseTotal: number;
  longTermDiscount: number;
  promoDiscount: number;
  discountTotal: number;
  insuranceTotal: number;
  extrasTotal: number;
  feesTotal: number;
  fees: { label: string; amount: number }[];
  total: number;
  taxIncluded: number;
  deposit: number;
};

/** Nombre de jours facturés : tranche de 24 h entamée, avec 59 min de tolérance. */
export function rentalDays(start: Date, end: Date): number {
  const ms = end.getTime() - start.getTime();
  if (ms <= 0) return 0;
  return Math.max(1, Math.ceil((ms - GRACE_MS) / DAY_MS));
}

/** Remise longue durée en pourcentage. */
export function longTermPercent(days: number): number {
  if (days >= 28) return 20;
  if (days >= 7) return 10;
  if (days >= 3) return 5;
  return 0;
}

export function computeQuote(input: QuoteInput): Quote {
  const days = rentalDays(input.start, input.end);
  const baseTotal = input.dailyPrice * days;
  const longTermDiscount = Math.round((baseTotal * longTermPercent(days)) / 100);
  const afterLong = baseTotal - longTermDiscount;

  let promoDiscount = 0;
  if (input.promo && days >= input.promo.minDays) {
    promoDiscount =
      input.promo.type === 'PERCENT'
        ? Math.round((afterLong * input.promo.value) / 100)
        : Math.min(input.promo.value, afterLong);
  }

  const insuranceTotal = input.insuranceDailyPrice * days;
  const extrasTotal = input.extras.reduce(
    (sum, e) => sum + e.price * e.quantity * (e.pricingType === 'PER_DAY' ? days : 1),
    0,
  );

  const fees: Quote['fees'] = [];
  if (input.oneWay) fees.push({ label: 'Retour dans une autre agence', amount: ONE_WAY_FEE });
  if (input.driverAge !== undefined && input.driverAge < YOUNG_DRIVER_AGE) {
    fees.push({ label: 'Supplément jeune conducteur', amount: YOUNG_DRIVER_FEE_PER_DAY * days });
  }
  const feesTotal = fees.reduce((s, f) => s + f.amount, 0);

  const discountTotal = longTermDiscount + promoDiscount;
  const total = baseTotal - discountTotal + insuranceTotal + extrasTotal + feesTotal;
  const taxIncluded = Math.round(total - total / (1 + VAT_RATE));

  return {
    days, baseTotal, longTermDiscount, promoDiscount, discountTotal, insuranceTotal, extrasTotal,
    feesTotal, fees, total, taxIncluded, deposit: input.deposit,
  };
}

export type PromoCheck = { ok: true } | { ok: false; reason: string };

export function checkPromo(
  promo: { active: boolean; startsAt: Date; endsAt: Date; minDays: number; maxUses: number | null; usedCount: number },
  days: number,
  now: Date = new Date(),
): PromoCheck {
  if (!promo.active) return { ok: false, reason: 'Ce code n’est plus actif.' };
  if (now < promo.startsAt) return { ok: false, reason: 'Ce code n’est pas encore valable.' };
  if (now > promo.endsAt) return { ok: false, reason: 'Ce code a expiré.' };
  if (promo.maxUses !== null && promo.usedCount >= promo.maxUses) return { ok: false, reason: 'Ce code a atteint sa limite d’utilisation.' };
  if (days < promo.minDays) return { ok: false, reason: `Ce code requiert une location d’au moins ${promo.minDays} jours.` };
  return { ok: true };
}

/** Politique d'annulation : remboursement intégral > 48 h, 50 % entre 24 et 48 h, aucun < 24 h. */
export function refundFor(start: Date, total: number, now: Date = new Date()) {
  const hours = (start.getTime() - now.getTime()) / 3_600_000;
  const percent = hours >= 48 ? 100 : hours >= 24 ? 50 : 0;
  return { percent, amount: Math.round((total * percent) / 100) };
}

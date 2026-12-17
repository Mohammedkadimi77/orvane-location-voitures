import { describe, expect, it } from 'vitest';
import { checkPromo, computeQuote, longTermPercent, refundFor, rentalDays } from '@/lib/pricing';

const d = (s: string) => new Date(s);
const base = { dailyPrice: 10000, deposit: 80000, insuranceDailyPrice: 0, extras: [], oneWay: false };

describe('rentalDays', () => {
  it('compte une journée par tranche de 24 h', () => {
    expect(rentalDays(d('2027-01-01T10:00Z'), d('2027-01-02T10:00Z'))).toBe(1);
    expect(rentalDays(d('2027-01-01T10:00Z'), d('2027-01-04T10:00Z'))).toBe(3);
  });
  it('applique la tolérance de 59 minutes', () => {
    expect(rentalDays(d('2027-01-01T10:00Z'), d('2027-01-02T10:59Z'))).toBe(1);
    expect(rentalDays(d('2027-01-01T10:00Z'), d('2027-01-02T11:00Z'))).toBe(2);
  });
  it('facture au moins un jour et 0 si période invalide', () => {
    expect(rentalDays(d('2027-01-01T10:00Z'), d('2027-01-01T12:00Z'))).toBe(1);
    expect(rentalDays(d('2027-01-02T10:00Z'), d('2027-01-01T10:00Z'))).toBe(0);
  });
});

describe('longTermPercent', () => {
  it.each([[1, 0], [2, 0], [3, 5], [6, 5], [7, 10], [27, 10], [28, 20]])('%i jours → %i %%', (days, pct) => expect(longTermPercent(days)).toBe(pct));
});

describe('computeQuote', () => {
  it('calcule un devis simple', () => {
    const q = computeQuote({ ...base, start: d('2027-01-01T10:00Z'), end: d('2027-01-03T10:00Z') });
    expect(q).toMatchObject({ days: 2, baseTotal: 20000, discountTotal: 0, total: 20000 });
    expect(q.taxIncluded).toBe(3333); // TVA 20 % incluse
  });
  it('cumule remise longue durée, promo, protection, options et frais', () => {
    const q = computeQuote({
      ...base, start: d('2027-01-01T10:00Z'), end: d('2027-01-08T10:00Z'), insuranceDailyPrice: 1400,
      extras: [{ price: 900, pricingType: 'PER_DAY', quantity: 1 }, { price: 3500, pricingType: 'PER_RENTAL', quantity: 2 }],
      oneWay: true, driverAge: 22, promo: { type: 'PERCENT', value: 10, minDays: 1 },
    });
    expect(q.days).toBe(7);
    expect(q.baseTotal).toBe(70000);
    expect(q.longTermDiscount).toBe(7000);
    expect(q.promoDiscount).toBe(6300);
    expect(q.insuranceTotal).toBe(9800);
    expect(q.extrasTotal).toBe(900 * 7 + 7000);
    expect(q.feesTotal).toBe(4900 + 1500 * 7);
    expect(q.total).toBe(70000 - 13300 + 9800 + 13300 + 15400);
  });
  it('ignore une promo dont la durée minimale n’est pas atteinte et plafonne une remise fixe', () => {
    const start = d('2027-01-01T10:00Z'), end = d('2027-01-02T10:00Z');
    expect(computeQuote({ ...base, start, end, promo: { type: 'PERCENT', value: 20, minDays: 3 } }).promoDiscount).toBe(0);
    expect(computeQuote({ ...base, start, end, promo: { type: 'FIXED', value: 50000, minDays: 1 } }).promoDiscount).toBe(10000);
  });
});

describe('checkPromo', () => {
  const promo = { active: true, startsAt: d('2026-01-01'), endsAt: d('2027-12-31'), minDays: 2, maxUses: 10, usedCount: 0 };
  const now = d('2026-06-01');
  it('accepte un code valide', () => expect(checkPromo(promo, 3, now).ok).toBe(true));
  it('refuse inactif, expiré, futur, épuisé, trop court', () => {
    expect(checkPromo({ ...promo, active: false }, 3, now).ok).toBe(false);
    expect(checkPromo(promo, 3, d('2028-01-01')).ok).toBe(false);
    expect(checkPromo(promo, 3, d('2025-01-01')).ok).toBe(false);
    expect(checkPromo({ ...promo, usedCount: 10 }, 3, now).ok).toBe(false);
    expect(checkPromo(promo, 1, now).ok).toBe(false);
  });
});

describe('refundFor', () => {
  const now = d('2027-01-01T10:00Z');
  it('100 % au-delà de 48 h, 50 % entre 24 et 48 h, 0 sinon', () => {
    expect(refundFor(d('2027-01-03T10:00Z'), 10000, now)).toEqual({ percent: 100, amount: 10000 });
    expect(refundFor(d('2027-01-02T12:00Z'), 10000, now)).toEqual({ percent: 50, amount: 5000 });
    expect(refundFor(d('2027-01-02T09:00Z'), 10000, now)).toEqual({ percent: 0, amount: 0 });
  });
});

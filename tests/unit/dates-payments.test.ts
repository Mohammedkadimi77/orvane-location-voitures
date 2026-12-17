import { describe, expect, it } from 'vitest';
import { addDaysISO, ageAt, utcToZoned, zonedToUtc } from '@/lib/dates';
import { cardBrand, charge, luhn } from '@/lib/payments/test-gateway';
import { safeNext } from '@/lib/auth/session';

describe('fuseau Europe/Paris', () => {
  it('convertit heure locale ↔ UTC en hiver et en été', () => {
    expect(zonedToUtc('2027-01-15', '10:00').toISOString()).toBe('2027-01-15T09:00:00.000Z');
    expect(zonedToUtc('2027-07-15', '10:00').toISOString()).toBe('2027-07-15T08:00:00.000Z');
    expect(utcToZoned(new Date('2027-07-15T08:00:00Z'))).toMatchObject({ date: '2027-07-15', time: '10:00' });
  });
  it('ajoute des jours à une date ISO', () => expect(addDaysISO('2027-02-27', 2)).toBe('2027-03-01'));
  it('calcule l’âge', () => {
    expect(ageAt('2000-06-15', new Date('2025-06-14'))).toBe(24);
    expect(ageAt('2000-06-15', new Date('2025-06-15'))).toBe(25);
  });
});

describe('passerelle de paiement de test', () => {
  it('valide Luhn et détecte la marque', () => {
    expect(luhn('4242424242424242')).toBe(true);
    expect(luhn('4242424242424241')).toBe(false);
    expect(cardBrand('5555555555554444')).toBe('Mastercard');
    expect(cardBrand('378282246310005')).toBe('American Express');
  });
  const card = (number: string) => ({ number, expiry: '12/34', cvc: '123', name: 'Test User' });
  it('accepte la carte de succès', async () => {
    const r = await charge(card('4242 4242 4242 4242'), 1000);
    expect(r.ok).toBe(true);
    expect(r.last4).toBe('4242');
  });
  it.each([['4000 0000 0000 0002', 'card_declined'], ['4000 0000 0000 9995', 'insufficient_funds'], ['4000 0000 0000 0069', 'expired_card']])('refuse %s (%s)', async (n, code) => {
    const r = await charge(card(n), 1000);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe(code);
  });
  it('refuse une date d’expiration passée', async () => {
    const r = await charge({ ...card('4242424242424242'), expiry: '01/20' }, 1000);
    expect(r.ok).toBe(false);
  });
});

describe('safeNext (anti open-redirect)', () => {
  it('accepte les chemins internes, rejette les URL externes', () => {
    expect(safeNext('/compte/reservations')).toBe('/compte/reservations');
    expect(safeNext('//evil.com')).not.toBe('//evil.com');
    expect(safeNext('https://evil.com')).not.toBe('https://evil.com');
  });
});

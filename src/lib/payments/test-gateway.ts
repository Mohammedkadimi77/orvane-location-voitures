import 'server-only';
import { randomBytes } from 'node:crypto';
import type { CardInput } from '../validation';

/**
 * Passerelle de paiement de TEST (aucun argent réel, aucune donnée de carte conservée).
 * Elle reproduit les numéros de test publiés par Stripe. Pour passer en production,
 * implémenter la même interface `charge()` avec le SDK Stripe (PaymentIntents) :
 * le reste de l'application n'a pas à changer.
 */
export const TEST_CARDS = {
  success: '4242 4242 4242 4242',
  declined: '4000 0000 0000 0002',
  insufficient: '4000 0000 0000 9995',
  expired: '4000 0000 0000 0069',
} as const;

const SUCCESS = new Set(['4242424242424242', '5555555555554444', '4000056655665556', '378282246310005']);
const FAILURES: Record<string, { code: string; reason: string }> = {
  '4000000000000002': { code: 'card_declined', reason: 'Votre carte a été refusée par la banque.' },
  '4000000000009995': { code: 'insufficient_funds', reason: 'Fonds insuffisants sur la carte.' },
  '4000000000000069': { code: 'expired_card', reason: 'Cette carte est expirée.' },
  '4000000000000127': { code: 'incorrect_cvc', reason: 'Le cryptogramme visuel est incorrect.' },
};

export type ChargeResult =
  | { ok: true; ref: string; brand: string; last4: string }
  | { ok: false; code: string; reason: string; brand: string; last4: string };

export function cardBrand(n: string) {
  if (/^4/.test(n)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(n)) return 'Mastercard';
  if (/^3[47]/.test(n)) return 'American Express';
  return 'Carte';
}

export function luhn(n: string) {
  let sum = 0;
  let alt = false;
  for (let i = n.length - 1; i >= 0; i--) {
    let d = Number(n[i]);
    if (alt) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
    alt = !alt;
  }
  return sum % 10 === 0;
}

export async function charge(card: CardInput, amountCents: number): Promise<ChargeResult> {
  const n = card.number.replace(/\s/g, '');
  const brand = cardBrand(n);
  const last4 = n.slice(-4);
  const bad = (code: string, reason: string): ChargeResult => ({ ok: false, code, reason, brand, last4 });

  if (!luhn(n)) return bad('invalid_number', 'Le numéro de carte est invalide.');
  const [mm, yy] = card.expiry.split('/').map((s) => Number(s.trim()));
  const now = new Date();
  if (2000 + yy < now.getFullYear() || (2000 + yy === now.getFullYear() && mm < now.getMonth() + 1)) {
    return bad('expired_card', 'Cette carte est expirée.');
  }
  if (FAILURES[n]) return bad(FAILURES[n].code, FAILURES[n].reason);
  if (!SUCCESS.has(n)) {
    return bad('test_mode', 'Mode test : utilisez la carte 4242 4242 4242 4242 (voir les cartes de test sous le formulaire).');
  }
  if (amountCents <= 0) return bad('invalid_amount', 'Montant invalide.');
  await new Promise((r) => setTimeout(r, 400)); // latence réseau simulée
  return { ok: true, ref: `test_pi_${randomBytes(9).toString('hex')}`, brand, last4 };
}

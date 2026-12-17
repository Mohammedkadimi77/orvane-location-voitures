import { DEFAULT_TZ } from './dates';

const eur = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
const eurRound = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const num = new Intl.NumberFormat('fr-FR');

/** Montant en centimes → "1 234,50 €" */
export const formatEUR = (cents: number) => eur.format(cents / 100);
/** Montant arrondi à l'euro → "1 235 €" */
export const formatEURRound = (cents: number) => eurRound.format(cents / 100);
export const formatNumber = (n: number) => num.format(n);
/** Version sans espaces insécables (PDF, CSV). */
export const plain = (s: string) => s.replace(/[  ]/g, ' ');

const dateFmt = new Intl.DateTimeFormat('fr-FR', { timeZone: DEFAULT_TZ, day: 'numeric', month: 'long', year: 'numeric' });
const dateShortFmt = new Intl.DateTimeFormat('fr-FR', { timeZone: DEFAULT_TZ, day: '2-digit', month: '2-digit', year: 'numeric' });
const dateLongFmt = new Intl.DateTimeFormat('fr-FR', { timeZone: DEFAULT_TZ, weekday: 'long', day: 'numeric', month: 'long' });
const timeFmt = new Intl.DateTimeFormat('fr-FR', { timeZone: DEFAULT_TZ, hour: '2-digit', minute: '2-digit' });

export const formatDate = (d: Date | string) => dateFmt.format(new Date(d));
export const formatDateShort = (d: Date | string) => dateShortFmt.format(new Date(d));
export const formatDateLong = (d: Date | string) => dateLongFmt.format(new Date(d));
export const formatTime = (d: Date | string) => timeFmt.format(new Date(d)).replace(':', 'h');
export const formatDateTime = (d: Date | string) => `${formatDateShort(d)} à ${formatTime(d)}`;

export const FUEL_LABELS: Record<string, string> = {
  PETROL: 'Essence',
  DIESEL: 'Diesel',
  HYBRID: 'Hybride',
  PLUGIN_HYBRID: 'Hybride rechargeable',
  ELECTRIC: 'Électrique',
};
export const TRANSMISSION_LABELS: Record<string, string> = { MANUAL: 'Manuelle', AUTOMATIC: 'Automatique' };
export const RESERVATION_STATUS_LABELS: Record<string, string> = {
  PENDING: 'En attente',
  CONFIRMED: 'Confirmée',
  ACTIVE: 'En cours',
  COMPLETED: 'Terminée',
  CANCELLED: 'Annulée',
};
export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  PENDING: 'En attente',
  SUCCEEDED: 'Réussi',
  FAILED: 'Échoué',
  REFUNDED: 'Remboursé',
};
export const MAINTENANCE_STATUS_LABELS: Record<string, string> = {
  PLANNED: 'Planifiée',
  IN_PROGRESS: 'En cours',
  DONE: 'Terminée',
};
export const MESSAGE_STATUS_LABELS: Record<string, string> = { NEW: 'Nouveau', READ: 'Lu', ARCHIVED: 'Archivé' };

export const isGreen = (fuel: string) => fuel === 'ELECTRIC' || fuel === 'HYBRID' || fuel === 'PLUGIN_HYBRID';

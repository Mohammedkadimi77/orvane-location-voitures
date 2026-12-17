import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { toCsv } from '@/lib/queries/admin';
import { FUEL_LABELS, PAYMENT_STATUS_LABELS, RESERVATION_STATUS_LABELS, formatDateTime } from '@/lib/format';

export const runtime = 'nodejs';
const eur = (c: number) => (c / 100).toFixed(2).replace('.', ',');

/** Exports CSV (séparateur « ; », UTF-8 BOM pour Excel) réservés aux administrateurs. */
export async function GET(_req: Request, ctx: { params: Promise<{ type: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
  const { type } = await ctx.params;
  let rows: unknown[][];
  if (type === 'reservations') {
    const list = await db.reservation.findMany({ include: { vehicle: { include: { brand: true } }, pickupLocation: true, returnLocation: true, promotion: true }, orderBy: { startAt: 'desc' } });
    rows = [['Référence', 'Statut', 'Créée le', 'Retrait', 'Agence retrait', 'Retour', 'Agence retour', 'Véhicule', 'Conducteur', 'E-mail', 'Jours', 'Remises', 'Total TTC', 'TVA', 'Code promo'],
      ...list.map((r) => [r.reference, RESERVATION_STATUS_LABELS[r.status], formatDateTime(r.createdAt), formatDateTime(r.startAt), r.pickupLocation.name, formatDateTime(r.endAt), r.returnLocation.name, `${r.vehicle.brand.name} ${r.vehicle.model}`, `${r.driverFirstName} ${r.driverLastName}`, r.driverEmail, r.days, eur(r.discountTotal), eur(r.total), eur(r.taxIncluded), r.promotion?.code ?? ''])];
  } else if (type === 'clients') {
    const list = await db.user.findMany({ include: { _count: { select: { reservations: true } } }, orderBy: { createdAt: 'desc' } });
    rows = [['Prénom', 'Nom', 'E-mail', 'Téléphone', 'Rôle', 'Actif', 'Inscription', 'Réservations', 'Newsletter'],
      ...list.map((u) => [u.firstName, u.lastName, u.email, u.phone ?? '', u.role === 'ADMIN' ? 'Administrateur' : 'Client', u.isActive ? 'oui' : 'non', formatDateTime(u.createdAt), u._count.reservations, u.marketingOptIn ? 'oui' : 'non'])];
  } else if (type === 'paiements') {
    const list = await db.payment.findMany({ include: { reservation: { select: { reference: true } } }, orderBy: { createdAt: 'desc' } });
    rows = [['Date', 'Réservation', 'Statut', 'Montant', 'Carte', 'Référence', 'Motif d’échec'],
      ...list.map((p) => [formatDateTime(p.createdAt), p.reservation.reference, PAYMENT_STATUS_LABELS[p.status], eur(p.status === 'REFUNDED' ? -p.amount : p.amount), p.last4 ? `${p.cardBrand} ${p.last4}` : '', p.providerRef ?? '', p.failureReason ?? ''])];
  } else if (type === 'vehicules') {
    const list = await db.vehicle.findMany({ include: { brand: true, category: true, _count: { select: { reservations: true } } } });
    rows = [['Marque', 'Modèle', 'Version', 'Catégorie', 'Énergie', 'Immatriculation', 'Kilométrage', 'Prix/jour', 'Caution', 'Statut', 'Réservations'],
      ...list.map((v) => [v.brand.name, v.model, v.version ?? '', v.category.name, FUEL_LABELS[v.fuel], v.plate, v.mileageKm, eur(v.dailyPrice), eur(v.deposit), v.status === 'ACTIVE' ? 'Actif' : 'Inactif', v._count.reservations])];
  } else return NextResponse.json({ error: 'Export inconnu' }, { status: 404 });
  return new NextResponse(toCsv(rows), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="orvane-${type}-${new Date().toISOString().slice(0, 10)}.csv"`, 'Cache-Control': 'no-store' } });
}

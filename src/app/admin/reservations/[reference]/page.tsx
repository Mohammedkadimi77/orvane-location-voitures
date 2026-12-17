import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Download } from 'lucide-react';
import { db } from '@/lib/db';
import { reservationInclude } from '@/lib/queries/reservations';
import { setReservationStatusAction } from '@/app/actions/admin';
import { ActionButton } from '@/components/admin/action-button';
import { AdminModifyReservationForm } from '@/components/admin/modify-reservation-form';
import { PageHeader } from '@/components/admin/ui';
import { Badge, Card, statusTone } from '@/components/ui/misc';
import { ButtonLink } from '@/components/ui/button';
import { PAYMENT_STATUS_LABELS, RESERVATION_STATUS_LABELS, formatDate, formatDateTime, formatEUR } from '@/lib/format';
import { utcToZoned } from '@/lib/dates';

export const metadata = { title: 'Réservation' };

export default async function AdminReservation({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const r = await db.reservation.findUnique({ where: { reference }, include: { ...reservationInclude, user: true } });
  if (!r) notFound();
  const locations = await db.location.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } });
  const s = utcToZoned(r.startAt), e = utcToZoned(r.endAt);
  const next = { PENDING: 'CONFIRMED', CONFIRMED: 'ACTIVE', ACTIVE: 'COMPLETED' } as const;
  const nextLabel = { PENDING: 'Confirmer', CONFIRMED: 'Marquer comme retiré (en cours)', ACTIVE: 'Clôturer (véhicule restitué)' } as const;
  const n = r.status in next ? next[r.status as keyof typeof next] : null;

  return (
    <>
      <Link href="/admin/reservations" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-ink-500 hover:text-ink-900"><ArrowLeft className="size-4" />Réservations</Link>
      <PageHeader title={r.reference} subtitle={`Créée le ${formatDateTime(r.createdAt)}`} actions={<Badge tone={statusTone(r.status)} className="text-sm">{RESERVATION_STATUS_LABELS[r.status]}</Badge>} />
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Card className="p-6">
            <dl className="grid gap-5 text-sm sm:grid-cols-2">
              <div><dt className="text-xs text-ink-500">Véhicule</dt><dd className="font-semibold"><Link className="hover:underline" href={`/admin/vehicules/${r.vehicleId}`}>{r.vehicle.brand.name} {r.vehicle.model}</Link> · {r.vehicle.plate}</dd></div>
              <div><dt className="text-xs text-ink-500">Client</dt><dd className="font-semibold"><Link className="hover:underline" href={`/admin/clients/${r.userId}`}>{r.user.firstName} {r.user.lastName}</Link></dd><dd className="text-ink-500">{r.user.email}</dd></div>
              <div><dt className="text-xs text-ink-500">Retrait</dt><dd className="font-semibold">{formatDateTime(r.startAt)}</dd><dd className="text-ink-500">{r.pickupLocation.name}</dd></div>
              <div><dt className="text-xs text-ink-500">Retour</dt><dd className="font-semibold">{formatDateTime(r.endAt)}</dd><dd className="text-ink-500">{r.returnLocation.name}</dd></div>
              <div><dt className="text-xs text-ink-500">Conducteur</dt><dd className="font-semibold">{r.driverFirstName} {r.driverLastName}</dd><dd className="text-ink-500">{r.driverPhone} · né(e) le {formatDate(r.driverBirthDate)} · permis {r.driverLicense}</dd></div>
              <div><dt className="text-xs text-ink-500">Protection & options</dt><dd className="font-semibold">{r.insurance.name}</dd><dd className="text-ink-500">{r.extras.map((x) => `${x.extra.name}${x.quantity > 1 ? ` ×${x.quantity}` : ''}`).join(', ') || 'Aucune option'}</dd></div>
              {r.notes && <div className="sm:col-span-2"><dt className="text-xs text-ink-500">Remarques</dt><dd>{r.notes}</dd></div>}
            </dl>
            <div className="mt-6 flex flex-wrap gap-3 border-t border-ink-900/10 pt-5">
              {n && <ActionButton variant="primary" action={setReservationStatusAction.bind(null, r.reference, n)}>{nextLabel[r.status as keyof typeof nextLabel]}</ActionButton>}
              {(r.status === 'CONFIRMED' || r.status === 'PENDING') && <ActionButton variant="danger" confirm="Annuler cette réservation et rembourser intégralement le client ?" action={setReservationStatusAction.bind(null, r.reference, 'CANCELLED')}>Annuler & rembourser</ActionButton>}
              {r.invoice && <ButtonLink href={`/api/invoices/${r.reference}`} variant="outline" size="sm" prefetch={false}><Download className="size-4" />Facture {r.invoice.number}</ButtonLink>}
            </div>
          </Card>
          {r.status === 'CONFIRMED' && (
            <Card className="p-6"><h2 className="mb-4 text-sm font-bold">Modifier les dates / l’agence de retour</h2><AdminModifyReservationForm reference={r.reference} current={{ startDate: s.date, startTime: s.time, endDate: e.date, endTime: e.time, returnLocationId: r.returnLocationId }} locations={locations} /></Card>
          )}
        </div>
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="text-sm font-bold">Montant</h2>
            <dl className="mt-4 space-y-2 text-sm">
              {[['Location', r.baseTotal], ['Protection', r.insuranceTotal], ['Options', r.extrasTotal], ['Frais', r.feesTotal]].map(([k, v]) => <div key={k as string} className="flex justify-between"><dt className="text-ink-500">{k}</dt><dd>{formatEUR(v as number)}</dd></div>)}
              {r.discountTotal > 0 && <div className="flex justify-between text-success-700"><dt>Remises {r.promotion?.code}</dt><dd>-{formatEUR(r.discountTotal)}</dd></div>}
              <div className="flex justify-between border-t border-ink-900/10 pt-3 font-extrabold"><dt>Total TTC</dt><dd>{formatEUR(r.total)}</dd></div>
            </dl>
          </Card>
          <Card className="p-6">
            <h2 className="text-sm font-bold">Paiements</h2>
            <ul className="mt-3 divide-y divide-ink-900/10 text-sm">{r.payments.map((p) => <li key={p.id} className="flex items-center justify-between py-2.5"><span>{formatDate(p.createdAt)}<span className="block text-xs text-ink-500">{p.providerRef ?? '—'}{p.failureReason ? ` · ${p.failureReason}` : ''}</span></span><span className="flex items-center gap-2"><Badge tone={statusTone(p.status)}>{PAYMENT_STATUS_LABELS[p.status]}</Badge><strong>{formatEUR(p.amount)}</strong></span></li>)}</ul>
          </Card>
        </div>
      </div>
    </>
  );
}

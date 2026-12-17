import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Download, MapPin } from 'lucide-react';
import { db } from '@/lib/db';
import { requireUser } from '@/lib/auth/session';
import { reservationInclude } from '@/lib/queries/reservations';
import { busyRanges } from '@/lib/booking/availability';
import { PAYMENT_STATUS_LABELS, RESERVATION_STATUS_LABELS, formatDate, formatDateTime, formatEUR } from '@/lib/format';
import { refundFor } from '@/lib/pricing';
import { addDaysISO, utcToZoned } from '@/lib/dates';
import { Badge, Card, statusTone } from '@/components/ui/misc';
import { ButtonLink } from '@/components/ui/button';
import { VehicleImage } from '@/components/vehicle/vehicle-image';
import { ReservationActions } from '@/components/account/reservation-actions';

export const metadata: Metadata = { title: 'Détail de la réservation' };

export default async function ReservationDetail({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const user = await requireUser(`/compte/reservations/${reference}`);
  const r = await db.reservation.findUnique({ where: { reference }, include: reservationInclude });
  if (!r || r.userId !== user.id) notFound();

  const now = new Date();
  const hoursLeft = (r.startAt.getTime() - now.getTime()) / 3_600_000;
  const canModify = r.status === 'CONFIRMED' && hoursLeft >= 48;
  const canCancel = (r.status === 'CONFIRMED' || r.status === 'PENDING') && hoursLeft > 0;
  const refund = refundFor(r.startAt, r.total, now);
  const locations = await db.location.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { name: 'asc' } });

  // Jours occupés par d'autres réservations du même véhicule (pour la modification).
  const ranges = canModify ? await busyRanges(r.vehicleId, now, new Date(now.getTime() + 180 * 86_400_000)) : [];
  const blocked = new Set<string>();
  for (const b of ranges) {
    if (b.start === r.startAt.toISOString() && b.end === r.endAt.toISOString()) continue;
    let d = utcToZoned(b.start).date;
    const last = utcToZoned(new Date(new Date(b.end).getTime() - 1)).date;
    for (let i = 0; d <= last && i < 400; i++) { blocked.add(d); d = addDaysISO(d, 1); }
  }
  const s = utcToZoned(r.startAt), e = utcToZoned(r.endAt);
  const name = `${r.vehicle.brand.name} ${r.vehicle.model}`;

  return (
    <div className="space-y-8">
      <Link href="/compte/reservations" className="inline-flex items-center gap-2 text-sm font-semibold text-ink-500 hover:text-ink-900"><ArrowLeft className="size-4" />Mes réservations</Link>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="font-mono text-sm text-ink-500">{r.reference}</p><h1 className="display mt-1 text-5xl">{name}</h1></div>
        <Badge tone={statusTone(r.status)} className="text-sm">{RESERVATION_STATUS_LABELS[r.status]}</Badge>
      </header>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <div className="grid sm:grid-cols-[260px_1fr]">
              <VehicleImage src={r.vehicle.images[0]?.url} alt={name} sizes="260px" className="aspect-[16/10] sm:aspect-auto sm:h-full" />
              <dl className="grid gap-5 p-6 text-sm sm:grid-cols-2">
                <div><dt className="text-xs text-ink-500">Retrait</dt><dd className="font-semibold">{formatDateTime(r.startAt)}</dd><dd className="mt-1 flex gap-1.5 text-ink-500"><MapPin className="mt-0.5 size-3.5 shrink-0" />{r.pickupLocation.name}</dd></div>
                <div><dt className="text-xs text-ink-500">Retour</dt><dd className="font-semibold">{formatDateTime(r.endAt)}</dd><dd className="mt-1 flex gap-1.5 text-ink-500"><MapPin className="mt-0.5 size-3.5 shrink-0" />{r.returnLocation.name}</dd></div>
                <div><dt className="text-xs text-ink-500">Conducteur</dt><dd className="font-semibold">{r.driverFirstName} {r.driverLastName}</dd><dd className="text-ink-500">{r.driverPhone}</dd></div>
                <div><dt className="text-xs text-ink-500">Protection</dt><dd className="font-semibold">{r.insurance.name}</dd><dd className="text-ink-500">{r.extras.length ? r.extras.map((x) => x.extra.name).join(', ') : 'Sans option'}</dd></div>
              </dl>
            </div>
          </Card>

          <ReservationActions reference={r.reference} canModify={canModify} canCancel={canCancel} refundPercent={refund.percent} refundAmount={refund.amount}
            current={{ startDate: s.date, startTime: s.time, endDate: e.date, endTime: e.time, returnLocationId: r.returnLocationId }} locations={locations} blocked={[...blocked]} />
          {r.status === 'CONFIRMED' && !canModify && hoursLeft > 0 && <p className="text-sm text-ink-500">La modification en ligne n’est plus possible à moins de 48 h du départ. Contactez-nous au 01 84 60 12 00.</p>}

          <Card className="p-6">
            <h2 className="display text-2xl">Paiements</h2>
            <ul className="mt-4 divide-y divide-ink-900/10 text-sm">
              {r.payments.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <span>{formatDate(p.createdAt)} · {p.cardBrand ?? 'Carte'} {p.last4 ? `••${p.last4}` : ''}{p.failureReason && <span className="block text-xs text-danger-700">{p.failureReason}</span>}</span>
                  <span className="flex items-center gap-3"><Badge tone={statusTone(p.status)}>{PAYMENT_STATUS_LABELS[p.status]}</Badge><strong>{p.status === 'REFUNDED' ? '-' : ''}{formatEUR(p.amount)}</strong></span>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <Card className="h-fit p-6">
          <h2 className="display text-2xl">Montant</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-ink-500">Location ({r.days} j)</dt><dd>{formatEUR(r.baseTotal)}</dd></div>
            {r.discountTotal > 0 && <div className="flex justify-between text-success-700"><dt>Remises{r.promotion ? ` (${r.promotion.code})` : ''}</dt><dd>-{formatEUR(r.discountTotal)}</dd></div>}
            <div className="flex justify-between"><dt className="text-ink-500">Protection</dt><dd>{formatEUR(r.insuranceTotal)}</dd></div>
            {r.extrasTotal > 0 && <div className="flex justify-between"><dt className="text-ink-500">Options</dt><dd>{formatEUR(r.extrasTotal)}</dd></div>}
            {r.feesTotal > 0 && <div className="flex justify-between"><dt className="text-ink-500">Frais</dt><dd>{formatEUR(r.feesTotal)}</dd></div>}
            <div className="flex justify-between border-t border-ink-900/10 pt-3 text-base font-extrabold"><dt>Total TTC</dt><dd>{formatEUR(r.total)}</dd></div>
            <p className="text-xs text-ink-500">dont TVA {formatEUR(r.taxIncluded)} · caution {formatEUR(r.depositAmount)}</p>
          </dl>
          {r.invoice && <ButtonLink href={`/api/invoices/${r.reference}`} variant="primary" className="mt-6 w-full" prefetch={false}><Download className="size-4" />Facture {r.invoice.number}</ButtonLink>}
        </Card>
      </div>
    </div>
  );
}

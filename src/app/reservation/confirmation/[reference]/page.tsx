import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CalendarClock, CheckCircle2, Download, Mail, MapPin } from 'lucide-react';
import { db } from '@/lib/db';
import { requireUser } from '@/lib/auth/session';
import { formatDateTime, formatEUR } from '@/lib/format';
import { ButtonLink } from '@/components/ui/button';
import { VehicleImage } from '@/components/vehicle/vehicle-image';

export const metadata: Metadata = { title: 'Réservation confirmée', robots: { index: false } };

export default async function ConfirmationPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const user = await requireUser(`/compte/reservations/${reference}`);
  const r = await db.reservation.findUnique({
    where: { reference },
    include: { vehicle: { include: { brand: true, images: { orderBy: { position: 'asc' }, take: 1 } } }, pickupLocation: true, returnLocation: true, invoice: true, insurance: true },
  });
  if (!r || r.userId !== user.id) notFound();
  const name = `${r.vehicle.brand.name} ${r.vehicle.model}`;

  return (
    <div className="container-x pt-32 pb-24">
      <div className="mx-auto max-w-3xl text-center">
        <span className="mx-auto grid size-20 place-items-center rounded-full bg-success-100 text-success-700"><CheckCircle2 className="size-10" /></span>
        <p className="eyebrow mt-8">Paiement accepté (mode test)</p>
        <h1 className="display mt-3 text-5xl sm:text-6xl">Votre réservation <em>est confirmée</em></h1>
        <p className="mt-4 text-ink-500">Merci {r.driverFirstName} ! Votre référence : <strong className="rounded-lg bg-ink-900 px-3 py-1 font-mono tracking-wider text-ivory-50">{r.reference}</strong></p>
      </div>

      <div className="mx-auto mt-12 grid max-w-4xl overflow-hidden rounded-[28px] border border-ink-900/10 bg-white shadow-lift md:grid-cols-[320px_1fr]">
        <VehicleImage src={r.vehicle.images[0]?.url} alt={name} sizes="320px" className="aspect-[4/3] md:aspect-auto md:h-full" />
        <div className="p-7 sm:p-9">
          <h2 className="display text-4xl">{name}</h2>
          <p className="text-sm text-ink-500">{r.vehicle.version} · Protection {r.insurance.name}</p>
          <ul className="mt-6 space-y-4 text-sm">
            <li className="flex gap-3"><CalendarClock className="mt-0.5 size-5 shrink-0 text-bronze-600" /><span><strong>Retrait</strong><br />{formatDateTime(r.startAt)}</span></li>
            <li className="flex gap-3"><MapPin className="mt-0.5 size-5 shrink-0 text-bronze-600" /><span>{r.pickupLocation.name}<br /><span className="text-ink-500">{r.pickupLocation.address}</span></span></li>
            <li className="flex gap-3"><CalendarClock className="mt-0.5 size-5 shrink-0 text-bronze-600" /><span><strong>Retour</strong><br />{formatDateTime(r.endAt)} · {r.returnLocation.name}</span></li>
          </ul>
          <p className="mt-6 flex items-baseline justify-between border-t border-ink-900/10 pt-5"><span className="font-bold">Total payé TTC</span><span className="text-3xl font-extrabold">{formatEUR(r.total)}</span></p>
        </div>
      </div>

      <div className="mx-auto mt-8 flex max-w-4xl flex-wrap justify-center gap-3">
        {r.invoice && <ButtonLink href={`/api/invoices/${r.reference}`} variant="primary" size="lg"><Download className="size-4" />Télécharger la facture (PDF)</ButtonLink>}
        <ButtonLink href={`/compte/reservations/${r.reference}`} variant="outline" size="lg">Gérer ma réservation</ButtonLink>
        <ButtonLink href="/vehicules" variant="ghost" size="lg">Continuer à explorer</ButtonLink>
      </div>
      <p className="mx-auto mt-8 flex max-w-xl items-start justify-center gap-2 text-center text-sm text-ink-500"><Mail className="mt-0.5 size-4 shrink-0" />{process.env.RESEND_API_KEY
        ? <>Un e-mail de confirmation a été envoyé à {r.driverEmail}.</>
        : process.env.NODE_ENV !== 'production'
          ? <>Un e-mail de confirmation a été envoyé à {r.driverEmail}. En développement local, il est consultable sur <Link href="/dev/emails" className="font-semibold text-bronze-700 underline">/dev/emails</Link>.</>
          : <>Retrouvez à tout moment votre réservation et sa facture dans votre espace client.</>}</p>
    </div>
  );
}

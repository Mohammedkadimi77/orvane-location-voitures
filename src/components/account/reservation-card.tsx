import Link from 'next/link';
import { ArrowRight, Download } from 'lucide-react';
import { RESERVATION_STATUS_LABELS, formatDateTime, formatEUR } from '@/lib/format';
import { Badge, statusTone } from '@/components/ui/misc';
import { VehicleImage } from '@/components/vehicle/vehicle-image';
import { buttonClass } from '@/components/ui/button';

export type ReservationRow = {
  reference: string; status: string; startAt: Date; endAt: Date; total: number; hasInvoice: boolean;
  vehicle: { name: string; image: string | null }; pickup: string;
};

export function ReservationCard({ r, priority = false }: { r: ReservationRow; priority?: boolean }) {
  return (
    <article className="grid overflow-hidden rounded-[var(--radius-card)] border border-ink-900/10 bg-white shadow-soft sm:grid-cols-[200px_1fr]">
      <VehicleImage src={r.vehicle.image} alt={r.vehicle.name} sizes="200px" priority={priority} className="aspect-[16/10] sm:aspect-auto sm:h-full" />
      <div className="flex flex-col p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div><h3 className="display text-2xl">{r.vehicle.name}</h3><p className="font-mono text-xs text-ink-500">{r.reference}</p></div>
          <Badge tone={statusTone(r.status)}>{RESERVATION_STATUS_LABELS[r.status]}</Badge>
        </div>
        <p className="mt-3 text-sm text-ink-600">{formatDateTime(r.startAt)} → {formatDateTime(r.endAt)}<span className="block text-ink-500">{r.pickup}</span></p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-ink-900/10 pt-4">
          <p className="text-lg font-extrabold">{formatEUR(r.total)}</p>
          <div className="flex gap-2">
            {r.hasInvoice && <a href={`/api/invoices/${r.reference}`} className={buttonClass({ variant: 'ghost', size: 'sm' })}><Download className="size-4" />Facture</a>}
            <Link href={`/compte/reservations/${r.reference}`} className={buttonClass({ variant: 'outline', size: 'sm' })}>Détails<ArrowRight className="size-4" /></Link>
          </div>
        </div>
      </div>
    </article>
  );
}

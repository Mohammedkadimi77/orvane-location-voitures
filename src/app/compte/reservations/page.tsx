import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarX } from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { toRow, userReservations } from '@/lib/queries/reservations';
import { ReservationCard } from '@/components/account/reservation-card';
import { EmptyState } from '@/components/ui/misc';
import { ButtonLink } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export const metadata: Metadata = { title: 'Mes réservations' };

const TABS = [['a-venir', 'À venir & en cours'], ['historique', 'Historique'], ['annulees', 'Annulées']] as const;

export default async function ReservationsPage({ searchParams }: { searchParams: Promise<{ onglet?: string }> }) {
  const user = await requireUser('/compte/reservations');
  const tab = (await searchParams).onglet ?? 'a-venir';
  const now = new Date();
  const all = await userReservations(user.id);
  const list = all.filter((r) => (tab === 'historique' ? r.status === 'COMPLETED' : tab === 'annulees' ? r.status === 'CANCELLED' : ['PENDING', 'CONFIRMED', 'ACTIVE'].includes(r.status) && r.endAt >= now))
    .sort((a, b) => (tab === 'a-venir' ? +a.startAt - +b.startAt : +b.startAt - +a.startAt));
  return (
    <div className="space-y-8">
      <header><p className="eyebrow">Mon espace</p><h1 className="display mt-2 text-5xl">Mes <em>réservations</em></h1></header>
      <nav aria-label="Filtrer les réservations" className="flex flex-wrap gap-2">
        {TABS.map(([k, l]) => <Link key={k} href={`?onglet=${k}`} aria-current={tab === k ? 'page' : undefined} className={cn('rounded-full px-4 py-2 text-sm font-semibold', tab === k ? 'bg-ink-900 text-ivory-50' : 'bg-white text-ink-600 shadow-soft hover:bg-ivory-50')}>{l}</Link>)}
      </nav>
      {list.length ? <div className="space-y-4">{list.map((r, i) => <ReservationCard key={r.id} r={toRow(r)} priority={i === 0} />)}</div> : (
        <EmptyState icon={<CalendarX className="size-6" />} title="Rien à afficher ici" action={<ButtonLink href="/vehicules">Parcourir les véhicules</ButtonLink>}>Aucune réservation dans cette catégorie pour le moment.</EmptyState>
      )}
    </div>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarCheck, Car, Euro, Heart, Plus } from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { toRow, userReservations } from '@/lib/queries/reservations';
import { ReservationCard } from '@/components/account/reservation-card';
import { Card, EmptyState } from '@/components/ui/misc';
import { ButtonLink } from '@/components/ui/button';
import { formatEUR } from '@/lib/format';

export const metadata: Metadata = { title: 'Mon espace' };

export default async function AccountHome({ searchParams }: { searchParams: Promise<{ acces?: string }> }) {
  const user = await requireUser('/compte');
  const sp = await searchParams;
  const [rows, favCount] = await Promise.all([userReservations(user.id), db.favorite.count({ where: { userId: user.id } })]);
  const now = new Date();
  const current = rows.filter((r) => r.status === 'ACTIVE' || (r.status === 'CONFIRMED' && r.startAt <= now && r.endAt >= now));
  const upcoming = rows.filter((r) => ['CONFIRMED', 'PENDING'].includes(r.status) && r.startAt > now).sort((a, b) => +a.startAt - +b.startAt);
  const done = rows.filter((r) => r.status === 'COMPLETED');
  const spent = rows.filter((r) => r.status !== 'CANCELLED').reduce((s, r) => s + r.total, 0);

  return (
    <div className="space-y-10">
      {sp.acces === 'refuse' && <p role="alert" className="rounded-xl bg-danger-100 px-4 py-3 text-sm font-medium text-danger-700">Accès refusé : cette section est réservée aux administrateurs.</p>}
      <header><p className="eyebrow">Mon espace</p><h1 className="display mt-2 text-5xl">Bonjour <em>{user.firstName}</em></h1></header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { icon: CalendarCheck, label: 'À venir', value: upcoming.length },
          { icon: Car, label: 'Locations terminées', value: done.length },
          { icon: Euro, label: 'Total dépensé', value: formatEUR(spent) },
          { icon: Heart, label: 'Favoris', value: favCount },
        ].map((s) => <Card key={s.label} className="p-5"><s.icon className="size-5 text-bronze-600" aria-hidden /><p className="mt-4 text-3xl font-extrabold">{s.value}</p><p className="text-sm text-ink-500">{s.label}</p></Card>)}
      </div>

      {current.length > 0 && <section aria-labelledby="enc"><h2 id="enc" className="display text-3xl">En cours</h2><div className="mt-5 space-y-4">{current.map((r, i) => <ReservationCard key={r.id} r={toRow(r)} priority={i === 0} />)}</div></section>}

      <section aria-labelledby="up">
        <div className="flex items-center justify-between"><h2 id="up" className="display text-3xl">Prochaines réservations</h2><Link href="/compte/reservations" className="text-sm font-bold text-bronze-700 underline underline-offset-4">Tout voir</Link></div>
        <div className="mt-5 space-y-4">
          {upcoming.length ? upcoming.slice(0, 2).map((r, i) => <ReservationCard key={r.id} r={toRow(r)} priority={!current.length && i === 0} />) : (
            <EmptyState icon={<CalendarCheck className="size-6" />} title="Aucune réservation à venir" action={<ButtonLink href="/vehicules"><Plus className="size-4" />Réserver un véhicule</ButtonLink>}>Votre prochaine escapade commence ici : choisissez un véhicule et vos dates.</EmptyState>
          )}
        </div>
      </section>
    </div>
  );
}

import type { Metadata } from 'next';
import { Heart } from 'lucide-react';
import { requireUser } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { toCard } from '@/lib/queries/vehicles';
import { VehicleCard } from '@/components/vehicle/vehicle-card';
import { EmptyState } from '@/components/ui/misc';
import { ButtonLink } from '@/components/ui/button';

export const metadata: Metadata = { title: 'Mes favoris' };

export default async function FavoritesPage() {
  const user = await requireUser('/compte/favoris');
  const favs = await db.favorite.findMany({
    where: { userId: user.id, vehicle: { status: 'ACTIVE' } }, orderBy: { createdAt: 'desc' },
    include: { vehicle: { include: { brand: true, category: true, images: { orderBy: { position: 'asc' }, take: 1 }, reviews: { select: { rating: true } } } } },
  });
  return (
    <div className="space-y-8">
      <header><p className="eyebrow">Mon espace</p><h1 className="display mt-2 text-5xl">Mes <em>favoris</em></h1></header>
      {favs.length ? (
        <div className="grid gap-6 sm:grid-cols-2 2xl:grid-cols-3">{favs.map((f) => <VehicleCard key={f.vehicleId} v={toCard(f.vehicle)} isFavorite />)}</div>
      ) : (
        <EmptyState icon={<Heart className="size-6" />} title="Aucun favori pour l’instant" action={<ButtonLink href="/vehicules">Explorer la flotte</ButtonLink>}>Touchez le cœur sur un véhicule pour le retrouver ici et le réserver plus tard.</EmptyState>
      )}
    </div>
  );
}

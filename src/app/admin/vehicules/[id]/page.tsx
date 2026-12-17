import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { db } from '@/lib/db';
import { deleteVehicleAction, updateVehicleAction } from '@/app/actions/admin';
import { VehicleForm } from '@/components/admin/vehicle-form';
import { ImageManager } from '@/components/admin/image-manager';
import { ActionButton } from '@/components/admin/action-button';
import { PageHeader } from '@/components/admin/ui';
import { Card } from '@/components/ui/misc';
import { ButtonLink } from '@/components/ui/button';

export const metadata = { title: 'Modifier le véhicule' };

export default async function EditVehicle({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ cree?: string }> }) {
  const { id } = await params;
  const { cree } = await searchParams;
  const [v, categories, brands] = await Promise.all([
    db.vehicle.findUnique({ where: { id }, include: { brand: true, images: { orderBy: { position: 'asc' } }, _count: { select: { reservations: true } } } }),
    db.vehicleCategory.findMany({ orderBy: { position: 'asc' } }), db.vehicleBrand.findMany({ orderBy: { name: 'asc' } }),
  ]);
  if (!v) notFound();
  return (
    <>
      <Link href="/admin/vehicules" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-ink-500 hover:text-ink-900"><ArrowLeft className="size-4" />Véhicules</Link>
      <PageHeader title={`${v.brand.name} ${v.model}`} subtitle={`${v.plate} · ${v._count.reservations} réservation(s)`} actions={
        <>
          {v.status === 'ACTIVE' && <ButtonLink href={`/vehicules/${v.slug}`} target="_blank" variant="outline" size="sm"><ExternalLink className="size-4" />Voir la fiche</ButtonLink>}
          <ActionButton variant="danger" confirm="Supprimer définitivement ce véhicule ? Cette action est irréversible." action={deleteVehicleAction.bind(null, v.id)}>Supprimer</ActionButton>
        </>
      } />
      {cree && <p role="status" className="mb-4 rounded-xl bg-success-100 px-4 py-3 text-sm font-medium text-success-700">Véhicule créé. Ajoutez maintenant ses photos.</p>}
      <Card className="mb-6 p-6 sm:p-8"><h2 className="mb-5 text-sm font-bold">Photos</h2><ImageManager vehicleId={v.id} images={v.images.map((i) => ({ id: i.id, url: i.url, alt: i.alt, credit: i.credit }))} /></Card>
      <Card className="p-6 sm:p-8">
        <VehicleForm action={updateVehicleAction.bind(null, v.id)} categories={categories} brands={brands.map((b) => b.name)} submitLabel="Enregistrer les modifications"
          values={{ brandName: v.brand.name, model: v.model, version: v.version ?? '', year: v.year, categoryId: v.categoryId, dailyPrice: v.dailyPrice / 100, deposit: v.deposit / 100, fuel: v.fuel, transmission: v.transmission, seats: v.seats, doors: v.doors, luggage: v.luggage, powerHp: v.powerHp, rangeKm: v.rangeKm ?? '', color: v.color, plate: v.plate, mileageKm: v.mileageKm, minAge: v.minAge, description: v.description, features: v.features.join('\n'), status: v.status, featured: v.featured }} />
      </Card>
    </>
  );
}

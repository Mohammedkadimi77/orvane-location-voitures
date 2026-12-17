import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { db } from '@/lib/db';
import { createVehicleAction } from '@/app/actions/admin';
import { VehicleForm } from '@/components/admin/vehicle-form';
import { PageHeader } from '@/components/admin/ui';
import { Card } from '@/components/ui/misc';

export const metadata = { title: 'Nouveau véhicule' };

export default async function NewVehicle() {
  const [categories, brands] = await Promise.all([db.vehicleCategory.findMany({ orderBy: { position: 'asc' } }), db.vehicleBrand.findMany({ orderBy: { name: 'asc' } })]);
  return (
    <>
      <Link href="/admin/vehicules" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-ink-500 hover:text-ink-900"><ArrowLeft className="size-4" />Véhicules</Link>
      <PageHeader title="Nouveau véhicule" subtitle="Les photos s’ajoutent après la création." />
      <Card className="p-6 sm:p-8"><VehicleForm action={createVehicleAction} categories={categories} brands={brands.map((b) => b.name)} submitLabel="Créer le véhicule" /></Card>
    </>
  );
}

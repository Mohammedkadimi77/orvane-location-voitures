import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { requireUser } from '@/lib/auth/session';
import { getBookingReferenceData, getVehicleBySlug } from '@/lib/queries/vehicles';
import { BookingWizard } from '@/components/booking/booking-wizard';
import { utcToZoned } from '@/lib/dates';

export const metadata: Metadata = { title: 'Réservation', robots: { index: false } };

export default async function ReservationPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const qs = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (v ? [[k, v]] : [])));
  const session = await requireUser(`/reservation?${qs}`);
  const vehicle = sp.v ? await getVehicleBySlug(sp.v) : null;
  if (!vehicle || vehicle.status !== 'ACTIVE') redirect('/vehicules');

  const [ref, profile] = await Promise.all([getBookingReferenceData(), db.user.findUniqueOrThrow({ where: { id: session.id } })]);
  return (
    <BookingWizard
      vehicle={{
        id: vehicle.id, slug: vehicle.slug, name: `${vehicle.brand.name} ${vehicle.model}`, version: vehicle.version, image: vehicle.images[0]?.url ?? null,
        category: vehicle.category.name, dailyPrice: vehicle.dailyPrice, deposit: vehicle.deposit, fuel: vehicle.fuel, transmission: vehicle.transmission,
        seats: vehicle.seats, minAge: vehicle.minAge,
      }}
      locations={ref.locations.map((l) => ({ id: l.id, name: l.name, city: l.city, address: l.address, hours: l.hours, type: l.type }))}
      insurances={ref.insurances.map((i) => ({ id: i.id, name: i.name, description: i.description, dailyPrice: i.dailyPrice, deductible: i.deductible, coverage: i.coverage, recommended: i.recommended }))}
      extras={ref.extras.map((e) => ({ id: e.id, name: e.name, description: e.description, price: e.price, pricingType: e.pricingType, maxQuantity: e.maxQuantity }))}
      initial={{ retrait: sp.retrait, retour: sp.retour, du: sp.du, au: sp.au, hdu: sp.hdu, hau: sp.hau, ass: sp.ass }}
      driverDefaults={{
        firstName: profile.firstName, lastName: profile.lastName, email: profile.email, phone: profile.phone ?? '',
        birthDate: profile.birthDate ? utcToZoned(profile.birthDate).date : '', license: profile.licenseNumber ?? '',
      }}
    />
  );
}

import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { utcToZoned } from '@/lib/dates';
import { Card } from '@/components/ui/misc';
import { ProfileForm } from '@/components/account/profile-forms';

export const metadata: Metadata = { title: 'Mon profil' };

export default async function ProfilePage() {
  const s = await requireUser('/compte/profil');
  const u = await db.user.findUniqueOrThrow({ where: { id: s.id } });
  return (
    <div className="space-y-8">
      <header><p className="eyebrow">Mon espace</p><h1 className="display mt-2 text-5xl">Mon <em>profil</em></h1></header>
      <Card className="p-6 sm:p-8">
        <ProfileForm user={{ firstName: u.firstName, lastName: u.lastName, email: u.email, phone: u.phone ?? '', birthDate: u.birthDate ? utcToZoned(u.birthDate).date : '', licenseNumber: u.licenseNumber ?? '' }} />
      </Card>
    </div>
  );
}

import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { Card } from '@/components/ui/misc';
import { DeleteAccountForm, PasswordForm, PreferencesForm } from '@/components/account/profile-forms';

export const metadata: Metadata = { title: 'Paramètres du compte' };

export default async function SettingsPage() {
  const s = await requireUser('/compte/parametres');
  const u = await db.user.findUniqueOrThrow({ where: { id: s.id }, select: { marketingOptIn: true } });
  return (
    <div className="space-y-8">
      <header><p className="eyebrow">Mon espace</p><h1 className="display mt-2 text-5xl"><em>Paramètres</em></h1></header>
      <Card className="p-6 sm:p-8"><h2 className="display text-2xl">Mot de passe</h2><div className="mt-5"><PasswordForm /></div></Card>
      <Card className="p-6 sm:p-8"><h2 className="display text-2xl">Communications</h2><div className="mt-5"><PreferencesForm marketing={u.marketingOptIn} /></div></Card>
      <Card className="border-danger-700/20 p-6 sm:p-8"><h2 className="display text-2xl text-danger-700">Supprimer le compte</h2><div className="mt-5"><DeleteAccountForm /></div></Card>
    </div>
  );
}

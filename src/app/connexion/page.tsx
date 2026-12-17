import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser, safeNext } from '@/lib/auth/session';
import { AuthShell } from '@/components/auth/auth-shell';
import { LoginForm } from '@/components/auth/forms';

/** Identifiants de démo : affichés en local, et en ligne seulement si SHOW_DEMO_CREDENTIALS=true. */
const showDemo = process.env.NODE_ENV !== 'production' || process.env.SHOW_DEMO_CREDENTIALS === 'true';

export const metadata: Metadata = { title: 'Connexion', robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; reinitialise?: string }> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  if (user) redirect(safeNext(sp.next, user.role === 'ADMIN' ? '/admin' : '/compte'));
  return (
    <AuthShell title={<>Bon <em>retour</em></>} subtitle="Connectez-vous pour gérer vos réservations." footer={<>Pas encore de compte ? <Link href={`/inscription${sp.next ? `?next=${encodeURIComponent(sp.next)}` : ''}`} className="font-bold text-bronze-700 underline underline-offset-4">Créer un compte</Link></>}>
      {sp.reinitialise && <p role="status" className="mb-5 rounded-xl bg-success-100 px-4 py-3 text-sm font-medium text-success-700">Mot de passe modifié. Vous pouvez vous connecter.</p>}
      <LoginForm next={sp.next} />
      {showDemo && <p className="mt-8 rounded-2xl bg-ivory-200/70 p-4 text-xs leading-5 text-ink-600"><strong>Comptes de démonstration</strong> — client : camille.dupont@example.com / Client#Orvane2026 · administrateur : admin@orvane.fr / Admin#Orvane2026</p>}
    </AuthShell>
  );
}

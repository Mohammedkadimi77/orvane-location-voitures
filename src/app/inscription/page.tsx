import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser, safeNext } from '@/lib/auth/session';
import { AuthShell } from '@/components/auth/auth-shell';
import { RegisterForm } from '@/components/auth/forms';

export const metadata: Metadata = { title: 'Créer un compte', robots: { index: false } };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams;
  if (await getCurrentUser()) redirect(safeNext(sp.next));
  return (
    <AuthShell title={<>Rejoignez <em>ORVANE</em></>} subtitle="Un compte pour réserver en quelques clics et retrouver vos factures." footer={<>Déjà inscrit ? <Link href="/connexion" className="font-bold text-bronze-700 underline underline-offset-4">Se connecter</Link></>}>
      <RegisterForm next={sp.next} />
    </AuthShell>
  );
}

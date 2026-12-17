import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthShell } from '@/components/auth/auth-shell';
import { ForgotForm } from '@/components/auth/forms';

export const metadata: Metadata = { title: 'Mot de passe oublié', robots: { index: false } };

export default function ForgotPage() {
  return (
    <AuthShell title={<>Mot de passe <em>oublié</em></>} subtitle="Saisissez votre adresse e-mail : nous vous envoyons un lien valable 1 heure." footer={<Link href="/connexion" className="font-bold text-bronze-700 underline underline-offset-4">Retour à la connexion</Link>}>
      <ForgotForm />
    </AuthShell>
  );
}

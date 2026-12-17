import type { Metadata } from 'next';
import { createHash } from 'node:crypto';
import Link from 'next/link';
import { db } from '@/lib/db';
import { AuthShell } from '@/components/auth/auth-shell';
import { ResetForm } from '@/components/auth/forms';

export const metadata: Metadata = { title: 'Nouveau mot de passe', robots: { index: false } };

export default async function ResetPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const rec = await db.passwordResetToken.findUnique({ where: { tokenHash: createHash('sha256').update(token).digest('hex') } });
  const valid = rec && !rec.usedAt && rec.expiresAt > new Date();
  return (
    <AuthShell title={<>Nouveau <em>mot de passe</em></>}>
      {valid ? <ResetForm token={token} /> : (
        <div className="rounded-2xl bg-danger-100 p-5 text-sm text-danger-700"><p className="font-bold">Ce lien n’est plus valide.</p><p className="mt-1">Il a expiré ou a déjà été utilisé.</p><Link href="/mot-de-passe-oublie" className="mt-3 inline-block font-bold underline">Faire une nouvelle demande</Link></div>
      )}
    </AuthShell>
  );
}

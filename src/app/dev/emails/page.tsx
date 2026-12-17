import { notFound } from 'next/navigation';
import { listMails } from '@/lib/mail';
import { requireAdminOrDev } from '@/lib/auth/dev';
import { formatDateTime } from '@/lib/format';

export const metadata = { title: 'Aperçu des e-mails (développement)', robots: { index: false } };

/** Boîte d'envoi locale : visible uniquement hors production. */
export default async function DevEmails() {
  if (process.env.NODE_ENV === 'production') notFound();
  await requireAdminOrDev();
  const mails = await listMails();
  return (
    <div className="container-x pt-32 pb-24">
      <p className="eyebrow">Développement</p>
      <h1 className="display mt-2 text-5xl">E-mails <em>envoyés</em></h1>
      <p className="mt-3 max-w-xl text-sm text-ink-500">Sans fournisseur SMTP configuré, les messages sont enregistrés localement (dossier <code>.mail-outbox</code>) et affichés ici.</p>
      {mails.length === 0 && <p className="mt-10 rounded-2xl border border-dashed border-ink-900/20 p-10 text-center text-ink-500">Aucun e-mail pour le moment.</p>}
      <ul className="mt-10 space-y-8">
        {mails.slice(0, 20).map((m) => (
          <li key={m.id} className="overflow-hidden rounded-2xl border border-ink-900/10 bg-white shadow-soft">
            <div className="border-b border-ink-900/10 bg-ivory-100 px-5 py-3 text-sm"><strong>{m.subject}</strong><span className="ml-3 text-ink-500">à {m.to} · {formatDateTime(m.sentAt)}</span></div>
            <iframe title={m.subject} sandbox="" srcDoc={m.html} className="h-[420px] w-full bg-white" />
          </li>
        ))}
      </ul>
    </div>
  );
}

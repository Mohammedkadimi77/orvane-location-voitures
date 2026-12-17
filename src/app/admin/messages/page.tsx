import Link from 'next/link';
import type { MessageStatus } from '@prisma/client';
import { Inbox, Mail } from 'lucide-react';
import { db } from '@/lib/db';
import { deleteMessageAction, setMessageStatusAction } from '@/app/actions/admin';
import { ActionButton } from '@/components/admin/action-button';
import { PageHeader } from '@/components/admin/ui';
import { Badge, Card, EmptyState, statusTone } from '@/components/ui/misc';
import { MESSAGE_STATUS_LABELS, formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';

export const metadata = { title: 'Messages' };

export default async function AdminMessages({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  const { statut } = await searchParams;
  const filter = statut && statut in MESSAGE_STATUS_LABELS ? (statut as MessageStatus) : undefined;
  const messages = await db.contactMessage.findMany({ where: filter ? { status: filter } : { status: { not: 'ARCHIVED' } }, orderBy: { createdAt: 'desc' } });
  return (
    <>
      <PageHeader title="Messages clients" subtitle="Demandes reçues via le formulaire de contact" />
      <nav className="mb-5 flex flex-wrap gap-2" aria-label="Filtrer">
        {[['', 'Boîte de réception'], ['NEW', 'Nouveaux'], ['READ', 'Lus'], ['ARCHIVED', 'Archivés']].map(([k, l]) => <Link key={k} href={k ? `?statut=${k}` : '?'} className={cn('rounded-full px-4 py-2 text-sm font-semibold', (statut ?? '') === k ? 'bg-ink-900 text-ivory-50' : 'bg-white shadow-soft')}>{l}</Link>)}
      </nav>
      {messages.length === 0 ? <EmptyState icon={<Inbox className="size-6" />} title="Aucun message">Rien dans cette vue pour le moment.</EmptyState> : (
        <div className="space-y-4">
          {messages.map((m) => (
            <Card key={m.id} className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><p className="font-bold">{m.subject}</p><p className="text-sm text-ink-500">{m.name} · {m.email} · {formatDateTime(m.createdAt)}</p></div>
                <Badge tone={statusTone(m.status)}>{MESSAGE_STATUS_LABELS[m.status]}</Badge>
              </div>
              <p className="mt-4 text-sm leading-6 whitespace-pre-line text-ink-700">{m.message}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`} className="inline-flex h-9 items-center gap-2 rounded-full bg-ink-900 px-4 text-[13px] font-semibold text-ivory-50"><Mail className="size-4" />Répondre</a>
                {m.status !== 'READ' && <ActionButton action={setMessageStatusAction.bind(null, m.id, 'READ')}>Marquer comme lu</ActionButton>}
                {m.status !== 'ARCHIVED' && <ActionButton action={setMessageStatusAction.bind(null, m.id, 'ARCHIVED')}>Archiver</ActionButton>}
                <ActionButton variant="ghost" confirm="Supprimer définitivement ce message ?" action={deleteMessageAction.bind(null, m.id)}>Supprimer</ActionButton>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}

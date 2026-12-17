import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { setUserActiveAction, setUserRoleAction } from '@/app/actions/admin';
import { ActionButton } from '@/components/admin/action-button';
import { PageHeader, Stat, Table, td } from '@/components/admin/ui';
import { Badge, Card, statusTone } from '@/components/ui/misc';
import { RESERVATION_STATUS_LABELS, formatDate, formatDateTime, formatEUR } from '@/lib/format';

export const metadata = { title: 'Client' };

export default async function AdminClient({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [u, me] = await Promise.all([
    db.user.findUnique({ where: { id }, include: { reservations: { include: { vehicle: { include: { brand: true } } }, orderBy: { startAt: 'desc' } }, favorites: true } }),
    getCurrentUser(),
  ]);
  if (!u) notFound();
  const spent = u.reservations.filter((r) => r.status !== 'CANCELLED').reduce((s, r) => s + r.total, 0);
  const self = me?.id === u.id;
  return (
    <>
      <Link href="/admin/clients" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-ink-500 hover:text-ink-900"><ArrowLeft className="size-4" />Clients</Link>
      <PageHeader title={`${u.firstName} ${u.lastName}`} subtitle={u.email} actions={!self && (
        <>
          <ActionButton action={setUserActiveAction.bind(null, u.id, !u.isActive)} variant={u.isActive ? 'danger' : 'primary'} confirm={u.isActive ? 'Désactiver ce compte ? Le client ne pourra plus se connecter.' : undefined}>{u.isActive ? 'Désactiver le compte' : 'Réactiver le compte'}</ActionButton>
          <ActionButton action={setUserRoleAction.bind(null, u.id, u.role === 'ADMIN' ? 'CUSTOMER' : 'ADMIN')} confirm="Modifier les droits de ce compte ?">{u.role === 'ADMIN' ? 'Retirer les droits admin' : 'Promouvoir administrateur'}</ActionButton>
        </>
      )} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Réservations" value={String(u.reservations.length)} />
        <Stat label="Total dépensé" value={formatEUR(spent)} />
        <Stat label="Favoris" value={String(u.favorites.length)} />
        <Stat label="Client depuis" value={formatDate(u.createdAt)} sub={<>Rôle : {u.role === 'ADMIN' ? 'Administrateur' : 'Client'} · {u.isActive ? 'actif' : 'désactivé'}</>} />
      </div>
      <Card className="mt-6 p-6 text-sm"><dl className="grid gap-4 sm:grid-cols-3"><div><dt className="text-xs text-ink-500">Téléphone</dt><dd className="font-semibold">{u.phone ?? '—'}</dd></div><div><dt className="text-xs text-ink-500">Date de naissance</dt><dd className="font-semibold">{u.birthDate ? formatDate(u.birthDate) : '—'}</dd></div><div><dt className="text-xs text-ink-500">Permis</dt><dd className="font-semibold">{u.licenseNumber ?? '—'}</dd></div></dl></Card>
      <h2 className="mt-8 mb-4 text-sm font-bold">Historique des réservations</h2>
      <Table head={['Référence', 'Véhicule', 'Période', 'Statut', 'Total']}>
        {u.reservations.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-ink-500">Aucune réservation.</td></tr>}
        {u.reservations.map((r) => <tr key={r.id}><td className={td}><Link href={`/admin/reservations/${r.reference}`} className="font-mono font-semibold hover:underline">{r.reference}</Link></td><td className={td}>{r.vehicle.brand.name} {r.vehicle.model}</td><td className={td}>{formatDateTime(r.startAt)} → {formatDateTime(r.endAt)}</td><td className={td}><Badge tone={statusTone(r.status)}>{RESERVATION_STATUS_LABELS[r.status]}</Badge></td><td className={`${td} font-bold`}>{formatEUR(r.total)}</td></tr>)}
      </Table>
    </>
  );
}

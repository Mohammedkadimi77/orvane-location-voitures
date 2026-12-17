import Link from 'next/link';
import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { ExportLink, FilterBar, PageHeader, Pager, Table, filterInput, td } from '@/components/admin/ui';
import { Badge } from '@/components/ui/misc';
import { Button } from '@/components/ui/button';
import { formatDate, formatEUR } from '@/lib/format';

export const metadata = { title: 'Clients' };
const SIZE = 20;

export default async function AdminClients({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const q = sp.q?.trim();
  const where: Prisma.UserWhereInput = {
    ...(sp.role === 'ADMIN' || sp.role === 'CUSTOMER' ? { role: sp.role } : {}),
    ...(q ? { OR: [{ email: { contains: q, mode: 'insensitive' } }, { lastName: { contains: q, mode: 'insensitive' } }, { firstName: { contains: q, mode: 'insensitive' } }] } : {}),
  };
  const [total, users] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * SIZE, take: SIZE, include: { reservations: { where: { status: { not: 'CANCELLED' } }, select: { total: true } } } }),
  ]);
  return (
    <>
      <PageHeader title="Clients" subtitle={`${total} compte(s)`} actions={<ExportLink type="clients" />} />
      <FilterBar>
        <label className="text-xs font-semibold text-ink-500">Recherche<input name="q" defaultValue={q} placeholder="Nom ou e-mail" className={`${filterInput} mt-1 block w-64`} /></label>
        <label className="text-xs font-semibold text-ink-500">Rôle<select name="role" defaultValue={sp.role ?? ''} className={`${filterInput} mt-1 block`}><option value="">Tous</option><option value="CUSTOMER">Clients</option><option value="ADMIN">Administrateurs</option></select></label>
        <Button type="submit" size="sm">Filtrer</Button>
      </FilterBar>
      <Table head={['Nom', 'E-mail', 'Inscription', 'Réservations', 'Total dépensé', 'Statut']}>
        {users.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-ink-500">Aucun compte trouvé.</td></tr>}
        {users.map((u) => (
          <tr key={u.id} className="hover:bg-ivory-50">
            <td className={td}><Link href={`/admin/clients/${u.id}`} className="font-semibold hover:underline">{u.firstName} {u.lastName}</Link>{u.role === 'ADMIN' && <Badge tone="dark" className="ml-2">Admin</Badge>}</td>
            <td className={td}>{u.email}</td>
            <td className={td}>{formatDate(u.createdAt)}</td>
            <td className={td}>{u.reservations.length}</td>
            <td className={`${td} font-bold`}>{formatEUR(u.reservations.reduce((s, r) => s + r.total, 0))}</td>
            <td className={td}><Badge tone={u.isActive ? 'success' : 'danger'}>{u.isActive ? 'Actif' : 'Désactivé'}</Badge></td>
          </tr>
        ))}
      </Table>
      <Pager page={page} pages={Math.ceil(total / SIZE)} href={(n) => `?${new URLSearchParams({ ...(q ? { q } : {}), ...(sp.role ? { role: sp.role } : {}), page: String(n) })}`} />
    </>
  );
}

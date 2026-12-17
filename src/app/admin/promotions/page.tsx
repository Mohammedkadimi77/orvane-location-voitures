import { db } from '@/lib/db';
import { deletePromotionAction } from '@/app/actions/admin';
import { ActionButton } from '@/components/admin/action-button';
import { PromotionDialog } from '@/components/admin/forms';
import { PageHeader, Table, td } from '@/components/admin/ui';
import { Badge } from '@/components/ui/misc';
import { formatDate, formatEUR } from '@/lib/format';
import { utcToZoned } from '@/lib/dates';

export const metadata = { title: 'Codes promo' };

export default async function AdminPromotions() {
  const promos = await db.promotion.findMany({ orderBy: [{ active: 'desc' }, { endsAt: 'desc' }], include: { _count: { select: { reservations: true } } } });
  const now = new Date();
  return (
    <>
      <PageHeader title="Codes promotionnels" subtitle="Créez, planifiez et suivez vos offres." actions={<PromotionDialog />} />
      <Table head={['Code', 'Offre', 'Remise', 'Validité', 'Utilisations', 'Statut', '']}>
        {promos.map((p) => {
          const live = p.active && p.startsAt <= now && p.endsAt >= now;
          return (
            <tr key={p.id} className="hover:bg-ivory-50">
              <td className={`${td} font-mono font-bold`}>{p.code}</td>
              <td className={td}>{p.label}{p.highlight && <Badge tone="bronze" className="ml-2">Mis en avant</Badge>}<span className="block text-xs text-ink-500">{p.minDays > 1 ? `Dès ${p.minDays} jours` : 'Sans minimum'}</span></td>
              <td className={`${td} font-bold`}>{p.type === 'PERCENT' ? `-${p.value} %` : `-${formatEUR(p.value)}`}</td>
              <td className={td}>{formatDate(p.startsAt)} → {formatDate(p.endsAt)}</td>
              <td className={td}>{p.usedCount}{p.maxUses ? ` / ${p.maxUses}` : ''}</td>
              <td className={td}><Badge tone={live ? 'success' : p.active ? 'warning' : 'neutral'}>{live ? 'En cours' : p.active ? (p.startsAt > now ? 'Programmé' : 'Expiré') : 'Inactif'}</Badge></td>
              <td className={`${td} text-right whitespace-nowrap`}>
                <PromotionDialog promo={{ id: p.id, code: p.code, label: p.label, description: p.description, type: p.type, value: p.value, minDays: p.minDays, startsAt: utcToZoned(p.startsAt).date, endsAt: utcToZoned(p.endsAt).date, maxUses: p.maxUses, active: p.active, highlight: p.highlight }} />
                <ActionButton variant="ghost" confirm={`Supprimer le code ${p.code} ?`} action={deletePromotionAction.bind(null, p.id)}>Supprimer</ActionButton>
              </td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}

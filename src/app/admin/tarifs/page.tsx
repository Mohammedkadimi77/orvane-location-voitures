import { db } from '@/lib/db';
import { PageHeader } from '@/components/admin/ui';
import { AdjustForm, PricesForm } from '@/components/admin/forms';
import { Card } from '@/components/ui/misc';

export const metadata = { title: 'Tarifs' };
const input = 'h-10 w-28 rounded-xl border border-ink-900/15 px-3 text-right text-sm font-semibold';

export default async function AdminPricing() {
  const [categories, insurances, extras] = await Promise.all([
    db.vehicleCategory.findMany({ orderBy: { position: 'asc' }, include: { vehicles: { include: { brand: true }, orderBy: { dailyPrice: 'asc' } } } }),
    db.insurance.findMany({ orderBy: { position: 'asc' } }), db.extra.findMany({ orderBy: { name: 'asc' } }),
  ]);
  return (
    <>
      <PageHeader title="Tarifs" subtitle="Prix journaliers TTC, protections et options. Les remises longue durée (-5 % dès 3 j, -10 % dès 7 j, -20 % dès 28 j) s’appliquent automatiquement." />
      <Card className="mb-6 p-6"><h2 className="mb-4 text-sm font-bold">Ajustement global</h2><AdjustForm categories={categories.map((c) => ({ id: c.id, name: c.name }))} /></Card>
      <PricesForm>
        <div className="grid gap-6 xl:grid-cols-2">
          {categories.map((c) => (
            <Card key={c.id} className="p-6">
              <h2 className="mb-4 text-sm font-bold">{c.name}</h2>
              <ul className="divide-y divide-ink-900/10">{c.vehicles.map((v) => (
                <li key={v.id} className="flex items-center justify-between gap-3 py-2 text-sm"><label htmlFor={`v-${v.id}`}>{v.brand.name} {v.model}{v.status === 'INACTIVE' && <span className="ml-2 text-xs text-ink-500">(inactif)</span>}</label><span className="flex items-center gap-2"><input id={`v-${v.id}`} name={`v:${v.id}`} type="number" step="1" min="1" defaultValue={v.dailyPrice / 100} className={input} /><span className="text-xs text-ink-500">€/j</span></span></li>
              ))}</ul>
            </Card>
          ))}
          <Card className="p-6">
            <h2 className="mb-4 text-sm font-bold">Protections (par jour)</h2>
            <ul className="divide-y divide-ink-900/10">{insurances.map((i) => <li key={i.id} className="flex items-center justify-between py-2 text-sm"><label htmlFor={`i-${i.id}`}>{i.name}</label><span className="flex items-center gap-2"><input id={`i-${i.id}`} name={`i:${i.id}`} type="number" step="0.5" min="0" defaultValue={i.dailyPrice / 100} className={input} /><span className="text-xs text-ink-500">€/j</span></span></li>)}</ul>
            <h2 className="mt-8 mb-4 text-sm font-bold">Options</h2>
            <ul className="divide-y divide-ink-900/10">{extras.map((e) => <li key={e.id} className="flex items-center justify-between py-2 text-sm"><label htmlFor={`e-${e.id}`}>{e.name}</label><span className="flex items-center gap-2"><input id={`e-${e.id}`} name={`e:${e.id}`} type="number" step="0.5" min="0" defaultValue={e.price / 100} className={input} /><span className="w-14 text-xs text-ink-500">{e.pricingType === 'PER_DAY' ? '€/j' : '€/loc.'}</span></span></li>)}</ul>
          </Card>
        </div>
      </PricesForm>
    </>
  );
}

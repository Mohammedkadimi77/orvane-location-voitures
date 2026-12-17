'use client';
import { useActionState, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, Plus } from 'lucide-react';
import { adjustCategoryPricesAction, saveMaintenanceAction, savePromotionAction, updatePricesAction } from '@/app/actions/admin';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Checkbox, FormMessage, SelectField, TextArea, TextField } from '@/components/ui/form';
import type { ActionState } from '@/lib/actions';
import type { ReactNode } from 'react';

function useRefreshOnSuccess(state: ActionState, after?: () => void) {
  const router = useRouter();
  useEffect(() => { if (state.ok) { router.refresh(); after?.(); } }, [state]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function PricesForm({ children }: { children: ReactNode }) {
  const [state, action, pending] = useActionState(updatePricesAction, { ok: false });
  useRefreshOnSuccess(state);
  return (
    <form action={action}>
      {children}
      <div className="sticky bottom-4 mt-6 flex items-center gap-4 rounded-2xl bg-ink-900 p-3 pl-5 text-ivory-50 shadow-lift">
        <p className="flex-1 text-sm">Modifiez les montants puis enregistrez (en euros TTC).</p>
        <FormMessage state={state} />
        <Button type="submit" variant="accent" loading={pending}>Enregistrer les tarifs</Button>
      </div>
    </form>
  );
}

export function AdjustForm({ categories }: { categories: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(adjustCategoryPricesAction, { ok: false });
  useRefreshOnSuccess(state);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3" onSubmit={(e) => { if (!confirm('Appliquer cet ajustement à tous les véhicules concernés ?')) e.preventDefault(); }}>
      <SelectField name="categoryId" label="Catégorie" wrapperClassName="w-56"><option value="">Toute la flotte</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</SelectField>
      <TextField name="percent" type="number" step="1" label="Variation (%)" placeholder="+10 ou -5" wrapperClassName="w-40" />
      <Button type="submit" loading={pending}>Appliquer</Button>
      <FormMessage state={state} />
    </form>
  );
}

type Promo = { id: string; code: string; label: string; description: string; type: string; value: number; minDays: number; startsAt: string; endsAt: string; maxUses: number | null; active: boolean; highlight: boolean };

export function PromotionDialog({ promo }: { promo?: Promo }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(savePromotionAction.bind(null, promo?.id ?? null), { ok: false });
  useRefreshOnSuccess(state, () => setOpen(false));
  const e = (k: string) => state.fieldErrors?.[k]?.[0];
  return (
    <>
      {promo ? <Button variant="ghost" size="sm" onClick={() => setOpen(true)}><Pencil className="size-4" />Modifier</Button> : <Button size="sm" onClick={() => setOpen(true)}><Plus className="size-4" />Nouveau code</Button>}
      <Dialog open={open} onClose={() => setOpen(false)} title={promo ? `Modifier ${promo.code}` : 'Nouveau code promo'} className="max-w-2xl">
        <form action={action} className="grid gap-4 sm:grid-cols-2" noValidate>
          <TextField name="code" label="Code" defaultValue={promo?.code} error={e('code')} className="font-mono uppercase" />
          <TextField name="label" label="Libellé" defaultValue={promo?.label} error={e('label')} />
          <TextArea wrapperClassName="sm:col-span-2" name="description" label="Description" defaultValue={promo?.description} error={e('description')} className="min-h-20" />
          <SelectField name="type" label="Type" defaultValue={promo?.type ?? 'PERCENT'}><option value="PERCENT">Pourcentage</option><option value="FIXED">Montant fixe (€)</option></SelectField>
          <TextField name="value" type="number" step="0.01" label="Valeur (% ou €)" defaultValue={promo ? (promo.type === 'FIXED' ? promo.value / 100 : promo.value) : ''} error={e('value')} />
          <TextField name="startsAt" type="date" label="Début" defaultValue={promo?.startsAt} error={e('startsAt')} />
          <TextField name="endsAt" type="date" label="Fin" defaultValue={promo?.endsAt} error={e('endsAt')} />
          <TextField name="minDays" type="number" label="Durée minimale (jours)" defaultValue={promo?.minDays ?? 1} error={e('minDays')} />
          <TextField name="maxUses" type="number" label="Utilisations max." hint="Vide = illimité" defaultValue={promo?.maxUses ?? ''} error={e('maxUses')} />
          <Checkbox name="active" defaultChecked={promo?.active ?? true} label="Actif" />
          <Checkbox name="highlight" defaultChecked={promo?.highlight} label="Mis en avant sur le site" />
          <div className="space-y-3 sm:col-span-2"><FormMessage state={state} /><Button type="submit" loading={pending}>Enregistrer</Button></div>
        </form>
      </Dialog>
    </>
  );
}

type Mnt = { id: string; vehicleId: string; type: string; startsAt: string; endsAt: string; cost: number; notes: string | null; status: string };

export function MaintenanceDialog({ record, vehicles }: { record?: Mnt; vehicles: { id: string; name: string }[] }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(saveMaintenanceAction.bind(null, record?.id ?? null), { ok: false });
  useRefreshOnSuccess(state, () => setOpen(false));
  const e = (k: string) => state.fieldErrors?.[k]?.[0];
  return (
    <>
      {record ? <Button variant="ghost" size="sm" onClick={() => setOpen(true)}><Pencil className="size-4" />Modifier</Button> : <Button size="sm" onClick={() => setOpen(true)}><Plus className="size-4" />Planifier une intervention</Button>}
      <Dialog open={open} onClose={() => setOpen(false)} title={record ? 'Modifier l’intervention' : 'Nouvelle intervention'} className="max-w-2xl">
        <form action={action} className="grid gap-4 sm:grid-cols-2" noValidate>
          <SelectField wrapperClassName="sm:col-span-2" name="vehicleId" label="Véhicule" defaultValue={record?.vehicleId}>{vehicles.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</SelectField>
          <TextField name="type" label="Type d’intervention" defaultValue={record?.type} placeholder="Révision, pneus, carrosserie…" error={e('type')} />
          <SelectField name="status" label="Statut" defaultValue={record?.status ?? 'PLANNED'}><option value="PLANNED">Planifiée</option><option value="IN_PROGRESS">En cours</option><option value="DONE">Terminée</option></SelectField>
          <TextField name="startsAt" type="date" label="Début" defaultValue={record?.startsAt} error={e('startsAt')} />
          <TextField name="endsAt" type="date" label="Fin" defaultValue={record?.endsAt} error={e('endsAt')} />
          <TextField name="cost" type="number" step="0.01" label="Coût (€)" defaultValue={record ? record.cost / 100 : 0} error={e('cost')} />
          <TextArea wrapperClassName="sm:col-span-2" name="notes" label="Notes" defaultValue={record?.notes ?? ''} className="min-h-20" />
          <p className="text-xs text-ink-500 sm:col-span-2">Une intervention non terminée rend le véhicule indisponible à la réservation sur la période.</p>
          <div className="space-y-3 sm:col-span-2"><FormMessage state={state} /><Button type="submit" loading={pending}>Enregistrer</Button></div>
        </form>
      </Dialog>
    </>
  );
}

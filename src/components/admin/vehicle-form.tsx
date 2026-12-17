'use client';
import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox, FormMessage, SelectField, TextArea, TextField } from '@/components/ui/form';
import { FUEL_LABELS, TRANSMISSION_LABELS } from '@/lib/format';
import type { ActionState } from '@/lib/actions';

export type VehicleFormValues = {
  brandName: string; model: string; version: string; year: number; categoryId: string; dailyPrice: number; deposit: number;
  fuel: string; transmission: string; seats: number; doors: number; luggage: number; powerHp: number; rangeKm: number | '';
  color: string; plate: string; mileageKm: number; minAge: number; description: string; features: string; status: string; featured: boolean;
};

export function VehicleForm({ action, values, categories, brands, submitLabel }: {
  action: (s: ActionState, f: FormData) => Promise<ActionState>;
  values?: VehicleFormValues; categories: { id: string; name: string }[]; brands: string[]; submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, { ok: false });
  const e = (k: string) => state.fieldErrors?.[k]?.[0];
  const v = values;
  return (
    <form action={formAction} className="space-y-8" noValidate>
      <fieldset className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <legend className="mb-4 text-sm font-bold">Identification</legend>
        <TextField name="brandName" label="Marque" list="brands" defaultValue={v?.brandName} error={e('brandName')} />
        <datalist id="brands">{brands.map((b) => <option key={b} value={b} />)}</datalist>
        <TextField name="model" label="Modèle" defaultValue={v?.model} error={e('model')} />
        <TextField name="version" label="Version / finition" defaultValue={v?.version} error={e('version')} />
        <TextField name="year" label="Année" type="number" defaultValue={v?.year ?? new Date().getFullYear()} error={e('year')} />
        <SelectField name="categoryId" label="Catégorie" defaultValue={v?.categoryId} error={e('categoryId')}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</SelectField>
        <TextField name="plate" label="Immatriculation" defaultValue={v?.plate} placeholder="AB-123-CD" error={e('plate')} />
        <TextField name="color" label="Couleur" defaultValue={v?.color} error={e('color')} />
        <TextField name="mileageKm" label="Kilométrage" type="number" defaultValue={v?.mileageKm ?? 0} error={e('mileageKm')} />
      </fieldset>
      <fieldset className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <legend className="mb-4 text-sm font-bold">Caractéristiques</legend>
        <SelectField name="fuel" label="Énergie" defaultValue={v?.fuel ?? 'PETROL'}>{Object.entries(FUEL_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</SelectField>
        <SelectField name="transmission" label="Boîte" defaultValue={v?.transmission ?? 'AUTOMATIC'}>{Object.entries(TRANSMISSION_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</SelectField>
        <TextField name="powerHp" label="Puissance (ch)" type="number" defaultValue={v?.powerHp} error={e('powerHp')} />
        <TextField name="rangeKm" label="Autonomie électrique (km)" type="number" defaultValue={v?.rangeKm ?? ''} hint="Facultatif" error={e('rangeKm')} />
        <TextField name="seats" label="Places" type="number" defaultValue={v?.seats ?? 5} error={e('seats')} />
        <TextField name="doors" label="Portes" type="number" defaultValue={v?.doors ?? 5} error={e('doors')} />
        <TextField name="luggage" label="Valises" type="number" defaultValue={v?.luggage ?? 2} error={e('luggage')} />
        <TextField name="minAge" label="Âge minimum" type="number" defaultValue={v?.minAge ?? 21} error={e('minAge')} />
      </fieldset>
      <fieldset className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <legend className="mb-4 text-sm font-bold">Tarification & publication</legend>
        <TextField name="dailyPrice" label="Prix / jour (€ TTC)" type="number" step="0.01" defaultValue={v?.dailyPrice} error={e('dailyPrice')} />
        <TextField name="deposit" label="Caution (€)" type="number" step="1" defaultValue={v?.deposit ?? 800} error={e('deposit')} />
        <SelectField name="status" label="Statut" defaultValue={v?.status ?? 'ACTIVE'}><option value="ACTIVE">Actif (visible)</option><option value="INACTIVE">Inactif (masqué)</option></SelectField>
        <div className="flex items-end pb-3"><Checkbox name="featured" defaultChecked={v?.featured} label="Mettre en avant sur l’accueil" /></div>
      </fieldset>
      <div className="grid gap-5 lg:grid-cols-2">
        <TextArea name="description" label="Description" defaultValue={v?.description} error={e('description')} className="min-h-40" />
        <TextArea name="features" label="Équipements (un par ligne)" defaultValue={v?.features} error={e('features')} className="min-h-40" />
      </div>
      <div className="flex flex-wrap items-center gap-4"><Button type="submit" size="lg" loading={pending}>{submitLabel}</Button><FormMessage state={state} /></div>
    </form>
  );
}

'use client';
import { useActionState } from 'react';
import { adminModifyReservationAction } from '@/app/actions/admin';
import { Button } from '@/components/ui/button';
import { FormMessage, SelectField, TextField } from '@/components/ui/form';
import { TIME_SLOTS } from '@/lib/dates';

export function AdminModifyReservationForm({ reference, current, locations }: { reference: string; current: { startDate: string; startTime: string; endDate: string; endTime: string; returnLocationId: string }; locations: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(adminModifyReservationAction.bind(null, reference), { ok: false });
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <TextField name="startDate" type="date" label="Date de retrait" defaultValue={current.startDate} />
      <SelectField name="startTime" label="Heure" defaultValue={current.startTime}>{TIME_SLOTS.map((t) => <option key={t}>{t}</option>)}</SelectField>
      <TextField name="endDate" type="date" label="Date de retour" defaultValue={current.endDate} />
      <SelectField name="endTime" label="Heure" defaultValue={current.endTime}>{TIME_SLOTS.map((t) => <option key={t}>{t}</option>)}</SelectField>
      <SelectField wrapperClassName="sm:col-span-2" name="returnLocationId" label="Agence de retour" defaultValue={current.returnLocationId}>{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</SelectField>
      <div className="space-y-3 sm:col-span-2"><FormMessage state={state} /><Button type="submit" loading={pending}>Enregistrer la modification</Button></div>
    </form>
  );
}

'use client';
import { useActionState, useEffect, useRef } from 'react';
import { contactAction } from '@/app/actions/public';
import { Button } from '@/components/ui/button';
import { FormMessage, SelectField, TextArea, TextField } from '@/components/ui/form';

export function ContactForm() {
  const [state, action, pending] = useActionState(contactAction, { ok: false });
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) ref.current?.reset(); }, [state]);
  const e = (k: string) => state.fieldErrors?.[k]?.[0];
  return (
    <form ref={ref} action={action} className="grid gap-5 sm:grid-cols-2" noValidate>
      <TextField name="name" label="Nom complet" autoComplete="name" error={e('name')} />
      <TextField name="email" label="E-mail" type="email" autoComplete="email" error={e('email')} />
      <SelectField wrapperClassName="sm:col-span-2" name="subject" label="Objet" defaultValue="Question sur une réservation">
        {['Question sur une réservation', 'Modification ou annulation', 'Facturation', 'Location longue durée', 'Demande entreprise', 'Autre demande'].map((s) => <option key={s}>{s}</option>)}
      </SelectField>
      <TextArea wrapperClassName="sm:col-span-2" name="message" label="Message" error={e('message')} hint="Indiquez votre référence de réservation le cas échéant (ORV-XXXXXX)." />
      <div className="hidden" aria-hidden><label>Site web<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="space-y-3 sm:col-span-2"><FormMessage state={state} /><Button type="submit" size="lg" loading={pending}>Envoyer le message</Button></div>
    </form>
  );
}

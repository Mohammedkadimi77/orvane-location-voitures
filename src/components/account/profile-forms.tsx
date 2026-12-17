'use client';
import { useActionState } from 'react';
import { changePasswordAction, deleteAccountAction, updatePreferencesAction, updateProfileAction } from '@/app/actions/auth';
import { Button } from '@/components/ui/button';
import { Checkbox, FormMessage, TextField } from '@/components/ui/form';
import type { ActionState } from '@/lib/actions';

const init: ActionState = { ok: false };

export function ProfileForm({ user }: { user: { firstName: string; lastName: string; email: string; phone: string; birthDate: string; licenseNumber: string } }) {
  const [state, action, pending] = useActionState(updateProfileAction, init);
  const e = state.fieldErrors;
  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2" noValidate>
      <TextField name="firstName" label="Prénom" defaultValue={user.firstName} autoComplete="given-name" error={e?.firstName?.[0]} />
      <TextField name="lastName" label="Nom" defaultValue={user.lastName} autoComplete="family-name" error={e?.lastName?.[0]} />
      <TextField label="Adresse e-mail" defaultValue={user.email} disabled hint="Contactez-nous pour modifier votre adresse e-mail." />
      <TextField name="phone" label="Téléphone" type="tel" defaultValue={user.phone} autoComplete="tel" error={e?.phone?.[0]} />
      <TextField name="birthDate" label="Date de naissance" type="date" defaultValue={user.birthDate} error={e?.birthDate?.[0]} />
      <TextField name="licenseNumber" label="N° de permis de conduire" defaultValue={user.licenseNumber} error={e?.licenseNumber?.[0]} hint="Prérempli lors de vos prochaines réservations." />
      <div className="space-y-3 sm:col-span-2"><FormMessage state={state} /><Button type="submit" loading={pending}>Enregistrer</Button></div>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, init);
  const e = state.fieldErrors;
  return (
    <form action={action} className="grid max-w-md gap-5" noValidate>
      <TextField name="current" label="Mot de passe actuel" type="password" autoComplete="current-password" error={e?.current?.[0]} />
      <TextField name="password" label="Nouveau mot de passe" type="password" autoComplete="new-password" error={e?.password?.[0]} hint="10 caractères minimum, une lettre et un chiffre." />
      <TextField name="confirm" label="Confirmer" type="password" autoComplete="new-password" error={e?.confirm?.[0]} />
      <FormMessage state={state} />
      <div><Button type="submit" loading={pending}>Modifier le mot de passe</Button></div>
    </form>
  );
}

export function PreferencesForm({ marketing }: { marketing: boolean }) {
  const [state, action, pending] = useActionState(updatePreferencesAction, init);
  return (
    <form action={action} className="space-y-4">
      <Checkbox name="marketing" defaultChecked={marketing} label="Recevoir les offres privées et nouveautés ORVANE par e-mail." />
      <FormMessage state={state} />
      <Button type="submit" variant="outline" loading={pending}>Enregistrer les préférences</Button>
    </form>
  );
}

export function DeleteAccountForm() {
  const [state, action, pending] = useActionState(deleteAccountAction, init);
  return (
    <form action={action} className="max-w-md space-y-4">
      <p className="text-sm text-ink-600">La suppression anonymise vos données personnelles. Les factures sont conservées pour nos obligations légales.</p>
      <TextField name="password" label="Confirmez avec votre mot de passe" type="password" autoComplete="current-password" />
      <FormMessage state={state} />
      <Button type="submit" variant="danger" loading={pending}>Supprimer mon compte</Button>
    </form>
  );
}

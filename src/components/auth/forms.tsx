'use client';
import { useActionState, useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff } from 'lucide-react';
import { forgotPasswordAction, loginAction, registerAction, resetPasswordAction } from '@/app/actions/auth';
import { Button } from '@/components/ui/button';
import { Checkbox, FormMessage, TextField } from '@/components/ui/form';
import type { ActionState } from '@/lib/actions';

const initial: ActionState = { ok: false };

function PasswordField({ name, label, error, autoComplete, hint }: { name: string; label: string; error?: string; autoComplete: string; hint?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <TextField name={name} label={label} type={show ? 'text' : 'password'} autoComplete={autoComplete} error={error} hint={hint} required className="pr-12" />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} className="absolute top-[30px] right-3 rounded-full p-2 text-ink-400 hover:text-ink-900">
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(loginAction, initial);
  const e = state.fieldErrors;
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next ?? ''} />
      <TextField name="email" label="Adresse e-mail" type="email" autoComplete="email" required error={e?.email?.[0]} />
      <PasswordField name="password" label="Mot de passe" autoComplete="current-password" error={e?.password?.[0]} />
      <div className="text-right"><Link href="/mot-de-passe-oublie" className="text-sm font-semibold text-bronze-700 underline underline-offset-4">Mot de passe oublié ?</Link></div>
      <FormMessage state={state.ok ? null : state} />
      <Button type="submit" size="lg" className="w-full" loading={pending}>Se connecter</Button>
    </form>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(registerAction, initial);
  const e = state.fieldErrors;
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next ?? ''} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="firstName" label="Prénom" autoComplete="given-name" required error={e?.firstName?.[0]} />
        <TextField name="lastName" label="Nom" autoComplete="family-name" required error={e?.lastName?.[0]} />
      </div>
      <TextField name="email" label="Adresse e-mail" type="email" autoComplete="email" required error={e?.email?.[0]} />
      <PasswordField name="password" label="Mot de passe" autoComplete="new-password" error={e?.password?.[0]} hint="10 caractères minimum, avec au moins une lettre et un chiffre." />
      <PasswordField name="confirm" label="Confirmer le mot de passe" autoComplete="new-password" error={e?.confirm?.[0]} />
      <div className="space-y-3">
        <Checkbox name="terms" label={<>J’accepte les <Link href="/conditions-generales" target="_blank" className="font-semibold text-bronze-700 underline">conditions générales</Link> et la <Link href="/confidentialite" target="_blank" className="font-semibold text-bronze-700 underline">politique de confidentialité</Link>.</>} />
        {e?.terms && <p role="alert" className="text-xs font-medium text-danger-700">{e.terms[0]}</p>}
        <Checkbox name="marketing" label="Je souhaite recevoir les offres ORVANE (facultatif)." />
      </div>
      <FormMessage state={state.ok ? null : state} />
      <Button type="submit" size="lg" className="w-full" loading={pending}>Créer mon compte</Button>
    </form>
  );
}

export function ForgotForm() {
  const [state, action, pending] = useActionState(forgotPasswordAction, initial);
  return (
    <form action={action} className="space-y-5" noValidate>
      <TextField name="email" label="Adresse e-mail" type="email" autoComplete="email" required error={state.fieldErrors?.email?.[0]} />
      <FormMessage state={state} />
      <Button type="submit" size="lg" className="w-full" loading={pending}>Envoyer le lien</Button>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPasswordAction, initial);
  const e = state.fieldErrors;
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="token" value={token} />
      <PasswordField name="password" label="Nouveau mot de passe" autoComplete="new-password" error={e?.password?.[0]} hint="10 caractères minimum, avec au moins une lettre et un chiffre." />
      <PasswordField name="confirm" label="Confirmer le mot de passe" autoComplete="new-password" error={e?.confirm?.[0]} />
      <FormMessage state={state.ok ? null : state} />
      <Button type="submit" size="lg" className="w-full" loading={pending}>Enregistrer le mot de passe</Button>
    </form>
  );
}

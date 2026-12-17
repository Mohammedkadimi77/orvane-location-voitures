'use client';
import { useActionState } from 'react';
import { Send } from 'lucide-react';
import { subscribeNewsletterAction } from '@/app/actions/public';
import { Button } from '@/components/ui/button';
import { FormMessage } from '@/components/ui/form';

export function NewsletterForm() {
  const [state, action, pending] = useActionState(subscribeNewsletterAction, { ok: false });
  return (
    <form action={action} className="w-full max-w-md" noValidate>
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="sr-only" htmlFor="nl-email">Adresse e-mail</label>
        <input id="nl-email" name="email" type="email" required autoComplete="email" placeholder="votre@email.fr"
          className="h-14 flex-1 rounded-full border border-ivory-50/20 bg-ivory-50/10 px-6 text-[15px] text-ivory-50 placeholder:text-ivory-300/60 focus-visible:border-bronze-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bronze-400/50" />
        <Button type="submit" variant="accent" size="lg" loading={pending}>S’inscrire <Send className="size-4" /></Button>
      </div>
      <div className="mt-3 text-sm [&_p]:bg-transparent [&_p]:px-0 [&_p]:py-0 [&_p.bg-success-100]:text-bronze-300 [&_p.bg-danger-100]:text-red-300">
        {state.fieldErrors?.email ? <p role="alert" className="font-medium text-red-300">{state.fieldErrors.email[0]}</p> : <FormMessage state={state} />}
      </div>
      <p className="mt-2 text-xs text-ivory-300/60">Une à deux lettres par mois, désinscription en un clic.</p>
    </form>
  );
}

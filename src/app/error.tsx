'use client';
import { useEffect } from 'react';
import { Button, ButtonLink } from '@/components/ui/button';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <section className="container-x flex min-h-[70vh] flex-col items-start justify-center pt-32 pb-20">
      <p className="eyebrow">Erreur inattendue</p>
      <h1 className="display mt-3 text-5xl">Un imprévu sur <em>la route.</em></h1>
      <p className="mt-4 max-w-xl text-ink-500">Une erreur est survenue lors du chargement de cette page. Vous pouvez réessayer ; si le problème persiste, contactez-nous.{error.digest && <span className="mt-2 block font-mono text-xs">Code : {error.digest}</span>}</p>
      <div className="mt-8 flex gap-3"><Button onClick={reset}>Réessayer</Button><ButtonLink href="/" variant="outline">Accueil</ButtonLink></div>
    </section>
  );
}

import Link from 'next/link';
import { ButtonLink } from '@/components/ui/button';

export default function NotFound() {
  return (
    <section className="relative flex min-h-[80vh] items-center overflow-hidden bg-ink-950 pt-28 pb-20 text-ivory-50">
      <p aria-hidden className="display pointer-events-none absolute -right-10 bottom-[-0.2em] text-[38vw] leading-none text-ivory-50/[0.04] select-none">404</p>
      <div className="container-x relative">
        <p className="eyebrow-dark">Erreur 404</p>
        <h1 className="display mt-4 max-w-3xl text-5xl leading-[1.02] sm:text-7xl">Cette route <em className="text-bronze-300">ne mène nulle part.</em></h1>
        <p className="mt-5 max-w-xl text-lg text-ivory-300/85">La page que vous cherchez a peut-être été déplacée, ou le véhicule n’est plus proposé.</p>
        <div className="mt-9 flex flex-wrap gap-3">
          <ButtonLink href="/" variant="accent" size="lg">Retour à l’accueil</ButtonLink>
          <ButtonLink href="/vehicules" variant="light" size="lg">Voir la flotte</ButtonLink>
        </div>
        <p className="mt-8 text-sm text-ivory-300/70">Besoin d’aide ? <Link href="/contact" className="underline">Contactez-nous</Link>.</p>
      </div>
    </section>
  );
}

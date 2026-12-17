import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logo } from '@/components/logo';

export function AuthShell({ title, subtitle, children, footer }: { title: ReactNode; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="grid min-h-[100svh] lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden bg-ink-950 lg:block">
        <Image src="/vehicles/porsche-911-carrera/1.jpg" alt="" fill sizes="50vw" priority className="object-cover opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/30 to-ink-950/60" />
        <div className="relative flex h-full flex-col justify-between p-12 text-ivory-50">
          <Link href="/" aria-label="Accueil"><Logo tone="light" /></Link>
          <div><p className="eyebrow-dark">ORVANE</p><p className="display mt-3 max-w-md text-5xl leading-[1.05]">Conduisez <em className="text-bronze-300">l’exception.</em></p><p className="mt-4 max-w-sm text-sm text-ivory-300/80">Retrouvez vos réservations, vos favoris et vos factures dans un espace unique.</p></div>
        </div>
      </div>
      <div className="flex items-center justify-center px-5 pt-28 pb-16 sm:px-10 lg:pt-16">
        <div className="w-full max-w-md">
          <h1 className="display text-5xl">{title}</h1>
          {subtitle && <p className="mt-3 text-ink-500">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 text-center text-sm text-ink-500">{footer}</div>}
        </div>
      </div>
    </div>
  );
}

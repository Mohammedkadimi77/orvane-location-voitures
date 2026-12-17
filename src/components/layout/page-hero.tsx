import type { ReactNode } from 'react';

export function PageHero({ eyebrow, title, children }: { eyebrow: string; title: ReactNode; children?: ReactNode }) {
  return (
    <section className="bg-ink-950 pt-36 pb-16 text-ivory-50 lg:pb-20">
      <div className="container-x">
        <p className="eyebrow-dark">{eyebrow}</p>
        <h1 className="display mt-3 max-w-4xl text-5xl leading-[1.02] sm:text-7xl">{title}</h1>
        {children && <p className="mt-5 max-w-2xl text-lg leading-8 text-ivory-300/85">{children}</p>}
      </div>
    </section>
  );
}

export function LegalPage({ eyebrow, title, updated, children }: { eyebrow: string; title: ReactNode; updated: string; children: ReactNode }) {
  return (
    <>
      <PageHero eyebrow={eyebrow} title={title}>Dernière mise à jour : {updated}</PageHero>
      <article className="container-x py-16"><div className="prose-orvane">{children}</div></article>
    </>
  );
}

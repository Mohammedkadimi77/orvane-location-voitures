import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Clock, MapPin, RefreshCcw, ShieldCheck, Sparkles, Star } from 'lucide-react';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { getBookingReferenceData, getCategoriesWithCover, getFavoriteIds, getFeatured } from '@/lib/queries/vehicles';
import { formatDate, formatEURRound } from '@/lib/format';
import { FAQ, HOW_IT_WORKS, WHY } from '@/lib/content';
import { SearchForm } from '@/components/home/search-form';
import { VehicleCard } from '@/components/vehicle/vehicle-card';
import { Reveal } from '@/components/ui/reveal';
import { SectionHeading } from '@/components/ui/misc';
import { ButtonLink } from '@/components/ui/button';
import { Faq } from '@/components/home/faq';
import { NewsletterForm } from '@/components/forms/newsletter-form';
import { CopyCode } from '@/components/ui/copy-code';
import { VehicleImage } from '@/components/vehicle/vehicle-image';

const WHY_ICONS = { shield: ShieldCheck, sparkles: Sparkles, clock: Clock, refresh: RefreshCcw } as const;

export default async function HomePage() {
  const user = await getCurrentUser();
  const now = new Date();
  const [featured, categories, ref, promos, testimonials, favs, vehicleCount] = await Promise.all([
    getFeatured(6), getCategoriesWithCover(), getBookingReferenceData(),
    db.promotion.findMany({ where: { active: true, highlight: true, startsAt: { lte: now }, endsAt: { gte: now } }, orderBy: { endsAt: 'asc' }, take: 3 }),
    db.testimonial.findMany({ orderBy: { position: 'asc' } }),
    getFavoriteIds(user?.id),
    db.vehicle.count({ where: { status: 'ACTIVE' } }),
  ]);

  return (
    <>
      {/* HERO */}
      <section className="relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden bg-ink-950 text-ivory-50">
        <Image src="/vehicles/alpine-a110/3.jpg" alt="Alpine A110 orange garée devant un mur de pierre" fill priority sizes="100vw" className="-z-20 scale-105 object-cover object-[60%_55%] motion-safe:animate-[heroZoom_24s_ease-out_forwards]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink-950 via-ink-950/75 to-ink-950/10" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950 via-transparent to-ink-950/60" />
        <div className="container-x pt-40 pb-10 lg:pb-14">
          <p className="eyebrow-dark">Location de voitures premium · France</p>
          <h1 className="display mt-5 max-w-3xl text-[clamp(3.4rem,9vw,8rem)] leading-[0.92]">Conduisez <em className="text-bronze-300">l’exception.</em></h1>
          <p className="mt-7 max-w-xl text-lg leading-8 text-ivory-200/90">{vehicleCount} véhicules d’exception, de la citadine à la supercar, disponibles dans 9 agences, gares et aéroports. Réservation en trois minutes, retrait sans attente.</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <ButtonLink href="/vehicules" variant="accent" size="lg">Découvrir la flotte <ArrowRight className="size-4" /></ButtonLink>
            <ButtonLink href="/offres" variant="light" size="lg">Voir les offres</ButtonLink>
          </div>
          <SearchForm locations={ref.locations.map((l) => ({ id: l.id, name: l.name, city: l.city }))} className="mt-14" />
          <p className="mt-4 text-[11px] text-ivory-300/60">Photo : Alpine A110 — Wikimedia Commons (voir <Link href="/credits-photos" className="underline">crédits photo</Link>).</p>
        </div>
      </section>

      {/* CHIFFRES */}
      <section className="border-b border-ink-900/10 bg-ivory-50">
        <dl className="container-x grid grid-cols-2 gap-y-8 py-10 text-center lg:grid-cols-4">
          {[[`${vehicleCount}`, 'véhicules en flotte'], ['9', 'agences en France'], ['24h/24', 'assistance routière'], ['48 h', 'annulation gratuite']].map(([v, l]) => (
            <div key={l}><dt className="sr-only">{l}</dt><dd className="display text-5xl">{v}</dd><dd className="mt-1 text-xs font-semibold tracking-wide text-ink-400 uppercase">{l}</dd></div>
          ))}
        </dl>
      </section>

      {/* VÉHICULES VEDETTES */}
      <section className="container-x py-24 lg:py-32">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading eyebrow="Sélection" title={<>Nos véhicules <em>vedettes</em></>}>Une sélection de la flotte, plébiscitée par nos clients.</SectionHeading>
          <ButtonLink href="/vehicules" variant="outline">Toute la flotte <ArrowUpRight className="size-4" /></ButtonLink>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {featured.map((v, i) => <Reveal key={v.id} delay={(i % 3) * 0.08}><VehicleCard v={v} isFavorite={favs.has(v.id)} priority={i < 3} /></Reveal>)}
        </div>
      </section>

      {/* CATÉGORIES */}
      <section className="bg-ivory-200/60 py-24 lg:py-32">
        <div className="container-x">
          <SectionHeading eyebrow="Catégories" title={<>Chaque trajet a <em>son véhicule</em></>} />
          <div className="mt-12 grid auto-rows-[260px] gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((c, i) => (
              <Reveal key={c.slug} delay={(i % 4) * 0.06} className={i === 0 || i === 5 ? 'lg:col-span-2' : ''}>
                <Link href={`/vehicules?categorie=${c.slug}`} className="group relative block h-full overflow-hidden rounded-[var(--radius-card)] bg-ink-900 text-ivory-50">
                  {c.cover && <VehicleImage src={c.cover.url} alt={c.cover.alt} sizes="(min-width:1024px) 45vw, 100vw" className="!absolute inset-0 !bg-ink-900 opacity-90 transition group-hover:opacity-100" />}
                  <div className="absolute inset-0 bg-gradient-to-t from-ink-950/90 via-ink-950/20 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-6">
                    <div><p className="text-xs font-semibold tracking-widest text-bronze-300 uppercase">{c.count} véhicules · dès {formatEURRound(c.from)}</p><h3 className="display mt-1 text-3xl">{c.name}</h3><p className="text-sm text-ivory-200/80">{c.tagline}</p></div>
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ivory-50 text-ink-900 transition group-hover:bg-bronze-400"><ArrowUpRight className="size-5" /></span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* OFFRES */}
      {promos.length > 0 && (
        <section className="bg-ink-950 py-24 text-ivory-50 lg:py-32">
          <div className="container-x">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <SectionHeading dark eyebrow="Offres du moment" title={<>Roulez <em className="text-bronze-300">malin</em></>}>Des remises appliquées automatiquement à la réservation avec le code correspondant.</SectionHeading>
              <ButtonLink href="/offres" variant="light">Toutes les offres</ButtonLink>
            </div>
            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {promos.map((p, i) => (
                <Reveal key={p.id} delay={i * 0.08}>
                  <article className="flex h-full flex-col rounded-[var(--radius-card)] border border-ivory-50/10 bg-ink-800 p-7">
                    <p className="display text-6xl text-bronze-300">{p.type === 'PERCENT' ? `-${p.value}%` : `-${p.value / 100} €`}</p>
                    <h3 className="mt-4 text-lg font-bold">{p.label}</h3>
                    <p className="mt-2 flex-1 text-sm leading-6 text-ivory-300/80">{p.description}</p>
                    <p className="mt-4 text-xs text-ivory-300/60">Valable jusqu’au {formatDate(p.endsAt)}{p.minDays > 1 ? ` · dès ${p.minDays} jours` : ''}</p>
                    <CopyCode code={p.code} className="mt-5 self-start text-bronze-300" />
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* COMMENT ÇA MARCHE */}
      <section className="container-x py-24 lg:py-32">
        <SectionHeading eyebrow="Comment ça marche" title={<>De l’envie au volant, <em>en trois étapes</em></>} />
        <ol className="mt-14 grid gap-10 md:grid-cols-3">
          {HOW_IT_WORKS.map((s, i) => (
            <li key={s.n}><Reveal delay={i * 0.1} className="relative border-t-2 border-ink-900 pt-6">
                <span className="display text-6xl text-bronze-500">{s.n}</span>
                <h3 className="mt-4 text-xl font-bold">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-7 text-ink-500">{s.text}</p>
            </Reveal></li>
          ))}
        </ol>
      </section>

      {/* POURQUOI NOUS */}
      <section className="bg-ivory-200/60 py-24 lg:py-32">
        <div className="container-x grid gap-14 lg:grid-cols-[1fr_1.4fr]">
          <SectionHeading eyebrow="Pourquoi ORVANE" title={<>Le luxe, c’est <em>la sérénité</em></>}>Nous avons retiré les frictions de la location : prix lisible, véhicules irréprochables, équipes disponibles.</SectionHeading>
          <div className="grid gap-5 sm:grid-cols-2">
            {WHY.map((w, i) => {
              const Icon = WHY_ICONS[w.icon as keyof typeof WHY_ICONS];
              return (
                <Reveal key={w.title} delay={i * 0.07}>
                  <div className="h-full rounded-[var(--radius-card)] bg-white p-6 shadow-soft">
                    <span className="grid size-12 place-items-center rounded-full bg-ink-900 text-bronze-300"><Icon className="size-5" /></span>
                    <h3 className="mt-5 text-lg font-bold">{w.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-ink-500">{w.text}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* TÉMOIGNAGES */}
      <section className="container-x py-24 lg:py-32">
        <SectionHeading eyebrow="Témoignages" title={<>Ils ont pris <em>la route</em></>} />
        <p className="mt-3 text-xs text-ink-400">Contenu de démonstration : ces avis sont fictifs et servent uniquement à illustrer le site.</p>
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {testimonials.slice(0, 3).map((t, i) => (
            <Reveal key={t.id} delay={i * 0.08}>
              <figure className="flex h-full flex-col rounded-[var(--radius-card)] border border-ink-900/10 bg-white p-7 shadow-soft">
                <div className="flex gap-0.5" role="img" aria-label={`${t.rating} étoiles sur 5`}>{Array.from({ length: 5 }, (_, k) => <Star key={k} className={k < t.rating ? 'size-4 fill-bronze-400 text-bronze-400' : 'size-4 text-ink-400'} aria-hidden />)}</div>
                <blockquote className="display mt-5 flex-1 text-[1.35rem] leading-snug">« {t.text} »</blockquote>
                <figcaption className="mt-6 flex items-center gap-3 text-sm"><span className="grid size-10 place-items-center rounded-full bg-ink-900 text-xs font-bold text-ivory-50">{t.name.slice(0, 1)}</span><span><strong className="block">{t.name} · {t.city}</strong><span className="text-ink-400">{t.vehicle} · Démo</span></span></figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-ivory-50 py-24 lg:py-32">
        <div className="container-x grid gap-14 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <SectionHeading eyebrow="FAQ" title={<>Vos questions, <em>nos réponses</em></>}>Tout ce qu’il faut savoir avant de réserver.</SectionHeading>
            <Link href="/faq" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-bronze-700 underline underline-offset-4">Voir toutes les questions <ArrowRight className="size-4" /></Link>
          </div>
          <Faq items={FAQ.slice(0, 6)} />
        </div>
      </section>

      {/* AGENCES + NEWSLETTER */}
      <section className="bg-ink-950 py-20 text-ivory-50 lg:py-28">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="eyebrow-dark">Newsletter</p>
            <h2 className="display mt-3 text-4xl leading-tight sm:text-5xl">Les bons plans, <em className="text-bronze-300">avant tout le monde.</em></h2>
            <p className="mt-4 max-w-md text-ivory-300/80">Offres privées, nouveautés de la flotte et idées d’escapades, directement dans votre boîte mail.</p>
          </div>
          <div className="flex flex-col gap-8 lg:items-end">
            <NewsletterForm />
            <p className="flex items-center gap-2 text-sm text-ivory-300/70"><MapPin className="size-4 text-bronze-400" />{ref.locations.slice(0, 4).map((l) => l.city).join(' · ')} et {ref.locations.length - 4} autres agences — <Link href="/agences" className="underline">voir la carte</Link></p>
          </div>
        </div>
      </section>
    </>
  );
}

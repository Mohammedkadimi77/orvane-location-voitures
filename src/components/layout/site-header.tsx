'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CalendarCheck, Heart, LayoutDashboard, LogOut, Menu, Settings, ShieldCheck, User, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Logo } from '@/components/logo';
import { ButtonLink, buttonClass } from '@/components/ui/button';
import { Dropdown, menuItemClass } from '@/components/ui/dropdown';
import { logoutAction } from '@/app/actions/auth';
import { cn } from '@/lib/utils';
import { fr } from '@/messages/fr';

type U = { firstName: string; lastName: string; role: 'CUSTOMER' | 'ADMIN' } | null;

const links = [
  { href: '/vehicules', label: fr.nav.vehicles },
  { href: '/offres', label: fr.nav.offers },
  { href: '/agences', label: fr.nav.agencies },
  { href: '/a-propos', label: fr.nav.about },
  { href: '/aide', label: fr.nav.help },
];

export function SiteHeader({ user }: { user: U }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const overHero = pathname === '/' && !scrolled && !open;

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const [prevPath, setPrevPath] = useState(pathname);
  if (pathname !== prevPath) { setPrevPath(pathname); setOpen(false); }
  useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; return () => { document.body.style.overflow = ''; }; }, [open]);

  return (
    <header className={cn('fixed inset-x-0 top-0 z-50 transition-all duration-300', overHero ? 'bg-transparent text-ivory-50' : 'bg-ivory-100/90 text-ink-900 shadow-[0_1px_0_rgb(14_17_21/0.08)] backdrop-blur-xl')}>
      <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded-full focus:bg-bronze-400 focus:px-4 focus:py-2 focus:text-ink-950">Aller au contenu</a>
      <div className="container-x flex h-[72px] items-center justify-between gap-6">
        <Link href="/" aria-label="ORVANE — accueil"><Logo tone={overHero ? 'light' : 'dark'} /></Link>

        <nav aria-label="Navigation principale" className="hidden items-center gap-1 lg:flex">
          {links.map((l) => {
            const active = pathname === l.href || pathname.startsWith(l.href + '/');
            return (
              <Link key={l.href} href={l.href} aria-current={active ? 'page' : undefined}
                className={cn('relative rounded-full px-4 py-2 text-sm font-semibold transition-colors', overHero ? 'hover:bg-ivory-50/10' : 'hover:bg-ink-900/[0.06]', active && 'after:absolute after:inset-x-4 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-bronze-400')}>
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {user ? (
            <Dropdown label="Menu du compte" triggerClassName={cn('rounded-full py-1.5 pr-2.5 pl-1.5 text-sm font-semibold', overHero ? 'bg-ivory-50/10 hover:bg-ivory-50/20' : 'bg-ink-900/[0.06] hover:bg-ink-900/10')}
              trigger={<><span className="grid size-8 place-items-center rounded-full bg-bronze-400 text-xs font-bold text-ink-950">{user.firstName[0]}{user.lastName[0]}</span><span className="max-w-24 truncate">{user.firstName}</span></>}>
              {(close) => (
                <>
                  <Link role="menuitem" href="/compte" onClick={close} className={menuItemClass}><LayoutDashboard className="size-4" />{fr.nav.account}</Link>
                  <Link role="menuitem" href="/compte/reservations" onClick={close} className={menuItemClass}><CalendarCheck className="size-4" />{fr.nav.reservations}</Link>
                  <Link role="menuitem" href="/compte/favoris" onClick={close} className={menuItemClass}><Heart className="size-4" />{fr.nav.favorites}</Link>
                  <Link role="menuitem" href="/compte/profil" onClick={close} className={menuItemClass}><User className="size-4" />{fr.nav.profile}</Link>
                  <Link role="menuitem" href="/compte/parametres" onClick={close} className={menuItemClass}><Settings className="size-4" />{fr.nav.settings}</Link>
                  {user.role === 'ADMIN' && <Link role="menuitem" href="/admin" onClick={close} className={menuItemClass}><ShieldCheck className="size-4" />{fr.nav.admin}</Link>}
                  <div className="my-1 h-px bg-ink-900/10" />
                  <form action={logoutAction}><button role="menuitem" className={menuItemClass}><LogOut className="size-4" />{fr.nav.logout}</button></form>
                </>
              )}
            </Dropdown>
          ) : (
            <Link href="/connexion" className={cn('rounded-full px-4 py-2 text-sm font-semibold', overHero ? 'hover:bg-ivory-50/10' : 'hover:bg-ink-900/[0.06]')}>{fr.nav.login}</Link>
          )}
          <ButtonLink href="/vehicules" variant={overHero ? 'accent' : 'primary'} size="sm">{fr.nav.book}</ButtonLink>
        </div>

        <button className="grid size-11 place-items-center rounded-full lg:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="menu-mobile" aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}>
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div id="menu-mobile" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="fixed inset-x-0 top-[72px] bottom-0 overflow-y-auto bg-ivory-100 text-ink-900 lg:hidden">
            <nav aria-label="Navigation mobile" className="container-x flex flex-col gap-1 py-6">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="display border-b border-ink-900/10 py-4 text-3xl">{l.label}</Link>
              ))}
              <div className="mt-6 grid gap-3">
                {user ? (
                  <>
                    <Link href="/compte" className={buttonClass({ variant: 'outline', size: 'lg' })}>{fr.nav.account}</Link>
                    {user.role === 'ADMIN' && <Link href="/admin" className={buttonClass({ variant: 'outline', size: 'lg' })}>{fr.nav.admin}</Link>}
                    <form action={logoutAction}><button className={buttonClass({ variant: 'ghost', size: 'lg' }, 'w-full')}>{fr.nav.logout}</button></form>
                  </>
                ) : (
                  <>
                    <Link href="/connexion" className={buttonClass({ variant: 'outline', size: 'lg' })}>{fr.nav.login}</Link>
                    <Link href="/inscription" className={buttonClass({ variant: 'outline', size: 'lg' })}>{fr.nav.register}</Link>
                  </>
                )}
                <ButtonLink href="/vehicules" size="lg" variant="primary">{fr.nav.book}</ButtonLink>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

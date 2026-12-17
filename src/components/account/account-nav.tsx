'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CalendarCheck, Heart, LayoutDashboard, Settings, ShieldCheck, User } from 'lucide-react';
import { cn } from '@/lib/utils';

const items = [
  { href: '/compte', label: 'Tableau de bord', icon: LayoutDashboard, exact: true },
  { href: '/compte/reservations', label: 'Réservations', icon: CalendarCheck },
  { href: '/compte/favoris', label: 'Favoris', icon: Heart },
  { href: '/compte/profil', label: 'Profil', icon: User },
  { href: '/compte/parametres', label: 'Paramètres', icon: Settings },
];

export function AccountNav({ name, email, isAdmin }: { name: string; email: string; isAdmin: boolean }) {
  const pathname = usePathname();
  return (
    <aside className="lg:sticky lg:top-24 lg:self-start">
      <div className="mb-4 hidden items-center gap-3 lg:flex"><span className="grid size-12 place-items-center rounded-full bg-ink-900 font-bold text-ivory-50">{name.split(' ').map((p) => p[0]).join('').slice(0, 2)}</span><div className="min-w-0"><p className="truncate font-bold">{name}</p><p className="truncate text-xs text-ink-500">{email}</p></div></div>
      <nav aria-label="Espace client" className="no-scrollbar -mx-5 flex gap-1 overflow-x-auto px-5 lg:mx-0 lg:flex-col lg:px-0">
        {[...items, ...(isAdmin ? [{ href: '/admin', label: 'Administration', icon: ShieldCheck, exact: false }] : [])].map((it) => {
          const active = it.exact ? pathname === it.href : pathname.startsWith(it.href);
          return (
            <Link key={it.href} href={it.href} aria-current={active ? 'page' : undefined} className={cn('flex shrink-0 items-center gap-3 rounded-full px-4 py-2.5 text-sm font-semibold transition', active ? 'bg-ink-900 text-ivory-50' : 'text-ink-600 hover:bg-ink-900/[0.06]')}>
              <it.icon className="size-4" aria-hidden />{it.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { BarChart3, CalendarDays, CalendarRange, Car, CreditCard, Euro, FileDown, Inbox, LayoutDashboard, Menu, TicketPercent, Users, Wrench, X } from 'lucide-react';
import { Logo } from '@/components/logo';
import { cn } from '@/lib/utils';

const groups = [
  { title: 'Pilotage', items: [{ href: '/admin', label: 'Tableau de bord', icon: LayoutDashboard, exact: true }, { href: '/admin/rapports', label: 'Rapports & exports', icon: FileDown }] },
  { title: 'Activité', items: [{ href: '/admin/reservations', label: 'Réservations', icon: CalendarDays }, { href: '/admin/paiements', label: 'Paiements', icon: CreditCard }, { href: '/admin/clients', label: 'Clients', icon: Users }, { href: '/admin/messages', label: 'Messages', icon: Inbox }] },
  { title: 'Flotte', items: [{ href: '/admin/vehicules', label: 'Véhicules', icon: Car }, { href: '/admin/disponibilites', label: 'Disponibilités', icon: CalendarRange }, { href: '/admin/maintenance', label: 'Maintenance', icon: Wrench }, { href: '/admin/tarifs', label: 'Tarifs', icon: Euro }, { href: '/admin/promotions', label: 'Codes promo', icon: TicketPercent }] },
];

export function AdminNav({ newMessages }: { newMessages: number }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const nav = (
    <nav aria-label="Administration" className="space-y-7">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="px-3 text-[10px] font-bold tracking-[0.2em] text-ivory-300/50 uppercase">{g.title}</p>
          <ul className="mt-2 space-y-0.5">
            {g.items.map((it) => {
              const active = 'exact' in it && it.exact ? pathname === it.href : pathname.startsWith(it.href);
              return (
                <li key={it.href}>
                  <Link href={it.href} onClick={() => setOpen(false)} aria-current={active ? 'page' : undefined} className={cn('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition', active ? 'bg-ivory-50/10 text-ivory-50' : 'text-ivory-300/75 hover:bg-ivory-50/5 hover:text-ivory-50')}>
                    <it.icon className={cn('size-4', active && 'text-bronze-300')} aria-hidden />{it.label}
                    {it.href === '/admin/messages' && newMessages > 0 && <span className="ml-auto rounded-full bg-bronze-400 px-2 text-[11px] font-bold text-ink-950">{newMessages}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <Link href="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-ivory-300/60 hover:text-ivory-50"><BarChart3 className="size-4" />Voir le site public</Link>
    </nav>
  );
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 overflow-y-auto bg-ink-950 px-4 py-6 lg:block">
        <Link href="/admin" className="mb-8 block px-3"><Logo tone="light" /><span className="mt-1 block text-[10px] font-bold tracking-[0.3em] text-bronze-300 uppercase">Back-office</span></Link>
        {nav}
      </aside>
      <div className="sticky top-0 z-40 flex h-16 items-center justify-between bg-ink-950 px-5 lg:hidden">
        <Link href="/admin"><Logo tone="light" /></Link>
        <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Menu d’administration" className="text-ivory-50">{open ? <X /> : <Menu />}</button>
      </div>
      {open && <div className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto bg-ink-950 px-4 py-6 lg:hidden">{nav}</div>}
    </>
  );
}

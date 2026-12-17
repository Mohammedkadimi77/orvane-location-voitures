import Link from 'next/link';
import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { buttonClass } from '@/components/ui/button';

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="display text-4xl sm:text-5xl">{title}</h1>{subtitle && <p className="mt-1 text-sm text-ink-500">{subtitle}</p>}</div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Stat({ label, value, sub, icon }: { label: string; value: string; sub?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="rounded-[var(--radius-card)] border border-ink-900/10 bg-white p-5 shadow-soft">
      <div className="flex items-center justify-between text-ink-500"><p className="text-xs font-semibold tracking-wide uppercase">{label}</p>{icon}</div>
      <p className="mt-3 text-3xl font-extrabold tracking-tight">{value}</p>
      {sub && <p className="mt-1 text-xs text-ink-500">{sub}</p>}
    </div>
  );
}

export function Table({ head, children, className }: { head: ReactNode[]; children: ReactNode; className?: string }) {
  return (
    <div className={cn('overflow-x-auto rounded-[var(--radius-card)] border border-ink-900/10 bg-white shadow-soft', className)}>
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="border-b border-ink-900/10 bg-ivory-50 text-[11px] font-bold tracking-wider text-ink-500 uppercase"><tr>{head.map((h, i) => <th key={i} scope="col" className="px-4 py-3 whitespace-nowrap">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-ink-900/[0.07]">{children}</tbody>
      </table>
    </div>
  );
}

export const td = 'px-4 py-3 align-middle';

export function Pager({ page, pages, href }: { page: number; pages: number; href: (n: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-5 flex items-center justify-end gap-2 text-sm">
      {page > 1 && <Link href={href(page - 1)} className={buttonClass({ variant: 'outline', size: 'sm' })}><ChevronLeft className="size-4" />Précédent</Link>}
      <span className="px-2 font-semibold">{page} / {pages}</span>
      {page < pages && <Link href={href(page + 1)} className={buttonClass({ variant: 'outline', size: 'sm' })}>Suivant<ChevronRight className="size-4" /></Link>}
    </nav>
  );
}

export function FilterBar({ children }: { children: ReactNode }) {
  return <form className="mb-5 flex flex-wrap items-end gap-3 rounded-[var(--radius-card)] border border-ink-900/10 bg-white p-4 shadow-soft">{children}</form>;
}

export const filterInput = 'h-10 rounded-xl border border-ink-900/15 bg-white px-3 text-sm';

/** Téléchargement d'un export CSV (route API, donc lien HTML classique et non navigation client). */
export function ExportLink({ type, label = 'Exporter CSV' }: { type: 'reservations' | 'clients' | 'paiements' | 'vehicules'; label?: string }) {
  const href = `/api/admin/export/${type}`;
  return <a href={href} download className={buttonClass({ variant: 'outline', size: 'sm' })}>{label}</a>;
}

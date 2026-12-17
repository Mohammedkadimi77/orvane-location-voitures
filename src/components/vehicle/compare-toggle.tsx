'use client';
import { Check, GitCompareArrows } from 'lucide-react';
import { useCompare } from '@/components/compare-provider';
import { cn } from '@/lib/utils';

export function CompareToggle({ slug, name, className }: { slug: string; name: string; className?: string }) {
  const { has, toggle } = useCompare();
  const on = has(slug);
  return (
    <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(slug); }} aria-pressed={on} aria-label={`${on ? 'Retirer' : 'Ajouter'} ${name} ${on ? 'de' : 'à'} la comparaison`}
      className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition', on ? 'bg-ink-900 text-ivory-50' : 'bg-ink-900/[0.07] text-ink-700 hover:bg-ink-900/15', className)}>
      {on ? <Check className="size-3.5" /> : <GitCompareArrows className="size-3.5" />}
      Comparer
    </button>
  );
}

'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { addDaysISO, todayISO } from '@/lib/dates';

const monthFmt = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const shortFmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

const toDate = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
export const labelDate = (iso: string) => (iso ? shortFmt.format(toDate(iso)) : '');

function monthGrid(year: number, month: number) {
  const first = new Date(Date.UTC(year, month, 1));
  const offset = (first.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => new Date(Date.UTC(year, month, i + 1)).toISOString().slice(0, 10))] as (string | null)[];
}

type Props = {
  start: string; end: string; onChange: (start: string, end: string) => void;
  min?: string; blocked?: string[]; label?: string; className?: string; inline?: boolean; id?: string;
};

/** Sélecteur de période en français (2 mois sur grand écran), avec jours bloqués. */
export function DateRangePicker({ start, end, onChange, min = todayISO(), blocked = [], className, inline = false, id }: Props) {
  const [open, setOpen] = useState(inline);
  const [cursor, setCursor] = useState(() => { const d = toDate(start || min); return { y: d.getUTCFullYear(), m: d.getUTCMonth() }; });
  const [picking, setPicking] = useState<string | null>(null); // 1er clic effectué
  const [hover, setHover] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const blockedSet = useMemo(() => new Set(blocked), [blocked]);

  useEffect(() => {
    if (!open || inline) return;
    const onDoc = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc); document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [open, inline]);

  const second = cursor.m === 11 ? { y: cursor.y + 1, m: 0 } : { y: cursor.y, m: cursor.m + 1 };
  const shift = (n: number) => setCursor((c) => { const d = new Date(Date.UTC(c.y, c.m + n, 1)); return { y: d.getUTCFullYear(), m: d.getUTCMonth() }; });
  const canGoBack = `${cursor.y}-${String(cursor.m + 1).padStart(2, '0')}` > min.slice(0, 7);

  const rangeHasBlocked = (a: string, b: string) => { for (let d = a; d <= b; d = addDaysISO(d, 1)) if (blockedSet.has(d)) return true; return false; };

  const pick = (iso: string) => {
    if (iso < min || blockedSet.has(iso)) return;
    if (!picking) { setPicking(iso); onChange(iso, ''); return; }
    if (iso < picking || rangeHasBlocked(picking, iso)) { setPicking(iso); onChange(iso, ''); return; }
    onChange(picking, iso); setPicking(null); setHover(null);
    if (!inline) setOpen(false);
  };

  const previewEnd = picking ? (hover && hover >= picking && !rangeHasBlocked(picking, hover) ? hover : picking) : end;
  const rangeStart = picking ?? start;

  const month = (y: number, m: number) => (
    <div className="w-full min-w-[17rem]">
      <p className="mb-3 text-center text-sm font-bold capitalize">{monthFmt.format(new Date(Date.UTC(y, m, 1)))}</p>
      <div className="grid grid-cols-7 gap-y-1 text-center">
        {WEEKDAYS.map((d, i) => <span key={i} className="pb-1 text-[11px] font-semibold text-ink-400">{d}</span>)}
        {monthGrid(y, m).map((iso, i) => {
          if (!iso) return <span key={i} />;
          const disabled = iso < min || blockedSet.has(iso);
          const isStart = iso === rangeStart;
          const isEnd = iso === previewEnd && rangeStart && previewEnd;
          const inRange = rangeStart && previewEnd && iso > rangeStart && iso < previewEnd;
          return (
            <button
              key={iso} type="button" disabled={disabled}
              aria-label={`${labelDate(iso)}${blockedSet.has(iso) ? ' (indisponible)' : ''}`} aria-pressed={isStart || Boolean(isEnd)}
              onClick={() => pick(iso)} onMouseEnter={() => setHover(iso)}
              className={cn(
                'relative h-10 text-sm font-medium transition-colors',
                disabled ? 'cursor-not-allowed text-ink-400/70' : 'hover:bg-ink-900/[0.08]',
                blockedSet.has(iso) && 'line-through',
                inRange && 'bg-bronze-300/25',
                (isStart || isEnd) && 'bg-ink-900 text-ivory-50 hover:bg-ink-900',
                isStart && 'rounded-l-full', isEnd && 'rounded-r-full', !inRange && !isStart && !isEnd && 'rounded-full',
                isStart && !isEnd && 'rounded-full',
              )}
            >
              {Number(iso.slice(8))}
            </button>
          );
        })}
      </div>
    </div>
  );

  const calendar = (
    <div className={cn('rounded-3xl bg-white p-4 text-ink-900 sm:p-5', !inline && 'shadow-lift ring-1 ring-ink-900/10')}>
      <div className="relative flex gap-8">
        <button type="button" onClick={() => shift(-1)} disabled={!canGoBack} aria-label="Mois précédent" className="absolute -top-0.5 left-0 z-10 rounded-full p-1.5 hover:bg-ink-900/[0.08] disabled:opacity-30">
          <ChevronLeft className="size-4" />
        </button>
        <button type="button" onClick={() => shift(1)} aria-label="Mois suivant" className="absolute -top-0.5 right-0 z-10 rounded-full p-1.5 hover:bg-ink-900/[0.08]">
          <ChevronRight className="size-4" />
        </button>
        {month(cursor.y, cursor.m)}
        <div className="hidden md:block">{month(second.y, second.m)}</div>
      </div>
      <p className="mt-3 border-t border-ink-900/10 pt-3 text-center text-xs text-ink-500">
        {picking ? 'Choisissez maintenant la date de retour' : 'Choisissez la date de retrait, puis celle de retour'}
      </p>
    </div>
  );

  if (inline) return <div className={className}>{calendar}</div>;

  return (
    <div ref={root} className={cn('relative', className)}>
      <button
        type="button" id={id} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="dialog"
        className="flex h-12 w-full items-center gap-3 rounded-xl border border-ink-900/15 bg-white px-4 text-left text-[15px] transition-colors hover:border-ink-900/30 focus-visible:ring-2 focus-visible:ring-bronze-400/60"
      >
        <CalendarDays className="size-4 shrink-0 text-ink-400" aria-hidden />
        {start ? (
          <span className="truncate font-medium">{labelDate(start)}{end ? ` → ${labelDate(end)}` : ' → …'}</span>
        ) : (
          <span className="text-ink-400">Sélectionner les dates</span>
        )}
      </button>
      {open && <div role="dialog" aria-label="Calendrier" className="absolute left-0 z-50 mt-2 max-w-[calc(100vw-2.5rem)]">{calendar}</div>}
    </div>
  );
}

'use client';
import { createContext, useCallback, useContext, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import Link from 'next/link';
import { GitCompareArrows, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { buttonClass } from './ui/button';
import { useToast } from './ui/toast';

const KEY = 'orvane:compare';
const EVENT = 'orvane:compare-change';
export const MAX_COMPARE = 3;

type Ctx = { slugs: string[]; has: (s: string) => boolean; toggle: (s: string) => void; clear: () => void };
const CompareCtx = createContext<Ctx>({ slugs: [], has: () => false, toggle: () => {}, clear: () => {} });
export const useCompare = () => useContext(CompareCtx);

/** Sélection stockée dans localStorage, synchronisée entre onglets. */
const subscribe = (cb: () => void) => {
  window.addEventListener('storage', cb);
  window.addEventListener(EVENT, cb);
  return () => { window.removeEventListener('storage', cb); window.removeEventListener(EVENT, cb); };
};
const read = () => localStorage.getItem(KEY) ?? '[]';
const write = (slugs: string[]) => { localStorage.setItem(KEY, JSON.stringify(slugs)); window.dispatchEvent(new Event(EVENT)); };
const parse = (raw: string): string[] => { try { const v = JSON.parse(raw); return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, MAX_COMPARE) : []; } catch { return []; } };

export function CompareProvider({ children }: { children: ReactNode }) {
  const raw = useSyncExternalStore(subscribe, read, () => '[]');
  const slugs = useMemo(() => parse(raw), [raw]);
  const { toast } = useToast();

  const toggle = useCallback((s: string) => {
    const cur = parse(read());
    if (cur.includes(s)) return write(cur.filter((x) => x !== s));
    if (cur.length >= MAX_COMPARE) return toast(`Vous pouvez comparer ${MAX_COMPARE} véhicules au maximum.`, 'error');
    write([...cur, s]);
  }, [toast]);

  const value = useMemo(() => ({ slugs, has: (s: string) => slugs.includes(s), toggle, clear: () => write([]) }), [slugs, toggle]);

  return (
    <CompareCtx.Provider value={value}>
      {children}
      <AnimatePresence>
        {slugs.length > 0 && (
          <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }}
            className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-xl items-center gap-3 rounded-full bg-ink-900 py-2.5 pr-2.5 pl-5 text-ivory-50 shadow-lift">
            <GitCompareArrows className="size-4 text-bronze-300" aria-hidden />
            <p className="flex-1 text-sm font-medium">{slugs.length} véhicule{slugs.length > 1 ? 's' : ''} à comparer</p>
            <button onClick={value.clear} className="rounded-full p-2 text-ivory-300 hover:bg-ivory-50/10" aria-label="Vider la comparaison"><X className="size-4" /></button>
            <Link href={`/comparer?v=${slugs.join(',')}`} className={buttonClass({ variant: 'accent', size: 'sm' })}>Comparer</Link>
          </motion.div>
        )}
      </AnimatePresence>
    </CompareCtx.Provider>
  );
}

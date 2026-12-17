'use client';
import { useEffect, useState, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { FUEL_LABELS } from '@/lib/format';
import { cn } from '@/lib/utils';

export type FilterOptions = {
  brands: { name: string; slug: string; _count: { vehicles: number } }[];
  categories: { slug: string; name: string; _count: { vehicles: number } }[];
  models: { model: string; brand: string }[];
  minPrice: number; maxPrice: number;
};

const FILTER_KEYS = ['q', 'marque', 'modele', 'categorie', 'energie', 'boite', 'places', 'portes', 'min', 'max', 'eco', 'dispo'];

export function useCatalogParams() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(changes)) { if (v === null || v === '') next.delete(k); else next.set(k, v); }
    next.delete('page');
    start(() => router.replace(`${pathname}?${next}`, { scroll: false }));
  };
  return { sp, update, pending, reset: () => { const next = new URLSearchParams(sp.toString()); FILTER_KEYS.forEach((k) => next.delete(k)); next.delete('page'); start(() => router.replace(`${pathname}?${next}`, { scroll: false })); } };
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b border-ink-900/10 py-5 first:pt-0 last:border-0">
      <legend className="mb-3 text-[11px] font-bold tracking-[0.18em] text-ink-400 uppercase">{title}</legend>
      <div className="space-y-2.5">{children}</div>
    </fieldset>
  );
}

function Check({ label, count, checked, onChange }: { label: string; count?: number; checked: boolean; onChange: (c: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-[18px] cursor-pointer rounded accent-ink-900" />
      <span className="flex-1">{label}</span>
      {count !== undefined && <span className="text-xs text-ink-400">{count}</span>}
    </label>
  );
}

function PriceSlider({ min, max, lo, hi, onCommit }: { min: number; max: number; lo: number; hi: number; onCommit: (lo: number, hi: number) => void }) {
  const [a, setA] = useState(lo);
  const [b, setB] = useState(hi);
  const pct = (v: number) => ((v - min) / (max - min)) * 100;
  const commit = () => onCommit(Math.min(a, b), Math.max(a, b));
  const thumb = 'pointer-events-none absolute inset-0 h-6 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-ivory-50 [&::-webkit-slider-thumb]:bg-ink-900 [&::-webkit-slider-thumb]:shadow [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-ivory-50 [&::-moz-range-thumb]:bg-ink-900';
  return (
    <div>
      <div className="mb-4 flex justify-between text-sm font-bold"><span>{Math.min(a, b)} €</span><span>{Math.max(a, b)} €</span></div>
      <div className="relative h-6">
        <div className="absolute top-1/2 h-1 w-full -translate-y-1/2 rounded-full bg-ink-900/15" />
        <div className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-bronze-500" style={{ left: `${pct(Math.min(a, b))}%`, right: `${100 - pct(Math.max(a, b))}%` }} />
        <input type="range" aria-label="Prix minimum par jour" min={min} max={max} step={5} value={a} onChange={(e) => setA(+e.target.value)} onPointerUp={commit} onKeyUp={commit} className={thumb} />
        <input type="range" aria-label="Prix maximum par jour" min={min} max={max} step={5} value={b} onChange={(e) => setB(+e.target.value)} onPointerUp={commit} onKeyUp={commit} className={thumb} />
      </div>
      <p className="mt-2 text-xs text-ink-400">Prix par jour, TTC</p>
    </div>
  );
}

function Panel({ o }: { o: FilterOptions }) {
  const { sp, update, reset } = useCatalogParams();
  const list = (k: string) => sp.get(k)?.split(',').filter(Boolean) ?? [];
  const toggle = (k: string, v: string, on: boolean) => { const cur = new Set(list(k)); if (on) cur.add(v); else cur.delete(v); update({ [k]: [...cur].join(',') || null }); };
  const [q, setQ] = useState(sp.get('q') ?? '');
  const spQ = sp.get('q') ?? '';
  const [prevSpQ, setPrevSpQ] = useState(spQ);
  if (spQ !== prevSpQ) { setPrevSpQ(spQ); setQ(spQ); }
  useEffect(() => { const t = setTimeout(() => { if ((sp.get('q') ?? '') !== q) update({ q: q.trim() || null }); }, 350); return () => clearTimeout(t); }, [q]); // eslint-disable-line react-hooks/exhaustive-deps
  const brands = list('marque');
  const models = o.models.filter((m) => !brands.length || brands.includes(m.brand));
  const hasDates = Boolean(sp.get('du') && sp.get('au'));
  const active = FILTER_KEYS.some((k) => sp.get(k) && k !== 'dispo');

  return (
    <div>
      <div className="relative mb-5">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-400" aria-hidden />
        <label htmlFor="q" className="sr-only">Rechercher un véhicule</label>
        <input id="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Marque, modèle…" className="h-12 w-full rounded-full border border-ink-900/15 bg-white pr-4 pl-11 text-sm focus-visible:outline-2 focus-visible:outline-bronze-500" />
      </div>
      {hasDates && (
        <Group title="Disponibilité"><Check label="Uniquement les véhicules disponibles" checked={sp.get('dispo') === '1'} onChange={(c) => update({ dispo: c ? '1' : null })} /></Group>
      )}
      <Group title="Catégorie">{o.categories.map((c) => <Check key={c.slug} label={c.name} count={c._count.vehicles} checked={list('categorie').includes(c.slug)} onChange={(on) => toggle('categorie', c.slug, on)} />)}</Group>
      <Group title="Budget par jour"><PriceSlider key={`${sp.get('min')}-${sp.get('max')}`} min={o.minPrice} max={o.maxPrice} lo={Number(sp.get('min') ?? o.minPrice)} hi={Number(sp.get('max') ?? o.maxPrice)} onCommit={(lo, hi) => update({ min: lo <= o.minPrice ? null : String(lo), max: hi >= o.maxPrice ? null : String(hi) })} /></Group>
      <Group title="Énergie">
        {Object.entries(FUEL_LABELS).map(([k, l]) => <Check key={k} label={l} checked={list('energie').includes(k)} onChange={(on) => toggle('energie', k, on)} />)}
        <Check label="Électrique & hybrides uniquement" checked={sp.get('eco') === '1'} onChange={(c) => update({ eco: c ? '1' : null })} />
      </Group>
      <Group title="Marque">
        <div className="max-h-52 space-y-2.5 overflow-y-auto pr-1">{o.brands.map((b) => <Check key={b.slug} label={b.name} count={b._count.vehicles} checked={brands.includes(b.slug)} onChange={(on) => toggle('marque', b.slug, on)} />)}</div>
        <label className="mt-3 block text-xs font-semibold text-ink-500" htmlFor="modele">Modèle</label>
        <select id="modele" value={sp.get('modele') ?? ''} onChange={(e) => update({ modele: e.target.value || null })} className="h-11 w-full rounded-xl border border-ink-900/15 bg-white px-3 text-sm">
          <option value="">Tous les modèles</option>
          {models.map((m) => <option key={m.model} value={m.model}>{m.model}</option>)}
        </select>
      </Group>
      <Group title="Boîte de vitesses">
        {[['', 'Toutes'], ['AUTOMATIC', 'Automatique'], ['MANUAL', 'Manuelle']].map(([v, l]) => (
          <label key={v} className="flex cursor-pointer items-center gap-3 text-sm"><input type="radio" name="boite" checked={(sp.get('boite') ?? '') === v} onChange={() => update({ boite: v || null })} className="size-[18px] accent-ink-900" />{l}</label>
        ))}
      </Group>
      <Group title="Places & portes">
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs font-semibold text-ink-500">Places (min.)<select value={sp.get('places') ?? ''} onChange={(e) => update({ places: e.target.value || null })} className="mt-1 h-11 w-full rounded-xl border border-ink-900/15 bg-white px-3 text-sm font-normal text-ink-900"><option value="">Toutes</option>{[2, 4, 5, 7, 8].map((n) => <option key={n} value={n}>{n}+</option>)}</select></label>
          <label className="text-xs font-semibold text-ink-500">Portes<select value={sp.get('portes') ?? ''} onChange={(e) => update({ portes: e.target.value || null })} className="mt-1 h-11 w-full rounded-xl border border-ink-900/15 bg-white px-3 text-sm font-normal text-ink-900"><option value="">Toutes</option>{[2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
        </div>
      </Group>
      {active && <Button variant="ghost" size="sm" onClick={reset} className="mt-2 w-full"><X className="size-4" />Réinitialiser les filtres</Button>}
    </div>
  );
}

export function CatalogFilters({ options, activeCount }: { options: FilterOptions; activeCount: number }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <aside aria-label="Filtres" className="sticky top-24 hidden max-h-[calc(100vh-7rem)] overflow-y-auto rounded-[var(--radius-card)] border border-ink-900/10 bg-white p-6 shadow-soft lg:block"><Panel o={options} /></aside>
      <div className="lg:hidden">
        <Button variant="outline" onClick={() => setOpen(true)} className="bg-white"><SlidersHorizontal className="size-4" />Filtres{activeCount > 0 && <span className="grid size-5 place-items-center rounded-full bg-ink-900 text-[11px] text-ivory-50">{activeCount}</span>}</Button>
        <Dialog open={open} onClose={() => setOpen(false)} title="Filtres" className={cn('!m-0 !ml-auto h-dvh max-h-dvh w-[min(92vw,26rem)] !max-w-none rounded-none rounded-l-3xl')}>
          <div className="max-h-[calc(100dvh-10rem)] overflow-y-auto pr-1"><Panel o={options} /></div>
          <Button onClick={() => setOpen(false)} className="mt-5 w-full" size="lg">Voir les résultats</Button>
        </Dialog>
      </div>
    </>
  );
}

export function SortAndView({ total, pending }: { total: number; pending?: boolean }) {
  const { sp, update } = useCatalogParams();
  const view = sp.get('vue') === 'liste' ? 'list' : 'grid';
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm font-semibold" aria-live="polite">{total} véhicule{total > 1 ? 's' : ''}{pending ? ' …' : ''}</p>
      <div className="flex items-center gap-2">
        <label className="sr-only" htmlFor="tri">Trier par</label>
        <select id="tri" value={sp.get('tri') ?? ''} onChange={(e) => update({ tri: e.target.value || null })} className="h-10 rounded-full border border-ink-900/15 bg-white px-4 text-sm font-medium">
          <option value="">Recommandés</option><option value="prix-asc">Prix croissant</option><option value="prix-desc">Prix décroissant</option><option value="puissance">Puissance</option><option value="recent">Plus récents</option>
        </select>
        <div role="group" aria-label="Affichage" className="flex rounded-full border border-ink-900/15 bg-white p-0.5">
          {(['grid', 'list'] as const).map((v) => (
            <button key={v} onClick={() => update({ vue: v === 'list' ? 'liste' : null })} aria-pressed={view === v} className={cn('rounded-full px-3.5 py-1.5 text-xs font-bold transition', view === v ? 'bg-ink-900 text-ivory-50' : 'text-ink-500 hover:text-ink-900')}>{v === 'grid' ? 'Grille' : 'Liste'}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

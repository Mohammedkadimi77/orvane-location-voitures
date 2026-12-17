import type { CatalogParams } from './vehicles';

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const csv = (v: string | string[] | undefined) => one(v)?.split(',').filter(Boolean);
const num = (v: string | string[] | undefined) => { const n = Number(one(v)); return Number.isFinite(n) && one(v) ? n : undefined; };
const iso = (v: string | string[] | undefined) => { const s = one(v); return s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : undefined; };
const hhmm = (v: string | string[] | undefined) => { const s = one(v); return s && /^\d{2}:\d{2}$/.test(s) ? s : undefined; };

export function parseCatalogParams(sp: SP): CatalogParams & { view: 'grid' | 'list'; retrait?: string; retour?: string } {
  return {
    q: one(sp.q)?.slice(0, 60), brand: csv(sp.marque), model: one(sp.modele), category: csv(sp.categorie), fuel: csv(sp.energie),
    transmission: one(sp.boite), seats: num(sp.places), doors: num(sp.portes), min: num(sp.min), max: num(sp.max),
    eco: one(sp.eco) === '1', sort: one(sp.tri), page: num(sp.page), du: iso(sp.du), au: iso(sp.au), hdu: hhmm(sp.hdu), hau: hhmm(sp.hau),
    dispo: one(sp.dispo) === '1', view: one(sp.vue) === 'liste' ? 'list' : 'grid', retrait: one(sp.retrait), retour: one(sp.retour),
  };
}

/** Paramètres de période à propager vers la fiche véhicule / le tunnel de réservation. */
export function tripQuery(p: { du?: string; au?: string; hdu?: string; hau?: string; retrait?: string; retour?: string }) {
  const q = new URLSearchParams();
  for (const k of ['retrait', 'retour', 'du', 'au', 'hdu', 'hau'] as const) if (p[k]) q.set(k, p[k]!);
  return q.toString();
}

'use client';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const BRONZE = '#B1823F';
const eur = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const compact = (v: number) => (v >= 1000 ? `${Math.round(v / 1000)} k€` : `${v} €`);

type Point = { label: string; value: number };

function Tip({ active, payload, label, money }: { active?: boolean; payload?: { value: number }[]; label?: string; money?: boolean }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl bg-ink-900 px-3 py-2 text-xs text-ivory-50 shadow-lift">
      <p className="font-semibold capitalize">{label}</p>
      <p className="mt-0.5 text-sm font-bold">{money ? eur.format(payload[0].value) : payload[0].value}</p>
    </div>
  );
}

/** Barres verticales, une seule série (pas de légende) ; table de données accessible en dessous. */
export function ColumnChart({ data, money = false, title }: { data: Point[]; money?: boolean; title: string }) {
  return (
    <figure>
      <div className="h-72" role="img" aria-label={title}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barCategoryGap="22%">
            <CartesianGrid vertical={false} stroke="#0E1115" strokeOpacity={0.07} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#6B7280' }} interval="preserveStartEnd" />
            <YAxis tickLine={false} axisLine={false} width={money ? 52 : 32} tick={{ fontSize: 11, fill: '#6B7280' }} tickFormatter={(v: number) => (money ? compact(v) : String(v))} />
            <Tooltip cursor={{ fill: '#0E1115', fillOpacity: 0.05 }} content={<Tip money={money} />} />
            <Bar dataKey="value" fill={BRONZE} radius={[4, 4, 0, 0]} maxBarSize={36} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-2 text-xs text-ink-500">
        <summary className="cursor-pointer font-semibold">Voir les données</summary>
        <table className="mt-2 w-full"><tbody>{data.map((d) => <tr key={d.label} className="border-b border-ink-900/5"><th scope="row" className="py-1 text-left font-medium capitalize">{d.label}</th><td className="py-1 text-right">{money ? eur.format(d.value) : d.value}</td></tr>)}</tbody></table>
      </details>
    </figure>
  );
}

/** Barres horizontales, une seule série, valeurs en libellé direct. */
export function BarList({ data, money = false }: { data: Point[]; money?: boolean }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="space-y-3">
      {data.map((d) => (
        <li key={d.label} className="group" title={`${d.label} : ${money ? eur.format(d.value) : d.value}`}>
          <div className="flex justify-between text-sm"><span className="font-medium">{d.label}</span><span className="font-bold">{money ? eur.format(d.value) : d.value}</span></div>
          <div className="mt-1.5 h-2 rounded-full bg-ink-900/[0.06]"><div className="h-2 rounded-full bg-[#B1823F] transition-[width] duration-700" style={{ width: `${(d.value / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarCheck, Check, ShieldCheck, TriangleAlert } from 'lucide-react';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { Field, SelectField } from '@/components/ui/form';
import { ButtonLink } from '@/components/ui/button';
import { checkAvailabilityAction } from '@/app/actions/booking';
import { TIME_SLOTS, addDaysISO, todayISO, zonedToUtc } from '@/lib/dates';
import { computeQuote, longTermPercent } from '@/lib/pricing';
import { formatEUR, formatEURRound } from '@/lib/format';
import { cn } from '@/lib/utils';

type Ins = { id: string; name: string; dailyPrice: number; deductible: number; recommended: boolean };

/** Carte de réservation : période, assurance, prix en temps réel et vérification de disponibilité. */
export function BookingPanel({ vehicle, insurances, blocked, initial }: {
  vehicle: { id: string; slug: string; dailyPrice: number; deposit: number };
  insurances: Ins[]; blocked: string[];
  initial: { du?: string; au?: string; hdu?: string; hau?: string; retrait?: string; retour?: string };
}) {
  const today = todayISO();
  const [dates, setDates] = useState({ start: initial.du ?? addDaysISO(today, 2), end: initial.au ?? addDaysISO(today, 5) });
  const [t1, setT1] = useState(initial.hdu ?? '10:00');
  const [t2, setT2] = useState(initial.hau ?? '10:00');
  const [insId, setInsId] = useState(insurances.find((i) => i.recommended)?.id ?? insurances[0]?.id);
  const [checked, setChecked] = useState<{ key: string; ok: boolean } | null>(null);

  const ins = insurances.find((i) => i.id === insId)!;
  const valid = Boolean(dates.start && dates.end);
  const quote = useMemo(() => {
    if (!valid) return null;
    const start = zonedToUtc(dates.start, t1), end = zonedToUtc(dates.end, t2);
    if (!(end > start)) return null;
    return computeQuote({ dailyPrice: vehicle.dailyPrice, deposit: vehicle.deposit, start, end, insuranceDailyPrice: ins.dailyPrice, extras: [], oneWay: false });
  }, [valid, dates, t1, t2, ins, vehicle]);

  const checkKey = `${dates.start}|${t1}|${dates.end}|${t2}`;
  const avail: 'idle' | 'checking' | 'yes' | 'no' = !quote ? 'idle' : checked?.key === checkKey ? (checked.ok ? 'yes' : 'no') : 'checking';

  useEffect(() => {
    if (!quote) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      const r = await checkAvailabilityAction(vehicle.id, dates.start, t1, dates.end, t2);
      if (!cancelled) setChecked({ key: checkKey, ok: Boolean(r.ok && r.data?.available) });
    }, 250);
    return () => { cancelled = true; clearTimeout(t); };
  }, [quote, checkKey, dates, t1, t2, vehicle.id]);

  const href = `/reservation?${new URLSearchParams({ v: vehicle.slug, du: dates.start, au: dates.end, hdu: t1, hau: t2, ass: insId ?? '', ...(initial.retrait ? { retrait: initial.retrait } : {}), ...(initial.retour ? { retour: initial.retour } : {}) })}`;
  const lt = quote ? longTermPercent(quote.days) : 0;

  return (
    <div className="rounded-[28px] border border-ink-900/10 bg-white p-6 shadow-lift" id="reserver">
      <p className="text-sm text-ink-400">À partir de</p>
      <p className="text-4xl font-extrabold">{formatEURRound(vehicle.dailyPrice)}<span className="ml-1 text-base font-medium text-ink-400">/ jour</span></p>
      <div className="mt-6 space-y-4">
        <Field label="Dates de location" htmlFor="bp-dates"><DateRangePicker id="bp-dates" start={dates.start} end={dates.end} blocked={blocked} onChange={(start, end) => setDates({ start, end })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <SelectField label="Retrait" value={t1} onChange={(e) => setT1(e.target.value)}>{TIME_SLOTS.map((t) => <option key={t}>{t}</option>)}</SelectField>
          <SelectField label="Retour" value={t2} onChange={(e) => setT2(e.target.value)}>{TIME_SLOTS.map((t) => <option key={t}>{t}</option>)}</SelectField>
        </div>
        <fieldset>
          <legend className="mb-2 text-[13px] font-semibold text-ink-700">Protection</legend>
          <div className="space-y-2">
            {insurances.map((i) => (
              <label key={i.id} className={cn('flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition', insId === i.id ? 'border-ink-900 bg-ink-900/[0.03]' : 'border-ink-900/15 hover:border-ink-900/40')}>
                <input type="radio" name="ins" checked={insId === i.id} onChange={() => setInsId(i.id)} className="size-4 accent-ink-900" />
                <span className="flex-1"><strong>{i.name}</strong>{i.recommended && <span className="ml-2 rounded-full bg-bronze-300/40 px-2 py-0.5 text-[10px] font-bold text-bronze-700 uppercase">Conseillée</span>}<span className="block text-xs text-ink-400">Franchise {formatEURRound(i.deductible)}</span></span>
                <span className="text-sm font-bold">{i.dailyPrice ? `+${formatEURRound(i.dailyPrice)}/j` : 'Incluse'}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="mt-6 border-t border-ink-900/10 pt-5" aria-live="polite">
        {quote ? (
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-ink-500">{formatEUR(vehicle.dailyPrice)} × {quote.days} jour{quote.days > 1 ? 's' : ''}</dt><dd>{formatEUR(quote.baseTotal)}</dd></div>
            {quote.longTermDiscount > 0 && <div className="flex justify-between text-success-700"><dt>Remise longue durée (-{lt}%)</dt><dd>-{formatEUR(quote.longTermDiscount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-ink-500">Protection {ins.name}</dt><dd>{quote.insuranceTotal ? formatEUR(quote.insuranceTotal) : 'Incluse'}</dd></div>
            <div className="flex items-baseline justify-between border-t border-ink-900/10 pt-3 text-base font-extrabold"><dt>Total TTC</dt><dd className="text-2xl">{formatEUR(quote.total)}</dd></div>
          </dl>
        ) : null}
        {quote ? (
          <p className="mt-2 text-xs text-ink-400">Dont TVA {formatEUR(quote.taxIncluded)} · Caution de {formatEURRound(vehicle.deposit)} (empreinte, non débitée)</p>
        ) : <p className="text-sm text-ink-400">Sélectionnez vos dates pour calculer le prix.</p>}

        <p className={cn('mt-4 flex items-center gap-2 text-sm font-semibold', avail === 'yes' && 'text-success-700', avail === 'no' && 'text-danger-700', avail === 'checking' && 'text-ink-400')}>
          {avail === 'yes' && <><Check className="size-4" />Disponible sur ces dates</>}
          {avail === 'no' && <><TriangleAlert className="size-4" />Indisponible sur ces dates</>}
          {avail === 'checking' && 'Vérification de la disponibilité…'}
        </p>
        <ButtonLink href={href} size="lg" className={cn('mt-4 w-full', (avail === 'no' || !quote) && 'pointer-events-none opacity-50')} aria-disabled={avail === 'no' || !quote}>
          <CalendarCheck className="size-4" />Réserver ce véhicule
        </ButtonLink>
        <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-ink-400"><ShieldCheck className="size-3.5" />Annulation gratuite jusqu’à 48 h avant le départ</p>
      </div>
      <Link href="/conditions-de-location" className="mt-3 block text-center text-xs font-semibold text-bronze-700 underline underline-offset-4">Voir les conditions de location</Link>
    </div>
  );
}

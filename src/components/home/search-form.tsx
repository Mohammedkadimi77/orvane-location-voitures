'use client';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, MapPin } from 'lucide-react';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { SelectField, Field, Checkbox } from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { TIME_SLOTS, addDaysISO, todayISO } from '@/lib/dates';
import { cn } from '@/lib/utils';

type Loc = { id: string; name: string; city: string };

/** Moteur de recherche : agence(s), période et horaires → catalogue filtré par disponibilité. */
export function SearchForm({ locations, className, defaults }: {
  locations: Loc[]; className?: string;
  defaults?: { retrait?: string; retour?: string; du?: string; au?: string; hdu?: string; hau?: string };
}) {
  const router = useRouter();
  const today = todayISO();
  const [pickup, setPickup] = useState(defaults?.retrait ?? locations[0]?.id ?? '');
  const [other, setOther] = useState(Boolean(defaults?.retour && defaults.retour !== defaults.retrait));
  const [ret, setRet] = useState(defaults?.retour ?? '');
  const [dates, setDates] = useState({ start: defaults?.du ?? addDaysISO(today, 2), end: defaults?.au ?? addDaysISO(today, 5) });
  const [t1, setT1] = useState(defaults?.hdu ?? '10:00');
  const [t2, setT2] = useState(defaults?.hau ?? '10:00');
  const [error, setError] = useState('');

  const groups = useMemo(() => locations, [locations]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dates.start || !dates.end) return setError('Sélectionnez vos dates de retrait et de retour.');
    if (dates.start === dates.end && t2 <= t1) return setError('L’heure de retour doit être postérieure à l’heure de retrait.');
    const p = new URLSearchParams({ retrait: pickup, retour: other && ret ? ret : pickup, du: dates.start, au: dates.end, hdu: t1, hau: t2, dispo: '1' });
    router.push(`/vehicules?${p}`);
  };

  return (
    <form onSubmit={submit} className={cn('rounded-[28px] bg-ivory-50 p-5 text-ink-900 shadow-lift ring-1 ring-ink-900/5 sm:p-6', className)} aria-label="Rechercher un véhicule">
      <div className="grid gap-4 lg:grid-cols-[1.2fr_1.3fr_auto_auto_auto] lg:items-end">
        <div className="space-y-4">
          <SelectField label="Retrait" value={pickup} onChange={(e) => setPickup(e.target.value)}>
            {groups.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </SelectField>
        </div>
        <Field label="Dates de location" htmlFor="dates"><DateRangePicker id="dates" start={dates.start} end={dates.end} onChange={(start, end) => { setDates({ start, end }); setError(''); }} /></Field>
        <SelectField label="Heure de retrait" value={t1} onChange={(e) => setT1(e.target.value)}>{TIME_SLOTS.map((t) => <option key={t}>{t}</option>)}</SelectField>
        <SelectField label="Heure de retour" value={t2} onChange={(e) => setT2(e.target.value)}>{TIME_SLOTS.map((t) => <option key={t}>{t}</option>)}</SelectField>
        <Button type="submit" size="lg" variant="primary" className="w-full lg:w-auto">Rechercher <ArrowRight className="size-4" /></Button>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Checkbox label="Retour dans une autre agence" checked={other} onChange={(e) => { setOther(e.target.checked); if (e.target.checked && !ret) setRet(locations.find((l) => l.id !== pickup)?.id ?? ''); }} />
        {other && (
          <div className="flex min-w-60 flex-1 items-center gap-2 sm:max-w-sm">
            <MapPin className="size-4 shrink-0 text-bronze-600" aria-hidden />
            <select aria-label="Agence de retour" value={ret} onChange={(e) => setRet(e.target.value)} className="h-10 w-full rounded-xl border border-ink-900/15 bg-white px-3 text-sm">
              {groups.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
        )}
        {error && <p role="alert" className="text-sm font-medium text-danger-700">{error}</p>}
      </div>
    </form>
  );
}

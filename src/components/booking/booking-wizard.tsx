'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, CreditCard, Lock, Minus, Plus, ShieldCheck, TicketPercent, TriangleAlert } from 'lucide-react';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Checkbox, Field, FormMessage, SelectField, TextArea, TextField } from '@/components/ui/form';
import { DateRangePicker, labelDate } from '@/components/ui/date-range-picker';
import { cn } from '@/lib/utils';
import { TIME_SLOTS, addDaysISO, ageAt, todayISO, zonedToUtc } from '@/lib/dates';
import { computeQuote, longTermPercent, rentalDays, type PromoRule } from '@/lib/pricing';
import { FUEL_LABELS, TRANSMISSION_LABELS, formatDateTime, formatEUR, formatEURRound } from '@/lib/format';
import { cardSchema, driverSchema, type CardInput } from '@/lib/validation';
import { checkAvailabilityAction, submitBookingAction, validateBookingAction } from '@/app/actions/booking';
import { checkPromoAction } from '@/app/actions/public';

type Loc = { id: string; name: string; city: string; address: string; hours: string; type: string };
type Ins = { id: string; name: string; description: string; dailyPrice: number; deductible: number; coverage: string[]; recommended: boolean };
type Extra = { id: string; name: string; description: string; price: number; pricingType: 'PER_DAY' | 'PER_RENTAL'; maxQuantity: number };
type Vehicle = { id: string; slug: string; name: string; version: string | null; image: string | null; category: string; dailyPrice: number; deposit: number; fuel: string; transmission: string; seats: number; minAge: number };
type Initial = { retrait?: string; retour?: string; du?: string; au?: string; hdu?: string; hau?: string; ass?: string };
type DriverDefaults = { firstName: string; lastName: string; email: string; phone: string; birthDate: string; license: string };

const STEPS = ['Véhicule', 'Agences', 'Dates', 'Options', 'Conducteur', 'Récapitulatif', 'Paiement'] as const;
const TITLES = ['', 'Votre véhicule', 'Lieux de retrait et de retour', 'Dates et horaires', 'Assurance et options', 'Conducteur principal', 'Récapitulatif', 'Paiement sécurisé'];
const driverFormSchema = driverSchema.extend({ notes: z.string().trim().max(500).optional() });
type DriverForm = z.infer<typeof driverFormSchema>;

const TEST_CARDS = [
  { label: 'Paiement réussi', number: '4242 4242 4242 4242', tone: 'success' },
  { label: 'Carte refusée', number: '4000 0000 0000 0002', tone: 'danger' },
  { label: 'Fonds insuffisants', number: '4000 0000 0000 9995', tone: 'danger' },
] as const;

export function BookingWizard({ vehicle, locations, insurances, extras, initial, driverDefaults }: {
  vehicle: Vehicle; locations: Loc[]; insurances: Ins[]; extras: Extra[]; initial: Initial; driverDefaults: DriverDefaults;
}) {
  const router = useRouter();
  const today = todayISO();
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [pickup, setPickup] = useState(initial.retrait && locations.some((l) => l.id === initial.retrait) ? initial.retrait : locations[0].id);
  const [ret, setRet] = useState(initial.retour && locations.some((l) => l.id === initial.retour) ? initial.retour : pickup);
  const [other, setOther] = useState(Boolean(initial.retour && initial.retour !== initial.retrait));
  const [dates, setDates] = useState({ start: initial.du ?? addDaysISO(today, 2), end: initial.au ?? addDaysISO(today, 5) });
  const [t1, setT1] = useState(initial.hdu ?? '10:00');
  const [t2, setT2] = useState(initial.hau ?? '10:00');
  const [insId, setInsId] = useState(insurances.find((i) => i.id === initial.ass)?.id ?? insurances.find((i) => i.recommended)?.id ?? insurances[0].id);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [promoInput, setPromoInput] = useState('');
  const [promo, setPromo] = useState<{ code: string; rule: PromoRule; label: string } | null>(null);
  const [promoMsg, setPromoMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [avail, setAvail] = useState<boolean | null>(null);
  const [terms, setTerms] = useState(false);
  const [paid, setPaid] = useState(false);

  const driverForm = useForm<DriverForm>({ resolver: zodResolver(driverFormSchema), defaultValues: { ...driverDefaults, notes: '' }, mode: 'onTouched' });
  const cardForm = useForm<CardInput>({ resolver: zodResolver(cardSchema), defaultValues: { number: '', name: '', expiry: '', cvc: '' }, mode: 'onTouched' });
  const birth = useWatch({ control: driverForm.control, name: 'birthDate' });
  const age = birth && /^\d{4}-\d{2}-\d{2}$/.test(birth) ? ageAt(birth) : undefined;

  const ins = insurances.find((i) => i.id === insId)!;
  const pickupLoc = locations.find((l) => l.id === pickup)!;
  const retLoc = locations.find((l) => l.id === (other ? ret : pickup))!;
  const chosenExtras = extras.filter((e) => (qty[e.id] ?? 0) > 0);

  const quote = useMemo(() => {
    if (!dates.start || !dates.end) return null;
    const start = zonedToUtc(dates.start, t1);
    const end = zonedToUtc(dates.end, t2);
    if (!(end > start)) return null;
    return computeQuote({
      dailyPrice: vehicle.dailyPrice, deposit: vehicle.deposit, start, end, insuranceDailyPrice: ins.dailyPrice,
      extras: chosenExtras.map((e) => ({ price: e.price, pricingType: e.pricingType, quantity: qty[e.id] })),
      oneWay: other && ret !== pickup, driverAge: age, promo: promo && rentalDays(start, end) >= promo.rule.minDays ? promo.rule : null,
    });
  }, [dates, t1, t2, vehicle, ins, chosenExtras, qty, other, ret, pickup, age, promo]);

  const goto = (n: number) => { setError(''); setStep(n); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const payload = () => {
    const d = driverForm.getValues();
    return {
      vehicleId: vehicle.id, pickupLocationId: pickup, returnLocationId: other ? ret : pickup,
      startDate: dates.start, startTime: t1, endDate: dates.end, endTime: t2, insuranceId: insId,
      extras: chosenExtras.map((e) => ({ id: e.id, quantity: qty[e.id] })), promoCode: promo?.code,
      driver: { firstName: d.firstName, lastName: d.lastName, email: d.email, phone: d.phone, birthDate: d.birthDate, license: d.license },
      notes: d.notes || undefined,
    };
  };

  const next = async () => {
    setError('');
    if (step === 3) {
      if (!quote) return setError('Choisissez des dates de retrait et de retour valides.');
      if (zonedToUtc(dates.start, t1).getTime() < Date.now() + 30 * 60_000) return setError('Le retrait doit être programmé au moins 30 minutes à l’avance.');
      setBusy(true);
      const r = await checkAvailabilityAction(vehicle.id, dates.start, t1, dates.end, t2);
      setBusy(false);
      if (!r.ok) return setError(r.message ?? 'Vérification impossible.');
      setAvail(Boolean(r.data?.available));
      if (!r.data?.available) return setError('Ce véhicule n’est pas disponible sur ces dates. Modifiez vos dates ou choisissez un autre véhicule.');
    }
    if (step === 5) {
      const ok = await driverForm.trigger();
      if (!ok) return;
      if (age !== undefined && age < vehicle.minAge) return setError(`Ce véhicule est réservé aux conducteurs de ${vehicle.minAge} ans et plus.`);
    }
    if (step === 6) {
      if (!terms) return setError('Veuillez accepter les conditions de location pour continuer.');
      setBusy(true);
      const r = await validateBookingAction(payload());
      setBusy(false);
      if (!r.ok) return setError(r.message ?? 'Vérification impossible.');
    }
    goto(step + 1);
  };

  const applyPromo = async () => {
    if (!promoInput.trim() || !quote) return;
    const r = await checkPromoAction(promoInput, quote.days);
    if (r.ok && r.data) {
      setPromo({ code: promoInput.trim().toUpperCase(), rule: { type: r.data.type, value: r.data.value, minDays: r.data.minDays }, label: r.data.label });
      setPromoMsg({ ok: true, text: r.data.label });
    } else {
      setPromo(null);
      setPromoMsg({ ok: false, text: r.message ?? 'Code invalide' });
    }
  };

  const pay = cardForm.handleSubmit(async (card) => {
    setError('');
    setBusy(true);
    const r = await submitBookingAction(payload(), card);
    if (r.ok && r.data) { setPaid(true); router.push(`/reservation/confirmation/${r.data.reference}`); return; }
    setBusy(false);
    setError(r.message ?? 'Le paiement a échoué.');
  });

  const youngDriver = age !== undefined && age < 25 && age >= vehicle.minAge;

  return (
    <div className="container-x pt-28 pb-32 lg:pb-24">
      <p className="eyebrow">Réservation</p>
      <h1 className="display mt-2 text-4xl sm:text-5xl">Finalisez votre <em>réservation</em></h1>

      <ol className="no-scrollbar mt-8 flex gap-2 overflow-x-auto pb-2" aria-label="Étapes de la réservation">
        {STEPS.map((s, i) => {
          const n = i + 1;
          const done = n < step;
          const current = n === step;
          return (
            <li key={s} className="shrink-0" aria-current={current ? 'step' : undefined}>
              <button disabled={n >= step || busy || paid} onClick={() => goto(n)} className={cn('flex items-center gap-2.5 rounded-full py-2 pr-4 pl-2 text-sm font-semibold transition', current ? 'bg-ink-900 text-ivory-50' : done ? 'bg-white text-ink-900 shadow-soft hover:bg-ivory-50' : 'bg-ink-900/[0.06] text-ink-500')}>
                <span className={cn('grid size-6 place-items-center rounded-full text-xs', current ? 'bg-bronze-400 text-ink-950' : done ? 'bg-ink-900 text-ivory-50' : 'bg-ink-900/10')}>{done ? <Check className="size-3.5" /> : n}</span>{s}
              </button>
            </li>
          );
        })}
      </ol>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0">
          <AnimatePresence mode="wait">
            <motion.section key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25 }} className="rounded-[28px] border border-ink-900/10 bg-white p-6 shadow-soft sm:p-9" aria-labelledby="step-title">
              <h2 id="step-title" className="display text-3xl">{TITLES[step]}</h2>

              {step === 1 && (
                <div className="mt-6 grid gap-6 sm:grid-cols-[260px_1fr]">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-ivory-200">{vehicle.image && <Image src={vehicle.image} alt={vehicle.name} fill sizes="260px" priority className="object-cover" unoptimized={vehicle.image.endsWith('.svg')} />}</div>
                  <div>
                    <p className="text-xs font-semibold tracking-widest text-ink-400 uppercase">{vehicle.category}</p>
                    <p className="display text-4xl">{vehicle.name}</p>
                    <p className="text-sm text-ink-500">{vehicle.version}</p>
                    <p className="mt-4 text-sm text-ink-600">{vehicle.seats} places · {TRANSMISSION_LABELS[vehicle.transmission]} · {FUEL_LABELS[vehicle.fuel]}</p>
                    <p className="mt-2 text-xl font-extrabold">{formatEURRound(vehicle.dailyPrice)} <span className="text-sm font-medium text-ink-400">/ jour TTC</span></p>
                    <Link href="/vehicules" className="mt-4 inline-block text-sm font-bold text-bronze-700 underline underline-offset-4">Choisir un autre véhicule</Link>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="mt-6 space-y-6">
                  <SelectField label="Agence de retrait" value={pickup} onChange={(e) => { setPickup(e.target.value); if (!other) setRet(e.target.value); }}>{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</SelectField>
                  <p className="-mt-3 text-sm text-ink-500">{pickupLoc.address} · Ouvert {pickupLoc.hours}</p>
                  <Checkbox label={<>Retour dans une autre agence <span className="text-ink-400">(+ 49 € TTC)</span></>} checked={other} onChange={(e) => { setOther(e.target.checked); if (e.target.checked) setRet(locations.find((l) => l.id !== pickup)?.id ?? pickup); }} />
                  {other && (
                    <>
                      <SelectField label="Agence de retour" value={ret} onChange={(e) => setRet(e.target.value)}>{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</SelectField>
                      <p className="-mt-3 text-sm text-ink-500">{retLoc.address} · Ouvert {retLoc.hours}</p>
                    </>
                  )}
                </div>
              )}

              {step === 3 && (
                <div className="mt-6 space-y-5">
                  <Field label="Période de location" htmlFor="w-dates"><DateRangePicker id="w-dates" start={dates.start} end={dates.end} onChange={(start, end) => { setDates({ start, end }); setAvail(null); }} /></Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <SelectField label={`Heure de retrait${dates.start ? ` — ${labelDate(dates.start)}` : ''}`} value={t1} onChange={(e) => setT1(e.target.value)}>{TIME_SLOTS.map((t) => <option key={t}>{t}</option>)}</SelectField>
                    <SelectField label={`Heure de retour${dates.end ? ` — ${labelDate(dates.end)}` : ''}`} value={t2} onChange={(e) => setT2(e.target.value)}>{TIME_SLOTS.map((t) => <option key={t}>{t}</option>)}</SelectField>
                  </div>
                  {quote && (
                    <p className="rounded-2xl bg-ivory-100 px-5 py-4 text-sm">
                      <strong>{quote.days} jour{quote.days > 1 ? 's' : ''} facturé{quote.days > 1 ? 's' : ''}</strong> · {formatEUR(vehicle.dailyPrice)} / jour
                      {longTermPercent(quote.days) > 0 && <span className="text-success-700"> · remise longue durée de {longTermPercent(quote.days)} % appliquée</span>}
                    </p>
                  )}
                  {avail === false && <p role="alert" className="flex items-center gap-2 text-sm font-semibold text-danger-700"><TriangleAlert className="size-4" />Véhicule indisponible sur cette période.</p>}
                </div>
              )}

              {step === 4 && (
                <div className="mt-6 space-y-9">
                  <fieldset>
                    <legend className="mb-3 text-sm font-bold">Protection</legend>
                    <div className="grid gap-3 md:grid-cols-3">
                      {insurances.map((i) => (
                        <label key={i.id} className={cn('relative flex cursor-pointer flex-col rounded-2xl border p-4 transition', insId === i.id ? 'border-ink-900 bg-ink-900/[0.03] ring-1 ring-ink-900' : 'border-ink-900/15 hover:border-ink-900/40')}>
                          <input type="radio" name="ins" className="sr-only" checked={insId === i.id} onChange={() => setInsId(i.id)} />
                          {i.recommended && <span className="absolute -top-2.5 left-4 rounded-full bg-bronze-400 px-2.5 py-0.5 text-[10px] font-bold text-ink-950 uppercase">Conseillée</span>}
                          <ShieldCheck className="size-5 text-bronze-600" />
                          <strong className="mt-2">{i.name}</strong>
                          <span className="text-sm font-bold">{i.dailyPrice ? `+${formatEURRound(i.dailyPrice)} / jour` : 'Incluse'}</span>
                          <span className="text-xs text-ink-500">Franchise {formatEURRound(i.deductible)}</span>
                          <ul className="mt-3 space-y-1 text-xs text-ink-600">{i.coverage.slice(0, 4).map((c) => <li key={c} className="flex gap-1.5"><Check className="mt-0.5 size-3 shrink-0 text-success-700" />{c}</li>)}</ul>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset>
                    <legend className="mb-3 text-sm font-bold">Options</legend>
                    <ul className="divide-y divide-ink-900/10 rounded-2xl border border-ink-900/10">
                      {extras.map((e) => {
                        const q = qty[e.id] ?? 0;
                        return (
                          <li key={e.id} className="flex items-center gap-4 p-4">
                            <div className="flex-1">
                              <p className="font-semibold">{e.name}</p>
                              <p className="text-xs text-ink-500">{e.description}</p>
                              <p className="mt-1 text-xs font-bold">{formatEUR(e.price)} {e.pricingType === 'PER_DAY' ? '/ jour' : '/ location'}</p>
                            </div>
                            <div className="flex items-center gap-2" role="group" aria-label={`Quantité ${e.name}`}>
                              <button type="button" aria-label={`Retirer ${e.name}`} disabled={q === 0} onClick={() => setQty({ ...qty, [e.id]: q - 1 })} className="grid size-9 place-items-center rounded-full border border-ink-900/20 disabled:opacity-30"><Minus className="size-4" /></button>
                              <span className="w-5 text-center font-bold" aria-live="polite">{q}</span>
                              <button type="button" aria-label={`Ajouter ${e.name}`} disabled={q >= e.maxQuantity} onClick={() => setQty({ ...qty, [e.id]: q + 1 })} className="grid size-9 place-items-center rounded-full border border-ink-900/20 disabled:opacity-30"><Plus className="size-4" /></button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </fieldset>
                  <div>
                    <label htmlFor="promo" className="mb-2 flex items-center gap-2 text-sm font-bold"><TicketPercent className="size-4 text-bronze-600" />Code promotionnel</label>
                    <div className="flex gap-2">
                      <input id="promo" value={promoInput} onChange={(e) => setPromoInput(e.target.value.toUpperCase())} placeholder="BIENVENUE10" className="h-12 flex-1 rounded-xl border border-ink-900/15 px-4 font-mono text-sm tracking-wider" />
                      <Button type="button" variant="outline" onClick={applyPromo}>Appliquer</Button>
                    </div>
                    {promoMsg && <p role="status" className={cn('mt-2 text-sm font-medium', promoMsg.ok ? 'text-success-700' : 'text-danger-700')}>{promoMsg.ok ? `✓ ${promoMsg.text}` : promoMsg.text}</p>}
                  </div>
                </div>
              )}

              {step === 5 && (
                <form className="mt-6 grid gap-5 sm:grid-cols-2" noValidate onSubmit={(e) => e.preventDefault()}>
                  <TextField label="Prénom" autoComplete="given-name" {...driverForm.register('firstName')} error={driverForm.formState.errors.firstName?.message} />
                  <TextField label="Nom" autoComplete="family-name" {...driverForm.register('lastName')} error={driverForm.formState.errors.lastName?.message} />
                  <TextField label="E-mail" type="email" autoComplete="email" {...driverForm.register('email')} error={driverForm.formState.errors.email?.message} hint="La confirmation et la facture y seront envoyées." />
                  <TextField label="Téléphone" type="tel" autoComplete="tel" {...driverForm.register('phone')} error={driverForm.formState.errors.phone?.message} />
                  <TextField label="Date de naissance" type="date" max={today} autoComplete="bday" {...driverForm.register('birthDate')} error={driverForm.formState.errors.birthDate?.message} />
                  <TextField label="N° de permis de conduire" {...driverForm.register('license')} error={driverForm.formState.errors.license?.message} hint="Permis valide depuis au moins 1 an." />
                  {youngDriver && <p className="rounded-xl bg-warning-100 px-4 py-3 text-sm text-warning-700 sm:col-span-2">Conducteur de moins de 25 ans : un supplément jeune conducteur de 15 € / jour s’applique.</p>}
                  <TextArea wrapperClassName="sm:col-span-2" label="Remarques (facultatif)" placeholder="Heure d’arrivée du vol, besoin particulier…" {...driverForm.register('notes')} className="min-h-24" />
                </form>
              )}

              {step === 6 && quote && (
                <div className="mt-6 space-y-6">
                  <dl className="grid gap-px overflow-hidden rounded-2xl bg-ink-900/10 text-sm sm:grid-cols-2">
                    {[
                      ['Véhicule', `${vehicle.name} ${vehicle.version ?? ''}`],
                      ['Protection', ins.name],
                      ['Retrait', `${formatDateTime(zonedToUtc(dates.start, t1))}\n${pickupLoc.name}`],
                      ['Retour', `${formatDateTime(zonedToUtc(dates.end, t2))}\n${retLoc.name}`],
                      ['Conducteur', `${driverForm.getValues('firstName')} ${driverForm.getValues('lastName')}`],
                      ['Options', chosenExtras.length ? chosenExtras.map((e) => `${e.name}${qty[e.id] > 1 ? ` ×${qty[e.id]}` : ''}`).join(', ') : 'Aucune'],
                    ].map(([k, v]) => (
                      <div key={k} className="bg-white p-4"><dt className="text-xs text-ink-500">{k}</dt><dd className="mt-0.5 font-semibold whitespace-pre-line">{v}</dd></div>
                    ))}
                  </dl>
                  <div className="rounded-2xl bg-ivory-100 p-5 text-sm">
                    <p className="font-bold">Caution : {formatEURRound(vehicle.deposit)}</p>
                    <p className="mt-1 text-ink-600">Une empreinte bancaire de ce montant sera réalisée au retrait, sans débit. Annulation gratuite jusqu’à 48 h avant le départ, remboursée à 50 % entre 24 et 48 h.</p>
                  </div>
                  <Checkbox checked={terms} onChange={(e) => setTerms(e.target.checked)} label={<>J’ai lu et j’accepte les <Link href="/conditions-de-location" target="_blank" className="font-semibold text-bronze-700 underline">conditions de location</Link> et les <Link href="/conditions-generales" target="_blank" className="font-semibold text-bronze-700 underline">conditions générales</Link>.</>} />
                </div>
              )}

              {step === 7 && quote && (
                <form className="mt-6 space-y-6" onSubmit={pay} noValidate>
                  <div className="rounded-2xl border border-bronze-400/60 bg-bronze-300/15 p-5 text-sm">
                    <p className="flex items-center gap-2 font-bold"><Lock className="size-4" />Mode test — aucun débit réel</p>
                    <p className="mt-1 text-ink-600">Utilisez une carte de test, avec une date d’expiration future (ex. 12/34) et un cryptogramme à 3 chiffres.</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {TEST_CARDS.map((c) => (
                        <button type="button" key={c.number} onClick={() => cardForm.reset({ number: c.number, name: `${driverForm.getValues('firstName')} ${driverForm.getValues('lastName')}`, expiry: '12/34', cvc: '123' })} className={cn('rounded-full border px-3 py-1.5 text-xs font-semibold transition hover:bg-white', c.tone === 'success' ? 'border-success-700/40 text-success-700' : 'border-danger-700/40 text-danger-700')}>{c.label} · {c.number}</button>
                      ))}
                    </div>
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <TextField wrapperClassName="sm:col-span-2" label="Numéro de carte" inputMode="numeric" autoComplete="cc-number" placeholder="4242 4242 4242 4242" {...cardForm.register('number', { onChange: (e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim(); } })} error={cardForm.formState.errors.number?.message} />
                    <TextField wrapperClassName="sm:col-span-2" label="Titulaire de la carte" autoComplete="cc-name" {...cardForm.register('name')} error={cardForm.formState.errors.name?.message} />
                    <TextField label="Expiration" placeholder="MM/AA" inputMode="numeric" autoComplete="cc-exp" {...cardForm.register('expiry', { onChange: (e) => { const d = e.target.value.replace(/\D/g, '').slice(0, 4); e.target.value = d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; } })} error={cardForm.formState.errors.expiry?.message} />
                    <TextField label="Cryptogramme" placeholder="123" inputMode="numeric" autoComplete="cc-csc" maxLength={4} {...cardForm.register('cvc')} error={cardForm.formState.errors.cvc?.message} />
                  </div>
                  <Button type="submit" size="lg" className="w-full" loading={busy}><CreditCard className="size-4" />Payer {formatEUR(quote.total)}</Button>
                  <p className="flex items-center justify-center gap-2 text-xs text-ink-500"><Lock className="size-3.5" />Les données de carte ne sont jamais enregistrées.</p>
                </form>
              )}

              {error && <div className="mt-6"><FormMessage state={{ ok: false, message: error }} /></div>}

              {step < 7 && (
                <div className="mt-9 flex items-center justify-between gap-3">
                  <Button variant="ghost" onClick={() => goto(step - 1)} disabled={step === 1 || busy}><ArrowLeft className="size-4" />Retour</Button>
                  <Button size="lg" onClick={next} loading={busy}>{step === 6 ? 'Accepter et payer' : 'Continuer'}<ArrowRight className="size-4" /></Button>
                </div>
              )}
              {step === 7 && <div className="mt-6"><Button variant="ghost" onClick={() => goto(6)} disabled={busy}><ArrowLeft className="size-4" />Retour au récapitulatif</Button></div>}
            </motion.section>
          </AnimatePresence>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start" aria-label="Récapitulatif du prix">
          <div className="rounded-[28px] border border-ink-900/10 bg-white p-6 shadow-lift">
            <div className="flex items-center gap-4">
              <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-ivory-200">{vehicle.image && <Image src={vehicle.image} alt="" fill sizes="96px" className="object-cover" unoptimized={vehicle.image.endsWith('.svg')} />}</div>
              <div><p className="display text-2xl leading-tight">{vehicle.name}</p><p className="text-xs text-ink-500">{vehicle.category}</p></div>
            </div>
            {quote ? (
              <dl className="mt-6 space-y-2.5 border-t border-ink-900/10 pt-5 text-sm">
                <div className="flex justify-between gap-3"><dt className="text-ink-500">Location · {quote.days} j × {formatEUR(vehicle.dailyPrice)}</dt><dd>{formatEUR(quote.baseTotal)}</dd></div>
                {quote.longTermDiscount > 0 && <div className="flex justify-between text-success-700"><dt>Remise longue durée</dt><dd>-{formatEUR(quote.longTermDiscount)}</dd></div>}
                {quote.promoDiscount > 0 && promo && <div className="flex justify-between text-success-700"><dt>Code {promo.code}</dt><dd>-{formatEUR(quote.promoDiscount)}</dd></div>}
                <div className="flex justify-between"><dt className="text-ink-500">Protection {ins.name}</dt><dd>{quote.insuranceTotal ? formatEUR(quote.insuranceTotal) : 'Incluse'}</dd></div>
                {chosenExtras.length > 0 && <div className="flex justify-between"><dt className="text-ink-500">Options ({chosenExtras.length})</dt><dd>{formatEUR(quote.extrasTotal)}</dd></div>}
                {quote.fees.map((f) => <div key={f.label} className="flex justify-between"><dt className="text-ink-500">{f.label}</dt><dd>{formatEUR(f.amount)}</dd></div>)}
                <div className="flex items-baseline justify-between border-t border-ink-900/10 pt-4"><dt className="font-bold">Total TTC</dt><dd className="text-3xl font-extrabold">{formatEUR(quote.total)}</dd></div>
                <p className="text-xs text-ink-500">dont TVA 20 % : {formatEUR(quote.taxIncluded)}</p>
              </dl>
            ) : <p className="mt-6 border-t border-ink-900/10 pt-5 text-sm text-ink-500">Choisissez vos dates pour voir le prix.</p>}
            <p className="mt-5 flex items-start gap-2 rounded-xl bg-ivory-100 p-3 text-xs text-ink-600"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-bronze-600" />Annulation gratuite jusqu’à 48 h avant le départ. Kilométrage illimité.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

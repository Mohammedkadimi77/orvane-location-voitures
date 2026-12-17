'use client';
import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarCog, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, FormMessage, SelectField } from '@/components/ui/form';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { useToast } from '@/components/ui/toast';
import { cancelReservationAction, modifyReservationAction } from '@/app/actions/booking';
import { TIME_SLOTS } from '@/lib/dates';
import { formatEUR } from '@/lib/format';

type Props = {
  reference: string;
  canModify: boolean;
  canCancel: boolean;
  refundPercent: number;
  refundAmount: number;
  current: { startDate: string; startTime: string; endDate: string; endTime: string; returnLocationId: string };
  locations: { id: string; name: string }[];
  blocked: string[];
};

/** Modification (dates, agence de retour) et annulation d'une réservation, côté client. */
export function ReservationActions({ reference, canModify, canCancel, refundPercent, refundAmount, current, locations, blocked }: Props) {
  const router = useRouter();
  const { toast } = useToast();
  const [modal, setModal] = useState<'modify' | 'cancel' | null>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const [dates, setDates] = useState({ start: current.startDate, end: current.endDate });
  const [t1, setT1] = useState(current.startTime);
  const [t2, setT2] = useState(current.endTime);
  const [ret, setRet] = useState(current.returnLocationId);
  const blockedSet = useMemo(() => blocked, [blocked]);

  const close = () => { setModal(null); setError(''); };

  const modify = () => start(async () => {
    setError('');
    if (!dates.start || !dates.end) { setError('Sélectionnez les nouvelles dates.'); return; }
    const r = await modifyReservationAction(reference, { startDate: dates.start, startTime: t1, endDate: dates.end, endTime: t2, returnLocationId: ret });
    if (!r.ok) { setError(r.message ?? 'Modification impossible.'); return; }
    const d = r.data?.delta ?? 0;
    toast(d > 0 ? `Réservation modifiée — supplément de ${formatEUR(d)} réglé (test).` : d < 0 ? `Réservation modifiée — ${formatEUR(-d)} remboursés (test).` : 'Réservation modifiée.');
    close();
    router.refresh();
  });

  const cancel = () => start(async () => {
    setError('');
    const r = await cancelReservationAction(reference);
    if (!r.ok) { setError(r.message ?? 'Annulation impossible.'); return; }
    toast(r.data?.refund ? `Réservation annulée — ${formatEUR(r.data.refund)} remboursés.` : 'Réservation annulée.');
    close();
    router.refresh();
  });

  if (!canModify && !canCancel) return null;

  return (
    <div className="flex flex-wrap gap-3">
      {canModify && <Button variant="outline" onClick={() => setModal('modify')}><CalendarCog className="size-4" />Modifier</Button>}
      {canCancel && <Button variant="ghost" className="text-danger-700 hover:bg-danger-100" onClick={() => setModal('cancel')}><XCircle className="size-4" />Annuler la réservation</Button>}

      <Dialog open={modal === 'modify'} onClose={close} title="Modifier la réservation" className="max-w-3xl">
        <div className="space-y-5">
          <Field label="Nouvelles dates" htmlFor="m-dates">
            <DateRangePicker id="m-dates" start={dates.start} end={dates.end} blocked={blockedSet} onChange={(s, e) => setDates({ start: s, end: e })} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField label="Heure de retrait" value={t1} onChange={(e) => setT1(e.target.value)}>{TIME_SLOTS.map((t) => <option key={t}>{t}</option>)}</SelectField>
            <SelectField label="Heure de retour" value={t2} onChange={(e) => setT2(e.target.value)}>{TIME_SLOTS.map((t) => <option key={t}>{t}</option>)}</SelectField>
          </div>
          <SelectField label="Agence de retour" value={ret} onChange={(e) => setRet(e.target.value)}>{locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</SelectField>
          <p className="text-xs text-ink-500">Le prix est recalculé. Une différence positive est réglée sur la carte utilisée, une différence négative est remboursée (mode test).</p>
          {error && <FormMessage state={{ ok: false, message: error }} />}
          <div className="flex justify-end gap-3"><Button variant="ghost" onClick={close}>Fermer</Button><Button onClick={modify} loading={pending}>Enregistrer les modifications</Button></div>
        </div>
      </Dialog>

      <Dialog open={modal === 'cancel'} onClose={close} title="Annuler la réservation">
        <p className="text-sm leading-6 text-ink-600">
          Selon nos conditions, vous serez remboursé(e) à hauteur de <strong>{refundPercent} %</strong>, soit <strong>{formatEUR(refundAmount)}</strong>. Cette action est définitive.
        </p>
        {error && <div className="mt-4"><FormMessage state={{ ok: false, message: error }} /></div>}
        <div className="mt-6 flex justify-end gap-3"><Button variant="ghost" onClick={close}>Conserver</Button><Button variant="danger" onClick={cancel} loading={pending}>Confirmer l’annulation</Button></div>
      </Dialog>
    </div>
  );
}

'use client';
import { useState } from 'react';
import { DateRangePicker, labelDate } from '@/components/ui/date-range-picker';

/** Calendrier de disponibilité (lecture + aperçu de sélection). */
export function AvailabilityCalendar({ blocked }: { blocked: string[] }) {
  const [r, setR] = useState({ start: '', end: '' });
  return (
    <div className="mt-6 max-w-3xl">
      <DateRangePicker inline start={r.start} end={r.end} blocked={blocked} onChange={(start, end) => setR({ start, end })} />
      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-ink-500">
        <span className="inline-flex items-center gap-2"><span className="size-3 rounded-full bg-ink-900" />Sélection</span>
        <span className="inline-flex items-center gap-2"><span className="size-3 rounded-full bg-ink-300/50" /><s>12</s> Indisponible</span>
        {r.start && r.end && <span className="font-semibold text-ink-900">Période libre : {labelDate(r.start)} → {labelDate(r.end)}</span>}
      </div>
    </div>
  );
}

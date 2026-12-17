'use client';
import Image from 'next/image';
import { useActionState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp, ImagePlus, Trash2 } from 'lucide-react';
import { deleteVehicleImageAction, moveVehicleImageAction, uploadVehicleImageAction } from '@/app/actions/admin';
import { ActionButton } from './action-button';
import { Button } from '@/components/ui/button';
import { FormMessage } from '@/components/ui/form';

type Img = { id: string; url: string; alt: string; credit: string | null };

export function ImageManager({ vehicleId, images }: { vehicleId: string; images: Img[] }) {
  const [state, action, pending] = useActionState(uploadVehicleImageAction.bind(null, vehicleId), { ok: false });
  const form = useRef<HTMLFormElement>(null);
  const router = useRouter();
  useEffect(() => { if (state.ok) { form.current?.reset(); router.refresh(); } }, [state, router]);

  return (
    <div>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {images.map((im, i) => (
          <li key={im.id} className="overflow-hidden rounded-2xl border border-ink-900/10 bg-white">
            <div className="relative aspect-[4/3] bg-ivory-200"><Image src={im.url} alt={im.alt} fill sizes="300px" className={im.url.endsWith('.svg') ? 'object-contain p-4' : 'object-cover'} unoptimized={im.url.endsWith('.svg')} />{i === 0 && <span className="absolute top-2 left-2 rounded-full bg-ink-900 px-2.5 py-0.5 text-[11px] font-bold text-ivory-50">Principale</span>}</div>
            <div className="flex items-center justify-between gap-1 p-2">
              <p className="truncate px-1 text-xs text-ink-500" title={im.credit ?? im.alt}>{im.url.endsWith('.svg') ? 'Illustration de repli' : im.credit ? 'Photo créditée' : 'Téléversée'}</p>
              <div className="flex">
                <ActionButton variant="ghost" action={moveVehicleImageAction.bind(null, im.id, -1)} className="!size-8 !px-0"><ArrowUp className="size-4" /><span className="sr-only">Monter</span></ActionButton>
                <ActionButton variant="ghost" action={moveVehicleImageAction.bind(null, im.id, 1)} className="!size-8 !px-0"><ArrowDown className="size-4" /><span className="sr-only">Descendre</span></ActionButton>
                <ActionButton variant="ghost" confirm="Supprimer cette image ?" action={deleteVehicleImageAction.bind(null, im.id)} className="!size-8 !px-0 text-danger-700"><Trash2 className="size-4" /><span className="sr-only">Supprimer</span></ActionButton>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <form ref={form} action={action} className="mt-5 flex flex-wrap items-end gap-3 rounded-2xl border border-dashed border-ink-900/20 bg-white p-4">
        <label className="text-xs font-semibold text-ink-500">Fichier (JPEG, PNG, WebP · 6 Mo max)<input name="image" type="file" accept="image/jpeg,image/png,image/webp" required className="mt-1 block text-sm file:mr-3 file:rounded-full file:border-0 file:bg-ink-900 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-ivory-50" /></label>
        <label className="text-xs font-semibold text-ink-500">Texte alternatif<input name="alt" maxLength={140} placeholder="Vue avant trois-quarts" className="mt-1 block h-10 w-64 rounded-xl border border-ink-900/15 px-3 text-sm" /></label>
        <Button type="submit" size="sm" loading={pending}><ImagePlus className="size-4" />Ajouter</Button>
        <FormMessage state={state} />
      </form>
      <p className="mt-2 text-xs text-ink-500">Les images sont recadrées en 16/10 et converties en WebP. La première image est utilisée sur les cartes du catalogue.</p>
    </div>
  );
}

'use client';
import { useState, useTransition } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Heart } from 'lucide-react';
import { toggleFavoriteAction } from '@/app/actions/public';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';

export function FavoriteButton({ vehicleId, initial, name, className }: { vehicleId: string; initial: boolean; name: string; className?: string }) {
  const [fav, setFav] = useState(initial);
  const [pending, start] = useTransition();
  const { toast } = useToast();
  const router = useRouter();
  const pathname = usePathname();

  const click = (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    const next = !fav;
    setFav(next);
    start(async () => {
      const res = await toggleFavoriteAction(vehicleId);
      if (res.message === 'AUTH') {
        setFav(!next);
        toast('Connectez-vous pour enregistrer vos favoris.', 'error');
        router.push(`/connexion?next=${encodeURIComponent(pathname)}`);
      } else if (res.ok) toast(res.data?.favorite ? `${name} ajouté aux favoris` : `${name} retiré des favoris`);
      else setFav(!next);
    });
  };

  return (
    <button type="button" onClick={click} disabled={pending} aria-pressed={fav} aria-label={fav ? `Retirer ${name} des favoris` : `Ajouter ${name} aux favoris`}
      className={cn('grid size-10 place-items-center rounded-full bg-white/90 text-ink-800 shadow-sm backdrop-blur transition hover:scale-110 hover:bg-white', className)}>
      <Heart className={cn('size-[18px] transition-colors', fav && 'fill-danger-700 text-danger-700')} />
    </button>
  );
}

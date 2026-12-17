import Image from 'next/image';
import { cn } from '@/lib/utils';

/** Image de véhicule (ratio fixe, chargement optimisé) avec repli illustré si aucune photo n'est disponible. */
export function VehicleImage({ src, alt, sizes, priority, className }: {
  src?: string | null; alt: string; sizes: string; priority?: boolean; className?: string;
}) {
  const isFallback = !src || src.includes('/fallback/');
  return (
    <div className={cn('relative overflow-hidden bg-ivory-200', className)}>
      <Image
        src={src ?? '/vehicles/fallback/economy.svg'} alt={alt} fill sizes={sizes} priority={priority}
        unoptimized={isFallback}
        className={cn('transition-transform duration-700 ease-out group-hover:scale-[1.04]', isFallback ? 'object-contain p-6' : 'object-cover')}
      />
    </div>
  );
}

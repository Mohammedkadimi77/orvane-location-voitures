import { Skeleton } from '@/components/ui/misc';

export default function Loading() {
  return (
    <div className="container-x pt-28 pb-24" aria-busy="true" aria-label="Chargement du catalogue">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-4 h-14 w-2/3 max-w-xl" />
      <Skeleton className="mt-8 h-14 w-full rounded-2xl" />
      <div className="mt-8 grid gap-8 lg:grid-cols-[300px_1fr]">
        <Skeleton className="hidden h-[560px] rounded-2xl lg:block" />
        <div className="grid gap-6 sm:grid-cols-2 2xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="overflow-hidden rounded-2xl border border-ink-900/10 bg-white">
              <Skeleton className="aspect-[4/3] rounded-none" />
              <div className="space-y-3 p-5"><Skeleton className="h-3 w-20" /><Skeleton className="h-7 w-40" /><Skeleton className="h-4 w-full" /><Skeleton className="h-8 w-24" /></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

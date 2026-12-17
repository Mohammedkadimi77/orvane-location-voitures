import { cn } from '@/lib/utils';

/** Marque ORVANE : un anneau ouvert (la roue / l'horizon) traversé d'un V bronze (le vecteur de route). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path d="M38.6 14.2A18 18 0 1 0 42 24" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <path d="M15.5 17 24 33l8.5-16" stroke="#C99D5D" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="40.2" cy="16.4" r="2.6" fill="#C99D5D" />
    </svg>
  );
}

export function Logo({ className, tone = 'dark' }: { className?: string; tone?: 'dark' | 'light' }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', tone === 'light' ? 'text-ivory-50' : 'text-ink-900', className)}>
      <LogoMark className="size-8" />
      <span className="text-[17px] font-extrabold tracking-[0.34em]">ORVANE</span>
    </span>
  );
}

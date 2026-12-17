import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ButtonHTMLAttributes, ComponentProps } from 'react';

const base =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]';
const variants = {
  primary: 'bg-ink-900 text-ivory-50 hover:bg-ink-700 shadow-sm',
  accent: 'bg-bronze-400 text-ink-950 hover:bg-bronze-300 shadow-sm',
  outline: 'border border-ink-900/20 bg-transparent text-ink-900 hover:border-ink-900 hover:bg-ink-900/[0.04]',
  light: 'border border-ivory-50/30 bg-ivory-50/10 text-ivory-50 backdrop-blur hover:bg-ivory-50/20',
  ghost: 'text-ink-700 hover:bg-ink-900/[0.06]',
  danger: 'bg-danger-700 text-white hover:bg-danger-700/90',
} as const;
const sizes = { sm: 'h-9 px-4 text-[13px]', md: 'h-11 px-6 text-sm', lg: 'h-14 px-8 text-[15px]', icon: 'size-10' } as const;

type Common = { variant?: keyof typeof variants; size?: keyof typeof sizes };

export const buttonClass = ({ variant = 'primary', size = 'md' }: Common = {}, className?: string) =>
  cn(base, variants[variant], sizes[size], className);

export function Button({
  variant, size, className, loading, children, disabled, ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & Common & { loading?: boolean }) {
  return (
    <button className={buttonClass({ variant, size }, className)} disabled={disabled || loading} {...props}>
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function ButtonLink({ variant, size, className, ...props }: ComponentProps<typeof Link> & Common) {
  return <Link className={buttonClass({ variant, size }, className)} {...props} />;
}

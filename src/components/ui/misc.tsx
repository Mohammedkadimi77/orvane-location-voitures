import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const tones = {
  neutral: 'bg-ink-900/[0.07] text-ink-700',
  success: 'bg-success-100 text-success-700',
  danger: 'bg-danger-100 text-danger-700',
  warning: 'bg-warning-100 text-warning-700',
  info: 'bg-info-100 text-info-700',
  bronze: 'bg-bronze-300/30 text-bronze-700',
  dark: 'bg-ink-900 text-ivory-50',
} as const;

export function Badge({ tone = 'neutral', className, children }: { tone?: keyof typeof tones; className?: string; children: ReactNode }) {
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold', tones[tone], className)}>{children}</span>;
}

export const statusTone = (s: string): keyof typeof tones =>
  ({ CONFIRMED: 'success', ACTIVE: 'info', COMPLETED: 'neutral', CANCELLED: 'danger', PENDING: 'warning', SUCCEEDED: 'success', FAILED: 'danger', REFUNDED: 'warning', NEW: 'bronze', READ: 'neutral', ARCHIVED: 'neutral', PLANNED: 'info', IN_PROGRESS: 'warning', DONE: 'success', ACTIVE_V: 'success' })[s] as keyof typeof tones ?? 'neutral';

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('rounded-[var(--radius-card)] border border-ink-900/10 bg-white shadow-soft', className)}>{children}</div>;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton', className)} aria-hidden />;
}

export function EmptyState({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-[var(--radius-card)] border border-dashed border-ink-900/20 bg-white/60 px-6 py-16 text-center">
      {icon && <div className="mb-5 grid size-14 place-items-center rounded-full bg-ink-900/[0.06] text-ink-600">{icon}</div>}
      <h3 className="display text-2xl">{title}</h3>
      {children && <p className="mt-2 max-w-md text-sm leading-6 text-ink-500">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function SectionHeading({ eyebrow, title, children, align = 'left', dark = false, className }: {
  eyebrow?: string; title: ReactNode; children?: ReactNode; align?: 'left' | 'center'; dark?: boolean; className?: string;
}) {
  return (
    <div className={cn('max-w-2xl', align === 'center' && 'mx-auto text-center', className)}>
      {eyebrow && <p className={dark ? 'eyebrow-dark' : 'eyebrow'}>{eyebrow}</p>}
      <h2 className={cn('display mt-3 text-4xl leading-[1.05] sm:text-5xl', dark ? 'text-ivory-50' : 'text-ink-900')}>{title}</h2>
      {children && <p className={cn('mt-4 text-base leading-7', dark ? 'text-ivory-300' : 'text-ink-500')}>{children}</p>}
    </div>
  );
}

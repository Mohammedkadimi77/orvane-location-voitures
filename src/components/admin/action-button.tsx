'use client';
import { useTransition, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import type { ActionState } from '@/lib/actions';

/** Bouton qui exécute une server action (avec confirmation facultative) et affiche le résultat. */
export function ActionButton({ action, confirm, children, variant = 'outline', size = 'sm', className }: {
  action: () => Promise<ActionState<unknown>>; confirm?: string; children: ReactNode;
  variant?: 'primary' | 'outline' | 'ghost' | 'danger' | 'accent'; size?: 'sm' | 'md'; className?: string;
}) {
  const [pending, start] = useTransition();
  const { toast } = useToast();
  const router = useRouter();
  return (
    <Button type="button" variant={variant} size={size} className={className} loading={pending}
      onClick={() => {
        if (confirm && !window.confirm(confirm)) return;
        start(async () => {
          const r = await action();
          if (r.message) toast(r.message, r.ok ? 'success' : 'error');
          router.refresh();
        });
      }}>
      {children}
    </Button>
  );
}

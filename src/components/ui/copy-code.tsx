'use client';
import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { cn } from '@/lib/utils';

export function CopyCode({ code, className }: { code: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(code); setDone(true); setTimeout(() => setDone(false), 2000); } catch { /* ignore */ } }}
      aria-label={`Copier le code ${code}`}
      className={cn('inline-flex items-center gap-2 rounded-full border border-dashed border-bronze-400 px-4 py-2 font-mono text-sm font-bold tracking-wider transition hover:bg-bronze-400/10', className)}>
      {code}{done ? <Check className="size-4" /> : <Copy className="size-4 opacity-70" />}
    </button>
  );
}

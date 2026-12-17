import type { ReactNode } from 'react';

/** Transition d'entrée en CSS pur : ne dépend pas de l'hydratation (meilleur LCP), neutralisée par prefers-reduced-motion. */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="animate-[pageIn_.35s_cubic-bezier(.22,1,.36,1)]">{children}</div>;
}

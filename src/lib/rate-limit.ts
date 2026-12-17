import { headers } from 'next/headers';

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

/**
 * Limiteur en mémoire (fenêtre fixe). Suffisant pour une instance unique ;
 * remplacer par Redis/Upstash en production multi-instances.
 */
export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  if (buckets.size > 5000) for (const [k, b] of buckets) if (b.resetAt < now) buckets.delete(k);
  const b = buckets.get(key);
  if (!b || b.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }
  b.count++;
  return b.count > limit ? { ok: false, retryAfter: Math.ceil((b.resetAt - now) / 1000) } : { ok: true, retryAfter: 0 };
}

export async function clientIp() {
  const h = await headers();
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'local';
}

/** Retourne un message d'erreur FR si la limite est dépassée, sinon null. */
export async function limitOrMessage(scope: string, limit: number, windowMs: number, extra = '') {
  const ip = await clientIp();
  const r = rateLimit(`${scope}:${ip}:${extra}`, limit, windowMs);
  return r.ok ? null : `Trop de tentatives. Réessayez dans ${r.retryAfter} secondes.`;
}

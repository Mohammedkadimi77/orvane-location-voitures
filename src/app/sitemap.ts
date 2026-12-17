import type { MetadataRoute } from 'next';
import { db } from '@/lib/db';
import { env } from '@/lib/env';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env().APP_URL.replace(/\/$/, '');
  const vehicles = await db.vehicle.findMany({ where: { status: 'ACTIVE' }, select: { slug: true, updatedAt: true } });
  const pages = ['', '/vehicules', '/offres', '/agences', '/a-propos', '/contact', '/faq', '/aide', '/conditions-de-location', '/conditions-generales', '/confidentialite', '/credits-photos', '/plan-du-site'];
  return [
    ...pages.map((p) => ({ url: `${base}${p}`, changeFrequency: 'weekly' as const, priority: p === '' ? 1 : 0.6 })),
    ...vehicles.map((v) => ({ url: `${base}/vehicules/${v.slug}`, lastModified: v.updatedAt, changeFrequency: 'weekly' as const, priority: 0.8 })),
  ];
}

import 'server-only';
import { cache } from 'react';
import type { Fuel, Prisma, Transmission } from '@prisma/client';
import { db } from '../db';
import { busyVehicleIds } from '../booking/availability';
import { zonedToUtc } from '../dates';

export type CatalogParams = {
  q?: string; brand?: string[]; model?: string; category?: string[]; fuel?: string[]; transmission?: string;
  seats?: number; doors?: number; min?: number; max?: number; eco?: boolean; featured?: boolean;
  sort?: string; page?: number; du?: string; au?: string; hdu?: string; hau?: string; dispo?: boolean; ids?: string[];
};

export const PAGE_SIZE = 12;

const cardInclude = {
  brand: true, category: true, images: { orderBy: { position: 'asc' as const }, take: 1 }, reviews: { select: { rating: true } },
} satisfies Prisma.VehicleInclude;

type Row = Prisma.VehicleGetPayload<{ include: typeof cardInclude }>;

export type VehicleCard = ReturnType<typeof toCard>;

export function toCard(v: Row, extra: { available?: boolean } = {}) {
  const ratings = v.reviews.map((r) => r.rating);
  return {
    id: v.id, slug: v.slug, brand: v.brand.name, model: v.model, version: v.version, year: v.year,
    category: v.category.name, categorySlug: v.category.slug, dailyPrice: v.dailyPrice, fuel: v.fuel, transmission: v.transmission,
    seats: v.seats, doors: v.doors, luggage: v.luggage, powerHp: v.powerHp, rangeKm: v.rangeKm, featured: v.featured,
    image: v.images[0] ? { url: v.images[0].url, alt: v.images[0].alt } : null,
    rating: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null, reviewCount: ratings.length,
    available: extra.available ?? true,
  };
}

function where(p: CatalogParams): Prisma.VehicleWhereInput {
  const and: Prisma.VehicleWhereInput[] = [{ status: 'ACTIVE' }];
  if (p.q) {
    const terms = p.q.trim().split(/\s+/).filter(Boolean);
    for (const t of terms) and.push({ OR: [{ model: { contains: t, mode: 'insensitive' } }, { brand: { name: { contains: t, mode: 'insensitive' } } }, { version: { contains: t, mode: 'insensitive' } }] });
  }
  if (p.brand?.length) and.push({ brand: { slug: { in: p.brand } } });
  if (p.model) and.push({ model: p.model });
  if (p.category?.length) and.push({ category: { slug: { in: p.category } } });
  if (p.fuel?.length) and.push({ fuel: { in: p.fuel as Fuel[] } });
  if (p.eco) and.push({ fuel: { in: ['ELECTRIC', 'HYBRID', 'PLUGIN_HYBRID'] } });
  if (p.transmission) and.push({ transmission: p.transmission as Transmission });
  if (p.seats) and.push({ seats: { gte: p.seats } });
  if (p.doors) and.push({ doors: p.doors });
  if (p.min !== undefined) and.push({ dailyPrice: { gte: p.min * 100 } });
  if (p.max !== undefined) and.push({ dailyPrice: { lte: p.max * 100 } });
  if (p.featured) and.push({ featured: true });
  if (p.ids) and.push({ slug: { in: p.ids } });
  return { AND: and };
}

const orderBy = (sort?: string): Prisma.VehicleOrderByWithRelationInput[] => {
  switch (sort) {
    case 'prix-asc': return [{ dailyPrice: 'asc' }];
    case 'prix-desc': return [{ dailyPrice: 'desc' }];
    case 'puissance': return [{ powerHp: 'desc' }];
    case 'recent': return [{ year: 'desc' }, { createdAt: 'desc' }];
    default: return [{ featured: 'desc' }, { dailyPrice: 'asc' }];
  }
};

export async function searchVehicles(p: CatalogParams) {
  const page = Math.max(1, p.page ?? 1);
  let busy = new Set<string>();
  const hasDates = Boolean(p.du && p.au);
  if (hasDates) busy = await busyVehicleIds(zonedToUtc(p.du!, p.hdu ?? '10:00'), zonedToUtc(p.au!, p.hau ?? '10:00'));

  const w = where(p);
  const finalWhere: Prisma.VehicleWhereInput = hasDates && p.dispo ? { AND: [w, { id: { notIn: [...busy] } }] } : w;
  const [total, rows] = await Promise.all([
    db.vehicle.count({ where: finalWhere }),
    db.vehicle.findMany({ where: finalWhere, include: cardInclude, orderBy: orderBy(p.sort), skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
  ]);
  const items = rows.map((r) => toCard(r, { available: !busy.has(r.id) }));
  if (hasDates && !p.dispo) items.sort((a, b) => Number(b.available) - Number(a.available));
  return { items, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export const getFilterOptions = cache(async () => {
  const [brands, categories, models, price] = await Promise.all([
    db.vehicleBrand.findMany({ where: { vehicles: { some: { status: 'ACTIVE' } } }, orderBy: { name: 'asc' }, select: { name: true, slug: true, _count: { select: { vehicles: true } } } }),
    db.vehicleCategory.findMany({ orderBy: { position: 'asc' }, select: { slug: true, name: true, _count: { select: { vehicles: true } } } }),
    db.vehicle.findMany({ where: { status: 'ACTIVE' }, select: { model: true, brand: { select: { slug: true } } }, orderBy: { model: 'asc' } }),
    db.vehicle.aggregate({ where: { status: 'ACTIVE' }, _min: { dailyPrice: true }, _max: { dailyPrice: true } }),
  ]);
  return {
    brands, categories, models: models.map((m) => ({ model: m.model, brand: m.brand.slug })),
    minPrice: Math.floor((price._min.dailyPrice ?? 3000) / 100), maxPrice: Math.ceil((price._max.dailyPrice ?? 80000) / 100),
  };
});

export const getFeatured = cache(async (take = 6) => {
  const rows = await db.vehicle.findMany({ where: { status: 'ACTIVE', featured: true }, include: cardInclude, orderBy: { dailyPrice: 'desc' }, take });
  return rows.map((r) => toCard(r));
});

export const getCategoriesWithCover = cache(async () => {
  const cats = await db.vehicleCategory.findMany({
    orderBy: { position: 'asc' },
    include: { vehicles: { where: { status: 'ACTIVE' }, orderBy: [{ featured: 'desc' }, { dailyPrice: 'desc' }], select: { dailyPrice: true, images: { orderBy: { position: 'asc' }, take: 1, select: { url: true, alt: true } } } } },
  });
  return cats.map((c) => ({
    slug: c.slug, name: c.name, tagline: c.tagline, count: c.vehicles.length,
    from: c.vehicles.length ? Math.min(...c.vehicles.map((v) => v.dailyPrice)) : 0,
    cover: c.vehicles.find((v) => v.images[0] && !v.images[0].url.includes('fallback'))?.images[0] ?? c.vehicles[0]?.images[0] ?? null,
  }));
});

export async function getVehicleBySlug(slug: string) {
  return db.vehicle.findUnique({
    where: { slug },
    include: { brand: true, category: true, images: { orderBy: { position: 'asc' } }, reviews: { orderBy: { createdAt: 'desc' }, take: 6 } },
  });
}

export async function getSimilar(vehicle: { id: string; categoryId: string; dailyPrice: number }, take = 4) {
  const rows = await db.vehicle.findMany({
    where: { status: 'ACTIVE', id: { not: vehicle.id }, categoryId: vehicle.categoryId },
    include: cardInclude, take: 20,
  });
  rows.sort((a, b) => Math.abs(a.dailyPrice - vehicle.dailyPrice) - Math.abs(b.dailyPrice - vehicle.dailyPrice));
  return rows.slice(0, take).map((r) => toCard(r));
}

const LOCATION_ORDER = ['paris-gare-de-lyon', 'paris-cdg', 'paris-orly', 'lyon-part-dieu', 'marseille-saint-charles', 'nice-aeroport', 'bordeaux-saint-jean', 'toulouse-blagnac', 'lille-europe'];

export const getBookingReferenceData = cache(async () => {
  const [locations, insurances, extras] = await Promise.all([
    db.location.findMany({ where: { active: true } }).then((l) => l.sort((a, b) => LOCATION_ORDER.indexOf(a.slug) - LOCATION_ORDER.indexOf(b.slug))),
    db.insurance.findMany({ where: { active: true }, orderBy: { position: 'asc' } }),
    db.extra.findMany({ where: { active: true }, orderBy: { name: 'asc' } }),
  ]);
  return { locations, insurances, extras };
});

export async function getFavoriteIds(userId: string | undefined) {
  if (!userId) return new Set<string>();
  const favs = await db.favorite.findMany({ where: { userId }, select: { vehicleId: true } });
  return new Set(favs.map((f) => f.vehicleId));
}

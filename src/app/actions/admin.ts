'use server';
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import sharp from 'sharp';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { Prisma, type ReservationStatus } from '@prisma/client';
import { db } from '@/lib/db';
import { assertAdmin } from '@/lib/auth/session';
import { AppError, fail, ok, toActionError, type ActionState } from '@/lib/actions';
import { maintenanceSchema, promotionSchema, vehicleAdminSchema } from '@/lib/validation';
import { cancelReservation, modifyReservation } from '@/lib/booking/service';
import { slugify } from '@/lib/utils';
import { zonedToUtc } from '@/lib/dates';

const UPLOAD_DIR = path.join(process.cwd(), 'storage', 'uploads');

function revalidateFleet() {
  revalidatePath('/', 'layout');
}

/* ——— Véhicules ——— */

async function vehicleData(form: FormData) {
  const d = vehicleAdminSchema.parse(Object.fromEntries(form));
  const brandName = d.brandName.trim();
  const brand = await db.vehicleBrand.upsert({ where: { name: brandName }, update: {}, create: { name: brandName, slug: slugify(brandName) } });
  return {
    brandId: brand.id, model: d.model, version: d.version || null, year: d.year, categoryId: d.categoryId,
    dailyPrice: Math.round(d.dailyPrice * 100), deposit: Math.round(d.deposit * 100), fuel: d.fuel, transmission: d.transmission,
    seats: d.seats, doors: d.doors, luggage: d.luggage, powerHp: d.powerHp, rangeKm: d.rangeKm === '' || d.rangeKm === undefined ? null : d.rangeKm,
    color: d.color, plate: d.plate.toUpperCase(), mileageKm: d.mileageKm, minAge: d.minAge, description: d.description,
    features: (d.features ?? '').split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 30), status: d.status, featured: d.featured === 'on',
    brandName,
  };
}

const uniqueError = (e: unknown, field: string) =>
  e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002' && String(e.meta?.target ?? '').includes(field);

export async function createVehicleAction(_: ActionState, form: FormData): Promise<ActionState> {
  let id: string;
  try {
    await assertAdmin();
    const { brandName, ...data } = await vehicleData(form);
    let slug = slugify(`${brandName} ${data.model}`);
    if (await db.vehicle.findUnique({ where: { slug } })) slug = `${slug}-${randomBytes(2).toString('hex')}`;
    const v = await db.vehicle.create({ data: { ...data, slug, images: { create: [] } } });
    id = v.id;
    revalidateFleet();
  } catch (e) {
    if (uniqueError(e, 'plate')) return fail('Cette immatriculation existe déjà.', { plate: ['Immatriculation déjà utilisée'] });
    return toActionError(e);
  }
  redirect(`/admin/vehicules/${id}?cree=1`);
}

export async function updateVehicleAction(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  try {
    await assertAdmin();
    const { brandName: _b, ...data } = await vehicleData(form);
    await db.vehicle.update({ where: { id }, data });
    revalidateFleet();
    return ok('Véhicule enregistré.');
  } catch (e) {
    if (uniqueError(e, 'plate')) return fail('Cette immatriculation existe déjà.', { plate: ['Immatriculation déjà utilisée'] });
    return toActionError(e);
  }
}

export async function deleteVehicleAction(id: string): Promise<ActionState> {
  try {
    await assertAdmin();
    const count = await db.reservation.count({ where: { vehicleId: id } });
    if (count > 0) {
      return fail(`Ce véhicule a ${count} réservation(s) dans l’historique : il ne peut pas être supprimé. Passez-le en « Inactif » pour le retirer du catalogue.`);
    }
    const images = await db.vehicleImage.findMany({ where: { vehicleId: id } });
    await db.vehicle.delete({ where: { id } });
    await Promise.all(images.filter((i) => i.url.startsWith('/api/uploads/')).map((i) => fs.rm(path.join(UPLOAD_DIR, path.basename(i.url)), { force: true })));
    revalidateFleet();
  } catch (e) {
    return toActionError(e);
  }
  redirect('/admin/vehicules?supprime=1');
}

export async function uploadVehicleImageAction(vehicleId: string, _: ActionState, form: FormData): Promise<ActionState> {
  try {
    await assertAdmin();
    const file = form.get('image');
    const alt = String(form.get('alt') ?? '').trim().slice(0, 140);
    if (!(file instanceof File) || file.size === 0) return fail('Sélectionnez une image.');
    if (file.size > 6 * 1024 * 1024) return fail('Image trop lourde (6 Mo maximum).');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return fail('Formats acceptés : JPEG, PNG, WebP.');
    const input = Buffer.from(await file.arrayBuffer());
    // Ré-encodage systématique : neutralise tout contenu non image et normalise le format.
    const out = await sharp(input, { limitInputPixels: 40_000_000 }).rotate().resize(2000, 1250, { fit: 'cover', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer()
      .catch(() => { throw new AppError('Fichier image illisible.'); });
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    const name = `${vehicleId.toLowerCase()}-${randomBytes(6).toString('hex')}.webp`;
    await fs.writeFile(path.join(UPLOAD_DIR, name), out);
    const v = await db.vehicle.findUniqueOrThrow({ where: { id: vehicleId }, include: { brand: true, images: true } });
    // Remplace l'illustration de repli dès qu'une vraie photo est ajoutée.
    const fallback = v.images.filter((i) => i.url.includes('/fallback/'));
    await db.$transaction([
      ...fallback.map((f) => db.vehicleImage.delete({ where: { id: f.id } })),
      db.vehicleImage.create({ data: { vehicleId, url: `/api/uploads/${name}`, alt: alt || `${v.brand.name} ${v.model}`, position: v.images.length - fallback.length } }),
    ]);
    revalidateFleet();
    return ok('Image ajoutée.');
  } catch (e) {
    return toActionError(e);
  }
}

export async function deleteVehicleImageAction(imageId: string): Promise<ActionState> {
  try {
    await assertAdmin();
    const img = await db.vehicleImage.delete({ where: { id: imageId } });
    if (img.url.startsWith('/api/uploads/')) await fs.rm(path.join(UPLOAD_DIR, path.basename(img.url)), { force: true });
    const rest = await db.vehicleImage.findMany({ where: { vehicleId: img.vehicleId }, orderBy: { position: 'asc' } });
    if (rest.length === 0) {
      const v = await db.vehicle.findUniqueOrThrow({ where: { id: img.vehicleId }, include: { category: true } });
      await db.vehicleImage.create({ data: { vehicleId: v.id, url: `/vehicles/fallback/${v.category.slug}.svg`, alt: `${v.model} — illustration`, position: 0 } });
    } else {
      await db.$transaction(rest.map((r, i) => db.vehicleImage.update({ where: { id: r.id }, data: { position: i } })));
    }
    revalidateFleet();
    return ok('Image supprimée.');
  } catch (e) {
    return toActionError(e);
  }
}

export async function moveVehicleImageAction(imageId: string, direction: -1 | 1): Promise<ActionState> {
  try {
    await assertAdmin();
    const img = await db.vehicleImage.findUniqueOrThrow({ where: { id: imageId } });
    const list = await db.vehicleImage.findMany({ where: { vehicleId: img.vehicleId }, orderBy: { position: 'asc' } });
    const i = list.findIndex((x) => x.id === imageId);
    const j = i + direction;
    if (j < 0 || j >= list.length) return ok();
    [list[i], list[j]] = [list[j], list[i]];
    await db.$transaction(list.map((x, k) => db.vehicleImage.update({ where: { id: x.id }, data: { position: k } })));
    revalidateFleet();
    return ok('Ordre mis à jour.');
  } catch (e) {
    return toActionError(e);
  }
}

/* ——— Tarifs ——— */

export async function updatePricesAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    await assertAdmin();
    const updates: Prisma.PrismaPromise<unknown>[] = [];
    for (const [k, v] of form.entries()) {
      const n = Number(v);
      if (!Number.isFinite(n) || n < 0 || n > 20000) return fail('Un des montants est invalide.');
      const cents = Math.round(n * 100);
      if (k.startsWith('v:')) { if (cents <= 0) return fail('Le prix journalier doit être positif.'); updates.push(db.vehicle.update({ where: { id: k.slice(2) }, data: { dailyPrice: cents } })); }
      if (k.startsWith('i:')) updates.push(db.insurance.update({ where: { id: k.slice(2) }, data: { dailyPrice: cents } }));
      if (k.startsWith('e:')) updates.push(db.extra.update({ where: { id: k.slice(2) }, data: { price: cents } }));
    }
    await db.$transaction(updates);
    revalidateFleet();
    return ok(`${updates.length} tarif(s) enregistré(s).`);
  } catch (e) {
    return toActionError(e);
  }
}

export async function adjustCategoryPricesAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    await assertAdmin();
    const categoryId = String(form.get('categoryId') ?? '');
    const pct = Number(form.get('percent'));
    if (!Number.isFinite(pct) || pct < -50 || pct > 100 || pct === 0) return fail('Pourcentage invalide (entre -50 et +100, non nul).');
    const n = await db.$executeRaw`UPDATE "Vehicle" SET "dailyPrice" = GREATEST(100, ROUND("dailyPrice" * ${1 + pct / 100})) WHERE ${categoryId ? Prisma.sql`"categoryId" = ${categoryId}` : Prisma.sql`TRUE`}`;
    revalidateFleet();
    return ok(`${n} véhicule(s) ajusté(s) de ${pct > 0 ? '+' : ''}${pct} %.`);
  } catch (e) {
    return toActionError(e);
  }
}

/* ——— Réservations ——— */

const TRANSITIONS: Record<ReservationStatus, ReservationStatus[]> = {
  PENDING: ['CONFIRMED'], CONFIRMED: ['ACTIVE'], ACTIVE: ['COMPLETED'], COMPLETED: [], CANCELLED: [],
};

export async function setReservationStatusAction(reference: string, status: ReservationStatus): Promise<ActionState> {
  try {
    const admin = await assertAdmin();
    if (status === 'CANCELLED') {
      const r = await cancelReservation(admin.id, reference, { admin: true });
      revalidatePath('/admin', 'layout');
      return ok(`Réservation annulée, ${(r.refund / 100).toFixed(2).replace('.', ',')} € remboursés.`);
    }
    const r = await db.reservation.findUniqueOrThrow({ where: { reference } });
    if (!TRANSITIONS[r.status].includes(status)) return fail('Transition de statut non autorisée.');
    await db.reservation.update({ where: { reference }, data: { status } });
    revalidatePath('/admin', 'layout');
    return ok('Statut mis à jour.');
  } catch (e) {
    return toActionError(e);
  }
}

export async function adminModifyReservationAction(reference: string, _: ActionState, form: FormData): Promise<ActionState> {
  try {
    const admin = await assertAdmin();
    const get = (k: string) => String(form.get(k) ?? '');
    const res = await modifyReservation(admin.id, reference, { startDate: get('startDate'), startTime: get('startTime'), endDate: get('endDate'), endTime: get('endTime'), returnLocationId: get('returnLocationId') }, true);
    revalidatePath('/admin', 'layout');
    return ok(`Réservation modifiée (écart ${(res.delta / 100).toFixed(2).replace('.', ',')} €).`);
  } catch (e) {
    return toActionError(e);
  }
}

/* ——— Clients ——— */

export async function setUserActiveAction(userId: string, active: boolean): Promise<ActionState> {
  try {
    const admin = await assertAdmin();
    if (userId === admin.id) return fail('Vous ne pouvez pas désactiver votre propre compte.');
    await db.user.update({ where: { id: userId }, data: { isActive: active } });
    revalidatePath('/admin/clients', 'layout');
    return ok(active ? 'Compte réactivé.' : 'Compte désactivé.');
  } catch (e) {
    return toActionError(e);
  }
}

export async function setUserRoleAction(userId: string, role: 'CUSTOMER' | 'ADMIN'): Promise<ActionState> {
  try {
    const admin = await assertAdmin();
    if (userId === admin.id) return fail('Vous ne pouvez pas modifier votre propre rôle.');
    await db.user.update({ where: { id: userId }, data: { role } });
    revalidatePath('/admin/clients', 'layout');
    return ok(role === 'ADMIN' ? 'Droits administrateur accordés.' : 'Droits administrateur retirés.');
  } catch (e) {
    return toActionError(e);
  }
}

/* ——— Promotions ——— */

function promoData(form: FormData) {
  const d = promotionSchema.parse(Object.fromEntries(form));
  if (d.type === 'PERCENT' && d.value > 90) throw new AppError('Une remise en pourcentage ne peut pas dépasser 90 %.');
  const startsAt = zonedToUtc(d.startsAt, '00:00');
  const endsAt = zonedToUtc(d.endsAt, '23:59');
  if (endsAt <= startsAt) throw new AppError('La date de fin doit suivre la date de début.');
  return {
    code: d.code, label: d.label, description: d.description, type: d.type, value: d.type === 'FIXED' ? Math.round(d.value * 100) : Math.round(d.value),
    minDays: d.minDays, startsAt, endsAt, maxUses: d.maxUses === '' || d.maxUses === undefined ? null : d.maxUses,
    active: d.active === 'on', highlight: d.highlight === 'on',
  };
}

export async function savePromotionAction(id: string | null, _: ActionState, form: FormData): Promise<ActionState> {
  try {
    await assertAdmin();
    const data = promoData(form);
    if (id) await db.promotion.update({ where: { id }, data });
    else await db.promotion.create({ data });
    revalidatePath('/', 'layout');
    return ok(id ? 'Code promotionnel mis à jour.' : 'Code promotionnel créé.');
  } catch (e) {
    if (uniqueError(e, 'code')) return fail('Ce code existe déjà.', { code: ['Code déjà utilisé'] });
    return toActionError(e);
  }
}

export async function deletePromotionAction(id: string): Promise<ActionState> {
  try {
    await assertAdmin();
    const used = await db.reservation.count({ where: { promotionId: id } });
    if (used > 0) {
      await db.promotion.update({ where: { id }, data: { active: false } });
      revalidatePath('/', 'layout');
      return ok('Code utilisé par des réservations : il a été désactivé plutôt que supprimé.');
    }
    await db.promotion.delete({ where: { id } });
    revalidatePath('/', 'layout');
    return ok('Code supprimé.');
  } catch (e) {
    return toActionError(e);
  }
}

/* ——— Maintenance ——— */

export async function saveMaintenanceAction(id: string | null, _: ActionState, form: FormData): Promise<ActionState> {
  try {
    await assertAdmin();
    const d = maintenanceSchema.parse(Object.fromEntries(form));
    const startsAt = zonedToUtc(d.startsAt, '00:00');
    const endsAt = zonedToUtc(d.endsAt, '23:59');
    if (endsAt <= startsAt) return fail('La date de fin doit suivre la date de début.');
    if (d.status !== 'DONE') {
      const clash = await db.reservation.findFirst({
        where: { vehicleId: d.vehicleId, status: { in: ['CONFIRMED', 'ACTIVE', 'PENDING'] }, startAt: { lt: endsAt }, endAt: { gt: startsAt } },
        select: { reference: true },
      });
      if (clash) return fail(`Conflit avec la réservation ${clash.reference} sur cette période. Déplacez-la ou choisissez d’autres dates.`);
    }
    const data = { vehicleId: d.vehicleId, type: d.type, startsAt, endsAt, cost: Math.round(d.cost * 100), notes: d.notes || null, status: d.status };
    if (id) await db.maintenanceRecord.update({ where: { id }, data });
    else await db.maintenanceRecord.create({ data });
    revalidatePath('/', 'layout');
    return ok(id ? 'Intervention mise à jour.' : 'Intervention planifiée.');
  } catch (e) {
    return toActionError(e);
  }
}

export async function deleteMaintenanceAction(id: string): Promise<ActionState> {
  try {
    await assertAdmin();
    await db.maintenanceRecord.delete({ where: { id } });
    revalidatePath('/', 'layout');
    return ok('Intervention supprimée.');
  } catch (e) {
    return toActionError(e);
  }
}

/* ——— Messages ——— */

export async function setMessageStatusAction(id: string, status: 'NEW' | 'READ' | 'ARCHIVED'): Promise<ActionState> {
  try {
    await assertAdmin();
    await db.contactMessage.update({ where: { id }, data: { status } });
    revalidatePath('/admin', 'layout');
    return ok('Message mis à jour.');
  } catch (e) {
    return toActionError(e);
  }
}

export async function deleteMessageAction(id: string): Promise<ActionState> {
  try {
    await assertAdmin();
    await db.contactMessage.delete({ where: { id } });
    revalidatePath('/admin', 'layout');
    return ok('Message supprimé.');
  } catch (e) {
    return toActionError(e);
  }
}

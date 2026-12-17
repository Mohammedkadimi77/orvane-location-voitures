'use server';
import { db } from '@/lib/db';
import { fail, ok, toActionError, type ActionState } from '@/lib/actions';
import { getCurrentUser } from '@/lib/auth/session';
import { limitOrMessage } from '@/lib/rate-limit';
import { contactSchema, newsletterSchema } from '@/lib/validation';
import { checkPromo } from '@/lib/pricing';
import { revalidatePath } from 'next/cache';

export async function subscribeNewsletterAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const limited = await limitOrMessage('newsletter', 5, 10 * 60_000);
    if (limited) return fail(limited);
    const { email } = newsletterSchema.parse(Object.fromEntries(form));
    await db.newsletterSubscriber.upsert({ where: { email }, update: {}, create: { email } });
    return ok('Merci ! Vous êtes inscrit(e) à la newsletter ORVANE.');
  } catch (e) {
    return toActionError(e);
  }
}

export async function contactAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const limited = await limitOrMessage('contact', 4, 10 * 60_000);
    if (limited) return fail(limited);
    const raw = Object.fromEntries(form);
    if (raw.website) return ok('Merci, votre message a bien été envoyé.'); // pot de miel : silencieux
    const d = contactSchema.parse(raw);
    await db.contactMessage.create({ data: { name: d.name, email: d.email, subject: d.subject, message: d.message } });
    return ok('Merci, votre message a bien été envoyé. Nous vous répondons sous 24 heures ouvrées.');
  } catch (e) {
    return toActionError(e);
  }
}

export async function toggleFavoriteAction(vehicleId: string): Promise<ActionState<{ favorite: boolean }>> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: 'AUTH' };
  const key = { userId_vehicleId: { userId: user.id, vehicleId } };
  const existing = await db.favorite.findUnique({ where: key });
  if (existing) await db.favorite.delete({ where: key });
  else await db.favorite.create({ data: { userId: user.id, vehicleId } });
  revalidatePath('/compte/favoris');
  return { ok: true, data: { favorite: !existing } };
}

export async function checkPromoAction(code: string, days: number): Promise<ActionState<{ type: 'PERCENT' | 'FIXED'; value: number; minDays: number; label: string }>> {
  const limited = await limitOrMessage('promo', 30, 10 * 60_000);
  if (limited) return fail(limited);
  const promo = await db.promotion.findUnique({ where: { code: code.trim().toUpperCase() } });
  if (!promo) return fail('Code promotionnel inconnu.');
  const check = checkPromo(promo, days);
  if (!check.ok) return fail(check.reason);
  return ok('Code appliqué', { type: promo.type, value: promo.value, minDays: promo.minDays, label: promo.label });
}

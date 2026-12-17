'use server';
import { createHash, randomBytes } from 'node:crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { fail, ok, toActionError, type ActionState } from '@/lib/actions';
import { createSession, destroySession, getCurrentUser, hashPassword, requireUser, safeNext, verifyPassword } from '@/lib/auth/session';
import { limitOrMessage } from '@/lib/rate-limit';
import { forgotSchema, loginSchema, passwordChangeSchema, profileSchema, registerSchema, resetSchema } from '@/lib/validation';
import { sendResetMail } from '@/lib/booking/emails';

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
// Hash factice (calculé une fois) pour égaliser le temps de réponse quand le compte n'existe pas.
let dummyHash: string | undefined;
const getDummyHash = async () => (dummyHash ??= await hashPassword(randomBytes(12).toString('hex')));

export async function registerAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const limited = await limitOrMessage('register', 8, 15 * 60_000);
    if (limited) return fail(limited);
    const data = registerSchema.parse(Object.fromEntries(form));
    if (await db.user.findUnique({ where: { email: data.email } })) {
      return fail('Un compte existe déjà avec cette adresse e-mail.', { email: ['Adresse déjà utilisée'] });
    }
    const user = await db.user.create({
      data: { email: data.email, firstName: data.firstName, lastName: data.lastName, passwordHash: await hashPassword(data.password), marketingOptIn: form.get('marketing') === 'on' },
    });
    await createSession(user.id, user.role);
    redirect(safeNext(String(form.get('next') ?? '')));
  } catch (e) {
    return toActionError(e);
  }
}

export async function loginAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const data = loginSchema.parse(Object.fromEntries(form));
    const limited = await limitOrMessage('login', 8, 15 * 60_000, data.email);
    if (limited) return fail(limited);
    const user = await db.user.findUnique({ where: { email: data.email } });
    const valid = await verifyPassword(data.password, user?.passwordHash ?? (await getDummyHash()));
    if (!user || !valid || !user.isActive) return fail('E-mail ou mot de passe incorrect.');
    await createSession(user.id, user.role);
    redirect(safeNext(String(form.get('next') ?? ''), user.role === 'ADMIN' ? '/admin' : '/compte'));
  } catch (e) {
    return toActionError(e);
  }
}

export async function logoutAction() {
  await destroySession();
  redirect('/');
}

export async function forgotPasswordAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const limited = await limitOrMessage('forgot', 5, 15 * 60_000);
    if (limited) return fail(limited);
    const { email } = forgotSchema.parse(Object.fromEntries(form));
    const user = await db.user.findUnique({ where: { email } });
    if (user && user.isActive) {
      const token = randomBytes(32).toString('hex');
      await db.passwordResetToken.create({ data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + 3_600_000) } });
      // Un échec d'envoi est journalisé mais ne change pas la réponse (sinon il révélerait que le compte existe).
      await sendResetMail(user.email, user.firstName, token).catch((e) => console.error('reset mail', e));
    }
    // Réponse identique, que le compte existe ou non (anti-énumération).
    return ok('Si un compte correspond à cette adresse, un e-mail de réinitialisation vient d’être envoyé.');
  } catch (e) {
    return toActionError(e);
  }
}

export async function resetPasswordAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const limited = await limitOrMessage('reset', 10, 15 * 60_000);
    if (limited) return fail(limited);
    const data = resetSchema.parse(Object.fromEntries(form));
    const record = await db.passwordResetToken.findUnique({ where: { tokenHash: sha256(data.token) } });
    if (!record || record.usedAt || record.expiresAt < new Date()) return fail('Ce lien est invalide ou a expiré. Faites une nouvelle demande.');
    await db.$transaction([
      db.user.update({ where: { id: record.userId }, data: { passwordHash: await hashPassword(data.password) } }),
      db.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    ]);
    redirect('/connexion?reinitialise=1');
  } catch (e) {
    return toActionError(e);
  }
}

export async function updateProfileAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const user = await requireUser();
    const d = profileSchema.parse(Object.fromEntries(form));
    await db.user.update({
      where: { id: user.id },
      data: { firstName: d.firstName, lastName: d.lastName, phone: d.phone || null, birthDate: d.birthDate ? new Date(d.birthDate) : null, licenseNumber: d.licenseNumber || null },
    });
    revalidatePath('/compte', 'layout');
    return ok('Votre profil a été mis à jour.');
  } catch (e) {
    return toActionError(e);
  }
}

export async function changePasswordAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const session = await requireUser();
    const limited = await limitOrMessage('pwchange', 6, 15 * 60_000, session.id);
    if (limited) return fail(limited);
    const d = passwordChangeSchema.parse(Object.fromEntries(form));
    const user = await db.user.findUniqueOrThrow({ where: { id: session.id } });
    if (!(await verifyPassword(d.current, user.passwordHash))) return fail('Mot de passe actuel incorrect.', { current: ['Mot de passe incorrect'] });
    await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(d.password) } });
    return ok('Votre mot de passe a été modifié.');
  } catch (e) {
    return toActionError(e);
  }
}

export async function updatePreferencesAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const user = await requireUser();
    await db.user.update({ where: { id: user.id }, data: { marketingOptIn: form.get('marketing') === 'on' } });
    return ok('Préférences enregistrées.');
  } catch (e) {
    return toActionError(e);
  }
}

export async function deleteAccountAction(_: ActionState, form: FormData): Promise<ActionState> {
  try {
    const session = await requireUser();
    const user = await db.user.findUniqueOrThrow({ where: { id: session.id } });
    if (!(await verifyPassword(String(form.get('password') ?? ''), user.passwordHash))) return fail('Mot de passe incorrect.');
    const upcoming = await db.reservation.count({ where: { userId: user.id, status: { in: ['CONFIRMED', 'ACTIVE', 'PENDING'] } } });
    if (upcoming > 0) return fail('Vous avez des réservations en cours ou à venir : annulez-les avant de supprimer votre compte.');
    await db.user.update({ where: { id: user.id }, data: { isActive: false, email: `supprime-${user.id}@orvane.invalid`, phone: null, licenseNumber: null, birthDate: null, firstName: 'Compte', lastName: 'supprimé' } });
    await destroySession();
    redirect('/?compte=supprime');
  } catch (e) {
    return toActionError(e);
  }
}

export async function currentUserAction() {
  return getCurrentUser();
}

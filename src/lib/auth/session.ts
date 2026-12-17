import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { cache } from 'react';
import { db } from '../db';
import { env } from '../env';

export const SESSION_COOKIE = 'orvane_session';
const SESSION_DAYS = 7;
const key = () => new TextEncoder().encode(env().AUTH_SECRET);

export type SessionUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'CUSTOMER' | 'ADMIN';
};

export const hashPassword = (pw: string) => bcrypt.hash(pw, 12);
export const verifyPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);

export async function createSession(userId: string, role: string) {
  const token = await new SignJWT({ role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(key());
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Utilisateur courant (relu en base à chaque requête : rôle et statut toujours à jour). */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ['HS256'] });
    if (!payload.sub) return null;
    const user = await db.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, firstName: true, lastName: true, role: true, isActive: true },
    });
    if (!user || !user.isActive) return null;
    return { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role };
  } catch {
    return null;
  }
});

export async function requireUser(next?: string): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/connexion${next ? `?next=${encodeURIComponent(next)}` : ''}`);
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect('/connexion?next=/admin');
  if (user.role !== 'ADMIN') redirect('/compte?acces=refuse');
  return user;
}

/** Vérification d'autorisation pour les server actions admin (lève une erreur, ne redirige pas). */
export async function assertAdmin(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') throw new Error('Accès non autorisé.');
  return user;
}

/** Redirection post-connexion limitée aux chemins internes (anti open-redirect). */
export function safeNext(next: string | null | undefined, fallback = '/compte') {
  return next && /^\/(?!\/)[\w\-./?=&%:,]*$/.test(next) ? next : fallback;
}

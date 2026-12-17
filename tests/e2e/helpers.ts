import { expect, type Page } from '@playwright/test';

export const ADMIN = { email: 'admin@orvane.fr', password: 'Admin#Orvane2026' };
export const CLIENT = { email: 'camille.dupont@example.com', password: 'Client#Orvane2026' };
export const CLIENT_STATE = 'tests/e2e/.auth/client.json';
export const ADMIN_STATE = 'tests/e2e/.auth/admin.json';

export async function login(page: Page, who: { email: string; password: string }, next = '/compte') {
  await page.goto(`/connexion?next=${encodeURIComponent(next)}`);
  await page.getByLabel('Adresse e-mail').fill(who.email);
  await page.getByLabel('Mot de passe', { exact: true }).fill(who.password);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await page.waitForURL((u) => !u.pathname.startsWith('/connexion'));
}

/** Collecte les erreurs console / pages pour les assertions « zéro erreur ». */
export function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Download the React DevTools|favicon/.test(m.text())) errors.push(m.text()); });
  return { errors, assertNone: () => expect(errors, errors.join('\n')).toEqual([]) };
}

/** Dates éloignées et aléatoires pour éviter les conflits entre exécutions. */
export function farDates(spanDays = 3) {
  const start = new Date(Date.UTC(2028, 0, 1) + Math.floor(Math.random() * 300) * 86_400_000);
  const end = new Date(start.getTime() + spanDays * 86_400_000);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  return { du: iso(start), au: iso(end) };
}

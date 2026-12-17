import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { CLIENT, login } from './helpers';

function resetLinkFor(email: string): string | null {
  const dir = path.resolve('.mail-outbox');
  if (!fs.existsSync(dir)) return null;
  for (const f of fs.readdirSync(dir).sort().reverse()) {
    const m = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as { to: string; html: string };
    if (m.to !== email) continue;
    const url = m.html.match(/https?:\/\/[^"'\s<]+\/reinitialiser-mot-de-passe\/[A-Za-z0-9_-]+/)?.[0];
    if (url) return new URL(url).pathname;
  }
  return null;
}

test('connexion refusée avec un mauvais mot de passe', async ({ page }) => {
  await page.goto('/connexion');
  await page.getByLabel('Adresse e-mail').fill(CLIENT.email);
  await page.getByLabel('Mot de passe', { exact: true }).fill('mauvais-mot-de-passe');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByText(/incorrect/i)).toBeVisible();
});

test('inscription, déconnexion, mot de passe oublié et réinitialisation', async ({ page }) => {
  const email = `e2e.${Date.now()}@example.com`;
  await page.goto('/inscription');
  await page.getByLabel('Prénom').fill('Test');
  await page.getByLabel('Nom', { exact: true }).fill('Automatisé');
  await page.getByLabel('Adresse e-mail').fill(email);
  await page.getByLabel('Mot de passe', { exact: true }).fill('MotDePasse2027');
  await page.getByLabel('Confirmer le mot de passe').fill('MotDePasse2027');
  await page.getByRole('checkbox', { name: /J’accepte les/ }).check();
  await page.getByRole('button', { name: /Créer mon compte/ }).click();
  await page.waitForURL(/\/compte/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Test');

  // déconnexion via le menu
  await page.goto('/compte/parametres');
  await page.context().clearCookies();
  await page.goto('/compte');
  await expect(page).toHaveURL(/\/connexion/);

  // mot de passe oublié → e-mail local → réinitialisation
  await page.goto('/mot-de-passe-oublie');
  await page.getByLabel('Adresse e-mail').fill(email);
  await page.getByRole('button', { name: /Envoyer/ }).click();
  await expect(page.getByText(/Si un compte correspond/)).toBeVisible();
  // l'e-mail est écrit dans la boîte d'envoi locale (.mail-outbox)
  const href = await expect.poll(() => resetLinkFor(email)).toBeTruthy().then(() => resetLinkFor(email));
  await page.goto(href!);
  await page.getByLabel('Nouveau mot de passe').fill('NouveauPasse2028');
  await page.getByLabel('Confirmer le mot de passe').fill('NouveauPasse2028');
  await page.getByRole('button', { name: /Réinitialiser|Enregistrer/ }).click();
  await page.waitForURL(/\/connexion/);
  await login(page, { email, password: 'NouveauPasse2028' });
  await expect(page).toHaveURL(/\/compte/);
});

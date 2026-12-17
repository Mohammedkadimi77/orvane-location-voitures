import { expect, test } from '@playwright/test';
import { ADMIN_STATE, CLIENT_STATE, trackErrors } from './helpers';

test.describe('client', () => {
  test.use({ storageState: CLIENT_STATE });
  test('un client ne peut pas accéder à l’administration', async ({ page }) => {
  await page.goto('/admin');
  await expect(page).not.toHaveURL(/\/admin/);
  expect((await page.request.get('/api/admin/export/reservations')).status()).toBe(403);
  });
});

test.describe('administrateur', () => {
test.use({ storageState: ADMIN_STATE });

test('tableau de bord et pages d’administration', async ({ page }) => {
  const t = trackErrors(page);
  for (const p of ['/admin', '/admin/reservations', '/admin/clients', '/admin/vehicules', '/admin/tarifs', '/admin/disponibilites', '/admin/maintenance', '/admin/promotions', '/admin/paiements', '/admin/messages', '/admin/rapports']) {
    const res = await page.goto(p);
    expect(res?.status(), p).toBe(200);
    await expect(page.locator('h1').first()).toBeVisible();
  }
  const csv = await page.request.get('/api/admin/export/reservations');
  expect(csv.status()).toBe(200);
  expect(await csv.text()).toContain('Référence;Statut');
  t.assertNone();
});

test('CRUD véhicule', async ({ page }) => {
  await page.goto('/admin/vehicules/nouveau');
  const plate = `ZZ-${String(Date.now()).slice(-3)}-QA`;
  await page.getByLabel('Marque').fill('Skoda');
  await page.getByLabel('Modèle').fill(`Octavia QA ${Date.now() % 10000}`);
  await page.getByLabel('Version / finition').fill('Combi 1.5 TSI');
  await page.getByLabel('Immatriculation').fill(plate);
  await page.getByLabel('Couleur').fill('Gris');
  await page.getByLabel('Puissance (ch)').fill('150');
  await page.getByLabel('Prix / jour (€ TTC)').fill('79');
  await page.getByLabel('Description').fill('Break familial spacieux et économique, idéal pour les longs trajets en famille avec bagages.');
  await page.getByLabel('Équipements (un par ligne)').fill('Climatisation\nGPS\nRégulateur adaptatif');
  await page.getByRole('button', { name: 'Créer le véhicule' }).click();
  await page.waitForURL(/\/admin\/vehicules\/[^/]+\?cree=1/);
  await expect(page.getByText('Véhicule créé')).toBeVisible();

  // téléversement d'une photo (convertie en WebP et servie par /api/uploads)
  await page.locator('input[name="image"]').setInputFiles('public/vehicles/audi-a6/1.jpg');
  await page.locator('input[name="alt"]').fill('Vue avant');
  await page.getByRole('button', { name: 'Ajouter' }).click();
  const img = page.locator('img[src*="uploads"]').first();
  await expect(img).toBeVisible();
  const naturalWidth = await img.evaluate((el: HTMLImageElement) => el.decode().then(() => el.naturalWidth));
  expect(naturalWidth).toBeGreaterThan(0);

  await page.getByLabel('Prix / jour (€ TTC)').fill('85');
  await page.getByRole('button', { name: 'Enregistrer les modifications' }).click();
  await expect(page.getByText(/enregistr/i).first()).toBeVisible();

  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Supprimer', exact: true }).first().click(); // bouton de l’en-tête (le véhicule)
  await page.waitForURL(/\/admin\/vehicules\?supprime=1/);
  await expect(page.getByText(plate)).toHaveCount(0);
});
});

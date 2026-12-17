import { expect, test, type Page } from '@playwright/test';
import { CLIENT_STATE, farDates, trackErrors } from './helpers';

async function runWizard(page: Page, slug: string, dates: { du: string; au: string }) {
  await page.goto(`/reservation?v=${slug}&du=${dates.du}&au=${dates.au}&hdu=10:00&hau=10:00`);
  const cont = page.getByRole('button', { name: /^Continuer/ });
  await expect(page.getByRole('heading', { name: 'Votre véhicule' })).toBeVisible();
  await cont.click(); // 1 → 2
  await expect(page.getByRole('heading', { name: /Lieux de retrait/ })).toBeVisible();
  await cont.click(); // 2 → 3
  await expect(page.getByRole('heading', { name: /Dates et horaires/ })).toBeVisible();
  await cont.click(); // 3 → 4 (vérification de disponibilité côté serveur)
  return cont;
}

async function finishToPayment(page: Page, cont: ReturnType<Page['getByRole']>, promo?: string) {
  await expect(page.getByRole('heading', { name: /Assurance et options/ })).toBeVisible();
  await page.getByRole('button', { name: /Ajouter Siège enfant|Ajouter Conducteur additionnel/ }).first().click();
  if (promo) {
    await page.locator('#promo').fill(promo);
    await page.getByRole('button', { name: 'Appliquer' }).click();
    await expect(page.getByRole('status').filter({ hasText: '✓' })).toBeVisible();
  }
  await cont.click(); // 4 → 5
  await expect(page.getByRole('heading', { name: /Conducteur principal/ })).toBeVisible();
  for (const [label, value] of [['Téléphone', '06 12 34 56 78'], ['Date de naissance', '1990-04-12'], ['N° de permis de conduire', '12AB34567']] as const) {
    const f = page.getByLabel(label, { exact: true });
    if (!(await f.inputValue())) await f.fill(value);
  }
  await cont.click(); // 5 → 6
  await expect(page.getByRole('heading', { name: 'Récapitulatif' })).toBeVisible();
  await page.getByRole('checkbox', { name: /J’ai lu et j’accepte/ }).check();
  await page.getByRole('button', { name: /Accepter et payer/ }).click();
  await expect(page.getByRole('heading', { name: /Paiement sécurisé/ })).toBeVisible();
}

test.describe.serial('parcours de réservation', () => {
  test.use({ storageState: CLIENT_STATE });
  const dates = farDates(3);
  const slug = 'bmw-x3';

  test('réservation complète avec code promo, paiement accepté, facture PDF', async ({ page }) => {
    const t = trackErrors(page);
    const cont = await runWizard(page, slug, dates);
    await finishToPayment(page, cont, 'BIENVENUE10');
    await page.getByRole('button', { name: /Paiement réussi/ }).click();
    await page.getByRole('button', { name: /^Payer/ }).click();
    await page.waitForURL(/\/reservation\/confirmation\/ORV-/, { timeout: 30_000 });
    await expect(page.getByText(/confirmée/i).first()).toBeVisible();
    const ref = page.url().split('/').pop()!;
    const pdf = await page.request.get(`/api/invoices/${ref}`);
    expect(pdf.status()).toBe(200);
    expect(pdf.headers()['content-type']).toContain('application/pdf');
    expect((await pdf.body()).subarray(0, 4).toString()).toBe('%PDF');
    // visible dans l'espace client
    await page.goto('/compte/reservations');
    await expect(page.getByText(ref)).toBeVisible();
    t.assertNone();
  });

  test('conflit : le même véhicule n’est plus disponible sur ces dates', async ({ page }) => {
    await runWizard(page, slug, dates);
    await expect(page.getByText(/n’est pas disponible sur ces dates/)).toBeVisible();
  });

  test('paiement refusé : la réservation n’est pas créée', async ({ page }) => {
    const d2 = farDates(2);
    const cont = await runWizard(page, 'audi-a6', d2);
    await finishToPayment(page, cont);
    await page.getByRole('button', { name: /Carte refusée/ }).click();
    await page.getByRole('button', { name: /^Payer/ }).click();
    await expect(page.getByText(/refusée par la banque/)).toBeVisible();
    await expect(page).toHaveURL(/\/reservation\?/);
    // les dates restent disponibles (aucune réservation fantôme)
    const ok = await page.getByRole('button', { name: /Paiement réussi/ });
    await ok.click();
    await page.getByRole('button', { name: /^Payer/ }).click();
    await page.waitForURL(/\/reservation\/confirmation\/ORV-/, { timeout: 30_000 });
  });

  test('annulation par le client avec remboursement intégral', async ({ page }) => {
    await page.goto('/compte/reservations?onglet=a-venir');
    // la réservation la plus lointaine (créée par ce test, départ > 48 h)
    await page.locator('a[href^="/compte/reservations/ORV-"]').last().click();
    await page.getByRole('button', { name: /Annuler la réservation/ }).click();
    await expect(page.getByRole('dialog').getByText(/100 %|intégral/).first()).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: /Confirmer l’annulation|Annuler la réservation/ }).last().click();
    await expect(page.getByText(/Annulée/).first()).toBeVisible();
  });
});

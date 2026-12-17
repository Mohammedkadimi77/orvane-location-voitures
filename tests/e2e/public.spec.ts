import { expect, test } from '@playwright/test';
import { trackErrors } from './helpers';

const PAGES = ['/', '/vehicules', '/vehicules/porsche-911-carrera', '/offres', '/agences', '/a-propos', '/contact', '/faq', '/aide', '/conditions-de-location', '/conditions-generales', '/confidentialite', '/credits-photos', '/plan-du-site', '/connexion', '/inscription'];

test.describe('pages publiques', () => {
  for (const path of PAGES) {
    test(`${path} se charge sans erreur`, async ({ page }) => {
      const t = trackErrors(page);
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator('h1').first()).toBeVisible();
      await page.waitForLoadState('networkidle');
      // aucune image cassée
      const broken = await page.evaluate(() => Array.from(document.images).filter((i) => i.complete && i.naturalWidth === 0 && i.loading !== 'lazy').map((i) => i.src));
      expect(broken).toEqual([]);
      t.assertNone();
    });
  }

  test('404 personnalisée', async ({ page }) => {
    const res = await page.goto('/cette-page-nexiste-pas');
    expect(res?.status()).toBe(404);
    await expect(page.getByText('ne mène nulle part')).toBeVisible();
  });

  test('catalogue : filtres, tri et recherche', async ({ page }) => {
    await page.goto('/vehicules?energie=ELECTRIC&tri=prix-asc');
    const cards = page.locator('article');
    await expect(cards.first()).toBeVisible();
    const n = await cards.count();
    expect(n).toBeGreaterThan(2);
    await expect(page.getByText(/Tesla|Renault 5|ID\.3|e-208|Taycan/).first()).toBeVisible();
    await page.goto('/vehicules?q=zzzzzz');
    await expect(page.getByText(/Aucun véhicule/)).toBeVisible();
  });

  test('protection des espaces privés', async ({ page }) => {
    await page.goto('/compte');
    await expect(page).toHaveURL(/\/connexion\?next=%2Fcompte/);
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/connexion/);
    const api = await page.request.get('/api/admin/export/clients');
    expect(api.status()).toBe(403);
  });

  test('sitemap et robots', async ({ request }) => {
    const sm = await request.get('/sitemap.xml');
    expect(await sm.text()).toContain('/vehicules/porsche-911-carrera');
    expect(await (await request.get('/robots.txt')).text()).toContain('Disallow: /admin');
  });
});

import { expect, test } from '@playwright/test';

const WIDTHS = [375, 390, 768, 1024, 1440, 1920];
const PAGES = ['/', '/vehicules', '/vehicules/tesla-model-3', '/connexion'];

for (const width of WIDTHS) {
  test(`aucun débordement horizontal à ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const p of PAGES) {
      await page.goto(p);
      await page.waitForLoadState('networkidle');
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${p} @ ${width}px`).toBeLessThanOrEqual(0);
    }
  });
}

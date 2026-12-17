import { test as setup } from '@playwright/test';
import { ADMIN, ADMIN_STATE, CLIENT, CLIENT_STATE, login } from './helpers';

// Une seule connexion par rôle : la session est réutilisée par les autres tests
// (le limiteur de tentatives de connexion reste ainsi actif pendant les tests).
setup('session client', async ({ page }) => { await login(page, CLIENT); await page.context().storageState({ path: CLIENT_STATE }); });
setup('session admin', async ({ page }) => { await login(page, ADMIN, '/admin'); await page.context().storageState({ path: ADMIN_STATE }); });

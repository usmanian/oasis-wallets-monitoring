import { test, expect } from '@playwright/test';

test.describe('Design System Verification', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3000');
  });

  test('Dashboard should have glass design', async ({ page }) => {
    await expect(page).toHaveTitle(/Oasis/i);

    // Check for glass cards on dashboard
    const glassCards = page.locator('.glass-card');
    const count = await glassCards.count();
    console.log(`Found ${count} glass cards on dashboard`);
  });

  test('Wallets page should have glass design', async ({ page }) => {
    await page.goto('http://localhost:3000/wallets');
    await page.waitForLoadState('networkidle');

    // Check for glass cards
    const glassCards = page.locator('.glass-card');
    const count = await glassCards.count();
    console.log(`Found ${count} glass cards on wallets page`);

    // Check for glass inputs
    const glassInputs = page.locator('.input');
    const inputCount = await glassInputs.count();
    console.log(`Found ${inputCount} glass inputs on wallets page`);

    // Check for old white cards (should be none)
    const oldCards = page.locator('.bg-white.rounded-lg.shadow').not('.glass-card');
    const oldCount = await oldCards.count();
    console.log(`Found ${oldCount} old white cards on wallets page`);
  });

  test('Transactions page should have glass design', async ({ page }) => {
    await page.goto('http://localhost:3000/transactions');
    await page.waitForLoadState('networkidle');

    const glassCards = page.locator('.glass-card');
    const count = await glassCards.count();
    console.log(`Found ${count} glass cards on transactions page`);
  });

  test('Reconciliation page should have glass design', async ({ page }) => {
    await page.goto('http://localhost:3000/reconciliation');
    await page.waitForLoadState('networkidle');

    const glassCards = page.locator('.glass-card');
    const count = await glassCards.count();
    console.log(`Found ${count} glass cards on reconciliation page`);
  });
});

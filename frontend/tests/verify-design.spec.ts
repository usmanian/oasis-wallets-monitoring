import { test, expect } from '@playwright/test';

test.describe('Design System Verification - Screenshots', () => {
  const baseURL = 'http://localhost:3000'; // Using Docker container

  test('Capture Dashboard with glass design', async ({ page }) => {
    await page.goto(baseURL);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'dashboard-design.png', fullPage: true });
  });

  test('Capture Wallets page with glass design', async ({ page }) => {
    await page.goto(`${baseURL}/wallets`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'wallets-design.png', fullPage: true });

    // Check for glass classes
    const glassCards = await page.locator('.glass-card').count();
    console.log(`Wallets page has ${glassCards} glass cards`);
    expect(glassCards).toBeGreaterThan(0);
  });

  test('Capture Transactions page with glass design', async ({ page }) => {
    await page.goto(`${baseURL}/transactions`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'transactions-design.png', fullPage: true });

    const glassCards = await page.locator('.glass-card').count();
    console.log(`Transactions page has ${glassCards} glass cards`);
    expect(glassCards).toBeGreaterThan(0);
  });

  test('Capture Reconciliation page with glass design', async ({ page }) => {
    await page.goto(`${baseURL}/reconciliation`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'reconciliation-design.png', fullPage: true });

    const glassCards = await page.locator('.glass-card').count();
    console.log(`Reconciliation page has ${glassCards} glass cards`);
    expect(glassCards).toBeGreaterThan(0);
  });
});

import { test, expect } from '@playwright/test';

test.describe('E2E Design System Verification', () => {
  const baseURL = 'http://localhost:3000';

  test('Dashboard - Glass design verification', async ({ page }) => {
    await page.goto(baseURL);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // Check for glass-card elements
    const glassCards = await page.locator('.glass-card').count();
    console.log(`Dashboard: Found ${glassCards} glass cards`);

    // Take screenshot
    await page.screenshot({ path: 'e2e-dashboard.png', fullPage: true });

    // Check computed styles of a glass card
    const firstCard = page.locator('.glass-card').first();
    if (await firstCard.count() > 0) {
      const backdropFilter = await firstCard.evaluate(el =>
        window.getComputedStyle(el).backdropFilter
      );
      console.log(`Dashboard glass card backdrop-filter: ${backdropFilter}`);
      expect(backdropFilter).toContain('blur');
    }

    expect(glassCards).toBeGreaterThan(0);
  });

  test('Wallets - Glass design and icons verification', async ({ page }) => {
    await page.goto(`${baseURL}/wallets`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // Check for glass cards
    const glassCards = await page.locator('.glass-card').count();
    console.log(`Wallets: Found ${glassCards} glass cards`);

    // Check for Lucide icons (should have SVG elements, not emoji)
    const svgIcons = await page.locator('svg').count();
    console.log(`Wallets: Found ${svgIcons} SVG icons`);

    // Check for old white cards (should be 0)
    const oldCards = await page.locator('.bg-white.rounded-lg.shadow').not('.glass-card').count();
    console.log(`Wallets: Found ${oldCards} old white cards`);

    // Take screenshot
    await page.screenshot({ path: 'e2e-wallets.png', fullPage: true });

    expect(glassCards).toBeGreaterThan(0);
    expect(svgIcons).toBeGreaterThan(5);
    expect(oldCards).toBe(0);
  });

  test('Transactions - Glass tabs and filters', async ({ page }) => {
    await page.goto(`${baseURL}/transactions`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    const glassCards = await page.locator('.glass-card').count();
    console.log(`Transactions: Found ${glassCards} glass cards`);

    // Check for glass input elements
    const glassInputs = await page.locator('.input').count();
    console.log(`Transactions: Found ${glassInputs} glass inputs`);

    // Take screenshot
    await page.screenshot({ path: 'e2e-transactions.png', fullPage: true });

    expect(glassCards).toBeGreaterThan(0);
    expect(glassInputs).toBeGreaterThan(0);
  });

  test('Reconciliation - Glass cards and buttons', async ({ page }) => {
    await page.goto(`${baseURL}/reconciliation`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    const glassCards = await page.locator('.glass-card').count();
    console.log(`Reconciliation: Found ${glassCards} glass cards`);

    // Check for SVG icons
    const svgIcons = await page.locator('svg').count();
    console.log(`Reconciliation: Found ${svgIcons} SVG icons`);

    // Take screenshot
    await page.screenshot({ path: 'e2e-reconciliation.png', fullPage: true });

    expect(glassCards).toBeGreaterThan(0);
  });

  test('CSS File - Verify glass-card styles are loaded', async ({ page }) => {
    const response = await page.goto(baseURL);
    expect(response?.status()).toBe(200);

    await page.waitForLoadState('networkidle');

    // Check if the glass-card class has backdrop-filter applied
    const hasBackdropFilter = await page.evaluate(() => {
      const testDiv = document.createElement('div');
      testDiv.className = 'glass-card';
      document.body.appendChild(testDiv);
      const styles = window.getComputedStyle(testDiv);
      const backdropFilter = styles.backdropFilter || styles.webkitBackdropFilter;
      document.body.removeChild(testDiv);
      return backdropFilter && backdropFilter !== 'none';
    });

    console.log(`Glass card has backdrop-filter: ${hasBackdropFilter}`);
    expect(hasBackdropFilter).toBe(true);
  });
});

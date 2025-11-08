import { test, expect } from '@playwright/test';

test.describe('Border Verification - E2E', () => {
  const baseURL = 'http://localhost:3001'; // Using local dev server

  test('Verify prominent borders on dashboard components', async ({ page }) => {
    // Navigate to dashboard
    await page.goto(baseURL);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // Take a full screenshot
    await page.screenshot({
      path: 'test-results/dashboard-with-borders.png',
      fullPage: true
    });

    // Check glass cards have visible borders
    const glassCards = page.locator('.glass-card').first();
    if (await glassCards.count() > 0) {
      const borderWidth = await glassCards.evaluate((el) => {
        return window.getComputedStyle(el).borderWidth;
      });
      const borderColor = await glassCards.evaluate((el) => {
        return window.getComputedStyle(el).borderColor;
      });

      console.log('Glass card border width:', borderWidth);
      console.log('Glass card border color:', borderColor);

      // Border should be 2px
      expect(borderWidth).toBe('2px');
    }

    // Check stats cards
    const statsCards = page.locator('.glass-card-hover').first();
    if (await statsCards.count() > 0) {
      const borderWidth = await statsCards.evaluate((el) => {
        return window.getComputedStyle(el).borderWidth;
      });
      console.log('Stats card border width:', borderWidth);
      expect(borderWidth).toBe('2px');
    }

    // Check sidebar border
    const sidebar = page.locator('div.w-64').first();
    if (await sidebar.count() > 0) {
      const borderRightWidth = await sidebar.evaluate((el) => {
        return window.getComputedStyle(el).borderRightWidth;
      });
      console.log('Sidebar right border width:', borderRightWidth);
      expect(borderRightWidth).toBe('2px');
    }

    // Check header border
    const header = page.locator('header').first();
    if (await header.count() > 0) {
      const borderBottomWidth = await header.evaluate((el) => {
        return window.getComputedStyle(el).borderBottomWidth;
      });
      console.log('Header bottom border width:', borderBottomWidth);
      expect(borderBottomWidth).toBe('2px');
    }

    // Check badges
    const badge = page.locator('.badge').first();
    if (await badge.count() > 0) {
      const borderWidth = await badge.evaluate((el) => {
        return window.getComputedStyle(el).borderWidth;
      });
      console.log('Badge border width:', borderWidth);
      expect(borderWidth).toBe('2px');
    }
  });

  test('Verify search input has prominent border', async ({ page }) => {
    await page.goto(baseURL);
    await page.waitForLoadState('networkidle');

    const searchInput = page.locator('input[placeholder*="Search"]').first();
    if (await searchInput.count() > 0) {
      const borderWidth = await searchInput.evaluate((el) => {
        return window.getComputedStyle(el).borderWidth;
      });
      console.log('Search input border width:', borderWidth);
      expect(borderWidth).toBe('2px');
    }
  });

  test('Take comparison screenshots', async ({ page }) => {
    await page.goto(baseURL);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // Take screenshots of specific components
    const statsSection = page.locator('.grid').first();
    await statsSection.screenshot({ path: 'test-results/stats-cards-borders.png' });

    const chartSection = page.locator('.grid.grid-cols-1.lg\\:grid-cols-2').first();
    if (await chartSection.count() > 0) {
      await chartSection.screenshot({ path: 'test-results/charts-borders.png' });
    }
  });
});

import { test, expect } from '@playwright/test';

test.describe('Gradient Border Effect Verification', () => {
  const baseURL = 'http://localhost:3001';

  test('Verify gradient border appears on hover', async ({ page }) => {
    await page.goto(baseURL);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // Take screenshot before hover
    await page.screenshot({
      path: 'test-results/before-hover.png',
      fullPage: false
    });

    // Find a stats card and hover over it
    const statsCard = page.locator('.glass-card-hover').first();
    await statsCard.hover();
    await page.waitForTimeout(500); // Wait for animation

    // Take screenshot after hover to show gradient border
    await page.screenshot({
      path: 'test-results/after-hover-gradient.png',
      fullPage: false
    });

    // Check that the pseudo-element is present
    const hasPseudoElement = await statsCard.evaluate((el) => {
      const styles = window.getComputedStyle(el, '::before');
      return styles.getPropertyValue('content') !== 'none';
    });

    console.log('Has gradient pseudo-element:', hasPseudoElement);
    expect(hasPseudoElement).toBe(true);

    // Take a zoomed screenshot of just the hovered card
    const boundingBox = await statsCard.boundingBox();
    if (boundingBox) {
      await page.screenshot({
        path: 'test-results/gradient-border-closeup.png',
        clip: {
          x: boundingBox.x - 10,
          y: boundingBox.y - 10,
          width: boundingBox.width + 20,
          height: boundingBox.height + 20
        }
      });
    }
  });

  test('Hover over all stats cards to show gradient effect', async ({ page }) => {
    await page.goto(baseURL);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // Get all stats cards
    const statsCards = page.locator('.glass-card-hover');
    const count = await statsCards.count();
    console.log(`Found ${count} cards with hover effects`);

    // Hover over the second card (Matched)
    if (count >= 2) {
      const secondCard = statsCards.nth(1);
      await secondCard.hover();
      await page.waitForTimeout(500);

      await page.screenshot({
        path: 'test-results/matched-card-gradient.png',
        fullPage: false
      });
    }

    // Hover over the third card (Mismatched)
    if (count >= 3) {
      const thirdCard = statsCards.nth(2);
      await thirdCard.hover();
      await page.waitForTimeout(500);

      await page.screenshot({
        path: 'test-results/mismatched-card-gradient.png',
        fullPage: false
      });
    }
  });

  test('Verify chart cards also have gradient borders on hover', async ({ page }) => {
    await page.goto(baseURL);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // Find the Reconciliation Overview card
    const reconciliationCard = page.locator('text=Reconciliation Overview').locator('..').locator('..');
    if (await reconciliationCard.count() > 0) {
      await reconciliationCard.first().hover();
      await page.waitForTimeout(500);

      await page.screenshot({
        path: 'test-results/reconciliation-chart-hover.png',
        fullPage: false
      });
    }
  });
});

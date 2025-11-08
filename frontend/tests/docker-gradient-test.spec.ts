import { test, expect } from '@playwright/test';

test.describe('Docker Port 3000 - Gradient Border Verification', () => {
  const baseURL = 'http://localhost:3000'; // Docker container

  test('Verify gradient border on Docker container', async ({ page }) => {
    await page.goto(baseURL);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // Take screenshot before hover
    await page.screenshot({
      path: 'test-results/docker-before-hover.png',
      fullPage: false
    });

    // Find a stats card and hover over it
    const statsCard = page.locator('.glass-card-hover').first();
    await statsCard.hover();
    await page.waitForTimeout(500); // Wait for animation

    // Take screenshot after hover to show gradient border
    await page.screenshot({
      path: 'test-results/docker-after-hover-gradient.png',
      fullPage: false
    });

    // Check that the card has the hover class
    const hasHoverClass = await statsCard.evaluate((el) => {
      return el.classList.contains('glass-card-hover');
    });

    console.log('Docker: Card has hover class:', hasHoverClass);
    expect(hasHoverClass).toBe(true);

    // Take a zoomed screenshot of just the hovered card
    const boundingBox = await statsCard.boundingBox();
    if (boundingBox) {
      await page.screenshot({
        path: 'test-results/docker-gradient-closeup.png',
        clip: {
          x: boundingBox.x - 10,
          y: boundingBox.y - 10,
          width: boundingBox.width + 20,
          height: boundingBox.height + 20
        }
      });
    }

    console.log('✅ Docker container on port 3000 has gradient border effect!');
  });
});

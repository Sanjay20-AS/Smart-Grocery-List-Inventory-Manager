import { test, expect } from '@playwright/test';
test('home page shows PantryPal brand', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('PantryPal')).toBeVisible();
});

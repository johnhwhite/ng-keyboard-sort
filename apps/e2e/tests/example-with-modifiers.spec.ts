import { expect, test } from './fixtures';

test('sorts planets with Alt modifier chords and reveals hint tooltips', async ({
  page,
}) => {
  await page.goto('/example-with-modifiers');
  await page.waitForSelector('main button.start');
  await page.click('main button.start');

  const firstItem = page.locator('main li:first-child');
  const secondItem = page.locator('main li:nth-child(2)');
  const tooltip = page.locator('.mat-mdc-tooltip');

  await expect(firstItem).toBeFocused();
  await expect(firstItem).toContainText('Earth');
  await expect(tooltip).toBeHidden();

  // Pressing Alt reveals the hint tooltip; releasing hides it.
  await page.keyboard.down('Alt');
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toContainText('Alt+Enter');
  await page.keyboard.up('Alt');
  await expect(tooltip).toBeHidden();

  // Unmodified Enter does not activate the item.
  await firstItem.dispatchEvent('keydown', { key: 'Enter' });
  await expect(firstItem).not.toHaveClass(/\bkbd-sort-item-activated\b/);

  // Alt+Enter activates the item, and holding Alt shows the active hint.
  await firstItem.dispatchEvent('keydown', { key: 'Enter', altKey: true });
  await expect(firstItem).toHaveClass(/\bkbd-sort-item-activated\b/);

  await page.keyboard.down('Alt');
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toContainText('Alt+↑/↓ move');
  await page.keyboard.up('Alt');
  await expect(tooltip).toBeHidden();

  // Alt+ArrowDown moves Earth below Jupiter and preserves focus & activation.
  await firstItem.dispatchEvent('keydown', { key: 'ArrowDown', altKey: true });
  await expect(secondItem).toBeFocused();
  await expect(secondItem).toHaveClass(/\bkbd-sort-item-activated\b/);
  await expect(firstItem).toContainText('Jupiter');
  await expect(secondItem).toContainText('Earth');

  // Unmodified Escape drops the item.
  await secondItem.dispatchEvent('keydown', { key: 'Escape' });
  await expect(secondItem).not.toHaveClass(/\bkbd-sort-item-activated\b/);
});

import { expect, test } from './fixtures';

test.describe('modality-aware focus and mouse-to-keyboard handoff', () => {
  test('clicking an item updates roving tabindex without showing focus indicator, and Enter activates it', async ({
    page,
  }) => {
    await page.goto('/example');
    await page.waitForSelector('main li');

    const thirdItem = page.locator('main li:nth-child(3)');
    await expect(thirdItem).toContainText('C');

    await thirdItem.click();

    await expect(thirdItem).toHaveAttribute('tabindex', '0');
    await expect(thirdItem).not.toHaveClass(/\bkbd-sort-item-focused\b/);
    await expect(thirdItem).not.toHaveClass(/\bkbd-sort-item-activated\b/);
    await expect(thirdItem.locator('.focus-indicator')).toBeHidden();
    await expect(thirdItem.locator('.active-indicator')).toBeHidden();

    // Pressing Enter transitions from pointer focus into keyboard activation.
    await thirdItem.press('Enter');
    await expect(thirdItem).toHaveClass(/\bkbd-sort-item-activated\b/);
    await expect(thirdItem.locator('.active-indicator')).toBeVisible();

    // ArrowLeft moves C to position 2 and keeps it activated.
    await thirdItem.press('ArrowLeft');
    const secondItem = page.locator('main li:nth-child(2)');
    await expect(secondItem).toContainText('C');
    await expect(secondItem).toHaveClass(/\bkbd-sort-item-activated\b/);
  });

  test('clicking an activated item with the mouse exits keyboard sort mode without leaving a focus indicator', async ({
    page,
  }) => {
    await page.goto('/example');
    await page.waitForSelector('main input');
    await page.focus('main input');
    await page.press('main input', 'Tab');

    const firstItem = page.locator('main li:first-child');
    await expect(firstItem).toBeFocused();
    await expect(firstItem).toHaveClass(/\bkbd-sort-item-focused\b/);

    await firstItem.press('Enter');
    await expect(firstItem).toHaveClass(/\bkbd-sort-item-activated\b/);

    await firstItem.click();
    await expect(firstItem).not.toHaveClass(/\bkbd-sort-item-activated\b/);
    await expect(firstItem).not.toHaveClass(/\bkbd-sort-item-focused\b/);
    await expect(firstItem.locator('.active-indicator')).toBeHidden();
    await expect(firstItem.locator('.focus-indicator')).toBeHidden();
  });

  test('clicking the Keyboard sort button focuses the first handle programmatically, while clicking another handle suppresses focus indicator until keyboard input', async ({
    page,
  }) => {
    await page.goto('/example-with-handles');
    await page.waitForSelector('main button.start');

    const startButton = page.locator('main button.start');
    const firstItem = page.locator('main li:first-child');
    const firstHandle = firstItem.locator('.handle');
    const secondItem = page.locator('main li:nth-child(2)');
    const secondHandle = secondItem.locator('.handle');

    await startButton.click();
    await expect(firstHandle).toBeFocused();
    await expect(firstItem).toHaveClass(/\bkbd-sort-item-focused\b/);

    await secondHandle.click();
    await expect(firstItem).not.toHaveClass(/\bkbd-sort-item-focused\b/);
    await expect(secondItem).not.toHaveClass(/\bkbd-sort-item-focused\b/);
    await expect(secondItem).not.toHaveClass(/\bkbd-sort-item-activated\b/);
    await expect(secondItem).toHaveAttribute('tabindex', '0');

    await secondHandle.press('Enter');
    await expect(secondItem).toHaveClass(/\bkbd-sort-item-activated\b/);
  });
});

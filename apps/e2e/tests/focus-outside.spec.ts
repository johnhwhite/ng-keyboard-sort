import { expect, test } from './fixtures';

test.describe('programmatic focus outside the list', () => {
  test('clears focus style when a focused item loses focus to an outside button', async ({
    page,
  }) => {
    await page.goto('/example');
    await page.waitForSelector('main input');
    await page.focus('main input');
    await page.press('main input', 'Tab');

    const firstItem = page.locator('main li:first-child');
    const resetButton = page.getByRole('button', { name: 'Reset data' });

    await expect(firstItem).toBeFocused();
    await expect(firstItem).toHaveClass(/\bkbd-sort-item-focused\b/);
    await expect(firstItem.locator('.focus-indicator')).toBeVisible();

    await resetButton.evaluate((el: HTMLButtonElement) => el.focus());

    await expect(resetButton).toBeFocused();
    await expect(firstItem).not.toHaveClass(/\bkbd-sort-item-focused\b/);
    await expect(firstItem).not.toHaveClass(/\bkbd-sort-item-activated\b/);
    await expect(firstItem.locator('.focus-indicator')).toBeHidden();
  });

  test('clears focus and active styles when an activated item loses focus to an outside button', async ({
    page,
  }) => {
    await page.goto('/example');
    await page.waitForSelector('main input');
    await page.focus('main input');
    await page.press('main input', 'Tab');

    const firstItem = page.locator('main li:first-child');
    const resetButton = page.getByRole('button', { name: 'Reset data' });

    await firstItem.dispatchEvent('keydown', { key: 'Enter' });
    await expect(firstItem).toHaveClass(/\bkbd-sort-item-activated\b/);

    await resetButton.evaluate((el: HTMLButtonElement) => el.focus());

    await expect(resetButton).toBeFocused();
    await expect(firstItem).not.toHaveClass(/\bkbd-sort-item-activated\b/);
    await expect(firstItem).not.toHaveClass(/\bkbd-sort-item-focused\b/);
    await expect(firstItem.locator('.active-indicator')).toBeHidden();
    await expect(firstItem.locator('.focus-indicator')).toBeHidden();
  });

  test('clears focus and active styles with handles when focus moves programmatically to an outside button', async ({
    page,
  }) => {
    await page.goto('/example-with-handles');
    await page.waitForSelector('main button.start');

    const startButton = page.locator('main button.start');
    const firstItem = page.locator('main li:first-child');
    const firstHandle = firstItem.locator('.handle');

    await startButton.click();
    await expect(firstHandle).toBeFocused();
    await expect(firstItem).toHaveClass(/\bkbd-sort-item-focused\b/);

    await firstHandle.dispatchEvent('keydown', { key: 'Enter' });
    await expect(firstItem).toHaveClass(/\bkbd-sort-item-activated\b/);

    await startButton.evaluate((el: HTMLButtonElement) => el.focus());

    await expect(startButton).toBeFocused();
    await expect(firstItem).not.toHaveClass(/\bkbd-sort-item-activated\b/);
    await expect(firstItem).not.toHaveClass(/\bkbd-sort-item-focused\b/);
  });
});

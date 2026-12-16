import { expect, test } from '@playwright/test';
import { pressTab } from './keyboard';
import { gotoStory } from './story';

test.describe('Calendar', () => {
  test('selects a date on click, Enter, and Space', async ({ page }) => {
    await gotoStory(page, 'components-calendar--default');

    const grid = page.getByRole('grid', { name: 'June 2026' });
    await expect(grid).toBeVisible({ timeout: 15_000 });

    const june10 = grid.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-10"]');
    await june10.click();
    await expect(grid.locator('[data-leve-calendar-cell][data-date="2026-06-10"]')).toHaveAttribute(
      'aria-selected',
      'true',
    );

    // Keyboard selection with Enter and Space
    await june10.focus();
    await page.keyboard.press('ArrowRight');
    const june11 = grid.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-11"]');
    await expect(june11).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(grid.locator('[data-leve-calendar-cell][data-date="2026-06-11"]')).toHaveAttribute(
      'aria-selected',
      'true',
    );

    await page.keyboard.press('ArrowRight');
    const june12 = grid.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-12"]');
    await expect(june12).toBeFocused();
    await page.keyboard.press('Space');
    await expect(grid.locator('[data-leve-calendar-cell][data-date="2026-06-12"]')).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  test('navigates with APG arrow, Home, End, PageUp/PageDown, and Shift+PageUp/PageDown across months', async ({
    page,
  }) => {
    await gotoStory(page, 'components-calendar--default');

    const grid = page.locator('[data-leve-calendar-grid]');
    await expect(grid).toBeVisible({ timeout: 15_000 });

    // Start on June 15, 2026 (Monday)
    const june15 = grid.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-15"]');
    await june15.focus();
    await expect(june15).toBeFocused();

    // ArrowRight -> June 16
    await page.keyboard.press('ArrowRight');
    await expect(
      grid.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-16"]'),
    ).toBeFocused();

    // ArrowLeft -> June 15
    await page.keyboard.press('ArrowLeft');
    await expect(june15).toBeFocused();

    // ArrowDown -> June 22
    await page.keyboard.press('ArrowDown');
    await expect(
      grid.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-22"]'),
    ).toBeFocused();

    // ArrowUp -> June 15
    await page.keyboard.press('ArrowUp');
    await expect(june15).toBeFocused();

    // Home -> Sunday June 14 (en-US week starts on Sunday)
    await page.keyboard.press('Home');
    await expect(
      grid.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-14"]'),
    ).toBeFocused();

    // End -> Saturday June 20
    await page.keyboard.press('End');
    await expect(
      grid.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-20"]'),
    ).toBeFocused();

    // PageDown -> July 20, 2026 (crosses month and keeps DOM focus on day cell)
    await page.keyboard.press('PageDown');
    await expect(page.locator('[data-leve-calendar-heading]')).toHaveText('July 2026');
    await expect(
      grid.locator('[data-leve-calendar-cell-trigger][data-date="2026-07-20"]'),
    ).toBeFocused();

    // PageUp -> back to June 20, 2026
    await page.keyboard.press('PageUp');
    await expect(page.locator('[data-leve-calendar-heading]')).toHaveText('June 2026');
    await expect(
      grid.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-20"]'),
    ).toBeFocused();

    // Shift+PageDown -> June 20, 2027
    await page.keyboard.press('Shift+PageDown');
    await expect(page.locator('[data-leve-calendar-heading]')).toHaveText('June 2027');
    await expect(
      grid.locator('[data-leve-calendar-cell-trigger][data-date="2027-06-20"]'),
    ).toBeFocused();

    // Shift+PageUp -> back to June 20, 2026
    await page.keyboard.press('Shift+PageUp');
    await expect(page.locator('[data-leve-calendar-heading]')).toHaveText('June 2026');
    await expect(
      grid.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-20"]'),
    ).toBeFocused();

    // Cross month boundary with ArrowRight from June 30 -> July 1
    const june30 = grid.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-30"]');
    await june30.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-leve-calendar-heading]')).toHaveText('July 2026');
    await expect(
      grid.locator(
        '[data-leve-calendar-cell-trigger][data-date="2026-07-01"]:not([data-outside-month])',
      ),
    ).toBeFocused();
  });

  test('supports range selection, hover preview, and Escape cancellation', async ({ page }) => {
    await gotoStory(page, 'components-calendar--range');

    const grid = page.locator('[data-leve-calendar-grid]');
    await expect(grid).toBeVisible({ timeout: 15_000 });
    await expect(grid).toHaveAttribute('aria-multiselectable', 'true');

    // Start selecting range on June 10
    const june10 = grid.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-10"]');
    const june12 = grid.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-12"]');
    const june14 = grid.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-14"]');

    await june10.click();
    await expect(grid.locator('[data-leve-calendar-cell][data-date="2026-06-10"]')).toHaveAttribute(
      'data-range-start',
      '',
    );
    await june14.hover();
    await expect(grid.locator('[data-leve-calendar-cell][data-date="2026-06-12"]')).toHaveAttribute(
      'data-in-range',
      '',
    );

    // Escape cancels incomplete range
    await june10.focus();
    await page.keyboard.press('Escape');
    await expect(page.locator('.calendar-range-status')).toHaveText('Range: none – none');

    // Complete a range selection
    await june10.click();
    await june14.click();
    await expect(page.locator('.calendar-range-status')).toHaveText(
      'Range: 2026-06-10 – 2026-06-14',
    );
    await expect(june12).toHaveAttribute('data-in-range', '');
  });

  test('disables navigation triggers and out-of-bounds days with min and max', async ({ page }) => {
    await gotoStory(page, 'components-calendar--min-max');

    await expect(page.locator('[data-leve-calendar-grid]')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: 'Previous month' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Next month' })).toBeDisabled();

    const beforeMin = page.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-09"]');
    await expect(beforeMin).toHaveAttribute('aria-disabled', 'true');
    // Playwright treats aria-disabled="true" as disabled; force click verifies selection is ignored
    await beforeMin.click({ force: true });
    await expect(page.locator('[data-leve-calendar-cell][data-date="2026-06-15"]')).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  test('keeps unavailable dates keyboard-focusable but unselectable', async ({ page }) => {
    await gotoStory(page, 'components-calendar--unavailable-dates');

    const grid = page.locator('[data-leve-calendar-grid]');
    await expect(grid).toBeVisible({ timeout: 15_000 });

    const june15 = grid.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-15"]');
    const june16 = grid.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-16"]');

    await june15.focus();
    await page.keyboard.press('ArrowRight');
    // Unavailable day receives keyboard focus and carries aria-disabled="true"
    await expect(june16).toBeFocused();
    await expect(june16).toHaveAttribute('aria-disabled', 'true');

    // Pressing Enter does not select it
    await page.keyboard.press('Enter');
    await expect(grid.locator('[data-leve-calendar-cell][data-date="2026-06-15"]')).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(
      grid.locator('[data-leve-calendar-cell][data-date="2026-06-16"]'),
    ).not.toHaveAttribute('aria-selected', 'true');
  });

  test('respects locale and weekStartsOn for headings and Home/End week boundaries', async ({
    page,
  }) => {
    await gotoStory(page, 'components-calendar--locale');

    const grid = page.locator('[data-leve-calendar-grid]');
    await expect(grid).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('[data-leve-calendar-heading]')).toHaveText('2026年6月');

    // First column is Monday (weekStartsOn={1})
    const firstHead = grid.locator('[data-leve-calendar-head-cell]').first();
    await expect(firstHead).toHaveAttribute('abbr', '月曜日');

    // June 17, 2026 is Wednesday -> Home goes to Monday June 15, End goes to Sunday June 21
    const june17 = grid.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-17"]');
    await june17.focus();
    await page.keyboard.press('Home');
    await expect(
      grid.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-15"]'),
    ).toBeFocused();
    await page.keyboard.press('End');
    await expect(
      grid.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-21"]'),
    ).toBeFocused();
  });

  test('enters and leaves the grid as a single Tab stop', async ({ page }) => {
    await gotoStory(page, 'components-calendar--default', { focusGuards: true });

    const before = page.getByRole('button', { name: 'Before' });
    const after = page.getByRole('button', { name: 'After' });
    await expect(before).toBeVisible({ timeout: 15_000 });

    await before.focus();
    // Tab -> Prev month -> Next month -> single focused day cell -> After
    await pressTab(page);
    await expect(page.getByRole('button', { name: 'Previous month' })).toBeFocused();
    await pressTab(page);
    await expect(page.getByRole('button', { name: 'Next month' })).toBeFocused();
    await pressTab(page);
    await expect(
      page.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-15"]'),
    ).toBeFocused();
    await pressTab(page);
    await expect(after).toBeFocused();
  });

  test('renders custom Calendar.Footer with text and Clear/Reset actions reachable by Tab', async ({
    page,
  }) => {
    await gotoStory(page, 'components-calendar--with-footer', { focusGuards: true });

    const grid = page.locator('[data-leve-calendar-grid]');
    const footer = page.locator('[data-leve-calendar-footer]');
    await expect(grid).toBeVisible({ timeout: 15_000 });
    await expect(footer).toBeVisible();
    await expect(footer.locator('.calendar-with-footer-note')).toHaveText('Selected: 2026-06-15');

    // Select a different date -> footer note updates
    await grid.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-22"]').click();
    await expect(footer.locator('.calendar-with-footer-note')).toHaveText('Selected: 2026-06-22');

    // Tab moves from active day cell -> Clear -> Reset -> After
    await pressTab(page);
    const clearButton = footer.getByRole('button', { name: 'Clear' });
    const resetButton = footer.getByRole('button', { name: 'Reset' });
    await expect(clearButton).toBeFocused();
    await clearButton.click();
    await expect(footer.locator('.calendar-with-footer-note')).toHaveText('Selected: none');

    await pressTab(page);
    await expect(resetButton).toBeFocused();
    await resetButton.click();
    await expect(footer.locator('.calendar-with-footer-note')).toHaveText('Selected: 2026-06-15');
    await expect(grid.locator('[data-leve-calendar-cell][data-date="2026-06-15"]')).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  test('ignores stale async isDateUnavailable$ results on rapid month navigation', async ({
    page,
  }) => {
    await gotoStory(page, 'components-calendar--async-unavailable-dates');

    const grid = page.locator('[data-leve-calendar-grid]');
    await expect(grid).toBeVisible({ timeout: 15_000 });
    await expect(
      grid.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-16"]'),
    ).toHaveAttribute('aria-disabled', 'true');

    // Navigate rapidly June -> July (async 400ms delay) -> August
    const nextButton = page.getByRole('button', { name: 'Next month' });
    await nextButton.click();
    await nextButton.click();

    await expect(page.locator('[data-leve-calendar-heading]')).toHaveText('August 2026');
    const aug20 = grid.locator('[data-leve-calendar-cell-trigger][data-date="2026-08-20"]');
    await expect(aug20).toHaveAttribute('aria-disabled', 'true');
    await expect(aug20).toHaveAttribute('data-unavailable', '');

    // Wait past July's 400ms fetch so stale results would arrive if not cancelled
    await page.waitForTimeout(550);
    await expect(aug20).toHaveAttribute('aria-disabled', 'true');
    await expect(aug20).toHaveAttribute('data-unavailable', '');

    await aug20.click({ force: true });
    await expect(
      grid.locator('[data-leve-calendar-cell][data-date="2026-08-20"]'),
    ).not.toHaveAttribute('aria-selected', 'true');
  });
});

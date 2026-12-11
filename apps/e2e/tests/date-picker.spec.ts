import { expect, test } from '@playwright/test';
import { pressTab } from './keyboard';
import { gotoStory } from './story';

test.describe('DatePicker', () => {
  test('opens via Trigger click, focuses active day cell, traps Tab focus, and closes on Escape restoring focus', async ({
    page,
  }) => {
    await gotoStory(page, 'components-datepicker--default', { focusGuards: true });

    const trigger = page.getByRole('button', { name: 'Open calendar' });
    const dialog = page.locator('[data-leve-date-picker-content]');
    await expect(trigger).toBeVisible({ timeout: 15_000 });

    await trigger.click();
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute('role', 'dialog');
    await expect(dialog).toHaveAttribute('aria-modal', 'true');
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');

    // Initial focus moves to the active calendar day cell
    const june15 = dialog.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-15"]');
    await expect(june15).toBeFocused();

    // Tab wraps around inside the modal dialog (June 15 -> Prev -> Next -> June 15)
    await pressTab(page);
    await expect(dialog.getByRole('button', { name: 'Previous month' })).toBeFocused();
    await pressTab(page);
    await expect(dialog.getByRole('button', { name: 'Next month' })).toBeFocused();
    await pressTab(page);
    await expect(june15).toBeFocused();

    // Shift+Tab wraps backward to Next month
    await pressTab(page, { shift: true });
    await expect(dialog.getByRole('button', { name: 'Next month' })).toBeFocused();

    // Escape closes the dialog and restores focus to Trigger
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('opens via ArrowDown on Input, selects date, updates input, closes dialog, and restores focus to Trigger', async ({
    page,
  }) => {
    await gotoStory(page, 'components-datepicker--default');

    const input = page.locator('[data-leve-date-picker-input]');
    const trigger = page.getByRole('button', { name: 'Open calendar' });
    const dialog = page.locator('[data-leve-date-picker-content]');
    await expect(input).toBeVisible({ timeout: 15_000 });

    await input.focus();
    await page.keyboard.press('ArrowDown');
    await expect(dialog).toBeVisible();
    await expect(
      dialog.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-15"]'),
    ).toBeFocused();

    // Click June 20 -> updates input, closes dialog, restores focus to Trigger (including WebKit)
    await dialog.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-20"]').click();
    await expect(dialog).toBeHidden();
    await expect(input).toHaveValue('06/20/2026');
    await expect(trigger).toBeFocused();

    // ClearTrigger appears and clears the date
    const clearBtn = page.getByRole('button', { name: 'Clear date' });
    await expect(clearBtn).toBeVisible();
    await clearBtn.click();
    await expect(input).toHaveValue('');
    await expect(clearBtn).toBeHidden();
  });

  test('closes when clicking outside the dialog', async ({ page }) => {
    await gotoStory(page, 'components-datepicker--default');

    const trigger = page.getByRole('button', { name: 'Open calendar' });
    const dialog = page.locator('[data-leve-date-picker-content]');
    await expect(trigger).toBeVisible({ timeout: 15_000 });

    await trigger.click();
    await expect(dialog).toBeVisible();

    await page.mouse.click(5, 5);
    await expect(dialog).toBeHidden();
  });

  test('commits valid typed dates and reverts invalid dates on Enter and blur', async ({
    page,
  }) => {
    await gotoStory(page, 'components-datepicker--controlled');

    const input = page.locator('[data-leve-date-picker-input]');
    const status = page.locator('.date-picker-controlled-status');
    await expect(input).toBeVisible({ timeout: 15_000 });
    await expect(input).toHaveValue('06/15/2026');

    // Type a valid date and press Enter
    await input.fill('07/04/2026');
    await input.press('Enter');
    await expect(status).toHaveText('ISO value: 2026-07-04');
    await expect(input).toHaveValue('07/04/2026');

    // Type an invalid date and blur -> reverts to 07/04/2026
    await input.fill('not-a-date');
    await input.blur();
    await expect(status).toHaveText('ISO value: 2026-07-04');
    await expect(input).toHaveValue('07/04/2026');
  });

  test('supports range selection across two inputs and calendar dialog', async ({ page }) => {
    await gotoStory(page, 'components-datepicker--range');

    const startInput = page.locator('[data-leve-date-picker-input][data-index="0"]');
    const endInput = page.locator('[data-leve-date-picker-input][data-index="1"]');
    const trigger = page.getByRole('button', { name: 'Open calendar' });
    const dialog = page.locator('[data-leve-date-picker-content]');
    const status = page.locator('.date-picker-range-status');
    await expect(trigger).toBeVisible({ timeout: 15_000 });

    await trigger.click();
    await expect(dialog).toBeVisible();

    // First click selects start and keeps dialog open
    await dialog.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-10"]').click();
    await expect(dialog).toBeVisible();

    // Second click completes range, closes dialog, updates both inputs
    await dialog.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-18"]').click();
    await expect(dialog).toBeHidden();
    await expect(startInput).toHaveValue('06/10/2026');
    await expect(endInput).toHaveValue('06/18/2026');
    await expect(status).toHaveText('Range: 2026-06-10 – 2026-06-18');
  });

  test('wires Field label, description, and error state', async ({ page }) => {
    await gotoStory(page, 'components-datepicker--with-field');

    const input = page.locator('[data-leve-date-picker-input]');
    await expect(input).toBeVisible({ timeout: 15_000 });
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByText('Please choose a departure date.')).toBeVisible();

    await input.fill('06/20/2026');
    await input.press('Enter');
    await expect(input).not.toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByText('Please choose a departure date.')).toBeHidden();
  });

  test('submits ISO date via HiddenInput and resets on form reset', async ({ page }) => {
    await gotoStory(page, 'components-datepicker--with-form');

    const input = page.locator('[data-leve-date-picker-input]');
    const submit = page.getByRole('button', { name: 'Submit' });
    const reset = page.getByRole('button', { name: 'Reset' });
    await expect(input).toBeVisible({ timeout: 15_000 });

    await input.fill('06/25/2026');
    await input.press('Enter');
    await submit.click();
    await expect(page.locator('.date-picker-with-form-result')).toHaveText('Submitted: 2026-06-25');

    await reset.click();
    await expect(input).toHaveValue('06/15/2026');
    await submit.click();
    await expect(page.locator('.date-picker-with-form-result')).toHaveText('Submitted: 2026-06-15');
  });

  test('supports custom DatePicker.Footer with Reset, Apply (DatePicker.Close), and text inside focus trap', async ({
    page,
  }) => {
    await gotoStory(page, 'components-datepicker--with-footer');

    const trigger = page.getByRole('button', { name: 'Open calendar' });
    const input = page.locator('[data-leve-date-picker-input]');
    const dialog = page.locator('[data-leve-date-picker-content]');
    const footer = dialog.locator('[data-leve-date-picker-footer]');
    await expect(trigger).toBeVisible({ timeout: 15_000 });

    await trigger.click();
    await expect(dialog).toBeVisible();
    await expect(footer).toBeVisible();
    await expect(footer.locator('.date-picker-with-footer-note')).toHaveText(
      'Selected: 2026-06-15',
    );

    // Select June 22 with closeOnSelect={false} -> dialog remains open and footer text updates
    await dialog.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-22"]').click();
    await expect(dialog).toBeVisible();
    await expect(footer.locator('.date-picker-with-footer-note')).toHaveText(
      'Selected: 2026-06-22',
    );
    await expect(input).toHaveValue('06/22/2026');

    // Tab moves from focused day cell into Footer controls (Reset -> Apply) and wraps back to Prev
    await dialog.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-22"]').focus();
    await pressTab(page);
    const resetButton = footer.getByRole('button', { name: 'Reset' });
    const applyButton = footer.getByRole('button', { name: 'Apply' });
    await expect(resetButton).toBeFocused();
    await pressTab(page);
    await expect(applyButton).toBeFocused();
    await pressTab(page);
    await expect(dialog.getByRole('button', { name: 'Previous month' })).toBeFocused();

    // Reset restores defaultValue while keeping the dialog open
    await resetButton.click();
    await expect(dialog).toBeVisible();
    await expect(footer.locator('.date-picker-with-footer-note')).toHaveText(
      'Selected: 2026-06-15',
    );
    await expect(input).toHaveValue('06/15/2026');

    // Pick June 24 and confirm with Apply (DatePicker.Close) -> closes and restores focus to Trigger
    await dialog.locator('[data-leve-calendar-cell-trigger][data-date="2026-06-24"]').click();
    await applyButton.click();
    await expect(dialog).toBeHidden();
    await expect(input).toHaveValue('06/24/2026');
    await expect(trigger).toBeFocused();
  });
});

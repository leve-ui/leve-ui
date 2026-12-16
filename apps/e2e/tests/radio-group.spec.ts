import { expect, test } from '@playwright/test';
import { pressTab } from './keyboard';
import { gotoStory } from './story';

test.describe('RadioGroup', () => {
  test('Tab で（選択なし）最初の Item にフォーカス', async ({ page }) => {
    await gotoStory(page, 'components-radiogroup--default', { focusGuards: true });
    const before = page.getByRole('button', { name: 'Before' });
    await expect(before).toBeVisible({ timeout: 15_000 });
    await before.focus();
    await pressTab(page);

    const firstRadio = page.getByRole('radio', { name: 'Free' });
    await expect(firstRadio).toBeFocused();
    await expect(firstRadio).not.toBeChecked();
  });

  test('Tab でグループの外へ出る（1 つのタブストップ）', async ({ page }) => {
    await gotoStory(page, 'components-radiogroup--default', { focusGuards: true });
    const before = page.getByRole('button', { name: 'Before' });
    await expect(before).toBeVisible({ timeout: 15_000 });
    await before.focus();

    // グループに入ると最初の項目にフォーカス
    await pressTab(page);
    await expect(page.getByRole('radio', { name: 'Free' })).toBeFocused();

    // 次の Tab でグループの外へ出る
    await pressTab(page);
    await expect(page.getByRole('button', { name: 'After' })).toBeFocused();
  });

  test('Tab で選択中の Item にフォーカス', async ({ page }) => {
    await gotoStory(page, 'components-radiogroup--default-value', { focusGuards: true });
    const before = page.getByRole('button', { name: 'Before' });
    await expect(before).toBeVisible({ timeout: 15_000 });
    await before.focus();
    await pressTab(page);

    const selectedRadio = page.getByRole('radio', { name: 'Starter' });
    await expect(selectedRadio).toBeFocused();
    await expect(selectedRadio).toBeChecked();
  });

  test('↓ で次へ移動して選択', async ({ page }) => {
    await gotoStory(page, 'components-radiogroup--default-value');
    const starter = page.getByRole('radio', { name: 'Starter' });
    const pro = page.getByRole('radio', { name: 'Pro' });
    await expect(starter).toBeVisible({ timeout: 15_000 });

    await starter.focus();
    await page.keyboard.press('ArrowDown');

    await expect(pro).toBeFocused();
    await expect(pro).toBeChecked();
    await expect(starter).not.toBeChecked();
  });

  test('→ で次へ移動して選択', async ({ page }) => {
    await gotoStory(page, 'components-radiogroup--default-value');
    const starter = page.getByRole('radio', { name: 'Starter' });
    const pro = page.getByRole('radio', { name: 'Pro' });
    await expect(starter).toBeVisible({ timeout: 15_000 });

    await starter.focus();
    await page.keyboard.press('ArrowRight');

    await expect(pro).toBeFocused();
    await expect(pro).toBeChecked();
    await expect(starter).not.toBeChecked();
  });

  test('↑ で前へ', async ({ page }) => {
    await gotoStory(page, 'components-radiogroup--default-value');
    const starter = page.getByRole('radio', { name: 'Starter' });
    const free = page.getByRole('radio', { name: 'Free' });
    await expect(starter).toBeVisible({ timeout: 15_000 });

    await starter.focus();
    await page.keyboard.press('ArrowUp');

    await expect(free).toBeFocused();
    await expect(free).toBeChecked();
    await expect(starter).not.toBeChecked();
  });

  test('← で前へ', async ({ page }) => {
    await gotoStory(page, 'components-radiogroup--default-value');
    const starter = page.getByRole('radio', { name: 'Starter' });
    const free = page.getByRole('radio', { name: 'Free' });
    await expect(starter).toBeVisible({ timeout: 15_000 });

    await starter.focus();
    await page.keyboard.press('ArrowLeft');

    await expect(free).toBeFocused();
    await expect(free).toBeChecked();
    await expect(starter).not.toBeChecked();
  });

  test('末尾で ↓ を押すと先頭へ循環（loop）', async ({ page }) => {
    await gotoStory(page, 'components-radiogroup--default-value');
    const pro = page.getByRole('radio', { name: 'Pro' });
    const free = page.getByRole('radio', { name: 'Free' });
    await expect(pro).toBeVisible({ timeout: 15_000 });

    await pro.focus();
    await page.keyboard.press('ArrowDown');

    await expect(free).toBeFocused();
    await expect(free).toBeChecked();
    await expect(pro).not.toBeChecked();
  });

  test('Home で最初の Item へ移動して選択', async ({ page }) => {
    await gotoStory(page, 'components-radiogroup--default-value');
    const starter = page.getByRole('radio', { name: 'Starter' });
    const free = page.getByRole('radio', { name: 'Free' });
    await expect(starter).toBeVisible({ timeout: 15_000 });

    await starter.focus();
    await page.keyboard.press('Home');

    await expect(free).toBeFocused();
    await expect(free).toBeChecked();
  });

  test('End で最後の Item へ移動して選択', async ({ page }) => {
    await gotoStory(page, 'components-radiogroup--default-value');
    const starter = page.getByRole('radio', { name: 'Starter' });
    const pro = page.getByRole('radio', { name: 'Pro' });
    await expect(starter).toBeVisible({ timeout: 15_000 });

    await starter.focus();
    await page.keyboard.press('End');

    await expect(pro).toBeFocused();
    await expect(pro).toBeChecked();
  });

  test('Field の中で、ラベルと説明文がグループに関連付けられる', async ({ page }) => {
    await gotoStory(page, 'components-radiogroup--with-field');
    const group = page.getByRole('radiogroup', { name: 'Shipping' });
    await expect(group).toBeVisible({ timeout: 15_000 });

    await expect(group).toHaveAccessibleDescription('Express arrives in one business day.');
    await expect(group).toHaveAttribute('aria-required', 'true');
  });

  test('無効な Item を飛ばす', async ({ page }) => {
    await gotoStory(page, 'components-radiogroup--disabled-item');
    const standard = page.getByRole('radio', { name: /Standard/ });
    const express = page.getByRole('radio', { name: /Express/ });
    const overnight = page.getByRole('radio', { name: 'Overnight' });
    await expect(standard).toBeVisible({ timeout: 15_000 });

    await expect(express).toBeDisabled();
    await standard.focus();

    await page.keyboard.press('ArrowDown');
    await expect(overnight).toBeFocused();
    await expect(overnight).toBeChecked();
    await expect(standard).not.toBeChecked();
  });

  test('Space で選択', async ({ page }) => {
    await gotoStory(page, 'components-radiogroup--default');
    const starter = page.getByRole('radio', { name: 'Starter' });
    await expect(starter).toBeVisible({ timeout: 15_000 });

    await starter.focus();
    await expect(starter).not.toBeChecked();

    await page.keyboard.press('Space');
    await expect(starter).toBeChecked();
  });

  test('Enter では選択しない', async ({ page }) => {
    await gotoStory(page, 'components-radiogroup--default');
    const pro = page.getByRole('radio', { name: 'Pro' });
    await expect(pro).toBeVisible({ timeout: 15_000 });

    await pro.focus();
    await expect(pro).not.toBeChecked();

    await page.keyboard.press('Enter');
    await expect(pro).not.toBeChecked();
  });

  test('HiddenInput の値が連動する', async ({ page }) => {
    await gotoStory(page, 'components-radiogroup--with-form');
    const submit = page.getByRole('button', { name: 'Submit' });
    await expect(submit).toBeVisible({ timeout: 15_000 });
    const yearly = page.getByRole('radio', { name: /Yearly/ });
    const hiddenInput = page.locator('[data-leve-radio-group-hidden-input]');

    await expect(hiddenInput).toHaveValue('monthly');
    await yearly.click();
    await expect(hiddenInput).toHaveValue('yearly');

    await submit.click();
    await expect(page.getByTestId('submitted-value')).toHaveText('Submitted: yearly');
  });

  test('フォームの Reset で選択が初期値に戻り、HiddenInput も同期される', async ({ page }) => {
    await gotoStory(page, 'components-radiogroup--with-form');
    const submit = page.getByRole('button', { name: 'Submit' });
    const reset = page.getByRole('button', { name: 'Reset' });
    await expect(submit).toBeVisible({ timeout: 15_000 });
    const monthly = page.getByRole('radio', { name: /Monthly/ });
    const yearly = page.getByRole('radio', { name: /Yearly/ });
    const hiddenInput = page.locator('[data-leve-radio-group-hidden-input]');

    await yearly.click();
    await expect(yearly).toBeChecked();
    await expect(hiddenInput).toHaveValue('yearly');

    await reset.click();
    await expect(monthly).toBeChecked();
    await expect(yearly).not.toBeChecked();
    await expect(hiddenInput).toHaveValue('monthly');
    await expect(hiddenInput).toBeChecked();

    await submit.click();
    await expect(page.getByTestId('submitted-value')).toHaveText('Submitted: monthly');
  });

  test('初期選択のまま Reset しても HiddenInput がチェック済みのまま維持される', async ({
    page,
  }) => {
    await gotoStory(page, 'components-radiogroup--with-form');
    const submit = page.getByRole('button', { name: 'Submit' });
    const reset = page.getByRole('button', { name: 'Reset' });
    await expect(submit).toBeVisible({ timeout: 15_000 });
    const monthly = page.getByRole('radio', { name: /Monthly/ });
    const hiddenInput = page.locator('[data-leve-radio-group-hidden-input]');

    await reset.click();
    await expect(monthly).toBeChecked();
    await expect(hiddenInput).toHaveValue('monthly');
    await expect(hiddenInput).toBeChecked();

    await submit.click();
    await expect(page.getByTestId('submitted-value')).toHaveText('Submitted: monthly');
  });

  test('選択中や先頭の Item を動的に削除しても Tab で残りの Item にフォーカスできる', async ({
    page,
  }) => {
    await gotoStory(page, 'components-radiogroup--dynamic-items', { focusGuards: true });
    const before = page.getByRole('button', { name: 'Before' });
    await expect(before).toBeVisible({ timeout: 15_000 });

    await before.focus();
    await pressTab(page);
    await expect(page.getByRole('radio', { name: 'Free' })).toBeFocused();
    await expect(page.getByRole('radio', { name: 'Free' })).toBeChecked();

    // Unmount checked/first item Free -> Starter becomes the tab stop
    await page.getByRole('button', { name: 'Remove Free' }).click();
    await expect(page.getByRole('radio', { name: 'Free' })).toHaveCount(0);

    await before.focus();
    await pressTab(page);
    const starter = page.getByRole('radio', { name: 'Starter' });
    await expect(starter).toBeFocused();
    await expect(starter).toHaveAttribute('tabindex', '0');

    // Select Pro via ArrowDown, then unmount Pro -> sole remaining Starter stays reachable by Tab
    await page.keyboard.press('ArrowDown');
    const pro = page.getByRole('radio', { name: 'Pro' });
    await expect(pro).toBeFocused();
    await expect(pro).toBeChecked();

    await page.getByRole('button', { name: 'Remove Pro' }).click();
    await expect(page.getByRole('radio', { name: 'Pro' })).toHaveCount(0);

    await before.focus();
    await pressTab(page);
    await expect(starter).toBeFocused();
    await expect(starter).toHaveAttribute('tabindex', '0');
  });
});

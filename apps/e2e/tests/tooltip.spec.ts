import { expect, type Page, test } from '@playwright/test';
import { gotoStory } from './story';

const setup = async (page: Page) => {
  await gotoStory(page, 'components-tooltip--default');
  const trigger = page.getByRole('button', { name: 'Undo' });
  await expect(trigger).toBeVisible({ timeout: 15_000 });
  return { trigger, tooltip: page.getByRole('tooltip') };
};

test.describe('Tooltip', () => {
  test('フォーカスですぐに表示し、Trigger の説明になる', async ({ page }) => {
    const { trigger, tooltip } = await setup(page);

    // WebKit does not move to buttons with Tab by default
    await trigger.focus();
    await expect(trigger).toBeFocused();
    await expect(tooltip).toBeVisible();
    await expect(trigger).toHaveAccessibleDescription('Undo the last change (Ctrl+Z)');
  });

  test('フォーカスが外れると隠れる', async ({ page }) => {
    const { trigger, tooltip } = await setup(page);

    await trigger.focus();
    await expect(tooltip).toBeVisible();
    await trigger.blur();
    await expect(tooltip).toBeHidden();
  });

  test('Escape で隠れ、フォーカスは Trigger に残る', async ({ page }) => {
    const { trigger, tooltip } = await setup(page);

    await trigger.focus();
    await expect(tooltip).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(tooltip).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('ポインタを載せると遅れて表示し、離すと隠れる', async ({ page }) => {
    await page.clock.install();
    const { trigger, tooltip } = await setup(page);

    await trigger.hover();
    await page.clock.runFor(300);
    await expect(tooltip).toBeHidden();
    await page.clock.runFor(500);
    await expect(tooltip).toBeVisible();

    await page.mouse.move(5, 5);
    await page.clock.runFor(350);
    await expect(tooltip).toBeHidden();
  });

  test('ポインタを Tooltip に移す間は閉じない（WCAG 1.4.13）', async ({ page }) => {
    await page.clock.install();
    const { trigger, tooltip } = await setup(page);

    await trigger.hover();
    await page.clock.runFor(750);
    await expect(tooltip).toBeVisible();
    await tooltip.hover();
    await page.clock.runFor(500);
    await expect(tooltip).toBeVisible();
  });

  test('Trigger を押すと隠れる', async ({ page }) => {
    const { trigger, tooltip } = await setup(page);

    await trigger.hover();
    await expect(tooltip).toBeVisible();
    await page.mouse.down();
    await expect(tooltip).toBeHidden();
    await page.mouse.up();
  });

  test('フォーカス中はポインタが離れても閉じず、blur で閉じる', async ({ page }) => {
    await page.clock.install();
    const { trigger, tooltip } = await setup(page);

    await trigger.focus();
    await expect(trigger).toBeFocused();
    await expect(tooltip).toBeVisible();

    await trigger.hover();
    await page.mouse.move(5, 5);
    await page.clock.runFor(500);
    await expect(tooltip).toBeVisible();
    await expect(trigger).toBeFocused();

    await tooltip.hover();
    await page.mouse.move(5, 5);
    await page.clock.runFor(500);
    await expect(tooltip).toBeVisible();

    await trigger.blur();
    await expect(tooltip).toBeHidden();
  });

  test('ポインタクリックのフォーカスではツールチップを開いたままにせず、以降のキーボードフォーカスで開く', async ({
    page,
  }) => {
    await page.clock.install();
    const { trigger, tooltip } = await setup(page);

    await trigger.click();
    await page.mouse.move(5, 5);
    await page.clock.runFor(500);
    await expect(tooltip).toBeHidden();

    await trigger.blur();
    await trigger.focus();
    await expect(trigger).toBeFocused();
    await expect(tooltip).toBeVisible();
  });

  test('as にカスタムリンクコンポーネントを渡しても属性とキーボード操作が機能する', async ({
    page,
  }) => {
    await gotoStory(page, 'components-tooltip--custom-trigger');
    const trigger = page.getByRole('link', { name: 'Undo' });
    const tooltip = page.getByRole('tooltip');
    await expect(trigger).toBeVisible({ timeout: 15_000 });

    await trigger.focus();
    await expect(trigger).toBeFocused();
    await expect(tooltip).toBeVisible();
    await expect(trigger).toHaveAccessibleDescription('Undo the last change (Ctrl+Z)');

    await page.keyboard.press('Escape');
    await expect(tooltip).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('bind:open で外部から開閉でき、Escape でも状態が同期する', async ({ page }) => {
    await gotoStory(page, 'components-tooltip--controlled');
    const trigger = page.getByRole('button', { name: 'Undo' });
    const tooltip = page.getByRole('tooltip');
    const show = page.getByRole('button', { name: 'Show' });
    const hide = page.getByRole('button', { name: 'Hide' });
    const status = page.locator('.tooltip-controlled-status');

    await expect(trigger).toBeVisible({ timeout: 15_000 });
    await expect(tooltip).toBeHidden();
    await expect(status).toHaveText('State: closed');

    await show.click();
    await expect(tooltip).toBeVisible();
    await expect(status).toHaveText('State: open');

    await hide.focus();
    await page.keyboard.press('Enter');
    await expect(tooltip).toBeHidden();
    await expect(status).toHaveText('State: closed');

    await trigger.focus();
    await expect(tooltip).toBeVisible();
    await expect(status).toHaveText('State: open');

    await page.keyboard.press('Escape');
    await expect(tooltip).toBeHidden();
    await expect(status).toHaveText('State: closed');
    await expect(trigger).toBeFocused();
  });
});

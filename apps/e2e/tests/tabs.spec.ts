import { expect, test } from '@playwright/test';
import { pressTab } from './keyboard';
import { gotoStory } from './story';

test.describe('Tabs', () => {
  test('Tab で選択中の Trigger にフォーカス', async ({ page }) => {
    await gotoStory(page, 'components-tabs--controlled');

    await page.getByRole('button', { name: 'Select Tab 2' }).focus();
    await pressTab(page);
    const firstTab = page.getByRole('tab', { name: 'First' });
    await expect(firstTab).toBeFocused();
  });

  test('もう一度 Tab でタブパネルにフォーカス', async ({ page }) => {
    await gotoStory(page, 'components-tabs--default');

    const firstTab = page.getByRole('tab', { name: 'Account' });
    await firstTab.focus();
    await pressTab(page);
    const panel = page.getByRole('tabpanel');
    await expect(panel).toBeFocused();
  });

  test('→ で次のタブへフォーカスと選択（automatic）', async ({ page }) => {
    await gotoStory(page, 'components-tabs--default');

    const firstTab = page.getByRole('tab', { name: 'Account' });
    const secondTab = page.getByRole('tab', { name: 'Password' });

    await firstTab.focus();
    await page.keyboard.press('ArrowRight');

    await expect(secondTab).toBeFocused();
    await expect(secondTab).toHaveAttribute('aria-selected', 'true');
    await expect(firstTab).toHaveAttribute('aria-selected', 'false');
    await expect(page.getByRole('tabpanel')).toHaveText(/Change your password/);
  });

  test('← で前へ', async ({ page }) => {
    await gotoStory(page, 'components-tabs--default');

    const firstTab = page.getByRole('tab', { name: 'Account' });
    const secondTab = page.getByRole('tab', { name: 'Password' });

    await secondTab.focus();
    await page.keyboard.press('ArrowLeft');
    await expect(firstTab).toBeFocused();
    await expect(firstTab).toHaveAttribute('aria-selected', 'true');
    await expect(secondTab).toHaveAttribute('aria-selected', 'false');
    await expect(page.getByRole('tabpanel')).toHaveText(/Manage your account details/);
  });

  test('末尾で → を押すと先頭へ循環', async ({ page }) => {
    await gotoStory(page, 'components-tabs--default');

    const firstTab = page.getByRole('tab', { name: 'Account' });
    const thirdTab = page.getByRole('tab', { name: 'Settings' });

    await thirdTab.focus();
    await page.keyboard.press('ArrowRight');
    await expect(firstTab).toBeFocused();
    await expect(firstTab).toHaveAttribute('aria-selected', 'true');
    await expect(thirdTab).toHaveAttribute('aria-selected', 'false');
  });

  test('Home で先頭', async ({ page }) => {
    await gotoStory(page, 'components-tabs--default');

    const firstTab = page.getByRole('tab', { name: 'Account' });
    const thirdTab = page.getByRole('tab', { name: 'Settings' });

    await thirdTab.focus();
    await page.keyboard.press('Home');
    await expect(firstTab).toBeFocused();
    await expect(firstTab).toHaveAttribute('aria-selected', 'true');
  });

  test('End で末尾', async ({ page }) => {
    await gotoStory(page, 'components-tabs--default');

    const firstTab = page.getByRole('tab', { name: 'Account' });
    const thirdTab = page.getByRole('tab', { name: 'Settings' });

    await firstTab.focus();
    await page.keyboard.press('End');
    await expect(thirdTab).toBeFocused();
    await expect(thirdTab).toHaveAttribute('aria-selected', 'true');
  });

  test('無効な Trigger を飛ばす', async ({ page }) => {
    await gotoStory(page, 'components-tabs--disabled-trigger');

    const firstTab = page.getByRole('tab', { name: 'Available', exact: true });
    const thirdTab = page.getByRole('tab', { name: 'Also Available', exact: true });

    await firstTab.focus();
    await page.keyboard.press('ArrowRight');
    await expect(thirdTab).toBeFocused();
    await expect(thirdTab).toHaveAttribute('aria-selected', 'true');
  });

  test('vertical で ↓ ↑ が動き ← → は動かない', async ({ page }) => {
    await gotoStory(page, 'components-tabs--vertical');

    const firstTab = page.getByRole('tab', { name: 'Profile' });
    const secondTab = page.getByRole('tab', { name: 'Billing' });

    await firstTab.focus();

    // 水平キーは無視される
    await page.keyboard.press('ArrowRight');
    await expect(firstTab).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(firstTab).toBeFocused();

    // 垂直キーで移動
    await page.keyboard.press('ArrowDown');
    await expect(secondTab).toBeFocused();
    await expect(secondTab).toHaveAttribute('aria-selected', 'true');

    await page.keyboard.press('ArrowUp');
    await expect(firstTab).toBeFocused();
    await expect(firstTab).toHaveAttribute('aria-selected', 'true');
  });

  test('manual で → はフォーカスだけ移り選択は変わらない', async ({ page }) => {
    await gotoStory(page, 'components-tabs--manual');

    const firstTab = page.getByRole('tab', { name: 'First' });
    const secondTab = page.getByRole('tab', { name: 'Second' });

    await firstTab.focus();
    await page.keyboard.press('ArrowRight');

    await expect(secondTab).toBeFocused();
    await expect(secondTab).toHaveAttribute('aria-selected', 'false');
    await expect(firstTab).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel')).toHaveText(/Panel 1/);
  });

  test('manual で Enter で選択', async ({ page }) => {
    await gotoStory(page, 'components-tabs--manual');

    const firstTab = page.getByRole('tab', { name: 'First' });
    const secondTab = page.getByRole('tab', { name: 'Second' });

    await firstTab.focus();
    await page.keyboard.press('ArrowRight');
    await expect(secondTab).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(secondTab).toHaveAttribute('aria-selected', 'true');
    await expect(firstTab).toHaveAttribute('aria-selected', 'false');
    await expect(page.getByRole('tabpanel')).toHaveText(/Panel 2/);
  });

  test('manual で Space で選択', async ({ page }) => {
    await gotoStory(page, 'components-tabs--manual');

    const firstTab = page.getByRole('tab', { name: 'First' });
    const secondTab = page.getByRole('tab', { name: 'Second' });

    await firstTab.focus();
    await page.keyboard.press('ArrowRight');
    await expect(secondTab).toBeFocused();

    await page.keyboard.press('Space');
    await expect(secondTab).toHaveAttribute('aria-selected', 'true');
    await expect(firstTab).toHaveAttribute('aria-selected', 'false');
    await expect(page.getByRole('tabpanel')).toHaveText(/Panel 2/);
  });

  test('as にカスタムリンクコンポーネントを渡してもクリックとキーボードで選択できページ遷移しない', async ({
    page,
  }) => {
    await gotoStory(page, 'components-tabs--manual');

    const thirdTab = page.getByRole('tab', { name: 'Third' });
    await expect(thirdTab).toBeVisible({ timeout: 15_000 });

    await page.evaluate(() => {
      (window as unknown as { __noReload?: boolean }).__noReload = true;
    });

    await thirdTab.click();
    await expect(thirdTab).toHaveAttribute('aria-selected', 'true');
    await expect(thirdTab).toHaveAttribute('data-visited', 'true');
    await expect(page.getByRole('tabpanel')).toHaveText(/Panel 3/);
    expect(
      await page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload),
    ).toBe(true);
  });

  test('クリックで選択しパネルが切り替わる', async ({ page }) => {
    await gotoStory(page, 'components-tabs--default');

    const firstTab = page.getByRole('tab', { name: 'Account' });
    const secondTab = page.getByRole('tab', { name: 'Password' });
    const thirdTab = page.getByRole('tab', { name: 'Settings' });

    await secondTab.click();
    await expect(secondTab).toHaveAttribute('aria-selected', 'true');
    await expect(firstTab).toHaveAttribute('aria-selected', 'false');
    await expect(page.getByRole('tabpanel')).toHaveText(/Change your password/);

    await thirdTab.click();
    await expect(thirdTab).toHaveAttribute('aria-selected', 'true');
    await expect(secondTab).toHaveAttribute('aria-selected', 'false');
    await expect(page.getByRole('tabpanel')).toHaveText(/Configure application preferences/);
  });

  test('空白・ハイフン違いや非 ASCII の value でも ID が衝突せず各パネルが切り替わる', async ({
    page,
  }) => {
    await gotoStory(page, 'components-tabs--special-values');

    const tabs = page.getByRole('tab');
    await expect(tabs).toHaveCount(4, { timeout: 15_000 });
    const panels = page.locator('[data-leve-tabs-content]');
    await expect(panels).toHaveCount(4);

    const tabIds: string[] = [];
    const panelIds: string[] = [];
    for (let i = 0; i < 4; i++) {
      const tabId = await tabs.nth(i).getAttribute('id');
      const controlsId = await tabs.nth(i).getAttribute('aria-controls');
      const panelId = await panels.nth(i).getAttribute('id');
      const labelledBy = await panels.nth(i).getAttribute('aria-labelledby');
      expect(tabId).toBeTruthy();
      expect(panelId).toBeTruthy();
      expect(controlsId).toBe(panelId);
      expect(labelledBy).toBe(tabId);
      tabIds.push(tabId as string);
      panelIds.push(panelId as string);
    }

    expect(new Set(tabIds).size).toBe(4);
    expect(new Set(panelIds).size).toBe(4);

    const expected = [
      { name: 'Space (a b)', panel: 'Panel for a b' },
      { name: 'Hyphen (a-b)', panel: 'Panel for a-b' },
      { name: 'Japanese (日本語)', panel: 'Panel for 日本語' },
      { name: 'Chinese (中国語)', panel: 'Panel for 中国語' },
    ];

    for (const item of expected) {
      await page.getByRole('tab', { name: item.name }).click();
      await expect(page.getByRole('tabpanel', { name: item.name })).toHaveText(item.panel);
    }

    await page.getByRole('tab', { name: 'Space (a b)' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Hyphen (a-b)' })).toBeFocused();
    await expect(page.getByRole('tabpanel', { name: 'Hyphen (a-b)' })).toHaveText('Panel for a-b');
  });
});

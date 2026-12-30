import { expect, type Locator, type Page, test } from '@playwright/test';
import { pressTab } from './keyboard';
import { gotoStory } from './story';

const open = async (page: Page, story: string, triggerName: string, name: string) => {
  await gotoStory(page, `components-drawer--${story}`);
  const trigger = page.getByRole('button', { name: triggerName });
  await expect(trigger).toBeVisible({ timeout: 15_000 });
  await trigger.click();
  const drawer = page.getByRole('dialog', { name });
  await expect(drawer).toBeVisible();
  return { trigger, drawer };
};

const waitForAnimations = async (locator: Locator) => {
  await locator.evaluate((el) =>
    Promise.all(
      el.getAnimations().map((animation) =>
        animation.finished.catch(() => {
          // Ignore canceled transitions
        }),
      ),
    ),
  );
};

test.describe('Drawer（非モーダル）', () => {
  const openDefault = (page: Page) => open(page, 'default', 'Order details', 'Order #1042');

  test('Trigger で開き、Drawer の中にフォーカスが移る', async ({ page }) => {
    const { trigger, drawer } = await openDefault(page);

    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(drawer).not.toHaveAttribute('aria-modal');
    await expect(drawer).toHaveAccessibleDescription('Shipped on November 12 to Osaka.');
    await expect(drawer.getByRole('button', { name: 'Close' })).toBeFocused();
  });

  test('開いている間もページを操作でき、外側のクリックでは閉じない', async ({ page }) => {
    const { drawer } = await openDefault(page);
    const other = page.getByRole('button', { name: 'Another page action' });

    await other.click();
    await expect(drawer).toBeVisible();
    // WebKit does not focus a button on click; move focus to it like a keyboard user would
    await other.focus();
    await expect(other).toBeFocused();
    await expect(drawer).toBeVisible();
  });

  test('Tab で Drawer の外へ出られる（フォーカスを閉じ込めない）', async ({ page }) => {
    const { drawer } = await openDefault(page);
    await expect(drawer.getByRole('button', { name: 'Close' })).toBeFocused();

    await pressTab(page);
    await expect
      .poll(() => drawer.evaluate((el) => el.contains(document.activeElement)))
      .toBe(false);
    await expect(drawer).toBeVisible();
  });

  test('Escape で閉じ、Trigger にフォーカスが戻る', async ({ page }) => {
    const { trigger, drawer } = await openDefault(page);

    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('ページの別の場所にフォーカスがあるときに閉じても、フォーカスを動かさない', async ({
    page,
  }) => {
    const { drawer } = await openDefault(page);
    const other = page.getByRole('button', { name: 'Another page action' });

    await other.focus();
    await expect(other).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(other).toBeFocused();
  });

  test('開いているときに Trigger を押すと閉じる', async ({ page }) => {
    const { trigger, drawer } = await openDefault(page);

    await trigger.click();
    await expect(drawer).toBeHidden();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });
});

test.describe('Drawer（モーダル）', () => {
  const openModal = (page: Page) => open(page, 'modal', 'Open navigation', 'Navigation');

  test('aria-modal が付き、Tab は Drawer の中で循環する', async ({ page }) => {
    const { drawer } = await openModal(page);

    await expect(drawer).toHaveAttribute('aria-modal', 'true');
    await expect(drawer.getByRole('link', { name: 'Home' })).toBeFocused();
    await pressTab(page, { shift: true });
    await expect(drawer.getByRole('button', { name: 'Close' })).toBeFocused();
    await pressTab(page);
    await expect(drawer.getByRole('link', { name: 'Home' })).toBeFocused();
  });

  test('背景のクリックで閉じ、Trigger にフォーカスが戻る', async ({ page }) => {
    const { trigger, drawer } = await openModal(page);

    await page.mouse.click((page.viewportSize()?.width ?? 1280) - 5, 5);
    await expect(drawer).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('開いている間はページのスクロールを止める', async ({ page }) => {
    const { drawer } = await openModal(page);
    await expect(page.locator('html')).toHaveAttribute('data-leve-scroll-locked', '');

    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(page.locator('html')).not.toHaveAttribute('data-leve-scroll-locked');
  });

  test('Close で閉じ、Trigger にフォーカスが戻る', async ({ page }) => {
    const { trigger, drawer } = await openModal(page);

    await drawer.getByRole('button', { name: 'Close' }).click();
    await expect(drawer).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('フォーカス可能な子要素がないとき Content 自身にフォーカスし、aria-label / aria-describedby を維持する', async ({
    page,
  }) => {
    const { trigger, drawer } = await open(page, 'no-focusables', 'View status', 'Status drawer');

    await expect(drawer).toHaveAccessibleDescription(
      'All services operational. Press Escape to close this panel.',
    );
    await expect(drawer).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('開いたままアンマウントしてもスクロールロックとフォーカストラップが残らない', async ({
    page,
  }) => {
    await gotoStory(page, 'components-drawer--unmount', { focusGuards: true });
    const trigger = page.getByRole('button', { name: 'Order actions' });
    await expect(trigger).toBeVisible({ timeout: 15_000 });

    await trigger.click();
    const drawer = page.getByRole('dialog', { name: 'Order #1042' });
    await expect(drawer).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-leve-scroll-locked', '');

    await drawer.getByRole('button', { name: 'Archive order' }).click();
    await expect(drawer).toHaveCount(0);
    await expect(page.locator('html')).not.toHaveAttribute('data-leve-scroll-locked');
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('');

    const restoreButton = page.getByRole('button', { name: 'Restore order' });
    await restoreButton.focus();
    await expect(restoreButton).toBeFocused();
    await pressTab(page);
    await expect(page.getByRole('button', { name: 'After' })).toBeFocused();
  });
});

test.describe('Drawer（ドラッグハンドル）', () => {
  const dragBy = async (
    page: Page,
    target: Locator,
    dx: number,
    dy: number,
    options?: { release?: boolean; steps?: number },
  ) => {
    const box = await target.boundingBox();
    if (!box) throw new Error('Drag target is not visible');
    const startX = box.x + box.width / 2;
    const startY = box.y + box.height / 2;
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX + dx, startY + dy, { steps: options?.steps ?? 6 });
    if (options?.release !== false) {
      await page.mouse.up();
    }
  };

  test('モーダルの bottom シートで短いドラッグは戻り、しきい値超過で閉じる', async ({ page }) => {
    const { trigger, drawer } = await open(page, 'drag-handle', 'Share options', 'Share document');
    await waitForAnimations(drawer);
    const handle = drawer.locator('[data-leve-drawer-handle]');
    await expect(handle).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-leve-scroll-locked', '');

    // Short drag (< 80px) updates live data attributes & CSS vars, then snaps back
    await dragBy(page, handle, 0, 40, { release: false });
    await expect(drawer).toHaveAttribute('data-drag', 'move');
    await expect(drawer).toHaveAttribute('data-dragging', '');
    await expect(handle).toHaveAttribute('data-drag', 'move');
    await expect(handle).toHaveAttribute('data-dragging', '');
    const moveVars = await drawer.evaluate((el) => ({
      y: el.style.getPropertyValue('--leve-drawer-drag-y'),
      progress: el.style.getPropertyValue('--leve-drawer-drag-progress'),
    }));
    expect(Number.parseFloat(moveVars.y)).toBeGreaterThan(0);
    expect(Number.parseFloat(moveVars.progress)).toBeGreaterThan(0);
    await page.mouse.up();
    await expect(drawer).toHaveAttribute('data-drag', 'cancel');
    await expect(drawer).not.toHaveAttribute('data-dragging');
    const cancelVars = await drawer.evaluate((el) => ({
      y: el.style.getPropertyValue('--leve-drawer-drag-y'),
      progress: el.style.getPropertyValue('--leve-drawer-drag-progress'),
    }));
    expect(cancelVars.y).toBe('');
    expect(cancelVars.progress).toBe('');
    await expect(drawer).toBeVisible();

    // Dragging past threshold (>= 80px) closes, unlocks scroll, and restores focus
    await waitForAnimations(drawer);
    await dragBy(page, handle, 0, 120);
    await expect(drawer).toBeHidden();
    await expect(page.locator('html')).not.toHaveAttribute('data-leve-scroll-locked');
    await expect(trigger).toBeFocused();

    // Reopening clears stale data-drag="end"
    await trigger.click();
    await expect(drawer).toBeVisible();
    await expect(drawer).not.toHaveAttribute('data-drag');
    await expect(handle).not.toHaveAttribute('data-drag');
  });

  test('Content 本文のドラッグでは閉じず、pointercancel で元に戻る', async ({ page }) => {
    const { drawer } = await open(page, 'drag-handle', 'Share options', 'Share document');
    await waitForAnimations(drawer);
    const bodyText = drawer.locator('.drawer-drag-handle-text');
    await dragBy(page, bodyText, 0, 140);
    await expect(drawer).not.toHaveAttribute('data-drag');
    await expect(drawer).not.toHaveAttribute('data-dragging');
    await expect(drawer).toBeVisible();

    const handle = drawer.locator('[data-leve-drawer-handle]');
    await handle.evaluate((el) => {
      const win = window as unknown as { __leveTestPointerId?: number | null };
      win.__leveTestPointerId = null;
      el.addEventListener(
        'pointerdown',
        (event) => {
          win.__leveTestPointerId = (event as PointerEvent).pointerId;
        },
        { once: true },
      );
    });
    await dragBy(page, handle, 0, 40, { release: false });
    await expect(drawer).toHaveAttribute('data-drag', 'move');
    await handle.evaluate((el) => {
      const win = window as unknown as { __leveTestPointerId?: number | null };
      const pointerId = win.__leveTestPointerId ?? 1;
      el.dispatchEvent(
        new PointerEvent('pointercancel', { bubbles: true, cancelable: true, pointerId }),
      );
    });
    await page.mouse.up();
    await expect(drawer).toHaveAttribute('data-drag', 'cancel');
    await expect(drawer).not.toHaveAttribute('data-dragging');
    await expect(drawer).toBeVisible();
  });

  for (const config of [
    { side: 'bottom', label: 'Bottom', dx: 0, dy: 120, shortX: 0, shortY: 40, oppX: 0, oppY: -40 },
    { side: 'top', label: 'Top', dx: 0, dy: -120, shortX: 0, shortY: -40, oppX: 0, oppY: 40 },
    { side: 'right', label: 'Right', dx: 120, dy: 0, shortX: 40, shortY: 0, oppX: -40, oppY: 0 },
    { side: 'left', label: 'Left', dx: -120, dy: 0, shortX: -40, shortY: 0, oppX: 40, oppY: 0 },
  ] as const) {
    test(`非モーダル side="${config.side}" で逆方向・短いドラッグ・閉じるドラッグが動作する`, async ({
      page,
    }) => {
      await gotoStory(page, 'components-drawer--drag-sides');
      const sideButton = page
        .getByRole('group', { name: 'Drawer side' })
        .getByRole('button', { name: config.label });
      await expect(sideButton).toBeVisible({ timeout: 15_000 });
      await sideButton.click();

      const trigger = page.getByRole('button', { name: 'Open drawer' });
      await trigger.click();
      const drawer = page.getByRole('dialog', { name: `Panel (${config.side})` });
      await expect(drawer).toBeVisible();
      await waitForAnimations(drawer);

      const handle = drawer.locator('[data-leve-drawer-handle]');
      await expect(handle).toHaveAttribute('data-side', config.side);

      // Opposite direction does not start drag or close
      await dragBy(page, handle, config.oppX, config.oppY, { release: false });
      await expect(drawer).not.toHaveAttribute('data-dragging');
      await page.mouse.up();
      await expect(drawer).toBeVisible();

      // Short drag snaps back
      await dragBy(page, handle, config.shortX, config.shortY);
      await expect(drawer).toHaveAttribute('data-drag', 'cancel');
      await expect(drawer).toBeVisible();

      // Full drag toward closing edge closes and restores focus to Trigger
      await waitForAnimations(drawer);
      await dragBy(page, handle, config.dx, config.dy);
      await expect(drawer).toBeHidden();
      await expect(trigger).toBeFocused();
    });
  }

  for (const config of [
    { side: 'right', label: 'Right', dx: 120, dy: 0, shortX: 40, shortY: 0 },
    { side: 'top', label: 'Top', dx: 0, dy: -120, shortX: 0, shortY: -40 },
  ] as const) {
    test(`モーダル side="${config.side}" でもドラッグで閉じ、スクロールロックとフォーカスが戻る`, async ({
      page,
    }) => {
      await gotoStory(page, 'components-drawer--drag-sides');
      await page.getByLabel('Modal').check();
      await page
        .getByRole('group', { name: 'Drawer side' })
        .getByRole('button', { name: config.label })
        .click();

      const trigger = page.getByRole('button', { name: 'Open drawer' });
      await trigger.click();
      const drawer = page.getByRole('dialog', { name: `Panel (${config.side})` });
      await expect(drawer).toBeVisible();
      await expect(drawer).toHaveAttribute('aria-modal', 'true');
      await expect(page.locator('html')).toHaveAttribute('data-leve-scroll-locked', '');
      await waitForAnimations(drawer);

      const handle = drawer.locator('[data-leve-drawer-handle]');
      await dragBy(page, handle, config.shortX, config.shortY);
      await expect(drawer).toHaveAttribute('data-drag', 'cancel');
      await expect(drawer).toBeVisible();

      await waitForAnimations(drawer);
      await dragBy(page, handle, config.dx, config.dy);
      await expect(drawer).toBeHidden();
      await expect(page.locator('html')).not.toHaveAttribute('data-leve-scroll-locked');
      await expect(trigger).toBeFocused();
    });
  }
});

import { expect, type Page, test } from '@playwright/test';
import { pressTab } from './keyboard';
import { distance, gotoDocs, gotoStory } from './story';

const open = async (page: Page, story = 'default', triggerName = 'Dimensions') => {
  await gotoStory(page, `components-popover--${story}`, { focusGuards: true });
  const trigger = page.getByRole('button', { name: triggerName });
  await expect(trigger).toBeVisible({ timeout: 15_000 });
  await trigger.click();
  const popover = page.locator('[data-leve-popover-content]');
  await expect(popover).toBeVisible();
  return { trigger, popover };
};

test.describe('Popover', () => {
  test('Trigger で開き、最初のフォーカス可能な要素にフォーカスする', async ({ page }) => {
    const { trigger, popover } = await open(page);

    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('dialog', { name: 'Dimensions' })).toBeVisible();
    await expect(popover).toHaveAccessibleDescription('Set the size of the layer.');
    await expect(popover.getByRole('textbox', { name: 'Width' })).toBeFocused();
  });

  test('Trigger の下に置かれ、反転後の data-side が付く', async ({ page }) => {
    const { trigger, popover } = await open(page);

    const triggerBox = await trigger.boundingBox();
    const popoverBox = await popover.boundingBox();
    if (!triggerBox || !popoverBox) throw new Error('Not rendered');
    expect(popoverBox.y).toBeGreaterThan(triggerBox.y + triggerBox.height - 1);
    await expect(popover).toHaveAttribute('data-side', 'bottom');
    await expect(popover.locator('[data-leve-popover-arrow]')).toHaveAttribute(
      'data-side',
      'bottom',
    );
  });

  test('Escape で閉じ、Trigger にフォーカスが戻る', async ({ page }) => {
    const { trigger, popover } = await open(page);
    await expect(popover.getByRole('textbox', { name: 'Width' })).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(popover).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('Close で閉じ、Trigger にフォーカスが戻る', async ({ page }) => {
    const { trigger, popover } = await open(page);

    await popover.getByRole('button', { name: 'Close' }).click();
    await expect(popover).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('外側のクリックで閉じる', async ({ page }) => {
    const { popover } = await open(page);

    await page.mouse.click(5, 5);
    await expect(popover).toBeHidden();
  });

  test('Tab でフォーカスが外に出ると閉じる', async ({ page, browserName }) => {
    const { popover } = await open(page);
    const close = popover.getByRole('button', { name: 'Close' });

    await close.focus();
    await pressTab(page);
    await expect(popover).toBeHidden();
    // Chromium and Firefox move focus to the element after the Trigger; WebKit moves it to the body
    if (browserName !== 'webkit') {
      await expect(page.getByRole('button', { name: 'After' })).toBeFocused();
    }
  });

  test('開いているときに Trigger を押すと閉じる', async ({ page }) => {
    const { trigger, popover } = await open(page);

    await trigger.click();
    await expect(popover).toBeHidden();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  test('Anchor を指定すると、その幅と位置に合わせて置かれる', async ({ page }) => {
    const { popover } = await open(page, 'anchor', 'Filters');
    const anchor = page.locator('[data-leve-popover-anchor]');

    const anchorBox = await anchor.boundingBox();
    const popoverBox = await popover.boundingBox();
    if (!anchorBox || !popoverBox) throw new Error('Not rendered');
    expect(Math.round(popoverBox.x)).toBe(Math.round(anchorBox.x));
    expect(Math.round(popoverBox.width)).toBe(Math.round(anchorBox.width));
  });

  test('閉じるとインライン配置スタイルと data-side / data-align がクリアされる', async ({
    page,
  }) => {
    const { popover } = await open(page);
    const arrow = popover.locator('[data-leve-popover-arrow]');

    await expect(popover).toHaveAttribute('data-side', 'bottom');
    await expect(popover).toHaveAttribute('data-align', /^(start|center|end)$/);
    await expect(arrow).toHaveAttribute('data-side', 'bottom');
    const openStyles = await popover.evaluate((el) => ({
      position: el.style.getPropertyValue('position'),
      left: el.style.getPropertyValue('left'),
      top: el.style.getPropertyValue('top'),
      anchorWidth: el.style.getPropertyValue('--leve-popover-anchor-width'),
    }));
    expect(openStyles.position).toBe('fixed');
    expect(openStyles.left).not.toBe('');
    expect(openStyles.top).not.toBe('');
    expect(openStyles.anchorWidth).not.toBe('');

    await page.keyboard.press('Escape');
    await expect(popover).toBeHidden();
    await expect(popover).not.toHaveAttribute('data-side');
    await expect(popover).not.toHaveAttribute('data-align');
    await expect(arrow).not.toHaveAttribute('data-side');

    const closedStyles = await popover.evaluate((el) => {
      const arrowEl = el.querySelector<HTMLElement>('[data-leve-popover-arrow]');
      return {
        popover: [
          'position',
          'left',
          'top',
          'right',
          'bottom',
          'margin',
          '--leve-popover-anchor-width',
          '--leve-popover-anchor-height',
          '--leve-popover-available-width',
          '--leve-popover-available-height',
        ].map((prop) => el.style.getPropertyValue(prop)),
        arrow: arrowEl
          ? ['position', 'top', 'right', 'bottom', 'left'].map((prop) =>
              arrowEl.style.getPropertyValue(prop),
            )
          : [],
      };
    });
    expect(closedStyles.popover.every((v) => v === '')).toBe(true);
    expect(closedStyles.arrow.every((v) => v === '')).toBe(true);
  });

  test('bind:open で外部から開閉し、コードから閉じたとき Trigger にフォーカスが戻る', async ({
    page,
  }) => {
    await gotoStory(page, 'components-popover--controlled');
    const trigger = page.getByRole('button', { name: 'Settings' });
    const openOutside = page.getByRole('button', { name: 'Open from outside' });
    const popover = page.locator('[data-leve-popover-content]');
    const status = page.locator('.popover-controlled-status');

    await expect(trigger).toBeVisible({ timeout: 15_000 });
    await expect(popover).toBeHidden();
    await expect(status).toHaveText('State: closed');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await openOutside.click();
    await expect(popover).toBeVisible();
    await expect(status).toHaveText('State: open');
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');

    await popover.getByRole('button', { name: 'Apply' }).click();
    await expect(popover).toBeHidden();
    await expect(status).toHaveText('State: closed');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).toBeFocused();

    await trigger.click();
    await expect(popover).toBeVisible();
    await expect(status).toHaveText('State: open');

    await page.keyboard.press('Escape');
    await expect(popover).toBeHidden();
    await expect(status).toHaveText('State: closed');
    await expect(trigger).toBeFocused();
  });
});

test('複数の Qwik コンテナがあるページでも、押した Trigger の隣に開く（#167）', async ({
  page,
}) => {
  await gotoDocs(page, 'popover', { duplicateIds: true });
  // The Docs page renders each story in its own container, so the ids are the same in each
  const trigger = page.getByRole('button', { name: 'Dimensions' }).last();
  await expect(trigger).toBeVisible({ timeout: 15_000 });
  await trigger.scrollIntoViewIfNeeded();
  await trigger.click();
  const popover = page.locator('[data-leve-popover-content]').filter({ visible: true });
  await expect(popover).toHaveCount(1);
  const [triggerBox, popoverBox] = await Promise.all([
    trigger.boundingBox(),
    popover.boundingBox(),
  ]);
  if (!triggerBox || !popoverBox) throw new Error('Not visible');
  expect(distance(triggerBox, popoverBox)).toBeLessThan(20);
});

import { expect, type Page, test } from '@playwright/test';
import { pressTab } from './keyboard';
import { distance, gotoDocs, gotoStory } from './story';

const open = async (
  page: Page,
  story = 'default',
  triggerName = 'Start tour',
  focusGuards = true,
) => {
  await gotoStory(page, `components-tour--${story}`, { focusGuards });
  const trigger = page.getByRole('button', { name: triggerName });
  await expect(trigger).toBeVisible({ timeout: 15_000 });
  await trigger.click();
  const content = page.locator('[data-leve-tour-content]');
  const backdrop = page.locator('[data-leve-tour-backdrop]');
  const spotlight = page.locator('[data-leve-tour-spotlight]');
  await expect(content).toBeVisible();
  return { trigger, content, backdrop, spotlight };
};

test.describe('Tour', () => {
  test('opens via Trigger, wires dialog ARIA, focuses inside Content, and places Content next to target', async ({
    page,
  }) => {
    const { trigger, content, backdrop, spotlight } = await open(page);

    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(backdrop).toBeVisible();
    await expect(spotlight).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Search anything' })).toBeVisible();
    await expect(content).toHaveAccessibleDescription(
      'Press here to filter projects and files across your workspace.',
    );
    await expect(content.getByRole('button', { name: 'Close' })).toBeFocused();
    await expect(content).toHaveAttribute('data-side', 'bottom');
    await expect(content.locator('[data-leve-tour-arrow]')).toHaveAttribute('data-side', 'bottom');

    const targetBox = await page.locator('.tour-default-search').boundingBox();
    const contentBox = await content.boundingBox();
    if (!targetBox || !contentBox) throw new Error('Not rendered');
    expect(contentBox.y).toBeGreaterThan(targetBox.y + targetBox.height - 1);
  });

  test('positions Spotlight with spotlightPadding and cuts out Backdrop via clip-path', async ({
    page,
  }) => {
    const { backdrop, spotlight } = await open(page);

    await expect(backdrop).toHaveCSS('clip-path', /^path\(/);

    const targetBox = await page.locator('.tour-default-search').boundingBox();
    const spotlightBox = await spotlight.boundingBox();
    if (!targetBox || !spotlightBox) throw new Error('Not rendered');
    expect(Math.abs(spotlightBox.x - (targetBox.x - 8))).toBeLessThanOrEqual(2);
    expect(Math.abs(spotlightBox.y - (targetBox.y - 8))).toBeLessThanOrEqual(2);
    expect(Math.abs(spotlightBox.width - (targetBox.width + 16))).toBeLessThanOrEqual(2);
    expect(Math.abs(spotlightBox.height - (targetBox.height + 16))).toBeLessThanOrEqual(2);
  });

  test('steps forward with NextTrigger, updates Progress and Spotlight, and preserves focus', async ({
    page,
  }) => {
    const { content, spotlight } = await open(page);

    await expect(content.locator('[data-leve-tour-progress]')).toHaveText('Step 1 of 3');
    const nextBtn = content.getByRole('button', { name: 'Next' });
    await nextBtn.focus();
    await page.keyboard.press('Enter');

    await expect(page.getByRole('dialog', { name: 'Create a new item' })).toBeVisible();
    await expect(content.locator('[data-leve-tour-progress]')).toHaveText('Step 2 of 3');
    await expect(nextBtn).toBeFocused();

    await expect(async () => {
      const targetBox = await page.locator('.tour-default-create').boundingBox();
      const spotlightBox = await spotlight.boundingBox();
      if (!targetBox || !spotlightBox) throw new Error('Not rendered');
      expect(Math.abs(spotlightBox.x - (targetBox.x - 8))).toBeLessThanOrEqual(2);
    }).toPass();

    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Share with your team' })).toBeVisible();
    await expect(content.locator('[data-leve-tour-progress]')).toHaveText('Step 3 of 3');
    await expect(content.getByRole('button', { name: 'Done' })).toBeFocused();
  });

  test('steps backward to step 0 and recovers focus inside Content when PrevTrigger becomes disabled', async ({
    page,
  }) => {
    const { content } = await open(page);

    await content.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByRole('dialog', { name: 'Create a new item' })).toBeVisible();

    const prevBtn = content.getByRole('button', { name: 'Back' });
    await prevBtn.focus();
    await page.keyboard.press('Enter');

    await expect(page.getByRole('dialog', { name: 'Search anything' })).toBeVisible();
    await expect(prevBtn).toBeDisabled();
    await expect(content.getByRole('button', { name: 'Close' })).toBeFocused();
  });

  test('completes on the final step and restores focus to Trigger', async ({ page }) => {
    const { trigger, content } = await open(page);

    await content.getByRole('button', { name: 'Next' }).click();
    await content.getByRole('button', { name: 'Next' }).click();
    await content.getByRole('button', { name: 'Done' }).click();

    await expect(content).toBeHidden();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).toBeFocused();
  });

  test('Escape and Close dismiss the tour and restore focus to Trigger', async ({ page }) => {
    const { trigger, content, backdrop, spotlight } = await open(page);

    await page.keyboard.press('Escape');
    await expect(content).toBeHidden();
    await expect(backdrop).toBeHidden();
    await expect(spotlight).toBeHidden();
    await expect(trigger).toBeFocused();

    await trigger.click();
    await expect(content).toBeVisible();
    await content.getByRole('button', { name: 'Close' }).click();
    await expect(content).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('non-modal tour lets Tab leave Content without closing and allows target clicks through cutout', async ({
    page,
  }) => {
    const { content } = await open(page);

    await expect(page.locator('html')).not.toHaveAttribute('data-leve-scroll-locked');

    await content.getByRole('button', { name: 'Next' }).click();
    const createBtn = page.locator('.tour-default-create');
    await createBtn.click();
    await expect(createBtn).toContainText('New (1)');
    await expect(content).toBeVisible();

    const nextBtn = content.getByRole('button', { name: 'Next' });
    await nextBtn.focus();
    await pressTab(page);
    await expect(content).toBeVisible();
  });

  test('modal tour traps focus, locks scroll, blocks target clicks, and closes on Backdrop click', async ({
    page,
  }) => {
    const { trigger, content } = await open(page, 'modal', 'Start modal tour');

    await expect(content).toHaveAttribute('aria-modal', 'true');
    await expect(page.locator('html')).toHaveAttribute('data-leve-scroll-locked', '');

    const closeBtn = content.getByRole('button', { name: 'Close' });
    const nextBtn = content.getByRole('button', { name: 'Next' });
    await expect(closeBtn).toBeFocused();

    // Shift+Tab from first tabbable wraps to last tabbable
    await pressTab(page, { shift: true });
    await expect(nextBtn).toBeFocused();

    // Tab from last tabbable wraps back to first tabbable
    await pressTab(page);
    await expect(closeBtn).toBeFocused();

    // Spotlight blocks pointer events to the highlighted target in modal mode
    const targetBtn = page.locator('.tour-modal-action');
    const targetBox = await targetBtn.boundingBox();
    if (!targetBox) throw new Error('Target not rendered');
    await page.mouse.click(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2);
    await expect(content).toBeVisible();
    await expect(targetBtn).toContainText('Blocked target (0)');

    // Clicking the dimmed Backdrop closes the modal tour and restores focus
    await page.mouse.click(5, 5);
    await expect(content).toBeHidden();
    await expect(page.locator('html')).not.toHaveAttribute('data-leve-scroll-locked');
    await expect(trigger).toBeFocused();
  });

  test('centers targetless steps without Spotlight/Arrow and anchors Signal ref steps', async ({
    page,
  }) => {
    const { content, backdrop, spotlight } = await open(page, 'centered', 'Start tour', false);
    const arrow = content.locator('[data-leve-tour-arrow]');

    // Step 0: centered, no target
    await expect(page.getByRole('dialog', { name: 'Welcome aboard' })).toBeVisible();
    await expect(spotlight).toBeHidden();
    await expect(arrow).toBeHidden();
    await expect(backdrop).toHaveCSS('clip-path', 'none');

    const viewport = page.viewportSize();
    const contentBox = await content.boundingBox();
    if (!viewport || !contentBox) throw new Error('Not rendered');
    const centerX = contentBox.x + contentBox.width / 2;
    const centerY = contentBox.y + contentBox.height / 2;
    expect(Math.abs(centerX - viewport.width / 2)).toBeLessThan(20);
    expect(Math.abs(centerY - viewport.height / 2)).toBeLessThan(20);

    // Step 1: anchored via Qwik Signal ref
    await content.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByRole('dialog', { name: 'Publish changes' })).toBeVisible();
    await expect(spotlight).toBeVisible();
    await expect(arrow).toBeVisible();
    await expect(arrow).toHaveAttribute('data-side', 'bottom');
    await expect(backdrop).toHaveCSS('clip-path', /^path\(/);

    const targetBox = await page.locator('.tour-centered-target').boundingBox();
    const spotlightBox = await spotlight.boundingBox();
    if (!targetBox || !spotlightBox) throw new Error('Not rendered');
    expect(Math.abs(spotlightBox.x - (targetBox.x - 8))).toBeLessThanOrEqual(2);

    // Step 2: back to centered
    await content.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByRole('dialog', { name: 'All set' })).toBeVisible();
    await expect(spotlight).toBeHidden();
    await expect(arrow).toBeHidden();
    await expect(backdrop).toHaveCSS('clip-path', 'none');
  });

  test('syncs controlled bind:open, bind:step, and onComplete$', async ({ page }) => {
    await gotoStory(page, 'components-tour--controlled');

    const openStep2 = page.getByRole('button', { name: 'Open at step 2' });
    await expect(openStep2).toBeVisible({ timeout: 15_000 });
    await openStep2.click();

    const content = page.locator('[data-leve-tour-content]');
    const status = page.getByTestId('tour-controlled-status');
    await expect(page.getByRole('dialog', { name: 'Billing plan' })).toBeVisible();
    await expect(status).toHaveText('Step: 2 / 3 · In progress');

    await content.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByRole('dialog', { name: 'API keys' })).toBeVisible();
    await expect(status).toHaveText('Step: 3 / 3 · In progress');

    await content.getByRole('button', { name: 'Finish' }).click();
    await expect(content).toBeHidden();
    await expect(status).toHaveText('Step: 3 / 3 · Completed');
  });

  test('scrolls off-screen target into view and aligns Spotlight and Content', async ({ page }) => {
    const { content, spotlight } = await open(page, 'scroll-into-view', 'Start tour', false);

    await content.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByRole('dialog', { name: 'Bottom target' })).toBeVisible();

    const bottomTarget = page.locator('.tour-scroll-into-view-bottom');
    await expect(async () => {
      const viewport = page.viewportSize();
      const targetBox = await bottomTarget.boundingBox();
      const spotlightBox = await spotlight.boundingBox();
      const contentBox = await content.boundingBox();
      if (!viewport || !targetBox || !spotlightBox || !contentBox) {
        throw new Error('Not rendered');
      }
      expect(targetBox.y).toBeGreaterThanOrEqual(0);
      expect(targetBox.y + targetBox.height).toBeLessThanOrEqual(viewport.height);
      expect(Math.abs(spotlightBox.x - (targetBox.x - 8))).toBeLessThanOrEqual(2);
      expect(Math.abs(spotlightBox.y - (targetBox.y - 8))).toBeLessThanOrEqual(2);
      expect(distance(spotlightBox, contentBox)).toBeLessThan(30);
    }).toPass({ timeout: 10_000 });
  });
});

test('opens next to matching target even with duplicate Qwik container IDs (#167)', async ({
  page,
}) => {
  await gotoDocs(page, 'tour', { duplicateIds: true });
  const trigger = page.locator('.tour-default-trigger').last();
  await expect(trigger).toBeVisible({ timeout: 15_000 });
  await trigger.scrollIntoViewIfNeeded();
  await trigger.click();

  const content = page.locator('[data-leve-tour-content]').filter({ visible: true });
  await expect(content).toHaveCount(1);
  const target = page.locator('.tour-default-search').last();
  const [targetBox, contentBox] = await Promise.all([target.boundingBox(), content.boundingBox()]);
  if (!targetBox || !contentBox) throw new Error('Not visible');
  expect(distance(targetBox, contentBox)).toBeLessThan(30);
});

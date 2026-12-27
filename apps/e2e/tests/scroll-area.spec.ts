import { expect, test } from '@playwright/test';
import { pressTab } from './keyboard';
import { gotoStory } from './story';

test.describe('ScrollArea', () => {
  test('renders overflowing Viewport in tab order and supports native keyboard scrolling', async ({
    page,
  }) => {
    await gotoStory(page, 'components-scrollarea--default', { focusGuards: true });

    const before = page.getByRole('button', { name: 'Before' });
    const after = page.getByRole('button', { name: 'After' });
    const viewport = page.locator('[data-leve-scroll-area-viewport]');

    await expect(viewport).toHaveAttribute('tabindex', '0');

    await before.focus();
    await pressTab(page);
    await expect(viewport).toBeFocused();

    await page.keyboard.press('ArrowDown');
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);

    const afterArrowDown = await viewport.evaluate((el) => el.scrollTop);
    await page.keyboard.press('PageDown');
    await expect
      .poll(() => viewport.evaluate((el) => el.scrollTop))
      .toBeGreaterThan(afterArrowDown);

    await page.keyboard.press('End');
    await expect
      .poll(() => viewport.evaluate((el) => el.scrollTop + el.clientHeight >= el.scrollHeight - 2))
      .toBe(true);

    await page.keyboard.press('Home');
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBe(0);

    await page.keyboard.press('Space');
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);

    await page.keyboard.press('ArrowUp');
    await expect
      .poll(() => viewport.evaluate((el) => el.scrollTop))
      .toBeLessThan(await viewport.evaluate((el) => el.scrollHeight - el.clientHeight));

    await pressTab(page);
    await expect(after).toBeFocused();
  });

  test('shows and hides scrollbar on pointer hover in default hover mode', async ({ page }) => {
    await gotoStory(page, 'components-scrollarea--default');

    const root = page.locator('[data-leve-scroll-area]');
    const scrollbar = page.locator('[data-leve-scroll-area-scrollbar]');

    await page.mouse.move(0, 0);
    await expect(scrollbar).toHaveAttribute('data-state', 'hidden');

    await root.hover();
    await expect(scrollbar).toHaveAttribute('data-state', 'visible');

    await page.mouse.move(0, 0);
    await expect(scrollbar).toHaveAttribute('data-state', 'hidden');
  });

  test('shows scrollbar only during scroll activity in scroll mode', async ({ page }) => {
    await gotoStory(page, 'components-scrollarea--scroll-type');

    const root = page.locator('[data-leve-scroll-area]');
    const viewport = page.locator('[data-leve-scroll-area-viewport]');
    const scrollbar = page.locator('[data-leve-scroll-area-scrollbar]');

    await expect(viewport).toHaveAttribute('data-overflow-y', '');
    await root.hover();
    await expect(scrollbar).toHaveAttribute('data-state', 'hidden');

    const box = await viewport.boundingBox();
    if (!box) throw new Error('Expected bounding box for viewport');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, 120);

    await expect(scrollbar).toHaveAttribute('data-state', 'visible');
    await expect(scrollbar).toHaveAttribute('data-state', 'hidden');
  });

  test('keeps scrollbar persistently visible in always mode', async ({ page }) => {
    await gotoStory(page, 'components-scrollarea--always-visible');

    const scrollbar = page.locator('[data-leve-scroll-area-scrollbar]');
    await page.mouse.move(0, 0);
    await expect(scrollbar).toBeVisible();
    await expect(scrollbar).toHaveAttribute('data-state', 'visible');
  });

  test('supports vertical Thumb pointer dragging and Scrollbar track click jumping', async ({
    page,
  }) => {
    await gotoStory(page, 'components-scrollarea--always-visible');

    const viewport = page.locator('[data-leve-scroll-area-viewport]');
    const scrollbar = page.locator('[data-leve-scroll-area-scrollbar]');
    const thumb = page.locator('[data-leve-scroll-area-thumb]');

    await expect(thumb).toBeVisible();
    const thumbBox = await thumb.boundingBox();
    const trackBox = await scrollbar.boundingBox();
    if (!thumbBox || !trackBox) throw new Error('Expected bounding boxes for thumb and track');

    const startX = thumbBox.x + thumbBox.width / 2;
    const startY = thumbBox.y + thumbBox.height / 2;

    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await expect(thumb).toHaveAttribute('data-state', 'dragging');

    await page.mouse.move(startX, startY + 70);
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);

    await page.mouse.up();
    await expect(thumb).toHaveAttribute('data-state', 'idle');

    // Reset to top, then click near the bottom of the scrollbar track
    await viewport.evaluate((el) => {
      el.scrollTop = 0;
    });
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBe(0);

    await page.mouse.click(trackBox.x + trackBox.width / 2, trackBox.y + trackBox.height - 12);
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(100);
  });

  test('supports horizontal Thumb pointer dragging and track click jumping', async ({ page }) => {
    await gotoStory(page, 'components-scrollarea--horizontal');

    const viewport = page.locator('[data-leve-scroll-area-viewport]');
    const scrollbar = page.locator(
      '[data-leve-scroll-area-scrollbar][data-orientation="horizontal"]',
    );
    const thumb = page.locator('[data-leve-scroll-area-thumb][data-orientation="horizontal"]');

    await expect(scrollbar).toHaveAttribute('data-state', 'visible');
    await expect(thumb).toBeVisible();

    const thumbBox = await thumb.boundingBox();
    const trackBox = await scrollbar.boundingBox();
    if (!thumbBox || !trackBox) throw new Error('Expected horizontal thumb and track boxes');

    const startX = thumbBox.x + thumbBox.width / 2;
    const startY = thumbBox.y + thumbBox.height / 2;

    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await expect(thumb).toHaveAttribute('data-state', 'dragging');

    await page.mouse.move(startX + 90, startY);
    await expect.poll(() => viewport.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);

    await page.mouse.up();
    await expect(thumb).toHaveAttribute('data-state', 'idle');

    await viewport.evaluate((el) => {
      el.scrollLeft = 0;
    });
    await expect.poll(() => viewport.evaluate((el) => el.scrollLeft)).toBe(0);

    await page.mouse.click(trackBox.x + trackBox.width - 16, trackBox.y + trackBox.height / 2);
    await expect.poll(() => viewport.evaluate((el) => el.scrollLeft)).toBeGreaterThan(150);
  });

  test('renders both scrollbars and Corner with corner CSS variables and edge attributes', async ({
    page,
  }) => {
    await gotoStory(page, 'components-scrollarea--both-axes');

    const root = page.locator('[data-leve-scroll-area]');
    const viewport = page.locator('[data-leve-scroll-area-viewport]');
    const vBar = page.locator('[data-leve-scroll-area-scrollbar][data-orientation="vertical"]');
    const hBar = page.locator('[data-leve-scroll-area-scrollbar][data-orientation="horizontal"]');
    const corner = page.locator('[data-leve-scroll-area-corner]');

    await expect(vBar).toHaveAttribute('data-state', 'visible');
    await expect(hBar).toHaveAttribute('data-state', 'visible');
    await expect(corner).toHaveAttribute('data-state', 'visible');
    await expect(corner).toBeVisible();

    const cornerWidth = await root.evaluate((el) =>
      Number.parseFloat(el.style.getPropertyValue('--leve-scroll-area-corner-width') || '0'),
    );
    const cornerHeight = await root.evaluate((el) =>
      Number.parseFloat(el.style.getPropertyValue('--leve-scroll-area-corner-height') || '0'),
    );
    expect(cornerWidth).toBeGreaterThan(0);
    expect(cornerHeight).toBeGreaterThan(0);

    await expect(viewport).not.toHaveAttribute('data-overflow-y-start', '');
    await expect(viewport).toHaveAttribute('data-overflow-y-end', '');

    await viewport.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    await expect(viewport).toHaveAttribute('data-overflow-y-start', '');
    await expect(viewport).not.toHaveAttribute('data-overflow-y-end', '');
  });

  test('updates overflow, tabindex, and scrollbar visibility on dynamic ResizeObserver changes', async ({
    page,
  }) => {
    await gotoStory(page, 'components-scrollarea--dynamic-content');

    const viewport = page.locator('[data-leve-scroll-area-viewport]');
    const scrollbar = page.locator('[data-leve-scroll-area-scrollbar]');
    const addButton = page.getByRole('button', { name: 'Add items' });
    const resetButton = page.getByRole('button', { name: 'Reset' });

    await expect(scrollbar).toBeHidden();
    await expect(viewport).not.toHaveAttribute('tabindex', '0');

    await addButton.click();
    await expect(viewport).toHaveAttribute('tabindex', '0');
    await expect(scrollbar).toBeVisible();
    await expect(scrollbar).toHaveAttribute('data-state', 'visible');

    await resetButton.click();
    await expect(viewport).not.toHaveAttribute('tabindex', '0');
    await expect(scrollbar).toBeHidden();
  });

  test('supports RTL layout and negative horizontal scroll offsets', async ({ page }) => {
    await gotoStory(page, 'components-scrollarea--rtl');

    const root = page.locator('[data-leve-scroll-area]');
    const viewport = page.locator('[data-leve-scroll-area-viewport]');
    const vBar = page.locator('[data-leve-scroll-area-scrollbar][data-orientation="vertical"]');
    const hBar = page.locator('[data-leve-scroll-area-scrollbar][data-orientation="horizontal"]');
    const hThumb = page.locator('[data-leve-scroll-area-thumb][data-orientation="horizontal"]');

    await expect(vBar).toBeVisible();
    await expect(hBar).toBeVisible();
    await expect(hThumb).toBeVisible();

    const rootBox = await root.boundingBox();
    const vBarBox = await vBar.boundingBox();
    const hBarBox = await hBar.boundingBox();
    const hThumbBox = await hThumb.boundingBox();
    if (!rootBox || !vBarBox || !hBarBox || !hThumbBox) {
      throw new Error('Expected RTL scroll area bounding boxes');
    }

    // Vertical scrollbar sits on inline-end (the left edge in RTL)
    expect(vBarBox.x).toBeLessThan(rootBox.x + 20);

    // Drag horizontal thumb leftward to scroll in RTL
    const startX = hThumbBox.x + hThumbBox.width / 2;
    const startY = hThumbBox.y + hThumbBox.height / 2;
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await expect(hThumb).toHaveAttribute('data-state', 'dragging');

    await page.mouse.move(startX - 80, startY);
    await expect.poll(() => viewport.evaluate((el) => el.scrollLeft)).toBeLessThan(0);
    const thumbOffsetX = await hBar.evaluate((el) =>
      Number.parseFloat(el.style.getPropertyValue('--leve-scroll-area-thumb-offset-x') || '0'),
    );
    expect(thumbOffsetX).toBeLessThan(0);

    await page.mouse.up();
    await expect(hThumb).toHaveAttribute('data-state', 'idle');

    // Reset and click near the left side of the horizontal track
    await viewport.evaluate((el) => {
      el.scrollLeft = 0;
    });
    await expect.poll(() => viewport.evaluate((el) => el.scrollLeft)).toBe(0);

    await page.mouse.click(hBarBox.x + 14, hBarBox.y + hBarBox.height / 2);
    await expect.poll(() => viewport.evaluate((el) => el.scrollLeft)).toBeLessThan(-100);
  });

  test('supports nested ScrollArea instances without interfering state or dragging', async ({
    page,
  }) => {
    await gotoStory(page, 'components-scrollarea--nested');

    const outerRoot = page.locator('[data-leve-scroll-area]').first();
    const innerRoot = outerRoot.locator('[data-leve-scroll-area]');
    const outerViewport = page.locator('[aria-label="Outer scroll area"]');
    const innerViewport = page.locator('[aria-label="Inner scroll area"]');
    const outerScrollbar = outerRoot.locator(':scope > [data-leve-scroll-area-scrollbar]');
    const innerScrollbar = innerRoot.locator(':scope > [data-leve-scroll-area-scrollbar]');
    const outerThumb = outerScrollbar.locator('[data-leve-scroll-area-thumb]');
    const innerThumb = innerScrollbar.locator('[data-leve-scroll-area-thumb]');

    await expect(outerViewport).toHaveAttribute('data-overflow-y', '');
    await expect(innerViewport).toHaveAttribute('data-overflow-y', '');
    await expect(outerScrollbar).toHaveAttribute('data-state', 'visible');
    await expect(innerScrollbar).toHaveAttribute('data-state', 'visible');
    await expect(innerThumb).toBeVisible();
    await expect(outerThumb).toBeVisible();

    const innerThumbBox = await innerThumb.boundingBox();
    if (!innerThumbBox) throw new Error('Expected inner thumb bounding box');
    const innerStartX = innerThumbBox.x + innerThumbBox.width / 2;
    const innerStartY = innerThumbBox.y + innerThumbBox.height / 2;

    await page.mouse.move(innerStartX, innerStartY);
    await page.mouse.down();
    await expect(innerThumb).toHaveAttribute('data-state', 'dragging');
    await expect(outerThumb).toHaveAttribute('data-state', 'idle');

    await page.mouse.move(innerStartX, innerStartY + 40);
    await page.mouse.up();
    await expect(innerThumb).toHaveAttribute('data-state', 'idle');

    await expect.poll(() => innerViewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    expect(await outerViewport.evaluate((el) => el.scrollTop)).toBe(0);
    const innerScrollAfterDrag = await innerViewport.evaluate((el) => el.scrollTop);

    const outerThumbBox = await outerThumb.boundingBox();
    if (!outerThumbBox) throw new Error('Expected outer thumb bounding box');
    const outerStartX = outerThumbBox.x + outerThumbBox.width / 2;
    const outerStartY = outerThumbBox.y + outerThumbBox.height / 2;

    await page.mouse.move(outerStartX, outerStartY);
    await page.mouse.down();
    await expect(outerThumb).toHaveAttribute('data-state', 'dragging');
    await expect(innerThumb).toHaveAttribute('data-state', 'idle');

    await page.mouse.move(outerStartX, outerStartY + 60);
    await page.mouse.up();
    await expect(outerThumb).toHaveAttribute('data-state', 'idle');

    await expect.poll(() => outerViewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    expect(await innerViewport.evaluate((el) => el.scrollTop)).toBe(innerScrollAfterDrag);
  });

  test('invokes onReachEdge$ when scrolling reaches viewport edges', async ({ page }) => {
    await gotoStory(page, 'components-scrollarea--reach-edge');

    const viewport = page.locator('[data-leve-scroll-area-viewport]');
    const button = page.getByRole('button', { name: 'Accept terms' });
    const status = page.getByText(/^Last edge:/);

    await expect(viewport).toHaveAttribute('data-overflow-y', '');
    await expect(button).toBeDisabled();
    await expect(status).toHaveText('Last edge: none');

    await viewport.focus();
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    await expect(button).toBeDisabled();
    await expect(status).toHaveText('Last edge: none');

    await page.keyboard.press('End');
    await expect
      .poll(() => viewport.evaluate((el) => el.scrollTop + el.clientHeight >= el.scrollHeight - 2))
      .toBe(true);
    await expect(button).toBeEnabled();
    await expect(status).toHaveText('Last edge: bottom');

    await page.keyboard.press('Home');
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBe(0);
    await expect(status).toHaveText('Last edge: top');

    await button.click();
    await expect(page.getByRole('button', { name: 'Accepted' })).toBeVisible();
  });
});

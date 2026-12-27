import { expect, test } from '@playwright/test';
import { pressTab } from './keyboard';
import { distance, gotoStory } from './story';

test.describe('ColorPicker', () => {
  test('opens popover near Control, focuses AreaThumb, closes on Escape restoring focus, and closes on outside click', async ({
    page,
  }) => {
    await gotoStory(page, 'components-colorpicker--default', { focusGuards: true });

    const control = page.locator('[data-leve-color-picker-control]');
    const trigger = page.getByRole('button', { name: 'Open color picker' });
    const dialog = page.locator('[data-leve-color-picker-content]');
    const areaThumb = page.locator('[data-leve-color-picker-area-thumb]');
    await expect(trigger).toBeVisible({ timeout: 15_000 });

    await trigger.click();
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute('role', 'dialog');
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(areaThumb).toBeFocused();

    // Floating UI places Content near Control
    const controlBox = await control.boundingBox();
    const dialogBox = await dialog.boundingBox();
    if (!controlBox || !dialogBox)
      throw new Error('Expected bounding boxes for Control and Content');
    expect(distance(controlBox, dialogBox)).toBeLessThan(32);

    // Escape closes the popover and restores focus to Trigger
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).toBeFocused();

    // Reopen and click outside to close
    await trigger.click();
    await expect(dialog).toBeVisible();
    await page.mouse.click(5, 5);
    await expect(dialog).toBeHidden();
  });

  test('supports 2D AreaThumb keyboard navigation and preserves hue across black', async ({
    page,
  }) => {
    await gotoStory(page, 'components-colorpicker--inline');

    const areaThumb = page.locator('[data-leve-color-picker-area-thumb]');
    const hueThumb = page.locator(
      '[data-leve-color-picker-channel-slider-thumb][data-channel="hue"]',
    );
    const valueText = page.locator('[data-leve-color-picker-value-text]');
    await expect(areaThumb).toBeVisible({ timeout: 15_000 });

    // Initial color #009dfd -> hue ~203, saturation 100%, brightness 99%
    await expect(areaThumb).toHaveAttribute('aria-valuenow', '100');
    await expect(areaThumb).toHaveAttribute('aria-valuetext', 'Saturation 100%, Brightness 99%');

    await areaThumb.focus();
    await expect(areaThumb).toBeFocused();

    // ArrowLeft decrements saturation by 1, Shift+ArrowLeft by 10
    await page.keyboard.press('ArrowLeft');
    await expect(areaThumb).toHaveAttribute('aria-valuenow', '99');
    await page.keyboard.press('Shift+ArrowLeft');
    await expect(areaThumb).toHaveAttribute('aria-valuenow', '89');

    // Home -> 0 saturation, End -> 100 saturation
    await page.keyboard.press('Home');
    await expect(areaThumb).toHaveAttribute('aria-valuenow', '0');
    await page.keyboard.press('End');
    await expect(areaThumb).toHaveAttribute('aria-valuenow', '100');

    // ArrowDown/Up, Shift+ArrowDown, PageDown/PageUp adjust brightness
    await page.keyboard.press('ArrowDown');
    await expect(areaThumb).toHaveAttribute('aria-valuetext', 'Saturation 100%, Brightness 98%');
    await page.keyboard.press('Shift+ArrowDown');
    await expect(areaThumb).toHaveAttribute('aria-valuetext', 'Saturation 100%, Brightness 88%');
    await page.keyboard.press('PageUp');
    await expect(areaThumb).toHaveAttribute('aria-valuetext', 'Saturation 100%, Brightness 98%');

    // Step all the way down to black (brightness 0%) and change hue while at black
    for (let rawNext = 88; ; rawNext -= 10) {
      const next = Math.max(0, rawNext);
      await page.keyboard.press('PageDown');
      await expect(areaThumb).toHaveAttribute(
        'aria-valuetext',
        `Saturation 100%, Brightness ${next}%`,
      );
      if (next === 0) break;
    }
    await expect(valueText).toHaveText('#000000');

    await hueThumb.focus();
    await page.keyboard.press('Home');
    await expect(hueThumb).toHaveAttribute('aria-valuenow', '0');
    for (let next = 10; next <= 60; next += 10) {
      await page.keyboard.press('Shift+ArrowRight');
      await expect(hueThumb).toHaveAttribute('aria-valuenow', String(next));
    }

    // Lifting brightness back up produces yellow (#ffff00) because hue=60 & sat=100 were preserved
    await areaThumb.focus();
    for (let next = 10; next <= 100; next += 10) {
      await page.keyboard.press('PageUp');
      await expect(areaThumb).toHaveAttribute(
        'aria-valuetext',
        `Saturation 100%, Brightness ${next}%`,
      );
    }
    await expect(valueText).toHaveText('#ffff00');
  });

  test('supports pointer dragging on Area and commits on pointerup', async ({ page }) => {
    await gotoStory(page, 'components-colorpicker--controlled');

    const trigger = page.getByRole('button', { name: 'Open color picker' });
    const area = page.locator('[data-leve-color-picker-area]');
    const areaThumb = page.locator('[data-leve-color-picker-area-thumb]');
    const status = page.locator('.color-picker-controlled-status');

    await expect(trigger).toBeVisible({ timeout: 15_000 });
    await trigger.click();
    await expect(area).toBeVisible();
    await expect(areaThumb).toBeFocused();

    const box = await area.boundingBox();
    if (!box) throw new Error('Expected bounding box for ColorPicker.Area');

    const startX = box.x + box.width * 0.2;
    const startY = box.y + box.height * 0.5;
    const endX = box.x + box.width * 0.8;
    const endY = box.y + box.height * 0.2;

    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await expect(area).toHaveAttribute('data-state', 'dragging');
    await expect(areaThumb).toHaveAttribute('aria-valuenow', '20');

    await page.mouse.move(endX, endY);
    await expect(areaThumb).toHaveAttribute('aria-valuenow', '80');

    await page.mouse.up();
    await expect(area).toHaveAttribute('data-state', 'idle');

    // Committed text catches up to live Value text once async onValueCommit$ settles
    await expect(async () => {
      const statusText = (await status.textContent()) ?? '';
      const match = statusText.match(/Value: ([^|]+) \| Format: [^|]+ \| Committed: (.+)/);
      expect(match?.[1]?.trim()).toBeTruthy();
      expect(match?.[1]?.trim()).toBe(match?.[2]?.trim());
      expect(match?.[2]?.trim()).not.toBe('#009dfd');
    }).toPass();
  });

  test('supports 1D ChannelSlider keyboard navigation and pointer dragging', async ({ page }) => {
    await gotoStory(page, 'components-colorpicker--inline');

    const hueTrack = page.locator(
      '[data-leve-color-picker-channel-slider-track][data-channel="hue"]',
    );
    const hueThumb = page.locator(
      '[data-leve-color-picker-channel-slider-thumb][data-channel="hue"]',
    );
    const alphaThumb = page.locator(
      '[data-leve-color-picker-channel-slider-thumb][data-channel="alpha"]',
    );
    await expect(hueThumb).toBeVisible({ timeout: 15_000 });

    await hueThumb.focus();
    await page.keyboard.press('ArrowRight');
    await expect(hueThumb).toHaveAttribute('aria-valuenow', '204');
    await page.keyboard.press('Shift+ArrowLeft');
    await expect(hueThumb).toHaveAttribute('aria-valuenow', '194');
    await page.keyboard.press('PageUp');
    await expect(hueThumb).toHaveAttribute('aria-valuenow', '204');
    await page.keyboard.press('PageDown');
    await expect(hueThumb).toHaveAttribute('aria-valuenow', '194');
    await page.keyboard.press('Home');
    await expect(hueThumb).toHaveAttribute('aria-valuenow', '0');
    await page.keyboard.press('End');
    await expect(hueThumb).toHaveAttribute('aria-valuenow', '360');

    await alphaThumb.focus();
    await page.keyboard.press('ArrowDown');
    await expect(alphaThumb).toHaveAttribute('aria-valuenow', '0.99');
    await page.keyboard.press('PageDown');
    await expect(alphaThumb).toHaveAttribute('aria-valuenow', '0.89');
    await page.keyboard.press('Home');
    await expect(alphaThumb).toHaveAttribute('aria-valuenow', '0');
    await page.keyboard.press('End');
    await expect(alphaThumb).toHaveAttribute('aria-valuenow', '1');

    // Pointer drag on Hue track from ~25% (90) to ~75% (270)
    const box = await hueTrack.boundingBox();
    if (!box) throw new Error('Expected bounding box for Hue track');
    await page.mouse.move(box.x + box.width * 0.25, box.y + box.height / 2);
    await page.mouse.down();
    await expect(hueThumb).toHaveAttribute('data-state', 'dragging');
    await expect
      .poll(async () => Number(await hueThumb.getAttribute('aria-valuenow')))
      .toBeCloseTo(90, -1);

    await page.mouse.move(box.x + box.width * 0.75, box.y + box.height / 2);
    await expect
      .poll(async () => Number(await hueThumb.getAttribute('aria-valuenow')))
      .toBeCloseTo(270, -1);

    await page.mouse.up();
    await expect(hueThumb).toHaveAttribute('data-state', 'idle');
  });

  test('commits valid ChannelInput entries, reverts invalid entries, and steps numeric channels', async ({
    page,
  }) => {
    await gotoStory(page, 'components-colorpicker--formats');

    const valueText = page.locator('[data-leve-color-picker-value-text]');
    const formatSelect = page.getByRole('combobox', { name: 'Color format' });
    const hexInput = page.locator(
      '[data-leve-color-picker-view][data-format="hex"] [data-leve-color-picker-channel-input][data-channel="hex"]',
    );
    const alphaInput = page.locator(
      '[data-leve-color-picker-view][data-format="hex"] [data-leve-color-picker-channel-input][data-channel="alpha"]',
    );
    await expect(hexInput).toBeVisible({ timeout: 15_000 });
    await expect(formatSelect).toContainText('HEX');

    // Commit valid 6-digit hex (keeps existing 0.8 alpha)
    await hexInput.fill('#16a34a');
    await hexInput.press('Enter');
    await expect(valueText).toHaveText('#16a34acc');

    // Invalid hex reverts on blur
    await hexInput.fill('not-hex');
    await hexInput.blur();
    await expect(hexInput).toHaveValue('#16a34a');

    // Numeric stepping on alpha ChannelInput
    await alphaInput.focus();
    await page.keyboard.press('ArrowUp');
    await expect(alphaInput).toHaveValue('0.81');
    await page.keyboard.press('Shift+ArrowUp');
    await expect(alphaInput).toHaveValue('0.91');

    // Switch format via Select: hex -> rgb -> hsl -> hsb and verify Views toggle
    await formatSelect.click();
    await page.getByRole('option', { name: 'RGB' }).click();
    await expect(formatSelect).toContainText('RGB');
    await expect(page.locator('[data-leve-color-picker-view][data-format="rgb"]')).toBeVisible();
    await expect(valueText).toHaveText('rgba(22, 163, 74, 0.91)');

    const redInput = page.locator(
      '[data-leve-color-picker-view][data-format="rgb"] [data-leve-color-picker-channel-input][data-channel="red"]',
    );
    await redInput.fill('255');
    await redInput.press('Enter');
    await expect(valueText).toHaveText('rgba(255, 163, 74, 0.91)');

    await formatSelect.click();
    await page.getByRole('option', { name: 'HSL' }).click();
    await expect(formatSelect).toContainText('HSL');
    await expect(page.locator('[data-leve-color-picker-view][data-format="hsl"]')).toBeVisible();
    await expect(valueText).toContainText(/^hsla\(/);

    await formatSelect.click();
    await page.getByRole('option', { name: 'HSB' }).click();
    await expect(formatSelect).toContainText('HSB');
    await expect(page.locator('[data-leve-color-picker-view][data-format="hsb"]')).toBeVisible();
    await expect(valueText).toContainText(/^hsba\(/);
  });

  test('selects translucent swatches and closes popover with closeOnSelect', async ({ page }) => {
    await gotoStory(page, 'components-colorpicker--swatches');

    const input = page.locator('[data-leve-color-picker-channel-input]');
    const trigger = page.getByRole('button', { name: 'Open swatches' });
    const dialog = page.locator('[data-leve-color-picker-content]');
    await expect(trigger).toBeVisible({ timeout: 15_000 });

    await trigger.click();
    await expect(dialog).toBeVisible();

    const firstSwatch = dialog.locator('[data-leve-color-picker-swatch-trigger]').first();
    const secondSwatch = dialog.locator('[data-leve-color-picker-swatch-trigger]').nth(1);
    await expect(firstSwatch).toHaveAttribute('aria-pressed', 'true');
    await expect(secondSwatch).toHaveAttribute('aria-pressed', 'false');

    await secondSwatch.click();
    await expect(dialog).toBeHidden();
    await expect(input).toHaveValue('rgba(22, 163, 74, 0.8)');

    await trigger.click();
    await expect(secondSwatch).toHaveAttribute('aria-pressed', 'true');
  });

  test('EyeDropperTrigger picks color when supported and ignores AbortError', async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { EyeDropper: unknown }).EyeDropper = class {
        async open() {
          return { sRGBHex: '#ff00ff' };
        }
      };
    });

    await gotoStory(page, 'components-colorpicker--default');
    const trigger = page.getByRole('button', { name: 'Open color picker' });
    await expect(trigger).toBeVisible({ timeout: 15_000 });
    await trigger.click();

    const eyeDropper = page.getByRole('button', { name: 'Pick color from screen' });
    await expect(eyeDropper).toBeVisible();
    await eyeDropper.click();
    await expect(page.locator('[data-leve-color-picker-value-text]')).toHaveText('#ff00ff');
  });

  test('EyeDropperTrigger keeps current color on AbortError', async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { EyeDropper: unknown }).EyeDropper = class {
        async open() {
          throw new DOMException('Aborted', 'AbortError');
        }
      };
    });

    await gotoStory(page, 'components-colorpicker--default');
    const trigger = page.getByRole('button', { name: 'Open color picker' });
    await expect(trigger).toBeVisible({ timeout: 15_000 });
    await trigger.click();

    const eyeDropper = page.getByRole('button', { name: 'Pick color from screen' });
    await eyeDropper.click();
    await expect(page.locator('[data-leve-color-picker-value-text]')).toHaveText('#009dfd');
  });

  test('EyeDropperTrigger hides and sets data-unsupported when EyeDropper API is absent', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      delete (window as unknown as { EyeDropper?: unknown }).EyeDropper;
    });
    await gotoStory(page, 'components-colorpicker--default');
    const trigger = page.getByRole('button', { name: 'Open color picker' });
    await expect(trigger).toBeVisible({ timeout: 15_000 });
    await trigger.click();

    const unsupportedBtn = page.locator('[data-leve-color-picker-eye-dropper-trigger]');
    await expect(unsupportedBtn).toBeHidden();
    await expect(unsupportedBtn).toHaveAttribute('data-unsupported', '');
  });

  test('wires Field label, description, and error state', async ({ page }) => {
    await gotoStory(page, 'components-colorpicker--with-field');

    const input = page.locator('[data-leve-color-picker-channel-input]');
    await expect(input).toBeVisible({ timeout: 15_000 });
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByText('Please choose a non-black brand color.')).toBeVisible();

    await input.fill('#009dfd');
    await input.press('Enter');
    await expect(input).not.toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByText('Please choose a non-black brand color.')).toBeHidden();
  });

  test('submits formatted color via HiddenInput and resets on form reset', async ({ page }) => {
    await gotoStory(page, 'components-colorpicker--with-form');

    const input = page.locator('[data-leve-color-picker-channel-input]');
    const hiddenInput = page.locator('[data-leve-color-picker-hidden-input]');
    const submit = page.getByRole('button', { name: 'Submit' });
    const reset = page.getByRole('button', { name: 'Reset' });
    await expect(input).toBeVisible({ timeout: 15_000 });

    await input.fill('#ef4444');
    await input.press('Enter');
    await expect(hiddenInput).toHaveValue('#ef4444');
    await submit.click();
    await expect(page.locator('.color-picker-with-form-result')).toHaveText('Submitted: #ef4444');

    await reset.click();
    await expect(input).toHaveValue('#009dfd');
    await expect(hiddenInput).toHaveValue('#009dfd');
    await submit.click();
    await expect(page.locator('.color-picker-with-form-result')).toHaveText('Submitted: #009dfd');
  });

  test('prevents interaction when disabled or readOnly and skips disabled controls in Tab order', async ({
    page,
  }) => {
    await gotoStory(page, 'components-colorpicker--disabled', { focusGuards: true });

    const before = page.getByRole('button', { name: 'Before' });
    const after = page.getByRole('button', { name: 'After' });
    const disabledThumb = page.getByRole('slider', { name: 'Disabled color area' });
    const readOnlyThumb = page.getByRole('slider', { name: 'Read-only color area' });
    const readOnlyInput = page.locator('[data-leve-color-picker-channel-input]').nth(1);
    const readOnlyHue = page.getByRole('slider', { name: 'Read-only hue' });

    await expect(disabledThumb).toHaveAttribute('aria-disabled', 'true');
    await expect(disabledThumb).toHaveAttribute('tabindex', '-1');
    await expect(readOnlyThumb).toHaveAttribute('aria-readonly', 'true');
    await expect(readOnlyInput).toHaveAttribute('readonly', '');

    // Pressing keys on read-only thumb does not alter the color
    await readOnlyThumb.focus();
    const initialVal = await readOnlyInput.inputValue();
    await page.keyboard.press('ArrowLeft');
    await expect(readOnlyInput).toHaveValue(initialVal);

    // Tab skips disabled picker completely and visits only read-only focusable elements
    await before.focus();
    await pressTab(page);
    await expect(readOnlyInput).toBeFocused();
    await pressTab(page);
    await expect(readOnlyThumb).toBeFocused();
    await pressTab(page);
    await expect(readOnlyHue).toBeFocused();
    await pressTab(page);
    await expect(after).toBeFocused();
  });

  test('flushes rapid pointermove + pointerup on Area and ChannelSlider and leaks zero listeners', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const tracked = new Set(['pointermove', 'pointerup', 'pointercancel', 'resize', 'scroll']);
      const counts: Record<string, number> = {
        pointermove: 0,
        pointerup: 0,
        pointercancel: 0,
        resize: 0,
        scroll: 0,
      };
      const origAdd = window.addEventListener.bind(window) as (
        type: string,
        listener: EventListenerOrEventListenerObject | null,
        options?: boolean | AddEventListenerOptions,
      ) => void;
      const origRemove = window.removeEventListener.bind(window) as (
        type: string,
        listener: EventListenerOrEventListenerObject | null,
        options?: boolean | EventListenerOptions,
      ) => void;
      let lastPointerId = 0;
      origAdd(
        'pointerdown',
        (event) => {
          const pe = event as PointerEvent;
          if (typeof pe.pointerId === 'number') {
            lastPointerId = pe.pointerId;
          }
        },
        true,
      );
      const isTrackedDragListener = (
        type: string,
        options?: boolean | AddEventListenerOptions | EventListenerOptions,
      ) => {
        const isCapture =
          options === true ||
          (typeof options === 'object' && options !== null && Boolean(options.capture));
        if (type === 'scroll') return isCapture;
        return tracked.has(type) && !isCapture;
      };
      window.addEventListener = ((
        type: string,
        listener: EventListenerOrEventListenerObject | null,
        options?: boolean | AddEventListenerOptions,
      ) => {
        if (isTrackedDragListener(type, options)) counts[type] = (counts[type] ?? 0) + 1;
        origAdd(type, listener, options);
      }) as typeof window.addEventListener;
      window.removeEventListener = ((
        type: string,
        listener: EventListenerOrEventListenerObject | null,
        options?: boolean | EventListenerOptions,
      ) => {
        if (isTrackedDragListener(type, options) && (counts[type] ?? 0) > 0) counts[type] -= 1;
        origRemove(type, listener, options);
      }) as typeof window.removeEventListener;
      (
        window as unknown as { __getDragListenerCounts: () => Record<string, number> }
      ).__getDragListenerCounts = () => ({ ...counts });
      (window as unknown as { __getLastPointerId: () => number }).__getLastPointerId = () =>
        lastPointerId;
    });

    await gotoStory(page, 'components-colorpicker--controlled');

    const trigger = page.getByRole('button', { name: 'Open color picker' });
    const content = page.locator('[data-leve-color-picker-content]');
    const area = page.locator('[data-leve-color-picker-area]');
    const areaThumb = page.locator('[data-leve-color-picker-area-thumb]');
    const hueTrack = page.locator(
      '[data-leve-color-picker-channel-slider-track][data-channel="hue"]',
    );
    const hueThumb = page.locator(
      '[data-leve-color-picker-channel-slider-thumb][data-channel="hue"]',
    );
    const status = page.locator('.color-picker-controlled-status');

    await expect(trigger).toBeVisible({ timeout: 15_000 });
    const preOpenBaseline = await page.evaluate(() =>
      (
        window as unknown as { __getDragListenerCounts: () => Record<string, number> }
      ).__getDragListenerCounts(),
    );
    await trigger.click();
    await expect(area).toBeVisible();
    // Wait for Floating UI autoUpdate to attach its listeners and commit initial positioning
    await expect(content).toHaveAttribute('data-side', /.+/);

    // Capture baseline after popover opens (Floating UI autoUpdate holds resize/scroll listeners)
    const areaBaseline = await page.evaluate(() =>
      (
        window as unknown as { __getDragListenerCounts: () => Record<string, number> }
      ).__getDragListenerCounts(),
    );

    const areaBox = await area.boundingBox();
    if (!areaBox) throw new Error('Expected bounding box for ColorPicker.Area');

    // Instrument area.getBoundingClientRect after boundingBox() to verify cached drag geometry
    await area.evaluate((el) => {
      let rectCalls = 0;
      const orig = el.getBoundingClientRect.bind(el);
      el.getBoundingClientRect = () => {
        rectCalls++;
        return orig();
      };
      (window as unknown as { __getAreaRectCalls: () => number }).__getAreaRectCalls = () =>
        rectCalls;
    });

    const areaStartX = Math.round(areaBox.x + areaBox.width * 0.2);
    const areaStartY = Math.round(areaBox.y + areaBox.height * 0.5);
    const areaBurstX = Math.round(areaBox.x + areaBox.width * 0.6);
    const areaBurstY = Math.round(areaBox.y + areaBox.height * 0.3);
    const areaAfterScrollX = Math.round(areaBox.x + areaBox.width * 0.7);
    const expectedBurstSat = Math.round(((areaBurstX - areaBox.x) / areaBox.width) * 100);
    const expectedScrollSat = Math.round(((areaAfterScrollX - areaBox.x) / areaBox.width) * 100);

    // Start drag on Area, verify initial geometry cache and listener registration
    await page.mouse.move(areaStartX, areaStartY);
    await page.mouse.down();
    await expect(area).toHaveAttribute('data-state', 'dragging');

    const areaCallsAfterStart = await page.evaluate(() =>
      (window as unknown as { __getAreaRectCalls: () => number }).__getAreaRectCalls(),
    );
    expect(areaCallsAfterStart).toBe(1);

    const countsDuringArea = await page.evaluate(() =>
      (
        window as unknown as { __getDragListenerCounts: () => Record<string, number> }
      ).__getDragListenerCounts(),
    );
    expect(countsDuringArea).toEqual({
      pointermove: areaBaseline.pointermove + 1,
      pointerup: areaBaseline.pointerup + 1,
      pointercancel: areaBaseline.pointercancel + 1,
      resize: areaBaseline.resize + 1,
      scroll: areaBaseline.scroll + 1,
    });

    // Rapid pointermove burst must not trigger extra getBoundingClientRect calls
    await page.mouse.move(
      Math.round(areaBox.x + areaBox.width * 0.4),
      Math.round(areaBox.y + areaBox.height * 0.4),
    );
    await page.mouse.move(areaBurstX, areaBurstY);
    await expect(areaThumb).toHaveAttribute('aria-valuenow', String(expectedBurstSat));
    const areaCallsAfterBurst = await page.evaluate(() =>
      (window as unknown as { __getAreaRectCalls: () => number }).__getAreaRectCalls(),
    );
    expect(areaCallsAfterBurst).toBe(1);

    // Dispatching scroll invalidates cached Area rect so the next move refreshes it once
    await page.evaluate(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    await page.mouse.move(areaAfterScrollX, areaBurstY);
    await expect(areaThumb).toHaveAttribute('aria-valuenow', String(expectedScrollSat));
    const areaCallsAfterScroll = await page.evaluate(() =>
      (window as unknown as { __getAreaRectCalls: () => number }).__getAreaRectCalls(),
    );
    expect(areaCallsAfterScroll).toBe(2);

    // Flush final coordinate (80% saturation, 80% brightness) in same frame
    await page.evaluate(
      ({ clientX, clientY }) => {
        const pointerId = (
          window as unknown as { __getLastPointerId: () => number }
        ).__getLastPointerId();
        window.dispatchEvent(
          new PointerEvent('pointermove', { clientX, clientY, pointerId, bubbles: true }),
        );
        window.dispatchEvent(
          new PointerEvent('pointerup', { clientX, clientY, pointerId, bubbles: true }),
        );
      },
      { clientX: areaBox.x + areaBox.width * 0.8, clientY: areaBox.y + areaBox.height * 0.2 },
    );

    await expect(area).toHaveAttribute('data-state', 'idle');
    await expect(areaThumb).toHaveAttribute('aria-valuenow', '80');
    await expect(async () => {
      const statusText = (await status.textContent()) ?? '';
      const match = statusText.match(/Value: ([^|]+) \| Format: [^|]+ \| Committed: (.+)/);
      expect(match?.[1]?.trim()).toBeTruthy();
      expect(match?.[1]?.trim()).toBe(match?.[2]?.trim());
    }).toPass();

    const countsAfterArea = await page.evaluate(() =>
      (
        window as unknown as { __getDragListenerCounts: () => Record<string, number> }
      ).__getDragListenerCounts(),
    );
    expect(countsAfterArea).toEqual(areaBaseline);

    await page.mouse.up();

    // Same-frame pointermove + pointerup and geometry cache verification on 1D ChannelSlider
    const hueBox = await hueTrack.boundingBox();
    if (!hueBox) throw new Error('Expected bounding box for Hue track');

    await hueTrack.evaluate((el) => {
      let rectCalls = 0;
      const orig = el.getBoundingClientRect.bind(el);
      el.getBoundingClientRect = () => {
        rectCalls++;
        return orig();
      };
      (window as unknown as { __getHueRectCalls: () => number }).__getHueRectCalls = () =>
        rectCalls;
    });

    const hueY = Math.round(hueBox.y + hueBox.height / 2);
    await page.mouse.move(Math.round(hueBox.x + hueBox.width * 0.25), hueY);
    await page.mouse.down();
    await expect(hueThumb).toHaveAttribute('data-state', 'dragging');

    const hueCallsAfterStart = await page.evaluate(() =>
      (window as unknown as { __getHueRectCalls: () => number }).__getHueRectCalls(),
    );
    expect(hueCallsAfterStart).toBe(1);

    const hueBurstX = Math.round(hueBox.x + hueBox.width * 0.4);
    const expectedBurstHue = Math.round(((hueBurstX - hueBox.x) / hueBox.width) * 360);
    await page.mouse.move(Math.round(hueBox.x + hueBox.width * 0.35), hueY);
    await page.mouse.move(hueBurstX, hueY);
    await expect
      .poll(async () => Number(await hueThumb.getAttribute('aria-valuenow')))
      .toBeCloseTo(expectedBurstHue, -1);
    const hueCallsAfterBurst = await page.evaluate(() =>
      (window as unknown as { __getHueRectCalls: () => number }).__getHueRectCalls(),
    );
    expect(hueCallsAfterBurst).toBe(1);

    await page.evaluate(
      ({ clientX, clientY }) => {
        const pointerId = (
          window as unknown as { __getLastPointerId: () => number }
        ).__getLastPointerId();
        window.dispatchEvent(
          new PointerEvent('pointermove', { clientX, clientY, pointerId, bubbles: true }),
        );
        window.dispatchEvent(
          new PointerEvent('pointerup', { clientX, clientY, pointerId, bubbles: true }),
        );
      },
      { clientX: hueBox.x + hueBox.width * 0.5, clientY: hueBox.y + hueBox.height / 2 },
    );

    await expect(hueThumb).toHaveAttribute('data-state', 'idle');
    await expect
      .poll(async () => Number(await hueThumb.getAttribute('aria-valuenow')))
      .toBeCloseTo(180, -1);

    const countsAfterHue = await page.evaluate(() =>
      (
        window as unknown as { __getDragListenerCounts: () => Record<string, number> }
      ).__getDragListenerCounts(),
    );
    expect(countsAfterHue).toEqual(areaBaseline);

    await page.mouse.up();

    // Closing the popover with Escape mid-drag cancels drag and cleans up all listeners
    await page.mouse.move(
      Math.round(areaBox.x + areaBox.width * 0.3),
      Math.round(areaBox.y + areaBox.height * 0.6),
    );
    await page.mouse.down();
    await expect(area).toHaveAttribute('data-state', 'dragging');

    await page.keyboard.press('Escape');
    await expect(area).toBeHidden();
    await expect(area).toHaveAttribute('data-state', 'idle');

    await expect(async () => {
      const countsAfterEscape = await page.evaluate(() =>
        (
          window as unknown as { __getDragListenerCounts: () => Record<string, number> }
        ).__getDragListenerCounts(),
      );
      expect(countsAfterEscape).toEqual(preOpenBaseline);
    }).toPass();

    await page.mouse.up();
  });
});

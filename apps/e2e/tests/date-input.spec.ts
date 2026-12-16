import { expect, test } from '@playwright/test';
import { pressTab } from './keyboard';
import { gotoStory } from './story';

test.describe('DateInput', () => {
  test('typing digits auto-advances across en-US segments and updates group state', async ({
    page,
  }) => {
    await gotoStory(page, 'components-dateinput--default');

    const group = page.getByRole('group', { name: 'Date' });
    const month = page.getByRole('spinbutton', { name: 'Month' });
    const day = page.getByRole('spinbutton', { name: 'Day' });
    const year = page.getByRole('spinbutton', { name: 'Year' });

    await expect(group).toHaveAttribute('data-state', 'empty');

    await month.focus();
    // Single unambiguous digit '5' commits 05 and advances to Day
    await page.keyboard.press('5');
    await expect(month).toHaveText('05');
    await expect(month).toHaveAttribute('aria-valuenow', '5');
    await expect(day).toBeFocused();
    await expect(group).toHaveAttribute('data-state', 'partial');

    // Two-digit day '1' then '8' commits 18 and advances to Year
    await page.keyboard.press('1');
    await expect(day).toHaveText('01');
    await expect(day).toBeFocused();
    await page.keyboard.press('8');
    await expect(day).toHaveText('18');
    await expect(year).toBeFocused();

    // Four-digit year '2026' completes the date
    await page.keyboard.press('2');
    await page.keyboard.press('0');
    await page.keyboard.press('2');
    await page.keyboard.press('6');
    await expect(year).toHaveText('2026');
    await expect(group).toHaveAttribute('data-state', 'filled');
  });

  test('ArrowUp and ArrowDown step values and wrap month and day', async ({ page }) => {
    await gotoStory(page, 'components-dateinput--controlled');

    const month = page.getByRole('spinbutton', { name: 'Month' });
    const day = page.getByRole('spinbutton', { name: 'Day' });
    const year = page.getByRole('spinbutton', { name: 'Year' });

    await expect(page.getByText('Value: 2026-03-15')).toBeVisible();

    // Month wraps from 12 -> 01 and 01 -> 12
    await month.focus();
    await page.keyboard.press('End');
    await expect(month).toHaveText('12');
    await page.keyboard.press('ArrowUp');
    await expect(month).toHaveText('01');
    await page.keyboard.press('ArrowDown');
    await expect(month).toHaveText('12');

    // Day wraps from 31 -> 01 and 01 -> 31
    await day.focus();
    await page.keyboard.press('End');
    await expect(day).toHaveText('31');
    await page.keyboard.press('ArrowUp');
    await expect(day).toHaveText('01');
    await page.keyboard.press('ArrowDown');
    await expect(day).toHaveText('31');

    // Year increments and decrements
    await year.focus();
    await page.keyboard.press('ArrowUp');
    await expect(year).toHaveText('2027');
    await page.keyboard.press('ArrowDown');
    await expect(year).toHaveText('2026');
  });

  test('PageUp and PageDown apply large steps to year, month, and day', async ({ page }) => {
    await gotoStory(page, 'components-dateinput--controlled');

    const month = page.getByRole('spinbutton', { name: 'Month' });
    const day = page.getByRole('spinbutton', { name: 'Day' });
    const year = page.getByRole('spinbutton', { name: 'Year' });

    await month.focus();
    await page.keyboard.press('PageUp');
    await expect(month).toHaveText('06');
    await page.keyboard.press('PageDown');
    await expect(month).toHaveText('03');

    await day.focus();
    await page.keyboard.press('PageUp');
    await expect(day).toHaveText('22');
    await page.keyboard.press('PageDown');
    await expect(day).toHaveText('15');

    await year.focus();
    await page.keyboard.press('PageUp');
    await expect(year).toHaveText('2036');
    await page.keyboard.press('PageDown');
    await expect(year).toHaveText('2026');
  });

  test('Home and End jump to segment minimum and maximum', async ({ page }) => {
    await gotoStory(page, 'components-dateinput--controlled');

    const month = page.getByRole('spinbutton', { name: 'Month' });
    const day = page.getByRole('spinbutton', { name: 'Day' });
    const year = page.getByRole('spinbutton', { name: 'Year' });

    await month.focus();
    await page.keyboard.press('Home');
    await expect(month).toHaveText('01');
    await page.keyboard.press('End');
    await expect(month).toHaveText('12');

    await day.focus();
    await page.keyboard.press('Home');
    await expect(day).toHaveText('01');
    await page.keyboard.press('End');
    await expect(day).toHaveText('31');

    await year.focus();
    await page.keyboard.press('Home');
    await expect(year).toHaveText('0001');
    await page.keyboard.press('End');
    await expect(year).toHaveText('9999');
  });

  test('ArrowLeft and ArrowRight move focus between segments', async ({ page }) => {
    await gotoStory(page, 'components-dateinput--default');

    const month = page.getByRole('spinbutton', { name: 'Month' });
    const day = page.getByRole('spinbutton', { name: 'Day' });
    const year = page.getByRole('spinbutton', { name: 'Year' });

    await month.focus();
    await page.keyboard.press('ArrowRight');
    await expect(day).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(year).toBeFocused();

    await page.keyboard.press('ArrowLeft');
    await expect(day).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(month).toBeFocused();
  });

  test('Backspace and Delete clear segments and Backspace moves focus backward when empty', async ({
    page,
  }) => {
    await gotoStory(page, 'components-dateinput--controlled');

    const month = page.getByRole('spinbutton', { name: 'Month' });
    const day = page.getByRole('spinbutton', { name: 'Day' });
    const year = page.getByRole('spinbutton', { name: 'Year' });

    // Backspace on filled segment clears it without moving focus
    await year.focus();
    await page.keyboard.press('Backspace');
    await expect(year).toHaveText('yyyy');
    await expect(year).toBeFocused();

    // Backspace on already-empty segment moves focus to previous segment
    await page.keyboard.press('Backspace');
    await expect(day).toBeFocused();
    await expect(day).toHaveText('15');

    // Delete clears the current segment
    await page.keyboard.press('Delete');
    await expect(day).toHaveText('dd');
    await expect(day).toBeFocused();
    await expect(month).toHaveText('03');
  });

  test('Tab and Shift+Tab navigate through all segments and focus guards', async ({ page }) => {
    await gotoStory(page, 'components-dateinput--default', { focusGuards: true });

    const before = page.getByRole('button', { name: 'Before' });
    const after = page.getByRole('button', { name: 'After' });
    const month = page.getByRole('spinbutton', { name: 'Month' });
    const day = page.getByRole('spinbutton', { name: 'Day' });
    const year = page.getByRole('spinbutton', { name: 'Year' });

    await before.focus();
    await pressTab(page);
    await expect(month).toBeFocused();
    await pressTab(page);
    await expect(day).toBeFocused();
    await pressTab(page);
    await expect(year).toBeFocused();
    await pressTab(page);
    await expect(after).toBeFocused();

    await pressTab(page, { shift: true });
    await expect(year).toBeFocused();
  });

  test('paste fills all segments from an ISO date string', async ({ page }) => {
    await gotoStory(page, 'components-dateinput--default');

    const month = page.getByRole('spinbutton', { name: 'Month' });
    const day = page.getByRole('spinbutton', { name: 'Day' });
    const year = page.getByRole('spinbutton', { name: 'Year' });

    await month.focus();
    await month.evaluate((el) => {
      let active = true;
      const realData = new DataTransfer();
      realData.setData('text/plain', '2026-11-24');
      const emptyData = new DataTransfer();
      const event = new ClipboardEvent('paste', { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'clipboardData', {
        get: () => (active ? realData : emptyData),
      });
      el.dispatchEvent(event);
      active = false;
    });

    await expect(month).toHaveText('11');
    await expect(day).toHaveText('24');
    await expect(year).toHaveText('2026');
    await expect(page.getByRole('group', { name: 'Date' })).toHaveAttribute('data-state', 'filled');
  });

  test('renders ja-JP locale segment order (year / month / day) and navigates in DOM order', async ({
    page,
  }) => {
    await gotoStory(page, 'components-dateinput--locale');

    const jaGroup = page.getByRole('group', { name: 'Japanese (ja-JP)' });
    const jaSegments = jaGroup.getByRole('spinbutton');

    await expect(jaSegments.nth(0)).toHaveAttribute('data-type', 'year');
    await expect(jaSegments.nth(0)).toHaveAttribute('aria-label', '年');
    await expect(jaSegments.nth(1)).toHaveAttribute('data-type', 'month');
    await expect(jaSegments.nth(1)).toHaveAttribute('aria-label', '月');
    await expect(jaSegments.nth(2)).toHaveAttribute('data-type', 'day');
    await expect(jaSegments.nth(2)).toHaveAttribute('aria-label', '日');

    await jaSegments.nth(0).focus();
    await page.keyboard.press('ArrowRight');
    await expect(jaSegments.nth(1)).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(jaSegments.nth(2)).toBeFocused();
  });

  test('marks out-of-range dates invalid via min and max', async ({ page }) => {
    await gotoStory(page, 'components-dateinput--min-max');

    const group = page.getByRole('group', { name: 'June 2026 booking' });
    const month = page.getByRole('spinbutton', { name: 'Month' });

    await expect(group).not.toHaveAttribute('aria-invalid');
    await expect(group).not.toHaveAttribute('data-invalid');

    await month.focus();
    await page.keyboard.press('ArrowUp');
    await expect(month).toHaveText('07');
    await expect(group).not.toHaveAttribute('aria-invalid');
    await expect(group).toHaveAttribute('data-invalid', '');
    await expect(month).toHaveAttribute('aria-invalid', 'true');

    await page.keyboard.press('ArrowDown');
    await expect(month).toHaveText('06');
    await expect(group).not.toHaveAttribute('aria-invalid');
    await expect(group).not.toHaveAttribute('data-invalid');
    await expect(month).not.toHaveAttribute('aria-invalid');
  });

  test('clicking Label focuses the first segment in Field', async ({ page }) => {
    await gotoStory(page, 'components-dateinput--with-field');

    const group = page.getByRole('group', { name: 'Appointment date' });
    await expect(group).toHaveAttribute('aria-describedby', /.+/);

    await page.getByText('Appointment date').click();
    await expect(page.getByRole('spinbutton', { name: 'Month' })).toBeFocused();
  });

  test('submits ISO date via HiddenInput and resets on form reset', async ({ page }) => {
    await gotoStory(page, 'components-dateinput--with-form');

    const month = page.getByRole('spinbutton', { name: 'Month' });
    await month.focus();
    await page.keyboard.press('ArrowUp');
    await expect(month).toHaveText('04');

    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(page.locator('output')).toHaveText('{"eventDate":"2026-04-15"}');

    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(month).toHaveText('03');

    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(page.locator('output')).toHaveText('{"eventDate":"2026-03-15"}');
  });

  test('respects disabled and readOnly states', async ({ page }) => {
    await gotoStory(page, 'components-dateinput--disabled');
    const disabledMonth = page.getByRole('spinbutton', { name: 'Month' });
    await expect(disabledMonth).toHaveAttribute('aria-disabled', 'true');
    await expect(disabledMonth).toHaveAttribute('tabindex', '-1');
    await expect(disabledMonth).not.toHaveAttribute('contenteditable', 'true');

    await gotoStory(page, 'components-dateinput--read-only');
    const roGroup = page.getByRole('group');
    const roMonth = page.getByRole('spinbutton', { name: 'Month' });
    const roDay = page.getByRole('spinbutton', { name: 'Day' });
    await expect(roGroup).toHaveAttribute('data-readonly', '');
    await expect(roGroup).not.toHaveAttribute('aria-readonly');
    await expect(roMonth).toHaveAttribute('aria-readonly', 'true');
    await expect(roMonth).not.toHaveAttribute('contenteditable', 'true');
    await roMonth.focus();
    await page.keyboard.press('ArrowUp');
    await expect(roMonth).toHaveText('03');
    await page.keyboard.press('ArrowRight');
    await expect(roDay).toBeFocused();
  });

  test('clicking a segment focuses it, shows active focus styling, and accepts digits', async ({
    page,
  }) => {
    await gotoStory(page, 'components-dateinput--default');

    const month = page.getByRole('spinbutton', { name: 'Month' });
    const day = page.getByRole('spinbutton', { name: 'Day' });

    await month.click();
    await expect(month).toBeFocused();
    await expect(month).toHaveCSS('background-color', 'rgb(0, 157, 253)');

    await page.keyboard.press('5');
    await expect(month).toHaveText('05');
    await expect(day).toBeFocused();
    await expect(day).toHaveCSS('background-color', 'rgb(0, 157, 253)');
  });

  test('clicking Literal or control box padding focuses an enabled segment', async ({ page }) => {
    await gotoStory(page, 'components-dateinput--default');

    const month = page.getByRole('spinbutton', { name: 'Month' });
    const day = page.getByRole('spinbutton', { name: 'Day' });
    const year = page.getByRole('spinbutton', { name: 'Year' });

    const firstLiteral = page.locator('[data-leve-date-input-literal]').first();
    await firstLiteral.click();
    await expect(page.locator('[data-leve-date-input-segment]:focus')).toHaveCount(1);

    // Click right padding inside the control box -> focuses nearest segment (Year)
    const control = page.locator('.date-input-default-control');
    const box = await control.boundingBox();
    if (!box) throw new Error('Control bounding box not found');
    await page.mouse.click(box.x + box.width - 2, box.y + box.height / 2);
    await expect(year).toBeFocused();
    await page.keyboard.press('2');
    await expect(year).toHaveText('0002');

    // Click left padding inside the control box -> focuses nearest segment (Month)
    await page.mouse.click(box.x + 2, box.y + box.height / 2);
    await expect(month).toBeFocused();
    await page.keyboard.press('5');
    await expect(month).toHaveText('05');
    await expect(day).toBeFocused();
  });

  test('rapid sequential typing and synchronous burst across auto-advance preserve segment values', async ({
    page,
  }) => {
    await gotoStory(page, 'components-dateinput--default');

    const group = page.getByRole('group', { name: 'Date' });
    const month = page.getByRole('spinbutton', { name: 'Month' });
    const day = page.getByRole('spinbutton', { name: 'Day' });
    const year = page.getByRole('spinbutton', { name: 'Year' });

    // Rapid sequential typing without delays across all segments
    await month.click();
    for (const key of ['5', '1', '8', '2', '0', '2', '6']) {
      await page.keyboard.press(key);
    }
    await expect(month).toHaveText('05');
    await expect(day).toHaveText('18');
    await expect(year).toHaveText('2026');
    await expect(group).toHaveAttribute('data-state', 'filled');

    // Synchronous burst dispatch of '5', '1', '8' on Month forwards '1', '8' to Day
    await gotoStory(page, 'components-dateinput--default');
    const month2 = page.getByRole('spinbutton', { name: 'Month' });
    const day2 = page.getByRole('spinbutton', { name: 'Day' });
    const year2 = page.getByRole('spinbutton', { name: 'Year' });

    await month2.click();
    await month2.evaluate((el) => {
      for (const key of ['5', '1', '8']) {
        el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      }
    });

    await expect(month2).toHaveText('05');
    await expect(day2).toHaveText('18');
    await expect(year2).toBeFocused();
  });

  test('accepts full-width digits and Japanese IME Process key events', async ({ page }) => {
    await gotoStory(page, 'components-dateinput--default');

    const month = page.getByRole('spinbutton', { name: 'Month' });
    const day = page.getByRole('spinbutton', { name: 'Day' });
    const year = page.getByRole('spinbutton', { name: 'Year' });

    await month.click();
    await month.evaluate((el) => {
      el.dispatchEvent(
        new KeyboardEvent('keydown', { key: '５', bubbles: true, cancelable: true }),
      );
    });
    await expect(month).toHaveText('05');
    await expect(day).toBeFocused();

    // IME Process + Digit1, then IME Process + Numpad8
    await day.evaluate((el) => {
      el.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Process',
          code: 'Digit1',
          bubbles: true,
          cancelable: true,
        }),
      );
      el.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Process',
          code: 'Numpad8',
          bubbles: true,
          cancelable: true,
        }),
      );
    });
    await expect(day).toHaveText('18');
    await expect(year).toBeFocused();

    // IME Process + Digit5 on Month after moving back
    await month.click();
    await month.evaluate((el) => {
      el.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Process',
          code: 'Digit4',
          bubbles: true,
          cancelable: true,
        }),
      );
    });
    await expect(month).toHaveText('04');
  });

  test('ignores letters and Enter without mutating contentEditable DOM and supports Android-style beforeinput/composition input', async ({
    page,
  }) => {
    await gotoStory(page, 'components-dateinput--default');

    const month = page.getByRole('spinbutton', { name: 'Month' });
    const day = page.getByRole('spinbutton', { name: 'Day' });
    const year = page.getByRole('spinbutton', { name: 'Year' });

    await expect(month).toHaveAttribute('contenteditable', 'true');
    await month.click();

    // Non-digits, Space, and Enter do not mutate the segment DOM
    await page.keyboard.press('a');
    await page.keyboard.press(' ');
    await page.keyboard.press('Enter');
    await expect(month).toHaveText('mm');

    // Android Gboard style: Unidentified keydown + beforeinput insertText
    await month.evaluate((el) => {
      el.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Unidentified',
          code: '',
          keyCode: 229,
          bubbles: true,
          cancelable: true,
        }),
      );
      el.dispatchEvent(
        new InputEvent('beforeinput', {
          inputType: 'insertText',
          data: '5',
          bubbles: true,
          cancelable: true,
        }),
      );
    });
    await expect(month).toHaveText('05');
    await expect(day).toBeFocused();

    // Android / IME non-cancelable composition input followed by regular digit '8'
    await day.evaluate((el) => {
      el.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Process',
          code: '',
          keyCode: 229,
          bubbles: true,
          cancelable: true,
        }),
      );
      if (el.firstChild && el.firstChild.nodeType === 3) {
        (el.firstChild as Text).data = 'dd1';
      }
      el.dispatchEvent(
        new InputEvent('input', {
          inputType: 'insertCompositionText',
          data: '1',
          bubbles: true,
        }),
      );
      el.dispatchEvent(
        new CompositionEvent('compositionend', {
          data: '1',
          bubbles: true,
        }),
      );
    });
    await expect(day).toHaveText('01');
    await expect(day).toBeFocused();

    await page.keyboard.press('8');
    await expect(day).toHaveText('18');
    await expect(year).toBeFocused();

    // IME Process + Digit4 followed by insertCompositionText('４') must not double-queue '4'
    await month.click();
    await month.evaluate((el) => {
      el.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Process',
          code: 'Digit4',
          keyCode: 229,
          bubbles: true,
          cancelable: true,
        }),
      );
      el.dispatchEvent(
        new InputEvent('input', {
          inputType: 'insertCompositionText',
          data: '４',
          bubbles: true,
        }),
      );
    });
    await expect(month).toHaveText('04');
    await expect(day).toHaveText('18');
  });
});

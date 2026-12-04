import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

function openStory(page: Page, storyName: string, globals = '') {
  return page.goto(
    `/iframe.html?id=components-date-picker--${storyName}&viewMode=story${globals ? `&globals=${globals}` : ''}`,
  );
}

const input = (page: Page) => page.locator('.kl-date-picker-input').first();
const trigger = (page: Page) => page.locator('.kl-date-picker-trigger').first();
const content = (page: Page) => page.locator('.kl-date-picker-content').first();
const day = (page: Page, date: string) => page.locator(`[data-date="${date}"]`).first();
const focusedDate = (page: Page) =>
  page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.date ?? null);
const isOpen = (page: Page) =>
  content(page).evaluate((element) => element.matches(':popover-open'));

async function withoutAnchorPositioning(page: Page) {
  await page.addInitScript(() => {
    const supports = CSS.supports.bind(CSS);
    CSS.supports = (property: string, value?: string): boolean => {
      if (`${property}${value ?? ''}`.includes('anchor-name')) return false;
      return value === undefined ? supports(property) : supports(property, value);
    };
  });
}

/** Types into the fixture's empty input and leaves it with Tab. */
async function typeDate(page: Page, text: string) {
  await input(page).fill('');
  await input(page).focus();
  await page.keyboard.type(text);
  await page.keyboard.press('Tab');
}

test.describe('Date picker keyboard', () => {
  test.beforeEach(async ({ page }) => {
    await openStory(page, 'keyboard-fixture');
    await page.getByRole('button', { name: 'Before' }).focus();
  });

  test('Tab reaches the input, then the trigger named "Choose date"', async ({ page }) => {
    await page.keyboard.press('Tab');
    await expect(input(page)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(trigger(page)).toBeFocused();
    await expect(trigger(page)).toHaveAccessibleName('Choose date');
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
  });

  for (const key of ['Enter', ' ']) {
    test(`${key === ' ' ? 'Space' : key} on the trigger opens the dialog with focus on a day`, async ({
      page,
    }) => {
      await trigger(page).focus();
      await page.keyboard.press(key);

      expect(await isOpen(page)).toBe(true);
      await expect(page.getByRole('dialog', { name: 'Choose date' })).toBeVisible();
      expect(await focusedDate(page)).not.toBeNull();
      await expect(trigger(page)).toHaveAttribute('aria-expanded', 'true');
    });
  }

  test('opens on the typed date, and arrows, Page Down and Enter choose another', async ({
    page,
  }) => {
    await typeDate(page, '10/03/2027');
    await trigger(page).press('Enter');
    expect(await focusedDate(page)).toBe('2027-03-10');

    for (const key of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'End', 'Home']) {
      await page.keyboard.press(key);
    }
    expect(await focusedDate(page)).toBe('2027-03-08');
    await page.keyboard.press('PageDown');
    await page.keyboard.press('Shift+PageUp');
    expect(await focusedDate(page)).toBe('2026-04-08');
    await page.keyboard.press('Shift+PageDown');
    await page.keyboard.press('PageUp');
    expect(await focusedDate(page)).toBe('2027-03-08');
    // A year on is past max (31 December 2027), so focus stops there.
    await page.keyboard.press('Shift+PageDown');
    expect(await focusedDate(page)).toBe('2027-12-31');
    await page.keyboard.press('Escape');
    await trigger(page).press('Enter');
    expect(await focusedDate(page)).toBe('2027-03-10');
    await page.keyboard.press('Home');

    await page.keyboard.press('Enter');
    expect(await isOpen(page)).toBe(false);
    await expect(input(page)).toHaveValue('08/03/2027');
    await expect(trigger(page)).toBeFocused();
    await expect(trigger(page)).toHaveAccessibleName('Change date, 8 March 2027');
    await expect(page.getByText('value: "2027-03-08"')).toBeVisible();
  });

  test('Space chooses the focused day too', async ({ page }) => {
    await typeDate(page, '10/03/2027');
    await trigger(page).press('Enter');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press(' ');
    await expect(input(page)).toHaveValue('11/03/2027');
  });

  test('Tab and Shift+Tab cycle inside the dialog', async ({ page }) => {
    await typeDate(page, '10/03/2027');
    await trigger(page).press('Enter');

    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Previous month' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Next month' })).toBeFocused();
    await page.keyboard.press('Tab');
    expect(await focusedDate(page)).toBe('2027-03-10');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    expect(await focusedDate(page)).toBe('2027-03-10');
  });

  test('Esc closes the dialog, returns focus to the trigger and keeps the value', async ({
    page,
  }) => {
    await typeDate(page, '10/03/2027');
    await trigger(page).press('Enter');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Escape');

    expect(await isOpen(page)).toBe(false);
    await expect(trigger(page)).toBeFocused();
    await expect(input(page)).toHaveValue('10/03/2027');
  });

  test('focus stays on a day across month changes in the dialog', async ({ page }) => {
    await typeDate(page, '31/01/2027');
    await trigger(page).press('Enter');
    await page.keyboard.press('ArrowRight');
    expect(await focusedDate(page)).toBe('2027-02-01');
    await page.keyboard.press('PageUp');
    expect(await focusedDate(page)).toBe('2027-01-01');
    await expect(page.locator('.kl-calendar-heading')).toHaveText('January 2027');
  });

  test('an unavailable day takes focus but is not chosen', async ({ page }) => {
    await typeDate(page, '24/12/2026');
    await trigger(page).press('Enter');
    await page.keyboard.press('ArrowRight');
    await expect(day(page, '2026-12-25')).toHaveAttribute('aria-disabled', 'true');
    await page.keyboard.press('Enter');

    expect(await isOpen(page)).toBe(true);
    await expect(page.getByText('value: "2026-12-24"')).toBeVisible();
  });
});

test.describe('Date picker typed entry', () => {
  test.beforeEach(async ({ page }) => {
    await openStory(page, 'keyboard-fixture');
  });

  for (const [text, normalised] of [
    ['24/11/2026', '24/11/2026'],
    ['1.2.2027', '01/02/2027'],
    ['2027-02-01', '01/02/2027'],
    ['5 6 27', '05/06/2027'],
  ] as const) {
    test(`"${text}" is accepted and shown as ${normalised}`, async ({ page }) => {
      await typeDate(page, text);
      await expect(input(page)).toHaveValue(normalised);
      await expect(input(page)).not.toHaveAttribute('aria-invalid');
    });
  }

  test('Enter commits and normalises without leaving the input', async ({ page }) => {
    await input(page).focus();
    await page.keyboard.type('3-4-2027');
    await page.keyboard.press('Enter');
    await expect(input(page)).toHaveValue('03/04/2027');
    await expect(input(page)).toBeFocused();
  });

  test('a date that does not exist keeps the text, sets aria-invalid and explains', async ({
    page,
  }) => {
    await typeDate(page, '31/02/2026');

    await expect(input(page)).toHaveValue('31/02/2026');
    await expect(input(page)).toHaveAttribute('aria-invalid', 'true');
    const error = page.locator('.kl-date-picker-error');
    await expect(error).toContainText('Enter a date as DD/MM/YYYY, for example');
    const describedBy = await input(page).getAttribute('aria-describedby');
    expect(describedBy?.split(' ')).toContain(await error.getAttribute('id'));
    await expect(page.getByText('value: ""')).toBeVisible();
  });

  test('out-of-range and unavailable dates say why', async ({ page }) => {
    const error = page.locator('.kl-date-picker-error');
    await typeDate(page, '31/12/2025');
    await expect(error).toHaveText('Enter a date on or after 1 January 2026.');
    await typeDate(page, '01/01/2028');
    await expect(error).toHaveText('Enter a date on or before 31 December 2027.');
    await typeDate(page, '25/12/2026');
    await expect(error).toHaveText('25 December 2026 is not available. Choose another date.');
  });

  test('submits the ISO date with the form', async ({ page }) => {
    await typeDate(page, '24/11/2026');
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(page.getByText('submitted: {"departure":"2026-11-24"}')).toBeVisible();
  });

  test('Enter in the input submits the date it commits', async ({ page }) => {
    await input(page).focus();
    await page.keyboard.type('24/11/2026');
    await page.keyboard.press('Enter');

    await expect(page.getByText('submitted: {"departure":"2026-11-24"}')).toBeVisible();
    await expect(input(page)).toHaveValue('24/11/2026');
  });

  test('Enter on invalid text does not submit, and gives the message', async ({ page }) => {
    await input(page).focus();
    await page.keyboard.type('soon');
    await page.keyboard.press('Enter');

    await expect(input(page)).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByText('submitted: nothing yet')).toBeVisible();
    expect(
      await input(page).evaluate((element: HTMLInputElement) => element.validationMessage),
    ).toContain('Enter a date as DD/MM/YYYY');
  });

  test('invalid text blocks the form from submitting', async ({ page }) => {
    await typeDate(page, 'soon');
    await page.getByRole('button', { name: 'Submit' }).click();

    await expect(page.getByText('submitted: nothing yet')).toBeVisible();
    expect(
      await input(page).evaluate((element: HTMLInputElement) => element.validity.customError),
    ).toBe(true);
  });
});

test.describe('Date picker pointer', () => {
  test.beforeEach(async ({ page }) => {
    await openStory(page, 'keyboard-fixture');
  });

  test('a click on the trigger opens, a click on a day chooses and closes', async ({ page }) => {
    await typeDate(page, '10/03/2027');
    await trigger(page).click();
    expect(await isOpen(page)).toBe(true);

    await day(page, '2027-03-19').click();
    expect(await isOpen(page)).toBe(false);
    await expect(input(page)).toHaveValue('19/03/2027');
  });

  test('a slow click on the trigger while open closes it and does not reopen it', async ({
    page,
  }) => {
    await trigger(page).click();
    const box = await trigger(page).boundingBox();
    if (!box) throw new Error('trigger not laid out');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(250);
    await page.mouse.up();
    await page.waitForTimeout(100);

    expect(await isOpen(page)).toBe(false);
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
  });

  test('a click outside closes the dialog', async ({ page }) => {
    await trigger(page).click();
    await page.mouse.click(700, 600);
    expect(await isOpen(page)).toBe(false);
    await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
  });

  test('hovering a day fills it without a ring; arrow keys bring the ring', async ({ page }) => {
    await typeDate(page, '10/03/2027');
    await trigger(page).click();
    const style = (date: string) =>
      day(page, date).evaluate((element) => getComputedStyle(element).outlineStyle);

    await day(page, '2027-03-17').hover();
    expect(await style('2027-03-17')).toBe('none');
    await page.keyboard.press('ArrowRight');
    expect(await style('2027-03-11')).toBe('solid');
  });
});

for (const path of ['anchor positioning', 'measured fallback'] as const) {
  test.describe(`Date picker placement (${path})`, () => {
    test.beforeEach(async ({ page }) => {
      if (path === 'measured fallback') await withoutAnchorPositioning(page);
      await openStory(page, 'basic');
    });

    test('opens below the input, lined up with its inline start', async ({ page }) => {
      await trigger(page).click();
      const field = await input(page).boundingBox();
      const box = await content(page).boundingBox();

      expect(box?.y).toBeGreaterThan((field?.y ?? 0) + (field?.height ?? 0));
      expect(box?.x).toBeCloseTo(field?.x ?? 0, 0);
    });

    test('flips above the input near the bottom of the viewport', async ({ page }) => {
      await page.setViewportSize({ width: 800, height: 600 });
      await page.locator('.kl-date-picker').evaluate((root) => {
        Object.assign((root as HTMLElement).style, { position: 'fixed', bottom: '8px' });
      });
      await trigger(page).click();
      const field = await input(page).boundingBox();
      const box = await content(page).boundingBox();

      expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(field?.y ?? 0);
    });
  });
}

test.describe('Date picker inside a Keyline Dialog', () => {
  test('opens above the dialog, chooses by click, and Esc closes only the calendar', async ({
    page,
  }) => {
    await openStory(page, 'inside-dialog');
    await page.getByRole('button', { name: 'Book a trip' }).click();
    const dialog = page.getByRole('dialog', { name: 'Book a trip' });
    await input(page).fill('10/03/2027');
    await trigger(page).click();

    const box = await day(page, '2027-03-12').boundingBox();
    if (!box) throw new Error('day not laid out');
    const hit = await page.evaluate(
      ([x, y]) => (document.elementFromPoint(x ?? 0, y ?? 0) as HTMLElement | null)?.dataset.date,
      [box.x + box.width / 2, box.y + box.height / 2],
    );
    expect(hit).toBe('2027-03-12');

    await page.keyboard.press('Escape');
    expect(await isOpen(page)).toBe(false);
    await expect(dialog).toBeVisible();
    await expect(trigger(page)).toBeFocused();

    await trigger(page).click();
    await day(page, '2027-03-12').click();
    await expect(page.getByText('value: "2027-03-12"')).toBeVisible();
    await expect(dialog).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
});

test.describe('Date picker display preferences', () => {
  test('fades on the fast duration token, and not at all under reduced motion', async ({
    page,
  }) => {
    const durations = () =>
      content(page).evaluate((element) =>
        getComputedStyle(element)
          .transitionDuration.split(',')
          .map((duration) => duration.trim()),
      );

    await openStory(page, 'basic');
    expect(new Set(await durations())).toEqual(new Set(['0.12s']));

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openStory(page, 'basic');
    expect(new Set(await durations())).toEqual(new Set(['0s']));
  });

  test('the surface matches Menu: slate-2, a slate-6 hairline, md radius', async ({ page }) => {
    await openStory(page, 'basic', 'theme:light');
    await trigger(page).click();
    const surface = await content(page).evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        fill: style.backgroundColor,
        border: `${style.borderTopWidth} ${style.borderTopColor}`,
        radius: style.borderTopLeftRadius,
      };
    });
    expect(surface).toEqual({
      fill: 'rgb(244, 246, 250)',
      border: '1px rgb(201, 211, 225)',
      radius: '6px',
    });
  });

  test('forced colours: a bordered surface and Highlight on the chosen day', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Only Chromium can emulate forced-colors.');
    await page.emulateMedia({ forcedColors: 'active' });
    await openStory(page, 'basic');
    await trigger(page).click();

    const styles = await content(page).evaluate((element) => {
      const probe = document.createElement('div');
      probe.style.cssText = 'background: Highlight; color: HighlightText; border-color: CanvasText';
      document.body.append(probe);
      const system = getComputedStyle(probe);
      const chosen = getComputedStyle(
        element.querySelector('[aria-selected="true"] > button') as Element,
      );
      const result = {
        border: getComputedStyle(element).borderTopColor === system.borderTopColor,
        chosen: chosen.backgroundColor === system.backgroundColor && chosen.color === system.color,
      };
      probe.remove();
      return result;
    });
    expect(styles).toEqual({ border: true, chosen: true });
  });
});

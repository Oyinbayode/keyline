import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

/*
 * Tests about today pin it to 25 November 2026 (local time). The others do
 * not touch the clock: the stories open on a chosen day, so today does not
 * decide where focus starts.
 */
async function openStory(page: Page, storyName: string, globals = '', pinToday = false) {
  if (pinToday) await page.clock.setFixedTime(new Date(2026, 10, 25, 9, 0));
  await page.goto(
    `/iframe.html?id=components-calendar--${storyName}&viewMode=story${globals ? `&globals=${globals}` : ''}`,
  );
  await page.locator('.kl-calendar').first().waitFor();
}

const day = (page: Page, date: string) => page.locator(`[data-date="${date}"]`).first();
const heading = (page: Page) => page.locator('.kl-calendar-heading').first();
const focusedDate = (page: Page) =>
  page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.date ?? null);

async function enterGrid(page: Page) {
  await page.getByRole('button', { name: 'Before' }).focus();
  for (let press = 0; press < 3; press++) await page.keyboard.press('Tab');
}

function ring(locator: Locator) {
  return locator.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      style: style.outlineStyle,
      width: style.outlineWidth,
      offset: style.outlineOffset,
      colour: style.outlineColor,
      fill: style.backgroundColor,
    };
  });
}

/** WCAG contrast ratio between two computed `rgb()` colours. */
function contrast(first: string, second: string): number {
  const luminance = (colour: string) => {
    const [red = 0, green = 0, blue = 0] = (colour.match(/[\d.]+/g) ?? []).map(Number);
    const linear = [red, green, blue].map((channel) => {
      const value = channel / 255;
      return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * (linear[0] ?? 0) + 0.7152 * (linear[1] ?? 0) + 0.0722 * (linear[2] ?? 0);
  };
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
}

test.describe('Calendar keyboard', () => {
  test.beforeEach(async ({ page }) => {
    await openStory(page, 'keyboard-fixture');
    await enterGrid(page);
  });

  test('Tab lands on the selected day, the one tab stop, and leaves past the grid', async ({
    page,
  }) => {
    expect(await focusedDate(page)).toBe('2026-11-24');
    await expect(page.locator('.kl-calendar-day[tabindex="0"]')).toHaveCount(1);

    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'After' })).toBeFocused();
  });

  const moves: [string, string][] = [
    ['ArrowRight', '2026-11-25'],
    ['ArrowLeft', '2026-11-23'],
    ['ArrowDown', '2026-12-01'],
    ['ArrowUp', '2026-11-17'],
    ['Home', '2026-11-23'],
    ['End', '2026-11-29'],
    ['PageDown', '2026-12-24'],
    ['PageUp', '2026-10-24'],
    ['Shift+PageDown', '2027-11-24'],
    ['Shift+PageUp', '2025-11-24'],
  ];
  for (const [key, expected] of moves) {
    test(`${key} moves focus to ${expected}`, async ({ page }) => {
      await page.keyboard.press(key);

      expect(await focusedDate(page)).toBe(expected);
      await expect(heading(page)).toHaveText(
        new Intl.DateTimeFormat('en-GB', {
          month: 'long',
          year: 'numeric',
          timeZone: 'UTC',
        }).format(new Date(`${expected}T00:00Z`)),
      );
    });
  }

  test('Enter and Space choose the focused day', async ({ page }) => {
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Enter');
    await expect(page.getByText('value: "2026-11-23"')).toBeVisible();

    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press(' ');
    await expect(page.getByText('value: "2026-11-22"')).toBeVisible();
    await expect(day(page, '2026-11-22').locator('..')).toHaveAttribute('aria-selected', 'true');
  });

  test('Enter flips aria-pressed on the focused day, the state Orca in Firefox reads', async ({
    page,
  }) => {
    await expect(day(page, '2026-11-24')).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('ArrowLeft');
    await expect(day(page, '2026-11-23')).toBeFocused();
    await expect(day(page, '2026-11-23')).toHaveAttribute('aria-pressed', 'false');

    await page.keyboard.press('Enter');
    await expect(day(page, '2026-11-23')).toBeFocused();
    await expect(day(page, '2026-11-23')).toHaveAttribute('aria-pressed', 'true');
    await expect(day(page, '2026-11-24')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('.kl-calendar-day[aria-pressed="true"]')).toHaveCount(1);
  });

  test('an unavailable day takes focus but cannot be chosen', async ({ page }) => {
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    expect(await focusedDate(page)).toBe('2026-11-26');
    await expect(day(page, '2026-11-26')).toHaveAttribute('aria-disabled', 'true');

    await page.keyboard.press('Enter');
    await expect(page.getByText('value: "2026-11-24"')).toBeVisible();
  });

  test('focus is never lost across month changes, in either direction', async ({ page }) => {
    for (const key of ['ArrowDown', 'ArrowDown', 'PageDown', 'ArrowUp', 'ArrowUp', 'PageUp']) {
      await page.keyboard.press(key);
      expect(await focusedDate(page)).not.toBeNull();
    }
    // 24 Nov → 1 Dec → 8 Dec → 8 Jan → 1 Jan → 25 Dec → 25 Nov.
    expect(await focusedDate(page)).toBe('2026-11-25');
    await expect(page.getByText('month: "2026-11"')).toBeVisible();
  });

  test('stops at min and max', async ({ page }) => {
    // max is 20 December 2027: two years on from November 2026 clamps to it.
    await page.keyboard.press('Shift+PageDown');
    await page.keyboard.press('Shift+PageDown');
    expect(await focusedDate(page)).toBe('2027-12-20');
    await page.keyboard.press('ArrowRight');
    expect(await focusedDate(page)).toBe('2027-12-20');
    await expect(page.getByRole('button', { name: 'Next month' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );

    // min is 10 November 2025.
    for (let press = 0; press < 3; press++) await page.keyboard.press('Shift+PageUp');
    expect(await focusedDate(page)).toBe('2025-11-10');
  });

  test('announces each month change once through the heading', async ({ page }) => {
    await heading(page).evaluate((element) => {
      const seen: string[] = [];
      Object.assign(window, { announcements: seen });
      new MutationObserver(() => {
        seen.push(element.textContent);
      }).observe(element, { childList: true, characterData: true, subtree: true });
    });

    await page.keyboard.press('PageDown');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('PageDown');
    await page.waitForTimeout(300);

    expect(
      await page.evaluate(() => (window as unknown as { announcements: string[] }).announcements),
    ).toEqual(['December 2026', 'January 2027']);
    await expect(heading(page)).toHaveAttribute('aria-live', 'polite');
  });
});

test.describe('Calendar pointer', () => {
  test('a click chooses a day; the month buttons keep focus and stop at the limits', async ({
    page,
  }) => {
    await openStory(page, 'keyboard-fixture');

    await day(page, '2026-11-12').click();
    await expect(page.getByText('value: "2026-11-12"')).toBeVisible();

    const next = page.getByRole('button', { name: 'Next month' });
    await next.click();
    await expect(heading(page)).toHaveText('December 2026');
    await expect(next).toBeFocused();
    await page.getByRole('button', { name: 'Previous month' }).click();
    await expect(heading(page)).toHaveText('November 2026');
  });

  test('a click on an unavailable day does nothing', async ({ page }) => {
    await openStory(page, 'keyboard-fixture');
    // Playwright waits for aria-disabled elements to become enabled; a person can still click them.
    await day(page, '2026-11-26').click({ force: true });
    await expect(page.getByText('value: "2026-11-24"')).toBeVisible();
  });
});

test.describe('Calendar disabled', () => {
  test.beforeEach(async ({ page }) => {
    await openStory(page, 'disabled', 'theme:light');
    await page.getByRole('button', { name: 'Previous month' }).focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
  });

  test('days stay focusable and readable, but the month and the date cannot change', async ({
    page,
  }) => {
    expect(await focusedDate(page)).toBe('2026-11-24');
    await expect(page.getByRole('grid')).toHaveAttribute('aria-disabled', 'true');
    await expect(day(page, '2026-11-24')).toHaveAttribute('aria-disabled', 'true');

    await page.keyboard.press('ArrowRight');
    expect(await focusedDate(page)).toBe('2026-11-25');
    await page.keyboard.press('Enter');
    await page.keyboard.press('PageDown');
    await page.keyboard.press('ArrowDown');
    expect(await focusedDate(page)).toBe('2026-11-25');
    await expect(heading(page)).toHaveText('November 2026');

    // Forced: Playwright will not click an aria-disabled element otherwise.
    await day(page, '2026-11-10').click({ force: true });
    await page.getByRole('button', { name: 'Next month' }).click({ force: true });
    await expect(heading(page)).toHaveText('November 2026');
    await expect(page.locator('[aria-selected="true"] [data-date]')).toHaveAttribute(
      'data-date',
      '2026-11-24',
    );
  });

  test('days are dimmed without the strike, and keyboard focus keeps a 3:1 ring', async ({
    page,
  }) => {
    await page.keyboard.press('ArrowRight');
    const surface = await page
      .locator('.kl-calendar')
      .evaluate((element) => getComputedStyle(element).backgroundColor);
    const style = await day(page, '2026-11-25').evaluate((element) => {
      const computed = getComputedStyle(element);
      return { colour: computed.color, line: computed.textDecorationLine };
    });
    expect(style).toEqual({ colour: 'rgb(86, 104, 138)', line: 'none' });

    const focused = await ring(day(page, '2026-11-25'));
    expect(focused).toMatchObject({ style: 'solid', width: '2px' });
    expect(contrast(focused.colour, surface)).toBeGreaterThanOrEqual(3);
  });
});

test.describe('Calendar display', () => {
  test('leaves days of neighbouring months as empty cells and marks today with crop marks', async ({
    page,
  }) => {
    await openStory(page, 'basic', 'theme:light', true);

    const firstRow = page.locator('.kl-calendar-grid tbody tr').first();
    await expect(firstRow.locator('td')).toHaveCount(7);
    // Days of the neighbouring months are cells with nothing in them.
    await expect(firstRow.locator('td:empty')).toHaveCount(
      7 - (await firstRow.locator('button').count()),
    );

    const marks = await day(page, '2026-11-25').evaluate((element) => {
      const style = getComputedStyle(element, '::before');
      return { content: style.content, image: style.backgroundImage };
    });
    expect(marks.content).toBe('""');
    expect(marks.image.match(/linear-gradient/g)).toHaveLength(8);
    // The story follows the browser's locale, so only the leading word is fixed.
    await expect(day(page, '2026-11-25')).toHaveAccessibleName(/^Today, Wednesday, .*2026$/);
    await expect(day(page, '2026-11-25')).toHaveAttribute('aria-current', 'date');
  });

  test('crop marks stay outside the fill when today is also the chosen day', async ({ page }) => {
    await openStory(page, 'basic', 'theme:light', true);
    await day(page, '2026-11-25').click();

    const geometry = await day(page, '2026-11-25').evaluate((element) => {
      const box = element.getBoundingClientRect();
      const inset = getComputedStyle(element, '::before').top;
      return { width: box.width, inset, fill: getComputedStyle(element).backgroundColor };
    });
    expect(geometry.inset).toBe('-3px');
    expect(geometry.fill).toBe('rgb(31, 86, 224)');
    expect(geometry.width).toBeGreaterThanOrEqual(36);
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`keyboard focus is a 2px inset keyline at 3:1 or more, on every day state (${theme})`, async ({
      page,
    }) => {
      await openStory(page, 'keyboard-fixture', `theme:${theme}`, true);
      const surface = await page
        .locator('.kl-calendar')
        .evaluate((element) => getComputedStyle(element).backgroundColor);
      await enterGrid(page);

      // The chosen day: the ring turns on-accent against the blue-9 fill.
      const chosen = await ring(day(page, '2026-11-24'));
      expect(chosen).toMatchObject({ style: 'solid', width: '2px', offset: '-4px' });
      expect(contrast(chosen.colour, chosen.fill)).toBeGreaterThanOrEqual(3);

      // Today, unchosen: blue-9 on the surface.
      await page.keyboard.press('ArrowRight');
      const today = await ring(day(page, '2026-11-25'));
      expect(today).toMatchObject({ style: 'solid', width: '2px', offset: '-2px' });
      expect(contrast(today.colour, surface)).toBeGreaterThanOrEqual(3);

      // A plain day, hovered as well: the ring against the hover fill.
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowRight');
      await day(page, '2026-11-27').hover();
      const hovered = await ring(day(page, '2026-11-27'));
      expect(contrast(hovered.colour, hovered.fill)).toBeGreaterThanOrEqual(3);

      // Today's marks on the surface.
      const mark = await day(page, '2026-11-25').evaluate((element) =>
        getComputedStyle(element, '::before').getPropertyValue('--kl-crop'),
      );
      const markColour = await page.evaluate((value) => {
        const probe = document.createElement('div');
        probe.style.color = value;
        document.querySelector('.kl-calendar')?.append(probe);
        const colour = getComputedStyle(probe).color;
        probe.remove();
        return colour;
      }, mark.trim());
      expect(contrast(markColour, surface)).toBeGreaterThanOrEqual(3);
    });
  }

  test('a day under the pointer gets a fill and no ring; the keyboard brings the ring back', async ({
    page,
  }) => {
    await openStory(page, 'basic', 'theme:light');
    await day(page, '2026-11-10').hover();
    expect(await ring(day(page, '2026-11-10'))).toMatchObject({
      style: 'none',
      fill: 'rgb(230, 235, 243)',
    });

    await day(page, '2026-11-10').click();
    expect((await ring(day(page, '2026-11-10'))).style).toBe('none');

    await page.keyboard.press('ArrowRight');
    expect((await ring(day(page, '2026-11-11'))).style).toBe('solid');
  });

  test('unavailable days are slate-9 and struck through with a hairline', async ({ page }) => {
    await openStory(page, 'unavailable', 'theme:light');
    const style = await day(page, '2026-11-28').evaluate((element) => {
      const computed = getComputedStyle(element);
      return {
        colour: computed.color,
        line: computed.textDecorationLine,
        thickness: computed.textDecorationThickness,
      };
    });
    expect(style).toEqual({ colour: 'rgb(86, 104, 138)', line: 'line-through', thickness: '1px' });
  });

  test('day targets are at least 2.25rem square', async ({ page }) => {
    await openStory(page, 'basic');
    const box = await day(page, '2026-11-10').boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(36);
    expect(box?.height).toBeGreaterThanOrEqual(36);
  });

  test('has no transitions to reduce, with or without reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openStory(page, 'basic');
    const durations = await page
      .locator('.kl-calendar, .kl-calendar-day, .kl-calendar-nav')
      .evaluateAll((elements) =>
        elements.map((element) => getComputedStyle(element).transitionDuration),
      );
    expect(new Set(durations)).toEqual(new Set(['0s']));
  });

  test('forced colours: Highlight on the chosen day, system colours for the ring and the marks', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Only Chromium can emulate forced-colors.');
    await page.emulateMedia({ forcedColors: 'active' });
    await openStory(page, 'keyboard-fixture', '', true);
    await enterGrid(page);

    const styles = await page.evaluate(() => {
      const probe = document.createElement('div');
      probe.style.cssText =
        'background: Highlight; color: HighlightText; border-color: CanvasText; outline-color: Highlight';
      document.body.append(probe);
      const system = getComputedStyle(probe);
      const chosen = getComputedStyle(
        document.querySelector('[data-date="2026-11-24"]') as Element,
      );
      const today = document.querySelector('[data-date="2026-11-25"]') as Element;
      const result = {
        chosen: chosen.backgroundColor === system.backgroundColor && chosen.color === system.color,
        ring: chosen.outlineStyle === 'solid' && chosen.outlineColor === system.color,
        marks: getComputedStyle(today, '::before').getPropertyValue('--kl-crop').trim(),
        border:
          getComputedStyle(document.querySelector('.kl-calendar') as Element).borderTopColor ===
          system.borderTopColor,
      };
      probe.remove();
      return result;
    });

    expect(styles).toEqual({ chosen: true, ring: true, marks: 'CanvasText', border: true });
  });
});

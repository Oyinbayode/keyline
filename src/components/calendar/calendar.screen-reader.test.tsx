import { virtual } from '@guidepup/virtual-screen-reader';
import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Calendar } from './calendar';

function Example({ disabled = false }: { disabled?: boolean }) {
  return (
    <Calendar.Root
      disabled={disabled}
      locale="en-GB"
      defaultValue="2026-11-24"
      max="2026-12-31"
      isDateUnavailable={(date) => date === '2026-11-26'}
    >
      <Calendar.Header>
        <Calendar.PrevButton />
        <Calendar.Heading />
        <Calendar.NextButton />
      </Calendar.Header>
      <Calendar.Grid />
    </Calendar.Root>
  );
}

/*
 * Guidepup's virtual screen reader derives speech from the accessibility tree
 * the same way real screen readers do (role, name, state), so these assertions
 * catch regressions in what users hear. It does not replace testing with Orca,
 * NVDA, VoiceOver, or TalkBack; see "What's tested" in the docs.
 *
 * It reads the focused button, not the gridcell around it, so focus hears
 * the chosen day as pressed and the cells' selected state is asserted in
 * browse mode, where the cells are read.
 */
describe('Calendar announcements', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 25, 9, 0));
  });

  afterEach(async () => {
    await virtual.stop();
    vi.useRealTimers();
  });

  it('announces the month buttons, then the chosen day by its full date', async () => {
    const { container } = render(<Example />);

    await virtual.start({ container });
    // start() reads the first element; each Tab then reads the next stop.
    await virtual.press('Tab');
    await virtual.press('Tab');

    expect(await virtual.spokenPhraseLog()).toEqual([
      'button, Previous month',
      'button, Next month',
      'button, Tuesday, 24 November 2026, pressed',
    ]);
  });

  it('announces today by name and as the current date, and an unavailable day as disabled', async () => {
    const { container } = render(<Example />);

    await virtual.start({ container });
    await virtual.press('Tab');
    await virtual.press('Tab');
    await virtual.press('ArrowRight');
    expect(await virtual.lastSpokenPhrase()).toBe(
      'button, Today, Wednesday, 25 November 2026, current date, not pressed',
    );

    await virtual.press('ArrowRight');
    expect(await virtual.lastSpokenPhrase()).toBe(
      'button, Thursday, 26 November 2026, disabled, not pressed',
    );
  });

  it('announces the new month once, after the day that took focus', async () => {
    const { container } = render(<Example />);

    await virtual.start({ container });
    await virtual.press('Tab');
    await virtual.press('Tab');
    await virtual.press('PageDown');

    const log = await virtual.spokenPhraseLog();
    expect(log.slice(-2)).toEqual([
      'button, Thursday, 24 December 2026, not pressed',
      'polite: December 2026',
    ]);
    expect(log.filter((phrase) => phrase.startsWith('polite:'))).toEqual(['polite: December 2026']);
  });

  it('announces the month once when the Next month button changes it', async () => {
    const { container } = render(<Example />);

    await virtual.start({ container });
    await virtual.press('Tab');
    expect(await virtual.lastSpokenPhrase()).toBe('button, Next month');
    await virtual.press('Enter');

    // December is the last month before max, so the button now says it is unavailable.
    expect((await virtual.spokenPhraseLog()).slice(-2)).toEqual([
      'polite: December 2026',
      'button, Next month, disabled',
    ]);
    await virtual.press('Enter');
    // At max the button is announced as disabled and the month does not change.
    expect(
      (await virtual.spokenPhraseLog()).filter((phrase) => phrase.startsWith('polite:')),
    ).toEqual(['polite: December 2026']);
  });

  it('announces the month buttons and every day of a disabled calendar as disabled', async () => {
    const { container } = render(<Example disabled />);

    await virtual.start({ container });
    await virtual.press('Tab');
    await virtual.press('Tab');
    await virtual.press('ArrowLeft');

    expect(await virtual.spokenPhraseLog()).toEqual([
      'button, Previous month, disabled',
      'button, Next month, disabled',
      'button, Tuesday, 24 November 2026, disabled, pressed',
      'button, Monday, 23 November 2026, disabled, not pressed',
    ]);
  });

  it('reads a disabled grid as disabled in browse mode', async () => {
    const { container } = render(<Example disabled />);

    await virtual.start({ container });
    for (let step = 0; step < 12; step++) await virtual.next();

    expect(await virtual.spokenPhraseLog()).toContain('grid, November 2026, disabled');
  });

  it('reads the grid, its full weekday headers and each cell with its selected state in browse mode', async () => {
    const { container } = render(<Example />);

    await virtual.start({ container });
    for (let step = 0; step < 200; step++) await virtual.next();

    expect(await virtual.spokenPhraseLog()).toEqual(
      expect.arrayContaining([
        'heading, November 2026, level 2',
        'grid, November 2026',
        'columnheader, Monday',
        'gridcell, 1, not selected',
        'gridcell, 24, selected',
        'button, Tuesday, 24 November 2026, pressed',
      ]),
    );
  });
});

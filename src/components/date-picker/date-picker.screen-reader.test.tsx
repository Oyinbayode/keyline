import { virtual } from '@guidepup/virtual-screen-reader';
import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubPopover } from '../../../tests/stub-popover';
import { DatePicker } from './date-picker';

stubPopover();

function Example({ defaultValue }: { defaultValue?: string }) {
  return (
    <DatePicker.Root locale="en-GB" defaultValue={defaultValue}>
      <DatePicker.Label>Departure</DatePicker.Label>
      <DatePicker.Input />
      <DatePicker.Trigger />
      <DatePicker.Content />
    </DatePicker.Root>
  );
}

// The popover stub queues its toggle event; give the dialog a moment to show.
const shown = () => new Promise((resolve) => setTimeout(resolve, 20));

/*
 * Guidepup's virtual screen reader derives speech from the accessibility tree
 * the same way real screen readers do (role, name, state), so these assertions
 * catch regressions in what users hear. It does not replace testing with Orca,
 * NVDA, VoiceOver, or TalkBack; see "What's tested" in the docs.
 */
describe('DatePicker announcements', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 25, 9, 0));
  });

  afterEach(async () => {
    await virtual.stop();
    vi.useRealTimers();
  });

  it('announces the input with its value and format hint, then the trigger with the date', async () => {
    const { container } = render(<Example defaultValue="2026-11-24" />);

    await virtual.start({ container });
    await virtual.press('Tab');
    expect(await virtual.lastSpokenPhrase()).toBe(
      'textbox, Departure, 24/11/2026, Format: DD/MM/YYYY',
    );
    await virtual.press('Tab');
    expect(await virtual.lastSpokenPhrase()).toBe(
      'button, Change date, 24 November 2026, not expanded, has popup dialog',
    );
  });

  it('names the trigger "Choose date" when there is no date', async () => {
    const { container } = render(<Example />);

    await virtual.start({ container });
    await virtual.press('Tab');
    await virtual.press('Tab');
    expect(await virtual.lastSpokenPhrase()).toBe(
      'button, Choose date, not expanded, has popup dialog',
    );
  });

  it('announces the modal dialog and the chosen day when it opens', async () => {
    const { container } = render(<Example defaultValue="2026-11-24" />);

    await virtual.start({ container });
    await virtual.press('Tab');
    await virtual.press('Tab');
    await virtual.press('Enter');
    await shown();

    expect((await virtual.spokenPhraseLog()).slice(-2)).toEqual([
      'dialog, Choose date, modal',
      'button, Tuesday, 24 November 2026, pressed',
    ]);
  });

  it('announces the new date on the trigger after a day is chosen', async () => {
    const { container } = render(<Example defaultValue="2026-11-24" />);

    await virtual.start({ container });
    await virtual.press('Tab');
    await virtual.press('Tab');
    await virtual.press('Enter');
    await shown();
    await virtual.press('ArrowRight');
    expect(await virtual.lastSpokenPhrase()).toBe(
      'button, Today, Wednesday, 25 November 2026, current date, not pressed',
    );
    await virtual.press('Enter');

    expect(await virtual.lastSpokenPhrase()).toBe(
      'button, Change date, 25 November 2026, not expanded, has popup dialog',
    );
  });

  it('announces an error once, and reads it with the input as invalid', async () => {
    const { container } = render(<Example />);

    await virtual.start({ container });
    await virtual.press('Tab');
    await virtual.type('31/02/2026');
    await virtual.press('Tab');
    await virtual.press('Shift+Tab');

    const log = await virtual.spokenPhraseLog();
    expect(log.filter((phrase) => phrase.startsWith('polite:'))).toEqual([
      'polite: Enter a date as DD/MM/YYYY, for example 25/11/2026.',
    ]);
    expect(log.at(-1)).toBe(
      'textbox, Departure, 31/02/2026, Format: DD/MM/YYYY Enter a date as DD/MM/YYYY, for example 25/11/2026., invalid',
    );
  });
});

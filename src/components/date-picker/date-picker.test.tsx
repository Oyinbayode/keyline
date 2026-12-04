import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { isPopoverOpen, lightDismiss, stubPopover } from '../../../tests/stub-popover';
import { Calendar } from '../calendar/calendar';
import type { DatePickerRootProps } from './date-picker';
import { DatePicker } from './date-picker';

stubPopover();

function Example(rootProps: Omit<DatePickerRootProps, 'children'>) {
  return (
    <>
      <button type="button">Before</button>
      <DatePicker.Root locale="en-GB" {...rootProps}>
        <DatePicker.Label>Departure</DatePicker.Label>
        <DatePicker.Input />
        <DatePicker.Trigger />
        <DatePicker.Content />
      </DatePicker.Root>
      <button type="button">After</button>
    </>
  );
}

const input = () => screen.getByRole('textbox', { name: 'Departure' });
const trigger = () => screen.getByRole('button', { name: /date/ });
const dialog = () => document.querySelector('[role="dialog"]') as HTMLElement;
const focusedDate = () => (document.activeElement as HTMLElement).dataset.date;
const description = () =>
  (input().getAttribute('aria-describedby') ?? '')
    .split(' ')
    .map((id) => document.getElementById(id)?.textContent)
    .join(' | ');

async function typeAndLeave(text: string, user = userEvent.setup()) {
  await user.click(input());
  await user.clear(input());
  if (text) await user.keyboard(text);
  await user.tab();
  return user;
}

describe('DatePicker', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 25, 9, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('semantics', () => {
    it('labels a plain text input and describes it with the locale format', () => {
      render(<Example />);

      expect(input()).toHaveAttribute('type', 'text');
      expect(input()).not.toHaveAttribute('role');
      expect(description()).toBe('Format: DD/MM/YYYY');
    });

    it.each([
      ['en-US', 'Format: MM/DD/YYYY'],
      ['de', 'Format: DD.MM.YYYY'],
    ])('derives the format hint for %s', (locale, hint) => {
      render(<Example locale={locale} />);
      expect(description()).toBe(hint);
    });

    it('names the trigger "Choose date", then "Change date" with the date in words', async () => {
      const user = userEvent.setup();
      render(<Example />);
      expect(trigger()).toHaveAccessibleName('Choose date');
      expect(trigger()).toHaveAttribute('aria-haspopup', 'dialog');
      expect(trigger()).toHaveAttribute('aria-expanded', 'false');

      await typeAndLeave('24/11/2026', user);
      expect(trigger()).toHaveAccessibleName('Change date, 24 November 2026');
    });

    it('lets both trigger names be translated', () => {
      render(
        <DatePicker.Root locale="fr" defaultValue="2026-11-24">
          <DatePicker.Trigger
            chooseLabel="Choisir une date"
            changeLabel={(date) => `Modifier, ${date}`}
          />
        </DatePicker.Root>,
      );
      expect(screen.getByRole('button')).toHaveAccessibleName('Modifier, 24 novembre 2026');
    });

    it('renders the content as a named modal dialog holding the calendar grid', async () => {
      const user = userEvent.setup();
      render(<Example />);
      await user.click(trigger());

      expect(screen.getByRole('dialog', { name: 'Choose date' })).toHaveAttribute(
        'aria-modal',
        'true',
      );
      expect(trigger()).toHaveAttribute('aria-expanded', 'true');
      expect(trigger()).toHaveAttribute('aria-controls', dialog().id);
      expect(screen.getByRole('grid', { name: 'November 2026' })).toBeInTheDocument();
    });

    it('passes className, other props and ref to the root element', () => {
      const ref = createRef<HTMLDivElement>();
      render(<Example ref={ref} className="custom" data-testid="root" />);
      expect(ref.current).toBe(screen.getByTestId('root'));
      expect(ref.current).toHaveClass('kl-date-picker', 'custom');
    });

    it('warns in development when the input has no accessible name', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

      render(
        <DatePicker.Root locale="en-GB">
          <DatePicker.Input />
        </DatePicker.Root>,
      );

      expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('no accessible name'));
    });

    it.each([
      ['a DatePicker.Label', <DatePicker.Label key="label">Departure</DatePicker.Label>, {}],
      ['aria-label', null, { 'aria-label': 'Departure' }],
      [
        'aria-labelledby',
        <span key="name" id="departure-name">
          Departure
        </span>,
        { 'aria-labelledby': 'departure-name' },
      ],
    ])('does not warn when named by %s', (_, label, inputProps) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

      render(
        <DatePicker.Root locale="en-GB">
          {label}
          <DatePicker.Input {...inputProps} />
        </DatePicker.Root>,
      );

      expect(warn).not.toHaveBeenCalled();
    });

    it('throws a helpful error when a part is used outside DatePicker.Root', () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      expect(() => render(<DatePicker.Input />)).toThrow(
        'Keyline: DatePicker.Input must be inside DatePicker.Root.',
      );
    });
  });

  describe('typing', () => {
    it.each([
      ['en-GB', '24/11/2026'],
      ['en-GB', '24-11-26'],
      ['en-US', '11/24/2026'],
      ['en-US', '11.24.2026'],
      ['de', '24.11.2026'],
      ['de', '2026-11-24'],
      ['en-GB', '2026-11-24'],
    ])('reads %s text "%s" as 24 November 2026', async (locale, text) => {
      const onValueChange = vi.fn();
      render(<Example locale={locale} onValueChange={onValueChange} />);

      await typeAndLeave(text);

      expect(onValueChange).toHaveBeenLastCalledWith('2026-11-24');
      expect(input()).not.toHaveAttribute('aria-invalid');
    });

    it('normalises an accepted date to the locale format on blur', async () => {
      render(<Example />);
      await typeAndLeave('1/2/2027');
      expect(input()).toHaveValue('01/02/2027');
    });

    it('commits on Enter, keeping focus in the input', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<Example onValueChange={onValueChange} />);

      await user.click(input());
      await user.keyboard('3.4.2027{Enter}');

      expect(onValueChange).toHaveBeenLastCalledWith('2027-04-03');
      expect(input()).toHaveValue('03/04/2027');
      expect(input()).toHaveFocus();
    });

    it('keeps text that is not a date, marks it invalid and says how to fix it', async () => {
      render(<Example />);
      await typeAndLeave('31/02/2026');

      expect(input()).toHaveValue('31/02/2026');
      expect(input()).toHaveAttribute('aria-invalid', 'true');
      expect(description()).toBe(
        'Format: DD/MM/YYYY | Enter a date as DD/MM/YYYY, for example 25/11/2026.',
      );
      expect(input()).toBeInvalid();
    });

    it.each([
      ['01/01/2026', 'Enter a date on or after 9 November 2026.'],
      ['01/01/2028', 'Enter a date on or before 31 December 2027.'],
      ['25/12/2026', '25 December 2026 is not available. Choose another date.'],
    ])('rejects "%s" with "%s"', async (text, message) => {
      const onValueChange = vi.fn();
      render(
        <Example
          defaultValue="2026-11-24"
          min="2026-11-09"
          max="2027-12-31"
          isDateUnavailable={(date) => date === '2026-12-25'}
          onValueChange={onValueChange}
        />,
      );
      await typeAndLeave(text);

      expect(input()).toHaveValue(text);
      expect(input()).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByText(message)).toHaveAttribute('aria-live', 'polite');
      expect(onValueChange).toHaveBeenLastCalledWith('');
    });

    it('clears the error once the text is fixed, and clearing the text clears the value', async () => {
      const onValueChange = vi.fn();
      render(<Example onValueChange={onValueChange} />);
      const user = await typeAndLeave('nope');
      expect(input()).toHaveAttribute('aria-invalid', 'true');

      await typeAndLeave('5/6/2027', user);
      expect(input()).not.toHaveAttribute('aria-invalid');
      expect(description()).toBe('Format: DD/MM/YYYY');

      await typeAndLeave('', user);
      expect(onValueChange).toHaveBeenLastCalledWith('');
      expect(input()).not.toHaveAttribute('aria-invalid');
    });

    it('localises the hint and the error message', async () => {
      render(
        <Example
          formatHint={(pattern) => `Format : ${pattern.replace('YYYY', 'AAAA')}`}
          errorMessage={(error) => `Date refusée (${error.reason}) : ${error.text}`}
        />,
      );
      await typeAndLeave('abc');
      expect(description()).toBe('Format : DD/MM/AAAA | Date refusée (invalid) : abc');
    });
  });

  describe('the calendar dialog', () => {
    it('opens on the selected day, with focus on it', async () => {
      const user = userEvent.setup();
      render(<Example defaultValue="2026-11-10" />);

      await user.click(trigger());

      expect(isPopoverOpen(dialog())).toBe(true);
      expect(focusedDate()).toBe('2026-11-10');
    });

    it('opens on first render with defaultOpen, with focus on the selected day', () => {
      const onOpenChange = vi.fn();
      render(<Example defaultOpen defaultValue="2026-11-10" onOpenChange={onOpenChange} />);

      expect(isPopoverOpen(dialog())).toBe(true);
      expect(trigger()).toHaveAttribute('aria-expanded', 'true');
      expect(focusedDate()).toBe('2026-11-10');
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('opens on today when there is no date', async () => {
      const user = userEvent.setup();
      render(<Example />);
      await user.click(trigger());
      expect(focusedDate()).toBe('2026-11-25');
    });

    it('cycles Tab and Shift+Tab inside the dialog', async () => {
      const user = userEvent.setup();
      render(<Example defaultValue="2026-11-10" />);
      await user.click(trigger());

      await user.tab();
      expect(screen.getByRole('button', { name: 'Previous month' })).toHaveFocus();
      await user.tab();
      expect(screen.getByRole('button', { name: 'Next month' })).toHaveFocus();
      await user.tab();
      expect(focusedDate()).toBe('2026-11-10');
      await user.tab({ shift: true });
      expect(screen.getByRole('button', { name: 'Next month' })).toHaveFocus();
    });

    it('chooses a day with Enter: fills the input, closes and returns focus to the trigger', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<Example defaultValue="2026-11-10" onValueChange={onValueChange} />);
      await user.click(trigger());

      await user.keyboard('{ArrowRight}{Enter}');

      expect(onValueChange).toHaveBeenLastCalledWith('2026-11-11');
      expect(input()).toHaveValue('11/11/2026');
      expect(isPopoverOpen(dialog())).toBe(false);
      expect(trigger()).toHaveFocus();
      expect(trigger()).toHaveAccessibleName('Change date, 11 November 2026');
    });

    it('closes when the already chosen day is chosen again', async () => {
      const user = userEvent.setup();
      render(<Example defaultValue="2026-11-10" />);
      await user.click(trigger());
      await user.keyboard(' ');
      expect(isPopoverOpen(dialog())).toBe(false);
    });

    it('chooses a day on click and clears an earlier error', async () => {
      render(<Example />);
      const user = await typeAndLeave('not a date');
      await user.click(trigger());
      await user.click(screen.getByRole('button', { name: 'Friday, 13 November 2026' }));

      expect(input()).toHaveValue('13/11/2026');
      expect(input()).not.toHaveAttribute('aria-invalid');
    });

    it('does not choose an unavailable day', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(
        <Example
          isDateUnavailable={(date) => date === '2026-11-26'}
          onValueChange={onValueChange}
        />,
      );
      await user.click(trigger());
      await user.keyboard('{ArrowRight}{Enter}');

      expect(onValueChange).not.toHaveBeenCalled();
      expect(isPopoverOpen(dialog())).toBe(true);
    });

    it('closes on Esc with focus back on the trigger, and the value unchanged', async () => {
      const user = userEvent.setup();
      render(<Example defaultValue="2026-11-10" />);
      await user.click(trigger());
      await user.keyboard('{ArrowRight}{Escape}');

      expect(isPopoverOpen(dialog())).toBe(false);
      expect(trigger()).toHaveFocus();
      expect(input()).toHaveValue('10/11/2026');
    });

    it('follows the browser closing it (light dismiss)', async () => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn();
      render(<Example onOpenChange={onOpenChange} />);
      await user.click(trigger());

      lightDismiss(dialog());
      await vi.waitFor(() => {
        expect(onOpenChange).toHaveBeenLastCalledWith(false);
      });
      expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    });

    it('reopens on the month of the date, not where it was left', async () => {
      const user = userEvent.setup();
      render(<Example defaultValue="2026-11-10" />);
      await user.click(trigger());
      await user.keyboard('{PageDown}{PageDown}{Escape}');
      await user.click(trigger());

      expect(screen.getByRole('grid')).toHaveAccessibleName('November 2026');
    });

    it('takes Calendar parts as children, to translate the month buttons', async () => {
      const user = userEvent.setup();
      render(
        <DatePicker.Root locale="fr">
          <DatePicker.Label>Départ</DatePicker.Label>
          <DatePicker.Input />
          <DatePicker.Trigger />
          <DatePicker.Content aria-label="Choisir une date">
            <Calendar.Header>
              <Calendar.PrevButton aria-label="Mois précédent" />
              <Calendar.Heading />
            </Calendar.Header>
            <Calendar.Grid />
          </DatePicker.Content>
        </DatePicker.Root>,
      );
      await user.click(screen.getByRole('button', { name: 'Choose date' }));
      expect(screen.getByRole('dialog', { name: 'Choisir une date' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Mois précédent' })).toBeInTheDocument();
    });
  });

  describe('forms and state', () => {
    it('submits the ISO date through a hidden input', async () => {
      const user = userEvent.setup();
      const onSubmit = vi.fn();
      render(
        <form
          aria-label="Trip"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
        >
          <Example name="departure" />
          <button type="submit">Go</button>
        </form>,
      );
      await typeAndLeave('24/11/2026', user);
      await user.click(screen.getByRole('button', { name: 'Go' }));

      expect(onSubmit).toHaveBeenCalled();
      const form = screen.getByRole('form');
      expect(Object.fromEntries(new FormData(form as HTMLFormElement))).toEqual({
        departure: '2026-11-24',
      });
    });

    it('marks the input required, and disables input and trigger', () => {
      const { rerender } = render(<Example required />);
      expect(input()).toBeRequired();
      rerender(<Example disabled />);
      expect(input()).toBeDisabled();
      expect(trigger()).toBeDisabled();
    });

    it('shows a value set from outside, replacing the text and clearing an error', async () => {
      const user = userEvent.setup();
      function Controlled() {
        const [value, setValue] = useState('2026-11-24');
        return (
          <>
            <Example value={value} onValueChange={setValue} />
            <button
              type="button"
              onClick={() => {
                setValue('2027-03-01');
              }}
            >
              Load
            </button>
          </>
        );
      }
      render(<Controlled />);
      expect(input()).toHaveValue('24/11/2026');

      await typeAndLeave('garbage', user);
      expect(input()).toHaveValue('garbage');

      await user.click(screen.getByRole('button', { name: 'Load' }));
      expect(input()).toHaveValue('01/03/2027');
      expect(input()).not.toHaveAttribute('aria-invalid');
    });

    it('reads the locale from the nearest lang attribute', async () => {
      render(
        <div lang="de">
          <DatePicker.Root defaultValue="2026-11-24">
            <DatePicker.Label>Abreise</DatePicker.Label>
            <DatePicker.Input />
          </DatePicker.Root>
        </div>,
      );
      expect(await screen.findByDisplayValue('24.11.2026')).toBeInTheDocument();
      expect(screen.getByText('Format: DD.MM.YYYY')).toBeInTheDocument();
    });
  });

  describe('axe', () => {
    it('has no violations closed, invalid, and open', async () => {
      const user = userEvent.setup();
      const { container } = render(<Example defaultValue="2026-11-24" />);
      expect(await axe(container)).toHaveNoViolations();

      await typeAndLeave('31/31/2026', user);
      expect(await axe(container)).toHaveNoViolations();

      await user.click(trigger());
      expect(await axe(container)).toHaveNoViolations();
    });

    it('has no violations disabled, right to left', async () => {
      const { container } = render(
        <div dir="rtl" lang="ar">
          <Example locale="ar" disabled defaultValue="2026-11-24" />
        </div>,
      );
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});

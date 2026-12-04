import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import type { CalendarRootProps } from './calendar';
import { Calendar } from './calendar';

function Example(rootProps: Omit<CalendarRootProps, 'children'>) {
  return (
    <>
      <button type="button">Before</button>
      <Calendar.Root locale="en-GB" {...rootProps}>
        <Calendar.Header>
          <Calendar.PrevButton />
          <Calendar.Heading />
          <Calendar.NextButton />
        </Calendar.Header>
        <Calendar.Grid />
      </Calendar.Root>
      <button type="button">After</button>
    </>
  );
}

const grid = () => screen.getByRole('grid');
const heading = () => screen.getByRole('heading', { level: 2 });
const day = (name: string) => screen.getByRole('button', { name });
const focusedDate = () => (document.activeElement as HTMLElement).dataset.date;
const tabStops = () =>
  within(grid())
    .getAllByRole('button')
    .filter((button) => button.tabIndex === 0)
    .map((button) => button.dataset.date);

async function focusGrid(user = userEvent.setup()) {
  screen.getByRole('button', { name: 'Before' }).focus();
  await user.tab();
  await user.tab();
  await user.tab();
  return user;
}

describe('Calendar', () => {
  beforeEach(() => {
    // Only Date is faked, so "today" is fixed while user-event's timers stay real.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 25, 9, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('semantics', () => {
    it('renders a table grid labelled by the month heading, a polite live region', () => {
      render(<Example defaultValue="2026-11-24" />);

      expect(grid().tagName).toBe('TABLE');
      expect(grid()).toHaveAccessibleName('November 2026');
      expect(heading()).toHaveTextContent('November 2026');
      expect(heading()).toHaveAttribute('aria-live', 'polite');
    });

    it('heads each column with a short visible weekday and the full name for assistive tech', () => {
      render(<Example />);
      const headers = screen.getAllByRole('columnheader');

      expect(headers.map((header) => header.textContent)).toEqual([
        'MonMonday',
        'TueTuesday',
        'WedWednesday',
        'ThuThursday',
        'FriFriday',
        'SatSaturday',
        'SunSunday',
      ]);
      expect(headers[0]).toHaveAccessibleName('Monday');
      expect(within(headers[0] as HTMLElement).getByText('Mon')).toHaveAttribute(
        'aria-hidden',
        'true',
      );
    });

    it('names each day by its full date, marks the chosen day selected and today current', () => {
      render(<Example defaultValue="2026-11-24" />);

      const chosen = day('Tuesday, 24 November 2026');
      expect(chosen).toHaveTextContent(/^24$/);
      expect(chosen.closest('td')).toHaveAttribute('aria-selected', 'true');
      expect(screen.getAllByRole('gridcell', { selected: true })).toHaveLength(1);
      expect(day('Today, Wednesday, 25 November 2026')).toHaveAttribute('aria-current', 'date');
      expect(day('Thursday, 26 November 2026')).not.toHaveAttribute('aria-current');
    });

    it('marks the chosen day pressed and every other day not pressed, since Orca in Firefox does not read aria-selected on the cell', () => {
      render(
        <Example defaultValue="2026-11-24" isDateUnavailable={(date) => date.endsWith('7')} />,
      );
      const days = within(grid()).getAllByRole('button');

      expect(days).toHaveLength(30);
      expect(days.filter((button) => button.getAttribute('aria-pressed') === 'true')).toEqual([
        day('Tuesday, 24 November 2026'),
      ]);
      expect(days.filter((button) => button.getAttribute('aria-pressed') === 'false')).toHaveLength(
        29,
      );
      expect(screen.getByRole('button', { pressed: true })).toBe(day('Tuesday, 24 November 2026'));
    });

    it('marks no day pressed when nothing is chosen', () => {
      render(<Example />);
      expect(within(grid()).queryAllByRole('button', { pressed: true })).toEqual([]);
    });

    it.each([
      ['en-GB', 'Today, Wednesday, 25 November 2026'],
      ['de', 'Heute, Mittwoch, 25. November 2026'],
    ])('puts the %s word for today, capitalised, in front of the date', (locale, name) => {
      render(<Example locale={locale} />);
      expect(grid().querySelector('[data-date="2026-11-25"]')).toHaveAccessibleName(name);
      expect(grid().querySelector('[data-date="2026-11-26"]')).not.toHaveAccessibleName(
        /^(Today|Heute)/,
      );
    });

    it('puts the Arabic word for today in front of the date', () => {
      render(<Example locale="ar" />);
      const today = grid().querySelector('[data-date="2026-11-25"]');

      expect(today).toHaveAccessibleName(/^اليوم, .*2026$/);
      expect(today).toHaveAttribute('aria-current', 'date');
      expect(grid().querySelector('[data-date="2026-11-26"]')).not.toHaveAccessibleName(/اليوم/);
    });

    it('leaves the cells of neighbouring months empty, with no button', () => {
      render(<Example />);
      const cells = screen.getAllByRole('gridcell');

      // 1 November 2026 is a Sunday; weeks start on Monday in en-GB: six leading empty cells.
      expect(cells.slice(0, 7).map((cell) => cell.childElementCount)).toEqual([
        0, 0, 0, 0, 0, 0, 1,
      ]);
      expect(within(grid()).getAllByRole('button')).toHaveLength(30);
    });

    it('marks days outside min and max, and unavailable days, aria-disabled but keeps them focusable', () => {
      render(
        <Example
          defaultValue="2026-11-24"
          min="2026-11-03"
          max="2026-11-28"
          isDateUnavailable={(date) => date === '2026-11-20'}
        />,
      );

      for (const name of [
        'Monday, 2 November 2026',
        'Friday, 20 November 2026',
        'Sunday, 29 November 2026',
      ]) {
        expect(day(name)).toHaveAttribute('aria-disabled', 'true');
        expect(day(name)).not.toBeDisabled();
      }
      expect(day('Tuesday, 3 November 2026')).not.toHaveAttribute('aria-disabled');
    });

    it('passes className, other props and ref to the root element', () => {
      const ref = createRef<HTMLDivElement>();
      render(<Example ref={ref} className="custom" data-testid="root" />);

      expect(ref.current).toBe(screen.getByTestId('root'));
      expect(ref.current).toHaveClass('kl-calendar', 'custom');
    });

    it('throws a helpful error when a part is used outside Calendar.Root', () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      expect(() => render(<Calendar.Grid />)).toThrow(
        'Keyline: Calendar.Grid must be inside Calendar.Root.',
      );
    });
  });

  describe('the tab stop', () => {
    it('is the selected day', () => {
      render(<Example defaultValue="2026-11-10" />);
      expect(tabStops()).toEqual(['2026-11-10']);
    });

    it('is today when nothing is selected in the visible month', () => {
      render(<Example />);
      expect(tabStops()).toEqual(['2026-11-25']);
    });

    it('is the first available day when neither is in the visible month', () => {
      render(
        <Example
          defaultMonth="2026-12"
          isDateUnavailable={(date) => ['2026-12-01', '2026-12-02'].includes(date)}
        />,
      );
      expect(tabStops()).toEqual(['2026-12-03']);
    });

    it('respects min when looking for the first available day', () => {
      render(<Example defaultMonth="2027-01" min="2027-01-12" />);
      expect(tabStops()).toEqual(['2027-01-12']);
    });

    it('is one tab stop: Tab goes from the grid to what follows', async () => {
      render(<Example defaultValue="2026-11-10" />);
      const user = await focusGrid();

      expect(focusedDate()).toBe('2026-11-10');
      await user.tab();
      expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    });
  });

  describe('keyboard', () => {
    it.each([
      ['{ArrowRight}', '2026-11-11'],
      ['{ArrowLeft}', '2026-11-09'],
      ['{ArrowDown}', '2026-11-17'],
      ['{ArrowUp}', '2026-11-03'],
      ['{Home}', '2026-11-09'],
      ['{End}', '2026-11-15'],
      ['{PageDown}', '2026-12-10'],
      ['{PageUp}', '2026-10-10'],
      ['{Shift>}{PageDown}{/Shift}', '2027-11-10'],
      ['{Shift>}{PageUp}{/Shift}', '2025-11-10'],
    ])('%s moves focus from 10 November 2026 to %s', async (keys, expected) => {
      render(<Example defaultValue="2026-11-10" />);
      const user = await focusGrid();

      await user.keyboard(keys);

      expect(focusedDate()).toBe(expected);
      expect(tabStops()).toEqual([expected]);
    });

    it('Home and End follow the week start of the locale', async () => {
      render(<Example locale="en-US" defaultValue="2026-11-10" />);
      const user = await focusGrid();

      await user.keyboard('{Home}');
      expect(focusedDate()).toBe('2026-11-08');
      await user.keyboard('{End}');
      expect(focusedDate()).toBe('2026-11-14');
    });

    it('crosses into the next month and back, changing the heading and keeping focus on the day', async () => {
      const onMonthChange = vi.fn();
      render(<Example defaultValue="2026-11-30" onMonthChange={onMonthChange} />);
      const user = await focusGrid();

      await user.keyboard('{ArrowRight}');
      expect(heading()).toHaveTextContent('December 2026');
      expect(focusedDate()).toBe('2026-12-01');
      expect(onMonthChange).toHaveBeenLastCalledWith('2026-12');

      await user.keyboard('{ArrowUp}');
      expect(heading()).toHaveTextContent('November 2026');
      expect(focusedDate()).toBe('2026-11-24');
    });

    it('lands on the last day of a shorter month with Page Down from the 31st', async () => {
      render(<Example defaultValue="2027-01-31" />);
      const user = await focusGrid();

      await user.keyboard('{PageDown}');
      expect(focusedDate()).toBe('2027-02-28');
    });

    it('stops at min and max', async () => {
      render(<Example defaultValue="2026-11-10" min="2026-11-08" max="2026-12-05" />);
      const user = await focusGrid();

      await user.keyboard('{ArrowUp}');
      expect(focusedDate()).toBe('2026-11-08');
      await user.keyboard('{ArrowLeft}');
      expect(focusedDate()).toBe('2026-11-08');
      await user.keyboard('{PageDown}{PageDown}');
      expect(focusedDate()).toBe('2026-12-05');
      expect(heading()).toHaveTextContent('December 2026');
    });

    it('selects with Enter and Space', async () => {
      const onValueChange = vi.fn();
      render(<Example defaultValue="2026-11-10" onValueChange={onValueChange} />);
      const user = await focusGrid();

      await user.keyboard('{ArrowRight}{Enter}');
      expect(onValueChange).toHaveBeenLastCalledWith('2026-11-11');
      expect(day('Wednesday, 11 November 2026').closest('td')).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(day('Wednesday, 11 November 2026')).toHaveAttribute('aria-pressed', 'true');
      expect(day('Tuesday, 10 November 2026')).toHaveAttribute('aria-pressed', 'false');

      await user.keyboard('{ArrowRight} ');
      expect(onValueChange).toHaveBeenLastCalledWith('2026-11-12');
    });

    it('reaches an unavailable day but does not select it', async () => {
      const onValueChange = vi.fn();
      render(
        <Example
          defaultValue="2026-11-10"
          isDateUnavailable={(date) => date === '2026-11-11'}
          onValueChange={onValueChange}
        />,
      );
      const user = await focusGrid();

      await user.keyboard('{ArrowRight}');
      expect(focusedDate()).toBe('2026-11-11');
      await user.keyboard('{Enter} ');
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('swaps Left and Right under dir="rtl"', async () => {
      render(
        <div dir="rtl">
          <Example defaultValue="2026-11-10" />
        </div>,
      );
      const user = await focusGrid();

      await user.keyboard('{ArrowLeft}');
      expect(focusedDate()).toBe('2026-11-11');
      await user.keyboard('{ArrowRight}{ArrowRight}');
      expect(focusedDate()).toBe('2026-11-09');
    });

    it('ignores keys with Ctrl, Alt or Meta', async () => {
      render(<Example defaultValue="2026-11-10" />);
      const user = await focusGrid();

      await user.keyboard('{Control>}{ArrowRight}{/Control}{Alt>}{PageDown}{/Alt}');
      expect(focusedDate()).toBe('2026-11-10');
    });
  });

  describe('month buttons', () => {
    it('change the month and keep focus on the button', async () => {
      const user = userEvent.setup();
      render(<Example defaultValue="2026-11-10" />);

      await user.click(screen.getByRole('button', { name: 'Next month' }));
      expect(heading()).toHaveTextContent('December 2026');
      expect(screen.getByRole('button', { name: 'Next month' })).toHaveFocus();
      await user.click(screen.getByRole('button', { name: 'Previous month' }));
      await user.click(screen.getByRole('button', { name: 'Previous month' }));
      expect(heading()).toHaveTextContent('October 2026');
    });

    it('stop at the months of min and max, staying focusable', async () => {
      const user = userEvent.setup();
      render(<Example defaultValue="2026-11-10" min="2026-10-20" max="2026-12-02" />);
      const next = screen.getByRole('button', { name: 'Next month' });

      await user.click(next);
      expect(heading()).toHaveTextContent('December 2026');
      expect(next).toHaveAttribute('aria-disabled', 'true');
      await user.click(next);
      expect(heading()).toHaveTextContent('December 2026');
      expect(next).toHaveFocus();

      await user.click(screen.getByRole('button', { name: 'Previous month' }));
      await user.click(screen.getByRole('button', { name: 'Previous month' }));
      expect(heading()).toHaveTextContent('October 2026');
      expect(screen.getByRole('button', { name: 'Previous month' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
    });

    it('take a localised name', () => {
      render(
        <Calendar.Root>
          <Calendar.PrevButton aria-label="Mois précédent" />
        </Calendar.Root>,
      );
      expect(screen.getByRole('button', { name: 'Mois précédent' })).toBeInTheDocument();
    });
  });

  describe('pointer', () => {
    it('selects a day on click and moves the tab stop there', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<Example defaultValue="2026-11-10" onValueChange={onValueChange} />);

      await user.click(day('Friday, 13 November 2026'));

      expect(onValueChange).toHaveBeenCalledWith('2026-11-13');
      expect(tabStops()).toEqual(['2026-11-13']);
    });

    it('flags keyboard use on the grid for the ring, and clears it on a click', async () => {
      render(<Example defaultValue="2026-11-10" />);
      const user = await focusGrid();
      expect(grid()).not.toHaveAttribute('data-keyboard');

      await user.keyboard('{ArrowRight}');
      expect(grid()).toHaveAttribute('data-keyboard', 'true');
      await user.keyboard('{Enter}');
      expect(grid()).toHaveAttribute('data-keyboard', 'true');

      await user.click(day('Friday, 13 November 2026'));
      expect(grid()).not.toHaveAttribute('data-keyboard');
    });

    it('does not select an unavailable day on click', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<Example max="2026-11-20" onValueChange={onValueChange} />);

      await user.click(day('Saturday, 21 November 2026'));

      expect(onValueChange).not.toHaveBeenCalled();
    });
  });

  describe('disabled', () => {
    it('announces the grid, every day and both month buttons as disabled', () => {
      render(<Example defaultValue="2026-11-24" disabled />);

      expect(grid()).toHaveAttribute('aria-disabled', 'true');
      expect(
        within(grid())
          .getAllByRole('button')
          .every((button) => button.getAttribute('aria-disabled') === 'true'),
      ).toBe(true);
      expect(screen.getByRole('button', { name: 'Previous month' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
      expect(screen.getByRole('button', { name: 'Next month' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
      expect(screen.getByText('November 2026').closest('.kl-calendar')).toHaveAttribute(
        'data-disabled',
      );
    });

    it('keeps one focusable day, which the arrow keys move within the shown month only', async () => {
      render(<Example defaultValue="2026-11-24" disabled />);
      expect(tabStops()).toEqual(['2026-11-24']);

      const user = await focusGrid();
      expect(focusedDate()).toBe('2026-11-24');
      await user.keyboard('{ArrowRight}');
      expect(focusedDate()).toBe('2026-11-25');
      await user.keyboard('{ArrowDown}{PageDown}{Shift>}{PageUp}{/Shift}');
      expect(focusedDate()).toBe('2026-11-25');
      expect(heading()).toHaveTextContent('November 2026');
    });

    it('changes neither the date nor the month, by keyboard or pointer', async () => {
      const onValueChange = vi.fn();
      const onMonthChange = vi.fn();
      render(
        <Example
          defaultValue="2026-11-24"
          disabled
          onValueChange={onValueChange}
          onMonthChange={onMonthChange}
        />,
      );

      const user = await focusGrid();
      await user.keyboard('{ArrowLeft}{Enter} ');
      await user.click(day('Friday, 13 November 2026'));
      await user.click(screen.getByRole('button', { name: 'Next month' }));
      await user.click(screen.getByRole('button', { name: 'Previous month' }));

      expect(onValueChange).not.toHaveBeenCalled();
      expect(onMonthChange).not.toHaveBeenCalled();
      expect(grid().querySelector('[aria-selected="true"] [data-date]')).toHaveAttribute(
        'data-date',
        '2026-11-24',
      );
      expect(heading()).toHaveTextContent('November 2026');
    });

    it('has no axe violations', async () => {
      const { container } = render(<Example defaultValue="2026-11-24" disabled />);
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('state', () => {
    it('opens on the month of the value, else today, kept within min and max', () => {
      const { unmount } = render(<Example defaultValue="2027-03-04" />);
      expect(heading()).toHaveTextContent('March 2027');
      unmount();

      render(<Example min="2027-05-01" />);
      expect(heading()).toHaveTextContent('May 2027');
    });

    it('works controlled, and shows the month of a value set from outside', async () => {
      const user = userEvent.setup();
      function Controlled() {
        const [value, setValue] = useState('2026-11-10');
        return (
          <>
            <Example value={value} onValueChange={setValue} />
            <button
              type="button"
              onClick={() => {
                setValue('2027-02-14');
              }}
            >
              Load
            </button>
            <output>{value}</output>
          </>
        );
      }
      render(<Controlled />);

      await user.click(day('Thursday, 12 November 2026'));
      expect(screen.getByRole('status')).toHaveTextContent('2026-11-12');

      await user.click(screen.getByRole('button', { name: 'Load' }));
      expect(heading()).toHaveTextContent('February 2027');
      expect(tabStops()).toEqual(['2027-02-14']);
    });

    it('follows a controlled month', () => {
      const { rerender } = render(<Example month="2026-05" />);
      expect(heading()).toHaveTextContent('May 2026');

      rerender(<Example month="2026-08" />);
      expect(heading()).toHaveTextContent('August 2026');
    });
  });

  describe('locale', () => {
    it('reads the nearest lang attribute when no locale is given', async () => {
      render(
        <div lang="de">
          <Calendar.Root defaultValue="2026-11-24">
            <Calendar.Heading />
            <Calendar.Grid />
          </Calendar.Root>
        </div>,
      );

      expect(await screen.findByRole('heading', { name: 'November 2026' })).toBeInTheDocument();
      expect(screen.getAllByRole('columnheader')[0]).toHaveAccessibleName('Montag');
      expect(day('Dienstag, 24. November 2026')).toBeInTheDocument();
    });

    it('starts weeks on Sunday in en-US and Saturday in ar', () => {
      const { unmount } = render(<Example locale="en-US" />);
      expect(screen.getAllByRole('columnheader')[0]).toHaveAccessibleName('Sunday');
      unmount();

      render(<Example locale="ar" />);
      expect(screen.getAllByRole('columnheader')[0]).toHaveAccessibleName('السبت');
    });

    it('lets weekStartsOn override the locale', () => {
      render(<Example locale="en-US" weekStartsOn={3} />);
      expect(screen.getAllByRole('columnheader')[0]).toHaveAccessibleName('Wednesday');
    });

    it('ignores an invalid lang and falls back to the browser locale', () => {
      render(
        <div lang="en_GB">
          <Calendar.Root defaultValue="2026-11-24">
            <Calendar.Heading />
          </Calendar.Root>
        </div>,
      );
      expect(heading()).toHaveTextContent('2026');
    });
  });

  describe('axe', () => {
    it('has no violations with selected, today and unavailable days', async () => {
      const { container } = render(
        <Example
          defaultValue="2026-11-24"
          min="2026-11-03"
          isDateUnavailable={(date) => date.endsWith('7')}
        />,
      );
      expect(await axe(container)).toHaveNoViolations();
    });

    it('has no violations with aria-pressed on the day buttons inside the gridcells', async () => {
      const { container } = render(<Example defaultValue="2026-11-24" />);

      expect(container.querySelector('[role="gridcell"] > button[aria-pressed="true"]')).not.toBe(
        null,
      );
      expect(
        container.querySelectorAll('[role="gridcell"] > button[aria-pressed="false"]'),
      ).toHaveLength(29);
      expect(await axe(container)).toHaveNoViolations();
    });

    it('has no violations at max, right to left, in Arabic', async () => {
      const { container } = render(
        <div dir="rtl" lang="ar">
          <Example locale="ar" defaultValue="2026-11-24" max="2026-11-30" />
        </div>,
      );
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});

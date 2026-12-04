import type { ComponentPropsWithRef } from 'react';
import { createContext, use, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { composeRefs } from '../../primitives/compose-refs';
import { useControllableState } from '../../primitives/use-controllable-state';
import { useId } from '../../primitives/use-id';
import { classNames } from '../../utils/class-names';
import type { Weekday } from '../../utils/dates';
import {
  addDays,
  addMonths,
  clamp,
  dateFormatter,
  endOfWeek,
  monthOf,
  monthWeeks,
  startOfWeek,
  today,
  weekStartFor,
} from '../../utils/dates';
import { useLocale } from '../../utils/use-locale';

export type { Weekday as CalendarWeekday } from '../../utils/dates';

export interface CalendarRootProps extends Omit<
  ComponentPropsWithRef<'div'>,
  'defaultValue' | 'onChange'
> {
  /** Controlled selected date, `YYYY-MM-DD`, or `''` for none. Pair with `onValueChange`. */
  value?: string;
  /** Date selected on first render when uncontrolled. Default: none. */
  defaultValue?: string;
  /** Called with the chosen date, `YYYY-MM-DD`. */
  onValueChange?: (value: string) => void;
  /** Controlled visible month, `YYYY-MM`. Pair with `onMonthChange`. */
  month?: string;
  /** Month shown on first render when uncontrolled. Default: the selected date's, else today's, kept within `min` and `max`. */
  defaultMonth?: string;
  /** Called with the month the user moved to, `YYYY-MM`. */
  onMonthChange?: (month: string) => void;
  /** The earliest date that can be chosen, `YYYY-MM-DD`. Month navigation stops at its month. */
  min?: string;
  /** The latest date that can be chosen, `YYYY-MM-DD`. Month navigation stops at its month. */
  max?: string;
  /** Days for which this returns `true` stay focusable and are announced as unavailable, but cannot be chosen. */
  isDateUnavailable?: (date: string) => boolean;
  /** BCP 47 locale for month and weekday names. Default: the nearest `lang` attribute, else the browser's. */
  locale?: string;
  /** First column of the grid, 0 (Sunday) to 6 (Saturday). Default: the locale's, else Monday. */
  weekStartsOn?: Weekday;
  /**
   * Announced as disabled, and neither the date nor the month can be changed.
   * Days stay focusable, so the arrow keys can still read the shown month.
   */
  disabled?: boolean;
}

export type CalendarHeaderProps = ComponentPropsWithRef<'div'>;
export type CalendarHeadingProps = Omit<ComponentPropsWithRef<'h2'>, 'id' | 'children'>;
export type CalendarPrevButtonProps = Omit<
  ComponentPropsWithRef<'button'>,
  'type' | 'disabled' | 'aria-disabled'
>;
export type CalendarNextButtonProps = Omit<
  ComponentPropsWithRef<'button'>,
  'type' | 'disabled' | 'aria-disabled'
>;
export type CalendarGridProps = Omit<
  ComponentPropsWithRef<'table'>,
  'role' | 'aria-labelledby' | 'children'
>;

interface CalendarContextValue {
  locale: string;
  weekStartsOn: Weekday;
  value: string;
  month: string;
  today: string;
  /** The day holding the grid's one tab stop. */
  tabStop: string;
  /** Whether the keyboard moved focus last: Firefox does not match :focus-visible on focus moved by script after a click. */
  byKeyboard: boolean;
  headingId: string;
  min: string | undefined;
  max: string | undefined;
  disabled: boolean;
  isUnavailable: (date: string) => boolean;
  setMonth: (month: string) => void;
  select: (date: string, byKeyboard: boolean) => void;
  /** Moves the tab stop and focus to a day, changing month when it is in another. */
  moveTo: (date: string) => void;
}

const CalendarContext = createContext<CalendarContextValue | null>(null);

function useCalendarContext(part: string): CalendarContextValue {
  const context = use(CalendarContext);
  if (!context) throw new Error(`Keyline: Calendar.${part} must be inside Calendar.Root.`);
  return context;
}

function Root({
  value: valueProp,
  defaultValue = '',
  onValueChange,
  month: monthProp,
  defaultMonth,
  onMonthChange,
  min,
  max,
  isDateUnavailable,
  locale: localeProp,
  weekStartsOn,
  disabled = false,
  className,
  ref,
  children,
  ...divProps
}: CalendarRootProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const composedRef = useMemo(() => composeRefs(rootRef, ref), [ref]);
  const locale = useLocale(rootRef, localeProp);
  const todayDate = today();
  const [value, setValue] = useControllableState({
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
    name: 'Calendar',
  });
  const [month, setMonth] = useControllableState({
    value: monthProp,
    defaultValue: defaultMonth ?? monthOf(clamp(value || todayDate, min, max)),
    onChange: onMonthChange,
    name: 'Calendar',
  });
  const [focused, setFocused] = useState('');
  const [byKeyboard, setByKeyboard] = useState(false);
  const focusRequest = useRef(false);
  const shownValue = useRef(value);
  const headingId = useId();

  // Disabled makes every day unavailable: announced, focusable, and impossible to choose.
  const isUnavailable = (date: string) =>
    disabled || clamp(date, min, max) !== date || Boolean(isDateUnavailable?.(date));
  const inMonth = (date: string) => monthOf(date) === month;

  // The last day moved to, else the selected day, else today, else the first available day of the month.
  let tabStop = [focused, value, todayDate].find(inMonth);
  for (let day = `${month}-01`; !tabStop && inMonth(day); day = addDays(day, 1)) {
    if (!isUnavailable(day)) tabStop = day;
  }
  tabStop ??= `${month}-01`;

  // A value set from outside (a reset, saved data) brings its month into view.
  useLayoutEffect(() => {
    if (value === shownValue.current) return;
    shownValue.current = value;
    if (value) setMonth(monthOf(value));
  }, [value, setMonth]);

  // After a key moved the tab stop, possibly into a month that just rendered, focus follows it.
  useLayoutEffect(() => {
    if (!focusRequest.current) return;
    focusRequest.current = false;
    rootRef.current?.querySelector<HTMLElement>(`[data-date="${tabStop}"]`)?.focus();
  });

  const context: CalendarContextValue = {
    locale,
    weekStartsOn: weekStartsOn ?? weekStartFor(locale),
    value,
    month,
    today: todayDate,
    tabStop,
    headingId,
    min,
    max,
    disabled,
    isUnavailable,
    setMonth,
    byKeyboard,
    select: (date, keyboard) => {
      setByKeyboard(keyboard);
      setFocused(date);
      if (!isUnavailable(date)) setValue(date);
    },
    moveTo: (date) => {
      setByKeyboard(true);
      focusRequest.current = true;
      setFocused(date);
      setMonth(monthOf(date));
    },
  };

  return (
    <CalendarContext value={context}>
      <div
        {...divProps}
        ref={composedRef}
        data-disabled={disabled ? '' : undefined}
        className={classNames('kl-calendar', className)}
      >
        {children}
      </div>
    </CalendarContext>
  );
}

function Header({ className, ...divProps }: CalendarHeaderProps) {
  return <div {...divProps} className={classNames('kl-calendar-header', className)} />;
}

function Heading({ className, ...headingProps }: CalendarHeadingProps) {
  const { headingId, month, locale } = useCalendarContext('Heading');
  return (
    // Polite and replaced whole, so a change of month is read once.
    <h2
      aria-live="polite"
      {...headingProps}
      id={headingId}
      className={classNames('kl-calendar-heading', className)}
    >
      {dateFormatter(locale, { month: 'long', year: 'numeric' })(`${month}-01`)}
    </h2>
  );
}

function NavButton({
  step,
  className,
  onClick,
  ...buttonProps
}: (CalendarPrevButtonProps | CalendarNextButtonProps) & { step: number }) {
  const context = useCalendarContext(step < 0 ? 'PrevButton' : 'NextButton');
  const target = monthOf(addMonths(`${context.month}-01`, step));
  const limit = step < 0 ? context.min : context.max;
  const disabled =
    context.disabled ||
    (Boolean(limit) && (step < 0 ? target < monthOf(limit ?? '') : target > monthOf(limit ?? '')));
  return (
    <button
      {...buttonProps}
      type="button"
      // Not `disabled`: focus must not drop to the page when the last month is reached.
      aria-disabled={disabled || undefined}
      data-direction={step < 0 ? 'previous' : 'next'}
      className={classNames('kl-calendar-nav', className)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented && !disabled) context.setMonth(target);
      }}
    />
  );
}

function PrevButton(props: CalendarPrevButtonProps) {
  return <NavButton aria-label="Previous month" {...props} step={-1} />;
}

function NextButton(props: CalendarNextButtonProps) {
  return <NavButton aria-label="Next month" {...props} step={1} />;
}

function capitalise(word: string, locale: string): string {
  return word.charAt(0).toLocaleUpperCase(locale) + word.slice(1);
}

function Grid({ className, onKeyDown, ...tableProps }: CalendarGridProps) {
  const context = useCalendarContext('Grid');
  const { locale, weekStartsOn, value, tabStop, isUnavailable } = context;
  const format = useMemo(
    () => ({
      short: dateFormatter(locale, { weekday: 'short' }),
      long: dateFormatter(locale, { weekday: 'long' }),
      day: dateFormatter(locale, { day: 'numeric' }),
      full: dateFormatter(locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
      // Orca in Firefox does not announce aria-current, so today's name says it in the locale's word.
      today: capitalise(
        new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(0, 'day'),
        locale,
      ),
    }),
    [locale],
  );
  // 1 January 2023 was a Sunday, so day n of that month is weekday n - 1.
  const weekdays = Array.from(
    { length: 7 },
    (_, column) => `2023-01-0${String(((weekStartsOn + column) % 7) + 1)}`,
  );

  return (
    <table
      {...tableProps}
      // The APG grid: a real table, so rows, columns and headers come from HTML; each td is then a gridcell.
      // eslint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role
      role="grid"
      aria-labelledby={context.headingId}
      aria-disabled={context.disabled || undefined}
      data-keyboard={context.byKeyboard || undefined}
      className={classNames('kl-calendar-grid', className)}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        const current = (event.target as HTMLElement).dataset.date;
        if (event.defaultPrevented || !current || event.altKey || event.ctrlKey || event.metaKey)
          return;
        // Left and Right follow reading direction, so they swap in RTL.
        const back = event.currentTarget.matches(':dir(rtl)') ? 1 : -1;
        const steps: Record<string, string> = {
          ArrowLeft: addDays(current, back),
          ArrowRight: addDays(current, -back),
          ArrowUp: addDays(current, -7),
          ArrowDown: addDays(current, 7),
          Home: startOfWeek(current, weekStartsOn),
          End: endOfWeek(current, weekStartsOn),
          PageUp: addMonths(current, event.shiftKey ? -12 : -1),
          PageDown: addMonths(current, event.shiftKey ? 12 : 1),
        };
        const next = steps[event.key];
        if (!next) return;
        // Handled even at `min` or `max`, so the page does not scroll instead.
        event.preventDefault();
        const target = clamp(next, context.min, context.max);
        // Disabled, focus can read the shown month but not change it.
        if (context.disabled && monthOf(target) !== context.month) return;
        if (target !== current) context.moveTo(target);
      }}
    >
      <thead>
        <tr>
          {weekdays.map((day) => (
            <th key={day} scope="col">
              <span aria-hidden="true">{format.short(day)}</span>
              <span className="kl-visually-hidden">{format.long(day)}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {monthWeeks(context.month, weekStartsOn).map((week, row) => (
          <tr key={row}>
            {week.map((date, column) =>
              date ? (
                <td key={date} role="gridcell" aria-selected={date === value}>
                  <button
                    type="button"
                    tabIndex={date === tabStop ? 0 : -1}
                    data-date={date}
                    aria-label={
                      date === context.today
                        ? `${format.today}, ${format.full(date)}`
                        : format.full(date)
                    }
                    aria-current={date === context.today ? 'date' : undefined}
                    // Orca in Firefox reads state from the focused button, not aria-selected on its cell.
                    aria-pressed={date === value}
                    aria-disabled={isUnavailable(date) || undefined}
                    className="kl-calendar-day"
                    onClick={(event) => {
                      // Enter and Space click with no pointer detail.
                      context.select(date, event.detail === 0);
                    }}
                  >
                    {format.day(date)}
                  </button>
                </td>
              ) : (
                // A day of the neighbouring month: an empty cell, not a button.
                <td key={column} role="gridcell" />
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * A month grid for choosing one date, following the grid in the WAI-ARIA APG
 * Date Picker Dialog example. The grid is a real `<table role="grid">` with
 * one tab stop; arrow keys move by day and week, Page Up and Page Down by
 * month (with Shift, by year), and focus follows into the new month. Dates
 * are ISO `YYYY-MM-DD` strings and never depend on the time zone.
 *
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/
 */
export const Calendar = {
  Root,
  Header,
  Heading,
  PrevButton,
  NextButton,
  Grid,
};

import type { ComponentPropsWithRef, ReactNode, RefObject } from 'react';
import { createContext, use, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { composeRefs } from '../../primitives/compose-refs';
import type { PopoverAlign, PopoverSide } from '../../primitives/use-anchored-popover';
import { useAnchoredPopover } from '../../primitives/use-anchored-popover';
import { useControllableState } from '../../primitives/use-controllable-state';
import { useId } from '../../primitives/use-id';
import { classNames } from '../../utils/class-names';
import type { Weekday } from '../../utils/dates';
import { dateFormatter, datePattern, numericFormatter, parseDate, today } from '../../utils/dates';
import { useLocale } from '../../utils/use-locale';
import { Calendar } from '../calendar/calendar';

/** Why typed text was not accepted: not a date, before `min`, after `max`, or unavailable. */
export type DatePickerErrorReason = 'invalid' | 'min' | 'max' | 'unavailable';

export interface DatePickerError {
  /** Why the text was not accepted. */
  reason: DatePickerErrorReason;
  /** What was typed, kept in the input. */
  text: string;
  /** The date it was read as, `YYYY-MM-DD`; missing when `reason` is `'invalid'`. */
  date?: string;
}

export interface DatePickerRootProps extends Omit<
  ComponentPropsWithRef<'div'>,
  'defaultValue' | 'onChange'
> {
  /** Controlled date, `YYYY-MM-DD`, or `''` for none. Pair with `onValueChange`. */
  value?: string;
  /** Date on first render when uncontrolled. Default: none. */
  defaultValue?: string;
  /** Called with the chosen or typed date, or `''` when the input is cleared or holds no valid date. */
  onValueChange?: (value: string) => void;
  /** Controlled open state of the calendar. Pair with `onOpenChange`. */
  open?: boolean;
  /** Calendar open on first render when uncontrolled, with focus on its day. Default `false`. */
  defaultOpen?: boolean;
  /**
   * Called with the requested state: `true` from the button, `false` from
   * choosing a day, Esc, a click outside, or the button again.
   */
  onOpenChange?: (open: boolean) => void;
  /** The earliest date that can be chosen or typed, `YYYY-MM-DD`. */
  min?: string;
  /** The latest date that can be chosen or typed, `YYYY-MM-DD`. */
  max?: string;
  /** Days for which this returns `true` are announced as unavailable and cannot be chosen or typed. */
  isDateUnavailable?: (date: string) => boolean;
  /** BCP 47 locale for the input format and the calendar. Default: the nearest `lang`, else the browser's. */
  locale?: string;
  /** First column of the calendar, 0 (Sunday) to 6 (Saturday). Default: the locale's, else Monday. */
  weekStartsOn?: Weekday;
  /** Submits the date as `YYYY-MM-DD` with a form, through a hidden input. */
  name?: string;
  /** The input and the button cannot be used, and nothing is submitted with a form. */
  disabled?: boolean;
  /** The input must hold a date before its form submits. */
  required?: boolean;
  /** The visible hint under the input, given the locale's pattern. Default: "Format: DD/MM/YYYY". */
  formatHint?: (pattern: string) => ReactNode;
  /** The error message for text that was not accepted, for localisation. */
  errorMessage?: (error: DatePickerError) => string;
}

export type DatePickerLabelProps = Omit<ComponentPropsWithRef<'label'>, 'id' | 'htmlFor'>;

export type DatePickerInputProps = Omit<
  ComponentPropsWithRef<'input'>,
  | 'id'
  | 'type'
  | 'value'
  | 'defaultValue'
  | 'disabled'
  | 'required'
  | 'aria-invalid'
  | 'aria-describedby'
>;

export interface DatePickerTriggerProps extends Omit<
  ComponentPropsWithRef<'button'>,
  'type' | 'disabled' | 'aria-haspopup' | 'aria-expanded' | 'aria-controls' | 'aria-label'
> {
  /** The button's name with no date chosen. Default `'Choose date'`. */
  chooseLabel?: string;
  /** The button's name with a date chosen, given the date in words. Default: "Change date, 24 November 2026". */
  changeLabel?: (date: string) => string;
}

export interface DatePickerContentProps extends Omit<
  ComponentPropsWithRef<'div'>,
  'role' | 'id' | 'popover' | 'onToggle' | 'aria-modal'
> {
  /** The dialog's name. Default `'Choose date'`. */
  'aria-label'?: string;
  /** Default `'bottom'`; flips when there is no room. */
  side?: PopoverSide;
  /** Default `'start'`; mirrors in RTL. */
  align?: PopoverAlign;
  /** Calendar parts to render instead of the default header and grid, e.g. to translate the month buttons. */
  children?: ReactNode;
}

interface DatePickerContextValue {
  baseId: string;
  locale: string;
  value: string;
  text: string;
  setText: (text: string) => void;
  error: DatePickerError | null;
  open: boolean;
  setOpen: (open: boolean) => void;
  disabled: boolean;
  required: boolean;
  /** The date in words, for the trigger's name. */
  longDate: (date: string) => string;
  commit: () => void;
  choose: (date: string) => void;
  close: () => void;
  inputRef: RefObject<HTMLInputElement | null>;
  triggerRef: RefObject<HTMLButtonElement | null>;
  calendar: {
    value: string;
    min: string | undefined;
    max: string | undefined;
    isDateUnavailable: ((date: string) => boolean) | undefined;
    locale: string;
    weekStartsOn: Weekday | undefined;
  };
}

const DatePickerContext = createContext<DatePickerContextValue | null>(null);

function useDatePickerContext(part: string): DatePickerContextValue {
  const context = use(DatePickerContext);
  if (!context) throw new Error(`Keyline: DatePicker.${part} must be inside DatePicker.Root.`);
  return context;
}

const defaultHint = (pattern: string) => `Format: ${pattern}`;

function Root({
  value: valueProp,
  defaultValue = '',
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  min,
  max,
  isDateUnavailable,
  locale: localeProp,
  weekStartsOn,
  name,
  disabled = false,
  required = false,
  formatHint = defaultHint,
  errorMessage,
  className,
  ref,
  children,
  ...divProps
}: DatePickerRootProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const composedRef = useMemo(() => composeRefs(rootRef, ref), [ref]);
  const locale = useLocale(rootRef, localeProp);
  const [value, setValue] = useControllableState({
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
    name: 'DatePicker',
  });
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
    name: 'DatePicker',
  });
  const format = useMemo(
    () => ({
      short: numericFormatter(locale),
      long: dateFormatter(locale, { dateStyle: 'long' }),
      pattern: datePattern(locale),
    }),
    [locale],
  );
  const [text, setText] = useState(() => (value ? format.short(value) : ''));
  const [error, setError] = useState<DatePickerError | null>(null);
  // The value and locale the text was last made to show.
  const shown = useRef([value, locale]);
  const baseId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  /*
   * A value set from outside (a reset, saved data) replaces the text and
   * clears any error; a new locale re-formats a date but never what the user
   * typed and has not committed.
   */
  useLayoutEffect(() => {
    const [shownValue, shownLocale] = shown.current;
    if (value === shownValue && locale === shownLocale) return;
    shown.current = [value, locale];
    if (value !== shownValue) setError(null);
    if (value !== shownValue || value) setText(value ? format.short(value) : '');
  }, [value, locale, format]);

  const accept = (date: string) => {
    shown.current = [date, locale];
    setValue(date);
    setText(date ? format.short(date) : '');
    setError(null);
  };

  const message =
    error &&
    (errorMessage?.(error) ??
      {
        invalid: `Enter a date as ${format.pattern}, for example ${format.short(today())}.`,
        min: `Enter a date on or after ${format.long(min ?? '')}.`,
        max: `Enter a date on or before ${format.long(max ?? '')}.`,
        unavailable: `${format.long(error.date ?? '')} is not available. Choose another date.`,
      }[error.reason]);

  // Invalid text also blocks the form from submitting, with the same message.
  useLayoutEffect(() => {
    inputRef.current?.setCustomValidity(message ?? '');
  }, [message]);

  const close = () => {
    triggerRef.current?.focus();
    setOpen(false);
  };

  const context: DatePickerContextValue = {
    baseId,
    locale,
    value,
    text,
    setText,
    error,
    open,
    setOpen,
    disabled,
    required,
    longDate: format.long,
    commit: () => {
      const typed = text.trim();
      const date = parseDate(typed, locale);
      const reason: DatePickerErrorReason | null = !typed
        ? null
        : !date
          ? 'invalid'
          : min && date < min
            ? 'min'
            : max && date > max
              ? 'max'
              : isDateUnavailable?.(date)
                ? 'unavailable'
                : null;
      if (!reason) {
        accept(date ?? '');
        return;
      }
      // Never clear what was typed: the text stays, the value empties, and the error says why.
      shown.current = ['', locale];
      setValue('');
      setError(date ? { reason, text, date } : { reason, text });
    },
    choose: (date) => {
      accept(date);
      close();
    },
    close,
    inputRef,
    triggerRef,
    calendar: { value, min, max, isDateUnavailable, locale, weekStartsOn },
  };

  return (
    <DatePickerContext value={context}>
      <div {...divProps} ref={composedRef} className={classNames('kl-date-picker', className)}>
        {children}
        <p id={`${baseId}-hint`} className="kl-date-picker-hint">
          {formatHint(format.pattern)}
        </p>
        <p id={`${baseId}-error`} className="kl-date-picker-error" aria-live="polite">
          {message}
        </p>
        {name !== undefined && (
          <input type="hidden" name={name} value={value} disabled={disabled} />
        )}
      </div>
    </DatePickerContext>
  );
}

function Label({ className, ...labelProps }: DatePickerLabelProps) {
  const { baseId } = useDatePickerContext('Label');
  return (
    <label
      {...labelProps}
      id={`${baseId}-label`}
      htmlFor={`${baseId}-input`}
      className={classNames('kl-date-picker-label', className)}
    />
  );
}

function Input({
  className,
  onChange,
  onBlur,
  onKeyDown,
  ref,
  ...inputProps
}: DatePickerInputProps) {
  const context = useDatePickerContext('Input');
  const { baseId, inputRef } = context;
  const composedRef = useMemo(() => composeRefs(inputRef, ref), [inputRef, ref]);

  useEffect(() => {
    // Same inline guard as Switch, so production builds drop the warning.
    if (typeof process === 'undefined' || process.env.NODE_ENV === 'production') return;
    const input = inputRef.current;
    if (
      input &&
      !input.labels?.length &&
      !input.getAttribute('aria-label')?.trim() &&
      !input.hasAttribute('aria-labelledby')
    ) {
      console.warn(
        'Keyline: DatePicker.Input has no accessible name, so screen readers announce only "edit text". Render a DatePicker.Label, or pass aria-label / aria-labelledby.',
      );
    }
  }, [inputRef]);

  return (
    <input
      autoComplete="off"
      {...inputProps}
      ref={composedRef}
      id={`${baseId}-input`}
      type="text"
      value={context.text}
      disabled={context.disabled}
      required={context.required}
      aria-invalid={context.error ? true : undefined}
      aria-describedby={`${baseId}-hint${context.error ? ` ${baseId}-error` : ''}`}
      className={classNames('kl-date-picker-input', className)}
      onChange={(event) => {
        onChange?.(event);
        context.setText(event.target.value);
      }}
      onBlur={(event) => {
        onBlur?.(event);
        context.commit();
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        /*
         * Not prevented: in a form, Enter still submits, with the committed
         * value and validity. Flushed now, because Firefox submits before
         * React's own update reaches the inputs.
         */
        if (event.key === 'Enter' && !event.nativeEvent.isComposing) flushSync(context.commit);
      }}
    />
  );
}

function Trigger({
  chooseLabel = 'Choose date',
  changeLabel = (date) => `Change date, ${date}`,
  className,
  onClick,
  ref,
  ...buttonProps
}: DatePickerTriggerProps) {
  const { baseId, value, open, setOpen, disabled, longDate, triggerRef } =
    useDatePickerContext('Trigger');
  const composedRef = useMemo(() => composeRefs(triggerRef, ref), [triggerRef, ref]);
  return (
    <button
      {...buttonProps}
      ref={composedRef}
      type="button"
      disabled={disabled}
      aria-label={value ? changeLabel(longDate(value)) : chooseLabel}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={open ? `${baseId}-content` : undefined}
      className={classNames('kl-date-picker-trigger', className)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) setOpen(!open);
      }}
    />
  );
}

function Content({
  'aria-label': label = 'Choose date',
  side,
  align,
  className,
  onKeyDown,
  onClick,
  ref,
  children,
  ...divProps
}: DatePickerContentProps) {
  const context = useDatePickerContext('Content');
  const { open, setOpen, close, inputRef } = context;
  const popover = useAnchoredPopover<HTMLDivElement>({
    open,
    onOpenChange: setOpen,
    anchorRef: inputRef,
    side,
    align,
  });
  const composedRef = useMemo(() => composeRefs(popover.ref, ref), [popover.ref, ref]);
  // A fresh calendar per opening, on the month of the date; the old one stays during the fade out.
  const [openings, setOpenings] = useState<[boolean, number]>([open, 0]);
  if (openings[0] !== open) setOpenings([open, openings[1] + (open ? 1 : 0)]);

  // Runs after the popover hook's layout effect has shown the dialog, so the day can take focus.
  useLayoutEffect(() => {
    if (open) popover.ref.current?.querySelector<HTMLElement>('[data-date][tabindex="0"]')?.focus();
  }, [open, popover.ref]);

  return (
    // Keys and clicks are delegated from the calendar inside: Esc, Tab cycling, and choosing a day.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      {...divProps}
      {...popover}
      ref={composedRef}
      role="dialog"
      id={`${context.baseId}-content`}
      aria-modal="true"
      aria-label={label}
      className={classNames('kl-date-picker-content', className)}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented) return;
        if (event.key === 'Escape') {
          // Handled here so the browser's own Esc does not also close a dialog the picker is in.
          event.preventDefault();
          close();
        } else if (event.key === 'Tab') {
          // Tab and Shift+Tab cycle inside, as in the APG example: the month buttons and the grid's one stop.
          const stops = Array.from(
            event.currentTarget.querySelectorAll<HTMLElement>('button:not([tabindex="-1"])'),
          );
          const [first, last] = [stops[0], stops.at(-1)];
          const edge = event.shiftKey ? first : last;
          if (event.target === edge || !stops.includes(event.target as HTMLElement)) {
            event.preventDefault();
            (event.shiftKey ? last : first)?.focus();
          }
        }
      }}
      onClick={(event) => {
        onClick?.(event);
        // Clicks, Enter and Space on a day all arrive here.
        const day = (event.target as HTMLElement).closest<HTMLElement>('[data-date]');
        if (!event.defaultPrevented && day && day.getAttribute('aria-disabled') !== 'true') {
          context.choose(day.dataset.date ?? '');
        }
      }}
    >
      <Calendar.Root key={openings[1]} {...context.calendar}>
        {children ?? (
          <>
            <Calendar.Header>
              <Calendar.PrevButton />
              <Calendar.Heading />
              <Calendar.NextButton />
            </Calendar.Header>
            <Calendar.Grid />
          </>
        )}
      </Calendar.Root>
    </div>
  );
}

/**
 * A text field for a date with a calendar in a dialog beside it, following
 * the WAI-ARIA APG Date Picker Dialog pattern. People can type a date in
 * their locale's numeric format or choose one from the calendar; the value
 * is always an ISO `YYYY-MM-DD` string. The calendar opens in an auto native
 * popover anchored to the input, so it needs no portal and works inside a
 * modal dialog.
 *
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/
 */
export const DatePicker = {
  Root,
  Label,
  Input,
  Trigger,
  Content,
};

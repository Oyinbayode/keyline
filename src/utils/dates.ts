/*
 * Calendar arithmetic on ISO `YYYY-MM-DD` strings. Every Date made here is
 * midnight UTC and every Intl formatter is told `timeZone: 'UTC'`, so no
 * result depends on the machine's time zone or on daylight saving. "Today"
 * is the only local-time read. Gregorian calendar only.
 *
 * ISO dates with four-digit years sort as strings, so `<` and `>` compare them.
 */

/** 0 is Sunday, 1 Monday … 6 Saturday, as `Date.prototype.getUTCDay` counts. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const pad = (value: number, length = 2) => String(value).padStart(length, '0');

/** Midnight UTC. setUTCFullYear, unlike Date.UTC, does not read years below 100 as 19xx; days and months overflow as usual. */
export function utc(year: number, month: number, day: number): Date {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date;
}

export function toIso(date: Date): string {
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/** Year, month (1–12) and day of an ISO date, or of an ISO month (`YYYY-MM`, day 1). */
function parts(iso: string): [number, number, number] {
  const [year = 1970, month = 1, day = 1] = iso.split('-').map(Number);
  return [year, month, day];
}

/** Midnight UTC on an ISO date. */
export function toDate(iso: string): Date {
  return utc(...parts(iso));
}

/** Whether a string is a real date written as `YYYY-MM-DD`: "2026-02-30" is not. */
export function isIsoDate(text: string): boolean {
  return /^\d{4}-\d\d-\d\d$/.test(text) && toIso(toDate(text)) === text;
}

export function daysInMonth(year: number, month: number): number {
  return utc(year, month + 1, 0).getUTCDate();
}

export function addDays(iso: string, days: number): string {
  const [year, month, day] = parts(iso);
  return toIso(utc(year, month, day + days));
}

/** The same day number `months` later, or the last day of that month when it is shorter (31 Jan + 1 → 28/29 Feb). */
export function addMonths(iso: string, months: number): string {
  const [year, month, day] = parts(iso);
  const first = utc(year, month + months, 1);
  const targetYear = first.getUTCFullYear();
  const targetMonth = first.getUTCMonth() + 1;
  return toIso(utc(targetYear, targetMonth, Math.min(day, daysInMonth(targetYear, targetMonth))));
}

/** `YYYY-MM` of an ISO date. */
export function monthOf(iso: string): string {
  return iso.slice(0, 7);
}

export function dayOfWeek(iso: string): Weekday {
  return toDate(iso).getUTCDay() as Weekday;
}

/** The first day of the week `iso` is in, for weeks starting on `weekStartsOn`. */
export function startOfWeek(iso: string, weekStartsOn: Weekday): string {
  return addDays(iso, -((dayOfWeek(iso) - weekStartsOn + 7) % 7));
}

export function endOfWeek(iso: string, weekStartsOn: Weekday): string {
  return addDays(startOfWeek(iso, weekStartsOn), 6);
}

/** `iso` moved inside [min, max]; either bound may be missing. */
export function clamp(iso: string, min?: string, max?: string): string {
  if (min && iso < min) return min;
  if (max && iso > max) return max;
  return iso;
}

/** Today on the user's own clock: the one local-time read. */
export function today(): string {
  const now = new Date();
  return toIso(utc(now.getFullYear(), now.getMonth() + 1, now.getDate()));
}

/**
 * The weeks of a month (`YYYY-MM`), each seven ISO dates or `null` for a day
 * of the neighbouring months, starting on `weekStartsOn`.
 */
export function monthWeeks(month: string, weekStartsOn: Weekday): (string | null)[][] {
  const [year, monthNumber] = parts(month);
  const first = `${month}-01`;
  const days = daysInMonth(year, monthNumber);
  const leading = (dayOfWeek(first) - weekStartsOn + 7) % 7;
  const weeks: (string | null)[][] = [];
  for (let cell = 0; cell < leading + days; cell += 7) {
    weeks.push(
      Array.from({ length: 7 }, (_, column) => {
        const day = cell + column - leading + 1;
        return day >= 1 && day <= days ? `${month}-${pad(day)}` : null;
      }),
    );
  }
  return weeks;
}

interface WeekInfo {
  firstDay: number;
}

/**
 * The first day of the week where `locale` is used, from `Intl.Locale` week
 * info (`getWeekInfo()`, or the older `weekInfo` getter), else Monday.
 */
export function weekStartFor(locale: string): Weekday {
  try {
    const info = new Intl.Locale(locale) as Intl.Locale & {
      getWeekInfo?: () => WeekInfo;
      weekInfo?: WeekInfo;
    };
    // Week info counts 1 (Monday) to 7 (Sunday).
    return (((info.getWeekInfo?.() ?? info.weekInfo)?.firstDay ?? 1) % 7) as Weekday;
  } catch {
    return 1;
  }
}

/** A Gregorian, UTC formatter, so a date is never shown as the day before. */
export function dateFormatter(
  locale: string,
  options: Intl.DateTimeFormatOptions,
): (iso: string) => string {
  const format = new Intl.DateTimeFormat(locale, {
    ...options,
    calendar: 'gregory',
    timeZone: 'UTC',
  });
  return (iso) => format.format(toDate(iso));
}

/** A valid BCP 47 tag, canonicalised, or undefined for anything else ('', 'en_US'). */
export function canonicalLocale(tag: string | null | undefined): string | undefined {
  try {
    return Intl.getCanonicalLocales(tag ?? [])[0];
  } catch {
    return undefined;
  }
}

const numericOptions: Intl.DateTimeFormatOptions = {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
};

/** The locale's numeric date, e.g. 11/24/2026 (en-US), 24/11/2026 (en-GB), 24.11.2026 (de). */
export function numericFormatter(locale: string): (iso: string) => string {
  return dateFormatter(locale, numericOptions);
}

function numericParts(locale: string): Intl.DateTimeFormatPart[] {
  return new Intl.DateTimeFormat(locale, {
    ...numericOptions,
    calendar: 'gregory',
    timeZone: 'UTC',
  }).formatToParts(0);
}

/**
 * The locale's numeric format as a pattern for a hint: "MM/DD/YYYY" (en-US),
 * "DD/MM/YYYY" (en-GB), "DD.MM.YYYY" (de). Bidi marks in the separators are dropped.
 */
export function datePattern(locale: string): string {
  const letters: Partial<Record<Intl.DateTimeFormatPartTypes, string>> = {
    day: 'DD',
    month: 'MM',
    year: 'YYYY',
  };
  return numericParts(locale)
    .map(({ type, value }) => letters[type] ?? value.replace(/[‎‏؜]/g, ''))
    .join('');
}

/**
 * Reads a typed date leniently: the locale's field order with any separator,
 * one or two digit days and months, two-digit years as 20xx, Arabic-Indic
 * digits, and always year-first ISO (2026-11-24, or 2026/11/24). Returns the
 * ISO date, or undefined when the text is not a real date.
 */
export function parseDate(text: string, locale: string): string | undefined {
  // Arabic-Indic (U+0660–9) and Extended Arabic-Indic (U+06F0–9) digits end in their value.
  const numbers = text
    .replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 15))
    .split(/\D+/)
    .filter(Boolean);
  if (numbers.length !== 3) return undefined;
  const order =
    numbers[0]?.length === 4
      ? ['year', 'month', 'day']
      : numericParts(locale)
          .map(({ type }) => type)
          .filter((type) => type !== 'literal');
  const field = (type: string) => numbers[order.indexOf(type)] ?? '';
  const [year, month, day] = [field('year'), field('month'), field('day')];
  if (![2, 4].includes(year.length) || month.length > 2 || day.length > 2) return undefined;
  const iso = `${year.length === 2 ? `20${year}` : year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  return isIsoDate(iso) ? iso : undefined;
}

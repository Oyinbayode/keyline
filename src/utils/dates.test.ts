import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  addDays,
  addMonths,
  canonicalLocale,
  clamp,
  dateFormatter,
  dayOfWeek,
  daysInMonth,
  endOfWeek,
  isIsoDate,
  datePattern,
  monthWeeks,
  numericFormatter,
  parseDate,
  startOfWeek,
  today,
  weekStartFor,
} from './dates';

/*
 * These run under several TZ values (see the `test:dates` script and CI):
 * every expectation is a fixed string, so a helper that leaked the machine's
 * time zone would shift a result by a day somewhere.
 */
describe(`date helpers (TZ=${process.env.TZ ?? 'unset'})`, () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('knows leap years', () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2000, 2)).toBe(29);
    expect(daysInMonth(1900, 2)).toBe(28);
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
    expect(isIsoDate('2024-02-29')).toBe(true);
    expect(isIsoDate('2026-02-29')).toBe(false);
  });

  it('rolls days over months and years in both directions', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
    expect(addDays('2026-03-01', -7)).toBe('2026-02-22');
  });

  it('does not lose or repeat a day across daylight saving changes', () => {
    // Europe and North America change clocks on these dates.
    expect(addDays('2026-03-28', 1)).toBe('2026-03-29');
    expect(addDays('2026-03-29', 1)).toBe('2026-03-30');
    expect(addDays('2026-03-08', 1)).toBe('2026-03-09');
    expect(addDays('2026-10-25', 1)).toBe('2026-10-26');
    expect(addDays('2026-11-01', 1)).toBe('2026-11-02');
    expect(addDays('2026-11-02', -1)).toBe('2026-11-01');
  });

  it('moves by months, keeping the day or using the last day of a shorter month', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2024-01-31', 1)).toBe('2024-02-29');
    expect(addMonths('2026-03-31', -1)).toBe('2026-02-28');
    expect(addMonths('2026-05-31', 1)).toBe('2026-06-30');
    expect(addMonths('2026-11-24', 1)).toBe('2026-12-24');
    expect(addMonths('2026-12-15', 1)).toBe('2027-01-15');
    expect(addMonths('2027-01-15', -1)).toBe('2026-12-15');
    expect(addMonths('2024-02-29', 12)).toBe('2025-02-28');
    expect(addMonths('2024-02-29', -12)).toBe('2023-02-28');
  });

  it('clamps to min and max, either of which may be missing', () => {
    expect(clamp('2026-11-05', '2026-11-10', '2026-11-20')).toBe('2026-11-10');
    expect(clamp('2026-11-25', '2026-11-10', '2026-11-20')).toBe('2026-11-20');
    expect(clamp('2026-11-15', '2026-11-10', '2026-11-20')).toBe('2026-11-15');
    expect(clamp('1999-01-01', undefined, '2026-11-20')).toBe('1999-01-01');
    expect(clamp('2999-01-01', '2026-11-10')).toBe('2999-01-01');
  });

  it('validates ISO dates strictly', () => {
    expect(isIsoDate('2026-11-24')).toBe(true);
    expect(isIsoDate('2026-13-01')).toBe(false);
    expect(isIsoDate('2026-11-31')).toBe(false);
    expect(isIsoDate('2026-1-5')).toBe(false);
    expect(isIsoDate('24/11/2026')).toBe(false);
    expect(isIsoDate('')).toBe(false);
  });

  it('handles years below 100 as themselves, not as 19xx', () => {
    expect(addDays('0099-12-31', 1)).toBe('0100-01-01');
    expect(dayOfWeek('0001-01-01')).toBe(1);
  });

  it('finds the weekday and the week around a date', () => {
    expect(dayOfWeek('2026-11-24')).toBe(2);
    expect(startOfWeek('2026-11-24', 1)).toBe('2026-11-23');
    expect(endOfWeek('2026-11-24', 1)).toBe('2026-11-29');
    expect(startOfWeek('2026-11-24', 0)).toBe('2026-11-22');
    expect(endOfWeek('2026-11-24', 0)).toBe('2026-11-28');
    expect(startOfWeek('2026-11-24', 6)).toBe('2026-11-21');
    // Across a month and a year boundary.
    expect(startOfWeek('2027-01-01', 1)).toBe('2026-12-28');
    expect(endOfWeek('2026-12-30', 1)).toBe('2027-01-03');
  });

  it('lays a month out in weeks, with empty cells for the neighbouring months', () => {
    const weeks = monthWeeks('2026-11', 1);
    // 1 November 2026 is a Sunday: six empty cells before it when weeks start on Monday.
    expect(weeks[0]).toEqual([null, null, null, null, null, null, '2026-11-01']);
    expect(weeks).toHaveLength(6);
    expect(weeks.at(-1)).toEqual(['2026-11-30', null, null, null, null, null, null]);

    const sundayFirst = monthWeeks('2026-11', 0);
    expect(sundayFirst[0]?.[0]).toBe('2026-11-01');
    expect(sundayFirst).toHaveLength(5);
    // February 2026 starts on a Sunday and has 28 days: four full weeks.
    expect(monthWeeks('2026-02', 0)).toHaveLength(4);
  });

  it('reads the first day of the week from the locale', () => {
    expect(weekStartFor('en-US')).toBe(0);
    expect(weekStartFor('en-GB')).toBe(1);
    expect(weekStartFor('ar')).toBe(6);
    expect(weekStartFor('de')).toBe(1);
  });

  it('falls back to Monday when the locale is not valid', () => {
    expect(weekStartFor('not a locale')).toBe(1);
  });

  it('formats in the Gregorian calendar and never shows the day before', () => {
    expect(dateFormatter('en-GB', { dateStyle: 'long' })('2026-11-24')).toBe('24 November 2026');
    expect(dateFormatter('en-US', { dateStyle: 'long' })('2026-01-01')).toBe('January 1, 2026');
    // Persian defaults to its own calendar; the year must still be 2026.
    expect(dateFormatter('fa-u-nu-latn', { year: 'numeric' })('2026-11-24')).toContain('2026');
  });

  it('reads today from the local clock, whatever the UTC date is', () => {
    vi.useFakeTimers();
    // 23:30 local time on 24 November: in far-east or far-west zones UTC is on another day.
    vi.setSystemTime(new Date(2026, 10, 24, 23, 30));
    expect(today()).toBe('2026-11-24');
    vi.setSystemTime(new Date(2026, 10, 24, 0, 15));
    expect(today()).toBe('2026-11-24');
  });

  it('canonicalises locale tags and rejects invalid ones', () => {
    expect(canonicalLocale('EN-gb')).toBe('en-GB');
    expect(canonicalLocale('en_US')).toBeUndefined();
    expect(canonicalLocale('')).toBeUndefined();
    expect(canonicalLocale(null)).toBeUndefined();
  });
  describe('typed dates', () => {
    it.each([
      ['en-US', '11/24/2026'],
      ['en-US', '11-24-2026'],
      ['en-US', '11.24.26'],
      ['en-GB', '24/11/2026'],
      ['en-GB', '24 11 2026'],
      ['de', '24.11.2026'],
      ['de', '24.11.2026.'],
      ['ar', '٢٤/١١/٢٠٢٦'],
      ['en-US', '2026-11-24'],
      ['en-GB', '2026-11-24'],
      ['de', '2026-11-24'],
      ['en-GB', '2026/11/24'],
    ])('reads %s "%s" as 2026-11-24', (locale, text) => {
      expect(parseDate(text, locale)).toBe('2026-11-24');
    });

    it('reads one or two digit days and months in the locale order', () => {
      expect(parseDate('1/2/2027', 'en-US')).toBe('2027-01-02');
      expect(parseDate('1/2/2027', 'en-GB')).toBe('2027-02-01');
      expect(parseDate('1.2.2027', 'de')).toBe('2027-02-01');
      expect(parseDate('2027-2-1', 'en-US')).toBe('2027-02-01');
    });

    it('rejects text that is not a real date', () => {
      for (const text of [
        '',
        'tomorrow',
        '24/11',
        '31/02/2026',
        '29/02/2026',
        '13/13/2026',
        '24/11/202',
        '1/2/3/4',
        '123/1/2026',
      ]) {
        expect(parseDate(text, 'en-GB')).toBeUndefined();
      }
      expect(parseDate('29/02/2024', 'en-GB')).toBe('2024-02-29');
    });

    it('derives the hint pattern and the normalised format from the locale', () => {
      expect(datePattern('en-US')).toBe('MM/DD/YYYY');
      expect(datePattern('en-GB')).toBe('DD/MM/YYYY');
      expect(datePattern('de')).toBe('DD.MM.YYYY');
      // No invisible bidi marks in the Arabic pattern.
      expect(datePattern('ar')).toBe('DD/MM/YYYY');
      expect(numericFormatter('en-US')('2026-01-05')).toBe('01/05/2026');
      expect(numericFormatter('de')('2026-01-05')).toBe('05.01.2026');
    });

    it('round-trips its own format in every locale tested', () => {
      for (const locale of ['en-US', 'en-GB', 'de', 'ar', 'ar-EG', 'fr', 'ja']) {
        expect(parseDate(numericFormatter(locale)('2026-12-31'), locale)).toBe('2026-12-31');
      }
    });
  });
});

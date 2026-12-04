---
'@oyinbayode/keyline': minor
---

Add `Calendar` (`@oyinbayode/keyline/calendar`), a month grid for choosing one date following the grid in the WAI-ARIA APG Date Picker Dialog example: `Calendar.Root`, `Header`, `Heading`, `PrevButton`, `NextButton` and `Grid`. Dates are ISO `YYYY-MM-DD` strings and the arithmetic never depends on the time zone. The grid is a `<table role="grid">` with one tab stop; arrow keys, Home, End, Page Up and Page Down (with Shift, by year) move focus, which follows into the new month, and the month heading is announced once. `min`, `max` and `isDateUnavailable` keep days reachable but unavailable, and `locale` and `weekStartsOn` default to the page's `lang` and the locale's week.

---
'@oyinbayode/keyline': patch
---

Calendar and DatePicker: every day button now has `aria-pressed` (`true` on the chosen day), and today's name starts with the locale's word for today ("Today, Wednesday, 25 November 2026"), from `Intl.RelativeTimeFormat`. Orca in Firefox did not read `aria-selected` on the cell around the focused day or `aria-current` on today, so the chosen day, a newly chosen day and today were never announced. `aria-selected` on the cell and `aria-current="date"` on today stay.

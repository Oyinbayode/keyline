---
'@oyinbayode/keyline': minor
---

Add `DatePicker` (`@oyinbayode/keyline/date-picker`), following the WAI-ARIA APG Date Picker Dialog pattern: `DatePicker.Root`, `Label`, `Input`, `Trigger` and `Content`, with a `Calendar` inside. The input is a plain text field that reads dates typed in the locale's numeric format (any common separator, ISO always), shows the format as a hint, and keeps invalid text with `aria-invalid` and a plain-language message. The trigger names the chosen date, and the calendar opens in an auto native popover with focus on the chosen day, Tab cycling inside, and Esc returning focus without closing a surrounding dialog. Values are ISO `YYYY-MM-DD` strings, and `name` submits one with a form.

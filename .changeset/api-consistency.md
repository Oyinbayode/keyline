---
'@oyinbayode/keyline': minor
---

Make the API consistent across components before 1.0. `Combobox.Root` and `DatePicker.Root` take `defaultOpen`. `Menu.CheckboxItem` takes `defaultChecked` and `Menu.RadioGroup` takes `defaultValue`, so both work controlled or uncontrolled. `Calendar.Root` takes `disabled`: the grid, its days and the month buttons are announced as disabled, days stay focusable, and neither the date nor the month can change. `Combobox.Root` takes `required`, checked by native form validation, and in a form Enter with no active option settles the typed text before the form submits. `Combobox.Content` takes `side` and `align`. `Combobox` and `DatePicker` warn in development when their input has no accessible name. Calendar's month button prop types are exported as `CalendarPrevButtonProps` and `CalendarNextButtonProps`. The toast action option type is renamed `ToastActionOptions`; `ToastAction` stays as a deprecated alias.

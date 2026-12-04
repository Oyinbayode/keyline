# @oyinbayode/keyline

## 1.0.0

### Major Changes

- cfa708b: Keyline 1.0. The public API is now stable and follows semantic versioning: breaking changes only arrive in a major release. This release adds `Menu`, `Combobox`, `Calendar` and `DatePicker` to `Switch`, `Tabs`, `Dialog` and `Toast`, and makes props consistent across all eight. `ToastAction` is deprecated in favour of `ToastActionOptions` and still works.

### Minor Changes

- 0477592: Make the API consistent across components before 1.0. `Combobox.Root` and `DatePicker.Root` take `defaultOpen`. `Menu.CheckboxItem` takes `defaultChecked` and `Menu.RadioGroup` takes `defaultValue`, so both work controlled or uncontrolled. `Calendar.Root` takes `disabled`: the grid, its days and the month buttons are announced as disabled, days stay focusable, and neither the date nor the month can change. `Combobox.Root` takes `required`, checked by native form validation, and in a form Enter with no active option settles the typed text before the form submits. `Combobox.Content` takes `side` and `align`. `Combobox` and `DatePicker` warn in development when their input has no accessible name. Calendar's month button prop types are exported as `CalendarPrevButtonProps` and `CalendarNextButtonProps`. The toast action option type is renamed `ToastActionOptions`; `ToastAction` stays as a deprecated alias.
- b604f47: Add `Calendar` (`@oyinbayode/keyline/calendar`), a month grid for choosing one date following the grid in the WAI-ARIA APG Date Picker Dialog example: `Calendar.Root`, `Header`, `Heading`, `PrevButton`, `NextButton` and `Grid`. Dates are ISO `YYYY-MM-DD` strings and the arithmetic never depends on the time zone. The grid is a `<table role="grid">` with one tab stop; arrow keys, Home, End, Page Up and Page Down (with Shift, by year) move focus, which follows into the new month, and the month heading is announced once. `min`, `max` and `isDateUnavailable` keep days reachable but unavailable, and `locale` and `weekStartsOn` default to the page's `lang` and the locale's week.
- 9b7c62e: Add `Combobox` (`@oyinbayode/keyline/combobox`), an editable combobox with list autocomplete following the WAI-ARIA APG Combobox pattern: `Combobox.Root`, `Label`, `Input`, `Trigger`, `Content`, `Option`, `Group`, `GroupLabel` and `Empty`. Focus stays in the input with `aria-activedescendant`, nothing is chosen until the user moves to an option, the result count is announced once typing settles (`resultsMessage` localises it), and the default filter ignores case and accents. The list is a manual native popover anchored to the input, and `name` submits the chosen value with a form.
- 3d8dce4: Add `DatePicker` (`@oyinbayode/keyline/date-picker`), following the WAI-ARIA APG Date Picker Dialog pattern: `DatePicker.Root`, `Label`, `Input`, `Trigger` and `Content`, with a `Calendar` inside. The input is a plain text field that reads dates typed in the locale's numeric format (any common separator, ISO always), shows the format as a hint, and keeps invalid text with `aria-invalid` and a plain-language message. The trigger names the chosen date, and the calendar opens in an auto native popover with focus on the chosen day, Tab cycling inside, and Esc returning focus without closing a surrounding dialog. Values are ISO `YYYY-MM-DD` strings, and `name` submits one with a form.
- 5aa7388: Add `Menu` (`@oyinbayode/keyline/menu`), following the WAI-ARIA APG Menu Button pattern: `Menu.Root`, `Trigger`, `Content`, `Item` (with `onSelect` and `shortcut`), `CheckboxItem`, `RadioGroup`, `RadioItem`, `Group`, `Label` and `Separator`. The menu is a native popover anchored to its trigger with CSS anchor positioning (a measured placement where that is missing), so it needs no portal and works inside a modal `Dialog`. New primitives: `useAnchoredPopover` and `useTypeahead`.

### Patch Changes

- b148ac9: Calendar and DatePicker: every day button now has `aria-pressed` (`true` on the chosen day), and today's name starts with the locale's word for today ("Today, Wednesday, 25 November 2026"), from `Intl.RelativeTimeFormat`. Orca in Firefox did not read `aria-selected` on the cell around the focused day or `aria-current` on today, so the chosen day, a newly chosen day and today were never announced. `aria-selected` on the cell and `aria-current="date"` on today stay.
- 6490244: Fix `DatePicker` in Firefox: pressing Enter in the input inside a form now submits the date that Enter commits, and invalid text blocks the submission with its message. Firefox submitted the form before the committed value and validity reached the inputs.
- 5393ca3: Toast and Combobox: state `aria-live` explicitly on their live regions. Orca in Firefox did not announce danger toasts, because it ignores the implicit `aria-live` of `role="alert"`.

## 0.2.0

### Minor Changes

- 2473f52: Add `Dialog` (`Dialog.Root`, `Dialog.Trigger`, `Dialog.Content`, `Dialog.Title`, `Dialog.Description`, `Dialog.Close`), a modal dialog following the WAI-ARIA APG Dialog (Modal) pattern and built on the native `<dialog>` element with `showModal()`. React state and the element stay in sync (Esc and browser-initiated closes report through `onOpenChange`, and a controlled parent can refuse), focus goes to `initialFocus` or the first tabbable element and returns on close, backdrop clicks ignore text drags, page scroll is locked without layout shift, and nested dialogs close one at a time. Available from `@oyinbayode/keyline` and `@oyinbayode/keyline/dialog`.
- 65888f3: State without stripes. Vertical `Tabs` mark the selected tab with a 2px keyline under the label (a new inner `span.kl-tab-label`) instead of a bar down one side, and separate the list from the panel with space instead of a divider. Toasts drop the coloured inline-start border for an even 1px border, a slug line (tone icon, tone name, and PAUSED or HELD) and a 1px fuse that burns down with the countdown, pauses with it, and stays still under reduced motion. New `ToastProvider` props `toneLabels`, `pausedLabel` and `heldLabel` localise those words. New tokens `--kl-success-text`, `--kl-warning-text` and `--kl-danger-text` give the status colours 4.5:1 as text.
- c9b9cc4: Add `Tabs` (`Tabs.Root`, `Tabs.List`, `Tabs.Tab`, `Tabs.Panel`), following the WAI-ARIA APG Tabs pattern: roving tabindex, arrow keys that follow reading direction, automatic and manual activation, selection that falls back when the selected tab is disabled or removed, and a forced-colours-safe selected keyline. Available from `@oyinbayode/keyline` and `@oyinbayode/keyline/tabs`. Also adds the `useRovingFocus` primitive to `@oyinbayode/keyline/primitives`.
- 3110805: Add `ToastProvider`, `useToast()` and the `Toast` parts (`Toast.Root`, `Toast.Title`, `Toast.Description`, `Toast.Action`, `Toast.Close`). Toasts never take focus and are announced exactly once through two persistent live regions (polite, and assertive for `danger`). Timers have a 5-second minimum and pause on hover, focus, and a hidden or blurred window; toasts with an action never time out. The notifications landmark is reachable with F8, queues above `limit`, and moves into the topmost open Keyline `Dialog` so it is never made inert. Available from `@oyinbayode/keyline` and `@oyinbayode/keyline/toast`.

## 0.1.0

### Minor Changes

- 9014c1f: Design tokens: 12-step `--kl-slate-*` and `--kl-blue-*` scales declared with `light-dark()`, plus `--kl-success`, `--kl-warning`, and `--kl-danger`. The `--kl-color-*` aliases keep working and now point at scale steps. New tokens for space 5–8, radius `lg` and `xl`, `--kl-shadow-raised` and `--kl-shadow-floating`, a double `--kl-focus-ring`, `--kl-duration-slow`, `--kl-ease`, and `--kl-ease-spring` (`--kl-easing` and `--kl-font-family-mono` remain as aliases). `--kl-font-family` is now `inherit`: components take the page's font instead of a system stack. `--kl-radius-md` changes from 8px to 6px.
  
  Switch is restyled on the scales: 1px border, 16px thumb on a spring easing, colour-only disabled state, and the double focus ring. Behaviour, markup, and props are unchanged.
  
  Fixes a `ReferenceError` when the ESM build is loaded unbundled in a browser with no `process` global.

## 0.0.1

### Patch Changes

- a535a5b: First release: `Switch` (WAI-ARIA APG switch pattern, controlled and uncontrolled, form support), the `useControllableState`, `useId`, `Portal`, and `FocusScope` primitives, and a token-driven stylesheet with light and dark themes, reduced-motion, forced-colours, and right-to-left support.

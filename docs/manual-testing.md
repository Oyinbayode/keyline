# Manual screen reader testing

Automated checks (axe, Playwright, the Guidepup virtual screen reader) prove the accessibility tree is right. They do not prove a person can use the component with a real screen reader. This file records what a person actually ran.

Use the "Keyboard test fixture" story for each component (Storybook: Components → <name> → Keyboard test fixture). Record the exact versions; screen reader behaviour changes between releases.

## Switch

Steps (from the Switch docs page):

1. Tab to "Wi-Fi". Expect the role (switch / toggle), the name "Wi-Fi", and the state "off" / "not checked".
2. Press Space. Expect the new state "on" / "checked" to be announced without moving focus.
3. Press Enter. Expect "off" / "not checked".
4. Tab again. Expect focus to skip "Airplane mode" and land on "After".
5. Browse mode (Orca: arrow keys; TalkBack: swipe right). Expect "Airplane mode" to be read as a disabled switch.
6. TalkBack: double-tap "Wi-Fi". Expect it to toggle and announce the new state.
7. Visual: focus ring visible in both light and dark themes.

| Screen reader  | Browser     | OS           | Date       | Keyline version | Result  | What was announced / notes                                                                                                                                                                    |
| -------------- | ----------- | ------------ | ---------- | --------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Orca 46.1      | Firefox 158 | Ubuntu 24.04 | 2026-11-20 | 0.2.0           | Pass    | Steps 1–5 matched: switch role, name "Wi-Fi" and off state announced; Space and Enter announced the new state; Tab skipped the disabled switch; browse mode read "Airplane mode" as disabled. |
| TalkBack _x.y_ | Chrome _x_  | Android _x_  |            | 0.0.1           | Pending |                                                                                                                                                                                               |

When a row passes, change the matching "Manual" row in `src/components/switch/switch.mdx` from `pending` to `pass` and note anything surprising under "Known limitations".

## Tabs

Steps (from the Tabs docs page), against Components → Tabs → Keyboard test fixture:

1. Tab from "Before" into the first list. Expect "Settings" with a tab-list role, then "Account", tab, selected, 1 of 3.
2. Press Right Arrow. Expect focus to skip the disabled "Password" and announce "Billing", selected, 3 of 3.
3. Press Tab. Expect the Billing panel to be announced by name ("Billing", tab panel) and its text read next.
4. Browse mode (Orca: Down Arrow; TalkBack: swipe right) past the panel. Expect the Account and Password panel text never to be read.
5. In "Manual settings", press Right Arrow. Expect "Password", not selected. Press Enter. Expect "selected".
6. In "Vertical settings", press Down Arrow. Expect the next tab; Right Arrow should do nothing.
7. TalkBack: double-tap "Billing" in the first list. Expect it to become selected and its panel to show.
8. Visual: focus ring and the selected keyline visible in both light and dark themes.

| Screen reader  | Browser     | OS           | Date       | Keyline version | Result  | What was announced / notes                                                                                                                                                                                                                                                                                            |
| -------------- | ----------- | ------------ | ---------- | --------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Orca 46.1      | Firefox 158 | Ubuntu 24.04 | 2026-11-20 | 0.2.0           | Pass    | Steps 1–6 matched: tab list named "Settings"; tabs announced with selected state and position; Right Arrow skipped the disabled tab; the panel was announced by name; hidden panels were not read in browse mode; manual activation selected on Enter; the vertical list moved on Down Arrow and ignored Right Arrow. |
| TalkBack _x.y_ | Chrome _x_  | Android _x_  |            | 0.2.0           | Pending |                                                                                                                                                                                                                                                                                                                       |

When a row passes, change the matching "Manual" row in `src/components/tabs/tabs.mdx` from `pending` to `pass`.

## Combobox

Steps (from the Combobox docs page), against Components → Combobox → Keyboard test fixture:

1. Tab from "Before" into "Country". Expect "Country", combobox (or "edit, has autocomplete"), collapsed.
2. Type "cura" and wait. Expect "1 result" once, not a count per letter.
3. Press Down Arrow. Expect "Curaçao" to be read, with the caret still in the input.
4. Press Enter. Expect the input to read "Curaçao" and the list to close.
5. Clear the input, type "egy", press Down Arrow. Expect "Egypt", unavailable or dimmed; Enter does nothing.
6. Type "zz" and wait. Expect "No results".
7. Press Esc twice. Expect the list to close, then the text to clear.
8. TalkBack: type in the input, then swipe to the suggestions and double-tap one. Expect it to fill the input.
9. Visual: the active fill, the underline under the match, the tick on the chosen option and the disabled option are clear in both light and dark themes.

| Screen reader  | Browser     | OS             | Date | Keyline version | Result  | What was announced / notes |
| -------------- | ----------- | -------------- | ---- | --------------- | ------- | -------------------------- |
| Orca _x.y_     | Firefox _x_ | Linux _distro_ |      | 0.3.0           | Pending |                            |
| TalkBack _x.y_ | Chrome _x_  | Android _x_    |      | 0.3.0           | Pending |                            |

When a row passes, change the matching "Manual" row in `src/components/combobox/combobox.mdx` from `pending` to `pass`.

## Calendar

Steps (from the Calendar docs page), against Components → Calendar → Keyboard test fixture:

1. Tab from "Before" past the month buttons into the grid. Expect "Tuesday, 24 November 2026", "pressed" (or selected), and the grid or table named "November 2026".
2. Press Right Arrow. Expect "Wednesday, 25 November 2026", not pressed. On today's date (Page Down to the current month, then arrows), expect "Today" in front of the date, as in "Today, Friday, 4 December 2026"; Orca may also say "current date". The fixture marks the real today, so the 25th is only today on 25 November 2026.
3. Press Right Arrow. Expect the 26th announced as unavailable or dimmed; Enter does nothing.
4. Press Page Down. Expect the new day, then "December 2026" once.
5. Press Enter. Expect "pressed" to confirm the day was chosen.
6. TalkBack: swipe through the grid and double-tap a day. Expect it to be chosen.
7. Visual: the chosen fill, today's crop marks (also on the chosen day) and the keyboard ring are clear in both light and dark themes.

| Screen reader  | Browser     | OS             | Date | Keyline version | Result  | What was announced / notes |
| -------------- | ----------- | -------------- | ---- | --------------- | ------- | -------------------------- |
| Orca _x.y_     | Firefox _x_ | Linux _distro_ |      | 0.4.0           | Pending |                            |
| TalkBack _x.y_ | Chrome _x_  | Android _x_    |      | 0.4.0           | Pending |                            |

When a row passes, change the matching "Manual" row in `src/components/calendar/calendar.mdx` from `pending` to `pass`.

## Date picker

Steps (from the Date picker docs page), against Components → Date picker → Keyboard test fixture:

1. Tab from "Before" to "Date of departure". Expect the label, an edit field, and "Format: DD/MM/YYYY".
2. Type "31/02/2026" and press Tab. Expect the error message once, and the field announced as invalid when you come back to it.
3. Fix it to "24/11/2026" and Tab to the button. Expect "Change date, 24 November 2026".
4. Press Enter. Expect a dialog named "Choose date" and "Tuesday, 24 November 2026", pressed.
5. Press Page Down, then Enter. Expect "Change date, 24 December 2026" with focus back on the button. Choosing closes the dialog, so the day's new pressed state is not heard.
6. Open it again and move to today's date. Expect "Today" in front of the date, as in "Today, Friday, 4 December 2026"; Orca may also say "current date".
7. Press Esc. Expect focus back on the button and the date unchanged.
8. TalkBack: double-tap the button, swipe to a day, double-tap it. Expect the field to fill.
9. Visual: hint, error, invalid border, dialog surface, chosen day, today's marks and the ring are clear in both light and dark themes.

| Screen reader  | Browser     | OS             | Date | Keyline version | Result  | What was announced / notes |
| -------------- | ----------- | -------------- | ---- | --------------- | ------- | -------------------------- |
| Orca _x.y_     | Firefox _x_ | Linux _distro_ |      | 0.4.0           | Pending |                            |
| TalkBack _x.y_ | Chrome _x_  | Android _x_    |      | 0.4.0           | Pending |                            |

When a row passes, change the matching "Manual" row in `src/components/date-picker/date-picker.mdx` from `pending` to `pass`.

## Dialog

Steps (from the Dialog docs page), against Components → Dialog → Keyboard test fixture:

1. Tab to "Open form". Expect a button that says it opens a dialog (Orca: "has popup"; TalkBack may not say it).
2. Press Enter. Expect "Form dialog", dialog, and focus on the "Name" field.
3. Browse mode (Orca: arrow keys, including past the end; TalkBack: swipe left and right). Expect never to reach "Before", "After" or anything else behind the dialog.
4. Press Esc. Expect the dialog to close and "Open form" to be announced again.
5. Open the form, then "Open nested", then press Esc. Expect only the nested dialog to close and focus on "Open nested".
6. Open "Open text-only". Expect the alert's text to be read, with focus on the dialog itself.
7. TalkBack: open the form and use the back gesture. Expect it to close the dialog and return to "Open form".
8. Visual: the dialog surface, its border and the backdrop are clear in both light and dark themes.

| Screen reader  | Browser     | OS             | Date | Keyline version | Result  | What was announced / notes |
| -------------- | ----------- | -------------- | ---- | --------------- | ------- | -------------------------- |
| Orca _x.y_     | Firefox _x_ | Linux _distro_ |      | 0.2.0           | Pending |                            |
| TalkBack _x.y_ | Chrome _x_  | Android _x_    |      | 0.2.0           | Pending |                            |

When a row passes, change the matching "Manual" row in `src/components/dialog/dialog.mdx` from `pending` to `pass`.

## Menu

Steps (from the Menu docs page), against Components → Menu → Keyboard test fixture:

1. Tab from "Before" to "Actions". Expect a button that says it has a popup menu and is collapsed.
2. Press Enter. Expect "Actions", menu, and "New file" with its shortcut.
3. Press Down Arrow twice. Expect "Save", announced as unavailable or dimmed. Press Enter: nothing happens.
4. Type D twice. Expect "Duplicate", then "Delete".
5. Press Esc. Expect the menu to close and "Actions", collapsed, to be announced.
6. Open "Format". Press Space on "Wrap lines". Expect "checked" without the menu closing.
7. Arrow to "Large" and press Enter. Expect it to be announced as checked, in a group named "Text size".
8. TalkBack: double-tap "Actions", swipe through the items, double-tap "Duplicate". Expect the menu to close and "Last action: Duplicate" below.
9. Visual: the active item fill, the tick and dot, and the disabled item are clear in both light and dark themes.

| Screen reader  | Browser     | OS             | Date | Keyline version | Result  | What was announced / notes |
| -------------- | ----------- | -------------- | ---- | --------------- | ------- | -------------------------- |
| Orca _x.y_     | Firefox _x_ | Linux _distro_ |      | 0.3.0           | Pending |                            |
| TalkBack _x.y_ | Chrome _x_  | Android _x_    |      | 0.3.0           | Pending |                            |

When a row passes, change the matching "Manual" row in `src/components/menu/menu.mdx` from `pending` to `pass`.

## Toast

Steps (from the Toast docs page), against Components → Toast → Keyboard test fixture:

1. Activate "Show neutral". Expect "Draft saved" to be read once, and focus to stay on the button.
2. Activate "Show danger". Expect "Error: Upload failed" to interrupt whatever was being read.
3. Activate "Show in half a second", then type in "Message". Expect the announcement without the caret leaving the field.
4. Press F8. Expect "Notifications (F8)", region; Tab to reach "Dismiss: …".
5. Press Esc on a toast. Expect it to go and focus to move to the next toast, or back to "Message".
6. Open "Open settings", then "Save settings". Expect "Success: Settings saved" to be read while the dialog is open, and its "Dismiss" button to work.
7. TalkBack: swipe to the toast list. Expect the toasts to be readable and the timer to wait while one is focused.
8. Visual: slug lines, icon shapes, PAUSED / HELD and the fuse readable in both light and dark themes.

| Screen reader  | Browser     | OS             | Date | Keyline version | Result  | What was announced / notes |
| -------------- | ----------- | -------------- | ---- | --------------- | ------- | -------------------------- |
| Orca _x.y_     | Firefox _x_ | Linux _distro_ |      | 0.2.0           | Pending |                            |
| TalkBack _x.y_ | Chrome _x_  | Android _x_    |      | 0.2.0           | Pending |                            |

When a row passes, change the matching "Manual" row in `src/components/toast/toast.mdx` from `pending` to `pass`.

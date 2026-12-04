# Manual screen reader passes: quickstart

A guide for running every pending manual pass in two sittings: one Orca + Firefox session for six components, and one TalkBack + Chrome session for all eight. It covers the steps that matter most for each component. The full checklists, and the tables where results are recorded, are in [manual-testing.md](manual-testing.md).

Pending as of 2026-12-04:

| Session           | Components                                                                                  |
| ----------------- | ------------------------------------------------------------------------------------------- |
| Orca + Firefox    | Dialog, Toast, Menu, Combobox, Calendar, Date picker (Switch and Tabs passed on 2026-11-20) |
| TalkBack + Chrome | Switch, Tabs, Dialog, Toast, Menu, Combobox, Calendar, Date picker                          |

## Before you start

- **Fixture URLs.** Each component has a "Keyboard test fixture" story on the deployed docs site. The links below open the story on its own, without the Storybook sidebar and toolbar, which keeps the screen reader on the fixture. Add `&globals=theme:light` to a URL for the light theme; the default is dark.
- **Which code you are testing.** The docs site is built from `main` on every push. Note the short commit of `main` (`git log -1 --format=%h origin/main`) and the `version` in `package.json`, and record both.
- **Write down what you hear** as you go, in your own words. Quote announcements where you can.

## Orca + Firefox

### Start and stop Orca

- Start: <kbd>Super</kbd> + <kbd>Alt</kbd> + <kbd>S</kbd> on GNOME, or run `orca` in a terminal.
- Stop: <kbd>Super</kbd> + <kbd>Alt</kbd> + <kbd>S</kbd> again, or <kbd>Orca</kbd> + <kbd>Q</kbd>. The Orca key is <kbd>Insert</kbd> in the desktop layout and <kbd>Caps Lock</kbd> in the laptop layout.
- Browse mode and focus mode: <kbd>Orca</kbd> + <kbd>A</kbd> switches between them in Firefox. Arrow keys read line by line in browse mode.
- Versions: `orca --version`, `firefox --version`, and `lsb_release -d` for the distribution.

### 1. Dialog

[Fixture](https://oyinbayode.github.io/keyline/iframe.html?id=components-dialog--keyboard-fixture&viewMode=story)

1. Tab to "Open form". Listen for a button that has a popup.
2. Press <kbd>Enter</kbd>. Listen for "Form dialog", dialog, then the "Name" field.
3. Switch to browse mode and arrow past the end of the dialog. Listen for: nothing from "Before", "After" or anything else behind the dialog.
4. Press <kbd>Esc</kbd>. Listen for "Open form" again.
5. Open the form, then "Open nested", then press <kbd>Esc</kbd>. Listen for "Open nested": only the nested dialog closed.
6. Open "Open text-only". Listen for the alert's text, with focus on the dialog itself.

### 2. Toast

[Fixture](https://oyinbayode.github.io/keyline/iframe.html?id=components-toast--keyboard-fixture&viewMode=story)

1. Activate "Show neutral". Listen for "Draft saved" once, and for focus to stay on the button.
2. Activate "Show danger" while Orca is still reading. Listen for "Error: Upload failed" interrupting it.
3. Activate "Show in half a second", then type in "Message". Listen for "Arrived while typing" while the caret stays in the field.
4. Press <kbd>F8</kbd>. Listen for "Notifications (F8)", region. Tab to "Dismiss: …" and press <kbd>Esc</kbd>. Listen for focus moving to the next toast, or back to "Message".
5. Open "Open settings", then "Save settings". Listen for "Success: Settings saved" while the dialog is open, and check its "Dismiss" button works.

### 3. Menu

[Fixture](https://oyinbayode.github.io/keyline/iframe.html?id=components-menu--keyboard-fixture&viewMode=story)

1. Tab to "Actions". Listen for a menu button, collapsed.
2. Press <kbd>Enter</kbd>. Listen for "Actions", menu, then "New file" with its shortcut.
3. Press <kbd>Down Arrow</kbd> twice. Listen for "Save" as unavailable or dimmed. <kbd>Enter</kbd> does nothing.
4. Type <kbd>D</kbd> twice. Listen for "Duplicate", then "Delete".
5. Press <kbd>Esc</kbd>. Listen for "Actions", collapsed.
6. Open "Format", press <kbd>Space</kbd> on "Wrap lines". Listen for "checked" with the menu still open. Arrow to "Large" and press <kbd>Enter</kbd>; listen for it as checked, in a group named "Text size".

### 4. Combobox

[Fixture](https://oyinbayode.github.io/keyline/iframe.html?id=components-combobox--keyboard-fixture&viewMode=story)

1. Tab to "Country". Listen for "Country", combobox or "edit, has autocomplete", collapsed.
2. Type "cura" and wait. Listen for "1 result" once, not a count per letter.
3. Press <kbd>Down Arrow</kbd>. Listen for "Curaçao", with the caret still in the field.
4. Press <kbd>Enter</kbd>. Listen for the field reading "Curaçao" and the list closing.
5. Clear the field, type "egy", press <kbd>Down Arrow</kbd>. Listen for "Egypt" as unavailable or dimmed. <kbd>Enter</kbd> does nothing.
6. Type "zz" and wait. Listen for "No results". Press <kbd>Esc</kbd> twice: the list closes, then the text clears.

### 5. Calendar

[Fixture](https://oyinbayode.github.io/keyline/iframe.html?id=components-calendar--keyboard-fixture&viewMode=story)

1. Tab from "Before" past the month buttons into the grid. Listen for "Tuesday, 24 November 2026" and "pressed", and a grid or table named "November 2026".
2. Press <kbd>Right Arrow</kbd>. Listen for "Wednesday, 25 November 2026" and "not pressed".
3. Press <kbd>Right Arrow</kbd> again. Listen for the 26th as unavailable or dimmed. <kbd>Enter</kbd> does nothing.
4. Press <kbd>Page Down</kbd>. Listen for the new day, then "December 2026" once, not twice.
5. Press <kbd>Enter</kbd>. Listen for "pressed", confirming the day was chosen.
6. Move to today's date: <kbd>Page Down</kbd> until the current month, then arrows. Listen for "Today" in front of the date, as in "Today, Friday, 4 December 2026" (Orca may also say "current date"). The fixture marks the real today, so the 25th is only today on 25 November 2026.

### 6. Date picker

[Fixture](https://oyinbayode.github.io/keyline/iframe.html?id=components-date-picker--keyboard-fixture&viewMode=story)

1. Tab to "Date of departure". Listen for the label, an edit field, and "Format: DD/MM/YYYY".
2. Type "31/02/2026" and press <kbd>Tab</kbd>. Listen for "Enter a date as DD/MM/YYYY, for example …" once. Shift+Tab back and listen for "invalid".
3. Change it to "24/11/2026" and Tab to the button. Listen for "Change date, 24 November 2026".
4. Press <kbd>Enter</kbd>. Listen for a dialog named "Choose date" and "Tuesday, 24 November 2026", "pressed".
5. Press <kbd>Page Down</kbd>, then <kbd>Enter</kbd>. Listen for "Change date, 24 December 2026" with focus back on the button. (Choosing closes the dialog, so the new "pressed" is not heard here.)
6. Open it again and move to today's date. Listen for "Today" in front of the date.
7. Open it again and press <kbd>Esc</kbd>. Listen for the button again, with the date unchanged.

## TalkBack + Chrome

### Start and stop TalkBack

- Start: Settings > Accessibility > TalkBack > Use TalkBack. If the volume key shortcut is on, hold both volume keys for 3 seconds instead.
- Stop: the same switch or shortcut. With TalkBack on, double-tap to activate the switch.
- Gestures: swipe right or left to move to the next or previous item, double-tap to activate, two-finger swipe to scroll.
- A transcript helps: TalkBack settings > Advanced settings > Developer settings > Display speech output shows each announcement on screen.
- Versions: TalkBack is listed as "Android Accessibility Suite" under Settings > Apps; Chrome under Settings > About Chrome; Android under Settings > About phone.

Open each fixture link in Chrome. The steps that matter most on a touch screen are swiping through the fixture and double-tapping.

### 1. Switch

[Fixture](https://oyinbayode.github.io/keyline/iframe.html?id=components-switch--keyboard-fixture&viewMode=story)

1. Swipe to "Wi-Fi". Listen for "Wi-Fi", switch, and off.
2. Double-tap. Listen for "on".
3. Swipe to "Airplane mode". Listen for it as a disabled switch.

### 2. Tabs

[Fixture](https://oyinbayode.github.io/keyline/iframe.html?id=components-tabs--keyboard-fixture&viewMode=story)

1. Swipe into the first tab list. Listen for "Account", tab, selected, 1 of 3.
2. Swipe to "Password". Listen for it as disabled.
3. Double-tap "Billing". Listen for "selected", then swipe on and listen for the Billing panel's text.
4. Swipe through the rest of the list. Listen for: no text from the Account or Password panels.

### 3. Dialog

[Fixture](https://oyinbayode.github.io/keyline/iframe.html?id=components-dialog--keyboard-fixture&viewMode=story)

1. Double-tap "Open form". Listen for "Form dialog" and the "Name" field.
2. Swipe left and right to both ends. Listen for: nothing from behind the dialog.
3. Use the back gesture. Listen for the dialog closing and "Open form".

### 4. Toast

[Fixture](https://oyinbayode.github.io/keyline/iframe.html?id=components-toast--keyboard-fixture&viewMode=story)

1. Double-tap "Show neutral". Listen for "Draft saved" once.
2. Double-tap "Show danger". Listen for "Error: Upload failed".
3. Double-tap "Show with action", then swipe to the toast list. Listen for "Archived" and an "Undo" button. This toast does not time out.
4. Show another neutral toast and swipe onto it. Note whether it stays while TalkBack's focus is on it. The timer pauses for keyboard focus and hover; whether TalkBack's focus counts as either is what this step finds out.

### 5. Menu

[Fixture](https://oyinbayode.github.io/keyline/iframe.html?id=components-menu--keyboard-fixture&viewMode=story)

1. Double-tap "Actions". Listen for a menu and "New file".
2. Swipe through the items. Listen for "Save" as disabled.
3. Double-tap "Duplicate". Listen for the menu closing, and find "Last action: Duplicate" below.

### 6. Combobox

[Fixture](https://oyinbayode.github.io/keyline/iframe.html?id=components-combobox--keyboard-fixture&viewMode=story)

1. Double-tap "Country" and type "cura" on the keyboard. Listen for "1 result".
2. Swipe to the suggestions. Listen for "Curaçao".
3. Double-tap it. Listen for the field now holding "Curaçao".

### 7. Calendar

[Fixture](https://oyinbayode.github.io/keyline/iframe.html?id=components-calendar--keyboard-fixture&viewMode=story)

1. Swipe into the grid. Listen for the month name and "Tuesday, 24 November 2026", selected or pressed.
2. Swipe to the 26th. Listen for it as unavailable or disabled.
3. Double-tap another day. Listen for it becoming selected or pressed.
4. Double-tap "Next month". Listen for "December 2026".

### 8. Date picker

[Fixture](https://oyinbayode.github.io/keyline/iframe.html?id=components-date-picker--keyboard-fixture&viewMode=story)

1. Swipe to "Date of departure". Listen for the label and "Format: DD/MM/YYYY".
2. Double-tap the "Choose date" button. Listen for a dialog named "Choose date".
3. Swipe to a day and double-tap it. Listen for the dialog closing and "Change date, …" with that date.
4. Double-tap the field and type a date on the on-screen keyboard. Note whether the keyboard offers the "/" character; mobile keyboards are otherwise untested.

## Recording a result

For each component and screen reader, in [manual-testing.md](manual-testing.md):

1. Replace the row's placeholders: screen reader and version, browser and version, OS and version, the date (YYYY-MM-DD), and the Keyline version or commit you tested.
2. Set Result to Pass or Fail. Fail if any step did not match, and say which.
3. Under "What was announced / notes", write what you heard, step by step, and anything surprising.

A pass also changes the same row in four other places, so they stay in step:

- the "Manual" row in the component's "What's tested" table, from `pending` to `pass`, with the versions in the Environment column;
- the "Screen readers" entry in the component page's datasheet;
- the matrix in `docs/accessibility.mdx`;
- the matrix under "Manual screen reader passes" in `README.md`.

A fail is a bug: open an issue with the steps and what was heard, and leave the docs as pending until it is fixed and passes.

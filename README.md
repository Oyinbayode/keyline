# Keyline

[![npm](https://img.shields.io/npm/v/@oyinbayode/keyline?style=flat-square&label=npm&color=1f56e0)](https://www.npmjs.com/package/@oyinbayode/keyline)
[![CI](https://img.shields.io/github/actions/workflow/status/Oyinbayode/keyline/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/Oyinbayode/keyline/actions/workflows/ci.yml)

Keyline is a React 19 + TypeScript library of eight interactive components, each built to its WAI-ARIA Authoring Practices (APG) pattern and tested from the keyboard and with screen readers.

[Docs and live examples](https://oyinbayode.github.io/keyline/) · [Accessibility statement](https://oyinbayode.github.io/keyline/?path=/docs/accessibility-statement--docs) · [npm](https://www.npmjs.com/package/@oyinbayode/keyline) · MIT

> **Release status.** npm has 0.2.0, which contains Switch, Tabs, Dialog and Toast. Menu, Combobox, Calendar and Date picker are on `main` and ship in the next release.

## The problem

A widget can look finished and still fail people who use a keyboard or a screen reader. Nobody using a mouse sees these failures, so they ship. Four that Keyline's tests check for:

- **A combobox that chooses for you.** A combobox that highlights the first match as you type lets <kbd>Enter</kbd> pick an option the user never moved to. Keyline highlights nothing until the user moves to an option. Test: `combobox.test.tsx`, "highlights nothing, so Enter does not choose an option the user never reached".
- **A menu that dies inside a modal.** A modal `<dialog>` makes everything outside it inert. A menu or calendar portalled to `<body>` is outside it, so it cannot be clicked or reached. Keyline's Menu, Combobox and Date picker open inside a Keyline Dialog and work there. Tests: the "inside a Keyline Dialog" groups in `menu.spec.ts`, `combobox.spec.ts` and `date-picker.spec.ts`.
- **A date that is off by one.** `new Date('2026-11-24')` is midnight UTC, which is 23 November anywhere west of UTC. Keyline keeps dates as `YYYY-MM-DD` strings. Test: `pnpm test:tz` runs the date code under UTC+14, UTC−11 and America/Los_Angeles.
- **A toast that steals focus.** A notification that takes focus moves the caret out of the field the user is typing in. Keyline's toasts never take focus and are announced through live regions. Test: `toast.spec.ts`, "never takes focus, even mid-typing".

## The approach

Each decision has a reason, and a test or a CI step that checks it.

1. **Follow the APG pattern exactly.** Keyboard and screen reader users learn how a tab list or a menu button behaves. A library that invents its own keys makes them learn again. Where Keyline differs from the pattern, the component page says so under "Known limitations".
2. **Use the platform.** Dialog is the native `<dialog>` with `showModal()`, so the browser makes the page behind it inert and handles <kbd>Esc</kbd>. Menu, Combobox and Date picker are native popovers (the Popover API), placed with CSS anchor positioning. Both render in the top layer, so there is no z-index to manage and no portal to escape a modal. The one portal left is the Toast landmark, which moves into the open Keyline Dialog so it is never inert.
3. **Dates are ISO strings.** `value` is `'2026-11-24'`, not a `Date`. A calendar date has no time zone, and the arithmetic works on the year, month and day, so it gives the same answer in every zone.
4. **A size budget on every entry point.** `size-limit` fails CI when any entry grows past its budget in `.size-limit.json`. Accessibility work should not be an excuse for a large bundle.
5. **Three layers of automated tests, plus recorded manual passes.** Unit and axe tests in jsdom, the Guidepup virtual screen reader, and Playwright in Chromium and Firefox. A person then runs each component with Orca and TalkBack and records the result, with versions and the date, in [docs/manual-testing.md](docs/manual-testing.md).

## Components

Size is minified + brotli, React excluded, importing from the component's own entry point. Measured with `pnpm build && pnpm size`.

| Component   | APG pattern                                                                                                                          | Size    | Budget | Docs                                                                                         |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------- | ------ | -------------------------------------------------------------------------------------------- |
| Switch      | [Switch](https://www.w3.org/WAI/ARIA/apg/patterns/switch/)                                                                           | 624 B   | 750 B  | [Switch](https://oyinbayode.github.io/keyline/?path=/docs/components-switch--docs)           |
| Tabs        | [Tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/)                                                                               | 1.6 kB  | 1.6 kB | [Tabs](https://oyinbayode.github.io/keyline/?path=/docs/components-tabs--docs)               |
| Dialog      | [Dialog (Modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)                                                             | 1.58 kB | 1.6 kB | [Dialog](https://oyinbayode.github.io/keyline/?path=/docs/components-dialog--docs)           |
| Menu        | [Menu Button](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/)                                                                 | 2.6 kB  | 2.9 kB | [Menu](https://oyinbayode.github.io/keyline/?path=/docs/components-menu--docs)               |
| Combobox    | [Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)                                                                       | 3.32 kB | 3.4 kB | [Combobox](https://oyinbayode.github.io/keyline/?path=/docs/components-combobox--docs)       |
| Calendar    | [Date Picker Dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/), the grid                    | 2.42 kB | 3.2 kB | [Calendar](https://oyinbayode.github.io/keyline/?path=/docs/components-calendar--docs)       |
| Date picker | [Date Picker Dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/)                              | 4.96 kB | 5 kB   | [Date picker](https://oyinbayode.github.io/keyline/?path=/docs/components-date-picker--docs) |
| Toast       | [Alert](https://www.w3.org/WAI/ARIA/apg/patterns/alert/) + [WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages) | 2.35 kB | 2.4 kB | [Toast](https://oyinbayode.github.io/keyline/?path=/docs/components-toast--docs)             |

Date picker's size includes the Calendar inside it. The whole library from `@oyinbayode/keyline` is 12.63 kB (budget 15 kB), `@oyinbayode/keyline/primitives` is 2.69 kB (budget 3 kB) and `styles.css` is 4.47 kB (budget 5 kB).

## What was tested, and what was not

### Automated

Counts from a full local run on 2026-12-04. CI runs the same commands on every pull request.

| Layer                                                                                                             | Command              | Result                                     |
| ----------------------------------------------------------------------------------------------------------------- | -------------------- | ------------------------------------------ |
| Behaviour and axe-core (0 violations) in jsdom, with Vitest and Testing Library                                   | `pnpm test`          | 417 tests in 17 files, all pass            |
| Guidepup virtual screen reader: role, name, state and live region announcements                                   | `pnpm test`          | 35 tests in 8 files, all pass              |
| Date code under UTC+14, UTC−11 and America/Los_Angeles                                                            | `pnpm test:tz`       | 136 tests in each zone, all pass           |
| Keyboard, pointer, focus, RTL, reduced motion, forced colours, axe on every story in both themes, every docs page | `pnpm test:e2e`      | 752 tests: 743 pass, 9 skipped (see below) |
| Size budgets                                                                                                      | `pnpm size`          | 19 entries, all within budget              |
| Exports and types for every entry point (publint, arethetypeswrong)                                               | `pnpm check:package` | No problems                                |

`pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm build` and `pnpm build:storybook` also pass.

Browsers: Chromium 156 and Firefox 157, as shipped with Playwright 1.64.1. Firefox cannot emulate forced colours, so those 9 tests run in Chromium only; they are the skipped ones. In the full run, 9 axe checks in Firefox timed out while loading their story (45 s limit) and passed when rerun; the 743 counts them as passing.

### Manual screen reader passes

From [docs/manual-testing.md](docs/manual-testing.md) as it stands. Pending means nobody has run it yet.

| Component   | Orca + Firefox (Linux)                                  | TalkBack + Chrome (Android) |
| ----------- | ------------------------------------------------------- | --------------------------- |
| Switch      | Pass, 2026-11-20 (Orca 46.1, Firefox 158, Ubuntu 24.04) | Pending                     |
| Tabs        | Pass, 2026-11-20 (Orca 46.1, Firefox 158, Ubuntu 24.04) | Pending                     |
| Dialog      | Pending                                                 | Pending                     |
| Menu        | Pending                                                 | Pending                     |
| Combobox    | Pending                                                 | Pending                     |
| Calendar    | Pending                                                 | Pending                     |
| Date picker | Pending                                                 | Pending                     |
| Toast       | Pending                                                 | Pending                     |

### Never tested

- Safari, or any WebKit browser.
- VoiceOver (macOS or iOS), NVDA, JAWS and Narrator.
- Real Windows High Contrast. Forced colours are only emulated, in Chromium.
- A real input method editor (IME). Combobox composition is tested with synthetic key events.
- Mobile virtual keyboards, including typing a date into Date picker on a phone.

The virtual screen reader checks the accessibility tree. It does not show how a real screen reader words or orders announcements, which is why the manual rows exist.

## Install

```sh
pnpm add @oyinbayode/keyline
# or: npm install @oyinbayode/keyline
```

React 19 and React DOM 19 are peer dependencies.

## Usage

```tsx
import { Dialog } from '@oyinbayode/keyline/dialog';
import '@oyinbayode/keyline/styles.css';

export function EditProfile() {
  return (
    <Dialog.Root>
      <Dialog.Trigger>Edit profile</Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Title>Edit profile</Dialog.Title>
        <Dialog.Description>Changes are saved when you press Save.</Dialog.Description>
        <label>
          Name <input name="name" />
        </label>
        <Dialog.Close>Cancel</Dialog.Close>
      </Dialog.Content>
    </Dialog.Root>
  );
}
```

Parts that render an element pass `className`, `style`, `ref` and other props to it. Components with a value take `value`, `defaultValue` and `onValueChange` (Switch: `checked`, `defaultChecked` and `onCheckedChange`), and surfaces that open take `open` and `onOpenChange`. Each component page lists its props.

## Entry points

| Import                                                                                                        | Contents                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@oyinbayode/keyline`                                                                                         | Every component and primitive                                                                                                                         |
| `@oyinbayode/keyline/switch`, `/tabs`, `/dialog`, `/menu`, `/combobox`, `/calendar`, `/date-picker`, `/toast` | One component and its types                                                                                                                           |
| `@oyinbayode/keyline/primitives`                                                                              | `useControllableState`, `useId`, `useRovingFocus`, `useTypeahead`, `useAnchoredPopover`, `Portal`, `FocusScope`, `composeRefs`, `getTabbableElements` |
| `@oyinbayode/keyline/styles.css`                                                                              | Tokens and every component's styles                                                                                                                   |
| `@oyinbayode/keyline/tokens.css`                                                                              | Tokens only, for styling the components yourself                                                                                                      |

Every JavaScript entry ships ESM and CommonJS, each with its own type declarations. Only CSS is marked as having side effects, so importing one component from the root costs the same as importing it from its own entry: Switch is 624 B either way.

## Theming

The stylesheet is driven by `--kl-*` CSS custom properties. It follows the OS colour scheme, and `data-theme="light"` or `data-theme="dark"` on any element forces one theme for that subtree.

Colours come from two 12-step scales, `--kl-slate-1` to `--kl-slate-12` and `--kl-blue-1` to `--kl-blue-12`, each declared once with `light-dark()`. The step says what a colour is for: 1–2 backgrounds, 3–5 component fills, 6–8 borders, 9–10 solid fills (9 is the accent), 11–12 text. `--kl-success`, `--kl-warning` and `--kl-danger` cover status, with `-text` variants for status text.

Rebrand by overriding the accent steps:

```css
:root {
  --kl-blue-9: light-dark(#0f7b5f, #3ccf9f);
  --kl-blue-10: light-dark(#0c6a52, #5bd9b0);
}
```

There are also tokens for space, radius, shadows, motion (durations drop to `0ms` under reduced motion) and the focus ring. Keyline never sets a font: `--kl-font-family` is `inherit`. Every token is shown on the [Tokens page](https://oyinbayode.github.io/keyline/?path=/docs/tokens--docs).

## Browser support

Keyline relies on platform features instead of reimplementing them, so it needs a browser that has them:

- **`<dialog>` and `showModal()`** for Dialog.
- **The Popover API** for Menu, Combobox and Date picker. There is no fallback: without it, these surfaces do not open. No browser without it has been tested.
- **CSS `light-dark()` and `:dir()`** for `styles.css`.
- **CSS anchor positioning is optional.** Where `CSS.supports('anchor-name: --kl')` is false, a measured fallback reads the anchor's box, places the surface, and follows scroll and resize. Both browsers in the test run support anchor positioning, so the Menu, Combobox and Date picker placement tests run twice: once on anchor positioning, and once with `CSS.supports` made to report it missing.

Tested in Chromium 156 and Firefox 157. Safari is not tested.

## Known limitations

Collected from the component pages, which explain each one.

- **All components:** real Windows High Contrast has not been checked by hand, only emulated.
- **Switch:** disabled switches are not focusable; no `required` or validation state.
- **Tabs:** disabled tabs are not focusable; no overflow handling; no <kbd>Delete</kbd> key for deletable tabs; tab values become part of element ids.
- **Dialog:** modal only; <kbd>Tab</kbd> after the last control goes to the browser toolbar before it wraps; content stays mounted while closed; no exit animation in Firefox; scroll lock is on the root element only.
- **Menu:** no submenus, context menus or menubar; no press-drag-release; `shortcut` is display text only.
- **Combobox:** single selection; no inline autocomplete; cannot create new options; no virtualised lists.
- **Calendar and Date picker:** Gregorian only; one date, with no ranges or time; one month at a time; years 0001–9999. Date picker reads numeric formats only, treats two-digit years as 20xx, and cycles <kbd>Tab</kbd> between buttons only.
- **Toast:** only Keyline dialogs are tracked, so a modal from another library makes the landmark inert; the close button's "Dismiss:" prefix is English; no swipe to dismiss, by design.

## Decisions I would revisit

- **Budgets set at the ceiling shaped the API.** Menu shipped its checkbox and radio items controlled only, and its items carry no `data-state`, partly to stay under 2.6 kB ([#11](https://github.com/Oyinbayode/keyline/pull/11)). The controlled-only items were an inconsistency the 1.0 API could not keep, so they now take `defaultChecked` and `defaultValue` like every other stateful part, and Menu's budget went to 2.9 kB to pay for it. Date picker cycles <kbd>Tab</kbd> between buttons only, which saved the 160 B that put it over 5 kB ([#16](https://github.com/Oyinbayode/keyline/pull/16)). Tabs measures 1.6 kB against a 1.6 kB budget. I would set each budget from a measured baseline plus a margin, and let a missing feature win over a few bytes.
- **Dialog follows the browser for <kbd>Tab</kbd>, not the APG.** After the last control, focus goes to the browser toolbar and then back to the first control, where the APG wraps directly ([#4](https://github.com/Oyinbayode/keyline/pull/4)). Focus never reaches the page behind, and I chose not to build a focus trap on top of `showModal()`. Whether screen reader users find the detour confusing is a question for the pending manual passes.
- **Toast only knows about Keyline dialogs.** The notifications landmark moves into an open Keyline Dialog so it is not made inert ([#5](https://github.com/Oyinbayode/keyline/pull/5)). A modal from any other source still hides it. Watching for any open modal `<dialog>` would cover more apps.
- **Shared CSS lives in one component's file.** The visually hidden class that Combobox's live region needs comes from `toast.css` ([#12](https://github.com/Oyinbayode/keyline/pull/12)), so Combobox needs the full `styles.css`. It belongs in a shared base file.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, the checks to run and the pull request standard. To report an accessibility bug, [open an issue](https://github.com/Oyinbayode/keyline/issues) with the component, browser, assistive technology and their versions, what you did, and what you heard or expected. The [Accessibility statement](https://oyinbayode.github.io/keyline/?path=/docs/accessibility-statement--docs) has the details.

### Releasing

Releases use [Changesets](https://github.com/changesets/changesets). Merged changesets open a "Version Packages" pull request; merging it publishes to npm and tags `@oyinbayode/keyline@x.y.z`. Publishing uses [npm trusted publishing](https://docs.npmjs.com/trusted-publishers) from `.github/workflows/release.yml`, so there is no npm token in the repository and every release carries a provenance attestation.

## License

[MIT](LICENSE) © Oyinbayode Akinleye

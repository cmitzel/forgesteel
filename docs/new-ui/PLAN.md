# New UI — implementation plan

A redesign of Forge Steel's look and navigation, built in this fork behind a **"Use new UI"** setting so the existing UI keeps working untouched. If it works out, it goes upstream to `andyaiken/forgesteel` as a series of pull requests, still behind the setting.

Read these before writing code:

- `docs/new-ui/DESIGN.md` — the design system ("Vellum & Ink"): principles, tokens, components, and the page-or-sheet rule.
- `docs/new-ui/tokens.json` — every colour (both themes), type style, spacing, radius, size and breakpoint, with a usage note on each.
- `docs/new-ui/components.css` — reference CSS for each component. It's a spec to translate into SCSS against tokens, not a file to import.
- `docs/new-ui/mockups/` — the screens, one HTML file each; `mockups/README.md` says which is which. Open them in a browser to see the target. They are design files: copy the structure and values, not the markup.

## Ground rules

1. **The old UI must not change while the setting is off.** Every new style is scoped under `html[data-ui='new']`; every new component renders only when `options.newUI` is true. A user who never flips the setting sees today's app, byte for byte where practical. This is what makes the work mergeable upstream.
2. **Reuse the app's logic; replace only presentation.** Hero/monster/encounter logic, data, persistence, the warehouse sync, the existing `RollModal` maths — keep all of it. New components call the same hooks and logic classes the old ones do.
3. **Keep Ant Design.** Theme it through `ConfigProvider` and wrap it; don't rip it out. Build a new component only where Ant has no good equivalent (Sheet, BottomNav, Sidebar, Stepper, StatTiles, dice dialog).
4. **Follow the repo's conventions**: tabs, single quotes, the existing ESLint config (`npm run lint` must pass), components in `src/components/<kind>/<name>/` with a `.tsx` and `.scss`, `@/` imports.
5. **Licence**: Forge Steel is GPL-3.0 and published under the DRAW STEEL Creator License. Keep `license.md` and the Creator License notice. New dependencies must be GPL-compatible (MIT, Apache-2.0, BSD, OFL for fonts).
6. **Don't touch `src/data/`** (game content) or the classic printable sheet (`classic-sheet/`) — out of scope.
7. **One phase per PR-sized branch**, merged into `new-ui` in order. Run `npm run lint` and `npm test` (vitest) before each merge, and add tests for any new logic (layout hook, roll-modifier assembly, option migration).

## Setup

- Fork is the working repo; add the original as `upstream` and keep `main` tracking it so later PRs rebase cleanly.
- Create a long-lived `new-ui` branch off `main`; each phase branches off `new-ui`.
- `npm install`, then confirm `npm run lint` and `npm test` pass on the untouched branch, so later failures are yours.

## Phase 1 — The "Use new UI" switch

The plumbing everything else hangs off.

- `src/models/options.ts`: add `newUI: boolean` (App section) and `sidebarCollapsed: boolean`.
- `src/logic/factory-logic.ts`: defaults `newUI: false`, `sidebarCollapsed: false`.
- `src/logic/update/update-logic.ts` `updateOptions`: backfill both when `undefined`, like the existing keys. Add a test in `update-logic.test.ts`.
- `src/components/modals/settings/settings-modal.tsx`: a `Toggle` labelled **"Use new UI (preview)"** at the top of the App section.
- Also honour a `?ui=new` / `?ui=classic` query parameter that sets the option, so a link can switch a player over.
- In `AppTheme` (`src/components/main/app-theme.tsx`), set `document.documentElement.dataset.ui = 'new' | 'classic'` from the option. All new SCSS lives under `html[data-ui='new']`.
- Add `src/hooks/use-new-ui.ts` returning the boolean, for components to branch on.

**Done when:** toggling the setting flips `data-ui` on `<html>`, persists across reloads, and changes nothing visible yet.

## Phase 2 — Theme: fonts, tokens, Ant Design

After this phase, the new UI changes the app's whole look while every screen works as before.

- **Fonts:** Crimson Pro (400/600, italic 400), Barlow Condensed (500/600/700), Cinzel (900, wordmark only). Self-host woff2 files in `src/assets/fonts/` (OFL; include their licence files) so the PWA works offline, with `@font-face` in `src/style/index.scss`.
- **The global font rule:** `src/style/index.scss` has `* { font-family: 'PT Sans', … !important }`. Scope it to `html:not([data-ui='new']) *` so it no longer blocks the new UI.
- **Tokens:** create `src/style/new-ui/tokens.scss` from `docs/new-ui/tokens.json`. Under `html[data-ui='new']` it re-points the existing `--fs-*` variables (the mapping table is in DESIGN.md → "Mapping to Forge Steel") and defines the new ones (`--nu-gold`, `--nu-rust`, `--nu-ability-main`, …). Vellum values under `html[data-ui='new']`, Ink values under `html[data-ui='new'][data-theme='dark']`.
- **Ability colours:** `src/style/colors.scss` `$ability-*` → under the new UI use the `ability-*` tokens. Ability type must also always be written as text (DESIGN.md, StatBlock).
- **Ant Design:** in `AppTheme`, when the new UI is on, pass the `vellum` / `ink` token sets and component overrides from DESIGN.md → "ConfigProvider". `controlHeight` 44 and `fontSize` 16 on compact; 36 / 15 from medium up.
- **Base sizes:** under the new UI, `html { font-size: 16px }` (not 14px). No input below 16px, because iOS zooms the page on focus otherwise.

**Done when:** with the setting on, the hero list, a hero sheet, the library, and the encounter runner render in Vellum and Ink with the new fonts, and nothing is Ant-blue. With it off, the app looks exactly as before. Check contrast in both themes against DESIGN.md.

## Phase 3 — Layout and navigation shell

- **Breakpoints:** `src/hooks/use-layout.ts` returning `'compact' | 'medium' | 'wide'` (below 600px, 600–1023px, 1024px and up). Leave `useIsSmall()` alone for the old UI; new components use `useLayout()`. Unit test the thresholds.
- **New shell** (`src/components/main/new-ui/app-shell.tsx`), chosen in `MainLayout` when the new UI is on:
  - **wide:** a left **Sidebar**. At the top, the gold shield (`docs/new-ui/assets/forgesteel-shield-gold.png`) and the "Forge Steel" wordmark. Then Heroes, Library (with its kinds nested beneath when active: Ancestries … Monsters, Terrain) and Session. At the bottom: Reference, Settings, Warehouse/sync status, and a **Collapse** toggle. Collapsed, it becomes a 64px icon rail (labels hidden, `title`/`aria-label` kept). Persist the state in `options.sidebarCollapsed`.
  - **compact and medium:** a dark **header bar** (shield or back arrow, page title, up to two icon actions plus a "⋯" menu) and a **BottomNav** (Heroes, Library, Session, More), 60px plus the safe-area inset. More opens a Sheet with Reference, Settings, Warehouse, About.
- The footer's Heroes / Library / Session buttons and its Reference / Settings / About / Patreon actions move into the shell. Hide `AppFooter` in the new UI.
- Mockups: `Heroes`, `HeroesCollapsed`, `PhoneHeroes`, `TabletHeroes`.

**Done when:** you can reach every top-level area from the sidebar (wide) and the bottom nav (compact/medium) without the footer, and the sidebar collapses and remembers it.

## Phase 4 — Page toolbar

- **`PageToolbar`** (`src/components/panels/new-ui/page-toolbar/`): an eyebrow (section · context) and a title on the left, then secondary buttons, **one** primary (`rust`) button, and a "⋯" menu. It has the same three slots on every page, replacing each page's ad-hoc `HeaderText extra` / `ButtonGroup`.
- Apply it to the hero list (New Hero primary; Import; ⋯), hero view (Edit, Export, ⋯; a Level Up primary when one is available), library list (New … primary; Sourcebooks; ⋯), and the session director and player pages (End Turn / End Round primary; Player View; Minis; ⋯).
- On compact the title and icon actions go in the header bar, and the primary action moves to the bottom of the content or the Sheet foot.

## Phase 5 — Sheets, and splitting the drawer

The biggest structural change. Today `use-modals.tsx` sends every view through one `setDrawer()` slot that `main-layout.tsx` renders as a 500px right `Drawer`.

- **`Sheet` component** (`src/components/controls/new-ui/sheet/`): a bottom sheet on compact (grip, head with title and 44px close, scrolling body, sticky foot, up to 92dvh, swipe down or back/Escape to close), a 440px right side sheet from medium up. Gold top rule, `shadow-sheet`. Built on Ant `Drawer` (placement and size by layout) is fine.
- In the new UI, `MainLayout` renders the drawer slot with `Sheet`, sized to content, instead of the fixed 500px `Drawer`.
- Then re-route by the **page-or-sheet rule** (DESIGN.md):
  - **Becomes a page** (a route; the back button works): `showSettings` → `/settings`, `showSourcebooks` → `/sourcebooks`, `showAbout` → `/about`, `onShowReference` → `/reference`. `onSelectLibraryElement` → on wide, the right-hand detail pane of the library list; on compact/medium, the existing `/library/:kind/:elementID` route as a full page.
  - **Stays a sheet:** `onSelectAbility`, `onSelectFeature`, `onSelectCharacteristic`, `onSelectMonster` (from the turn order), `onSelectTerrain`, `onSelectFollower`, `onSelectFixture`, `onShowHeroState`, `onShowParty`, `showEncounterTools`, the roll, conditions, confirmations, pickers.
- A sheet never opens another sheet. If a sheet links to something bigger, it navigates to a page.
- Mockups: `HeroesAbilitySheet`, `SessionStatSheet`, `LibraryStatSheet`, `PhoneAbilitySheet`.

**Done when:** no new-UI flow opens the 500px drawer, settings and sourcebooks are real routes, and sheets behave per layout.

## Phase 6 — Hero sheet

- **StatTiles:** the five characteristics. On the new UI each tile is a **roll button**: its own bordered box, pressable look, a small rust d10 glyph under the number, at least 76px tall, accessible name "Roll Reason test, +2". A one-line hint under the row on touch devices: "Tap a characteristic to roll a test". Numbers that aren't rollable never get the glyph.
- **Stepper:** stamina (with meter: success → winded → dying, always also labelled), recoveries, heroic resource, surges. ±buttons 52–60px wide; tapping the number opens a keypad sheet for typing an amount ("take 14 damage"); long-press on ± repeats.
- **Ability cards (StatBlock):** a `chrome` header with the name and cost, and a 3px rule in the ability-type colour; the type written in the body; keywords as tags; distance and target. Every ability with a power roll gets a full-width **"Roll 2d10 + N"** button (d10 glyph, rust text) directly above its three tier rows. Abilities without a roll get no button. Tapping the ability name opens its details sheet.
- **Tabs:** a horizontally scrolling TabStrip (gold underline) instead of `Segmented` wherever there are more than three options.
- Layout: single column on compact; on medium and wide, the hero list beside the sheet (list 272–340px).
- Mockups: `Heroes`, `PhoneHeroSheet`, `TabletHeroes`.

## Phase 7 — Dice dialog

A new roll dialog for the new UI that reuses `RollModal`'s logic (characteristics, `RollState` edges/banes, condition warnings). Extract the maths into a pure function in `src/logic/` and test it.

- **Look:** a dark, gold-framed centred dialog in both themes (phone: nearly full screen above the bottom nav; tablet 560px; desktop 600px). A header with the test or ability name and the formula; **two d10s**; the running formula ("2d10 + 2 Reason + 2 Strategy + 2 Edge"); the tier strip with the result highlighted.
- **Modifier cards** (68px tap targets, toggled on with a gold border and fill):
  - *Before the roll:* Edge (tap again for a double edge), Bane, Assist, Skill (pre-selected when the hero has an applicable skill), Bonus (kit, item, title).
  - *After the roll:* Hero token: Reroll (from the party's `heroTokens`), and Surges (power rolls only: +X damage each, from the hero's surges).
  - Cards are pre-selected only when the data says they apply; otherwise they start off.
- **The result is decided first, then animated.** Pick the dice values with the RNG, then show them. Never let an animation or physics decide the result. Offer **"Enter physical dice"** for people rolling real dice.
- **Animation (optional, last):** `three.js`, lazy-loaded the first time the dialog opens. Two d10 meshes (pentagonal trapezohedron; geometry exists in the MIT-licensed `threejs-dice` project) spin in place, tumble for about 1s on tap, and settle on the chosen faces. A second tap skips; `prefers-reduced-motion` skips straight to the result. Static SVG dice (as in the mockups) are the fallback and the first version.
- The footer's primary button states the outcome: "Apply 5 damage", "Done".
- Mockups: `PhoneRollTest`, `PhoneRollPower`, `DeskRollTest`, `DeskRollPower`, `TabletRollPower`.

## Phase 8 — Library

- On wide and medium, a list of groups/elements beside a detail pane. On compact, the list as a page and the element as its own page.
- **Monster summary card** in the detail pane: name, level, organisation and role, EV, keyword tags, the five-stat strip, a one-line description, and **every ability listed** (name, type, a one-line summary). Then "View stat block" (opens the full stat block in a side/bottom sheet) and "Add to Encounter" (primary). No roll buttons in the Library; it's for reading.
- Mockups: `Library`, `LibraryStatSheet`, `PhoneLibrary`.

## Phase 9 — Session (encounter runner)

- **Top strip:** Round, Malice (stepper), Victories.
- **Turn order:** grouped Heroes / Director. Each row has a portrait disc, name, meta, a thin stamina meter and current stamina, plus an "acting" state (selected wash, rust name, ringed portrait) and an "acted" state (dimmed). Move the inline styles in `encounter-run-panel.tsx` into SCSS.
- **Acting combatant panel:** a stamina control (tap the number to type), temp stamina, conditions (tags + "Add condition"), this turn's actions (Main / Maneuver / Move toggles), notes. "Stat block" opens the monster's sheet, whose abilities have roll buttons. On compact, the acting combatant opens as a bottom sheet with End Turn in its foot.
- **Director roll dialog:** the same dice dialog, with Malice spends as its after-roll cards in place of hero tokens and surges.
- Mockups: `Session`, `SessionStatSheet`, `PhoneSession`.

## Phase 10 — Polish and upstream prep

- Check every screen at 390, 834 and 1440px wide, in both themes. Tap targets ≥ 44px; text contrast ≥ 4.5:1 (3:1 for large text, control edges and icons); visible focus rings; keyboard paths through the sidebar, sheets and dice dialog.
- Hover-only popovers (`trigger='hover'`, two of them) switch to click in the new UI.
- Not yet designed, so use the tokens and existing patterns: monster role colours (`$monster-*`), Select/Input/checkbox styling, the tactical map, the classic sheet.
- **Upstream:** open PRs in phase order, each behind `options.newUI`, starting with Phases 1–2: they change only the look and are the easiest to accept.

## Open questions for Cooper

- Should the setting also be offered on first launch (a one-time "Try the new UI" prompt), or only in Settings?
- Should three.js animation ship in the first dice version, or come after the static dialog?
- Does the fork deploy anywhere players use? If so, keep the source public (GPL).

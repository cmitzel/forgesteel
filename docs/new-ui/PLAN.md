# New UI — plan

A redesign of Forge Steel's look, navigation and interaction, built in this fork behind a **"Use new UI"** setting so the existing UI keeps working untouched. It's a different UI/UX, not a theme: new screens are built from the new UI's own blocks, never from classic dialogs or panels. If it works out, it goes upstream to `andyaiken/forgesteel` as a series of pull requests, still behind the setting.

Read these before writing code:

- `docs/new-ui/DESIGN.md` — the design system ("Vellum & Ink"): principles, tokens, the building blocks, and the page-or-sheet rule.
- `docs/new-ui/tokens.json` — every colour (both themes), type style, spacing, radius, size and breakpoint, with a usage note on each.
- `docs/new-ui/components.css` — reference CSS for each component. It's a spec to translate into SCSS against tokens, not a file to import.
- `docs/new-ui/mockups/` — the screens, one HTML file each; `mockups/README.md` says which is which. They are design files: copy the structure and values, not the markup.

## Ground rules

1. **The old UI must not change while the setting is off.** Every new style is scoped under `html[data-ui='new']`; every new component renders only when `options.newUI` is true. This is what makes the work mergeable upstream.
2. **Share the logic; replace the presentation.** Hero, monster and encounter logic, data, persistence and the warehouse sync stay. Game logic that lives inside a classic component (a panel, a dialog, a select modal) may be moved into the shared `src/logic/` classes, with the classic component switched to call it and a test added. Renderers only format.
3. **No classic UI inside new screens.** A new-UI screen never opens or renders a classic dialog or panel. If its new version isn't built yet, it shows a **Placeholder** saying what's missing and where to go meanwhile.
4. **Building blocks, not one component per screen.** Card, Sheet, ElementView, Stepper, ValuePrompt, PickDialog and the rest (DESIGN.md) are reused everywhere; build a new block only when none fits.
5. **Keep Ant Design.** Theme it through `ConfigProvider` and wrap it; don't rip it out.
6. **Follow the repo's conventions**: tabs, single quotes, the existing ESLint config (`npm run lint` must pass), components in `src/components/<kind>/<name>/` with a `.tsx` and `.scss`, `@/` imports.
7. **Licence**: Forge Steel is GPL-3.0 and published under the DRAW STEEL Creator License. Keep `license.md` and the Creator License notice. New dependencies must be GPL-compatible (MIT, Apache-2.0, BSD, OFL for fonts).
8. **Don't touch `src/data/`** (game content) or the classic printable sheet (`classic-sheet/`).
9. **One topic per branch** (`new-ui-<topic>`), merged into `new-ui`. Run `npm run lint` and `npm test` (vitest) before each merge, and add tests for any new logic.

## Setup

- Fork is the working repo; the original is `upstream`, and `main` tracks it so later PRs rebase cleanly.
- `new-ui` is the long-lived branch off `main`; topic branches come off `new-ui`.

## Built

### Switch and theme

- `options.newUI` (and `sidebarCollapsed`), defaulted and backfilled like the other options; a **"Use new UI (preview)"** toggle in Settings; a `?ui=new` / `?ui=classic` link parameter; `data-ui` on `<html>`; `useNewUI()`.
- Self-hosted fonts (Crimson Pro, Barlow Condensed, Cinzel for the wordmark); the classic global font rule scoped away from the new UI; `tokens.scss` re-pointing the `--fs-*` variables and adding the `--nu-*` ones for Vellum (light) and Ink (dark); Ant Design themed through `ConfigProvider`; 16px base so iOS doesn't zoom inputs.

### Shell, toolbar, sheets

- `useLayout()`: compact (< 600px), medium, wide (≥ 1024px).
- Wide: the left Sidebar (shield and wordmark, Heroes, Library with its kinds, Session; Reference, Settings, Warehouse, Collapse). Compact and medium: the header bar and BottomNav (Heroes, Library, Session, More). The classic footer is hidden.
- `PageToolbar` on every page: eyebrow, title, secondary actions, one primary, a ⋯ menu (a bottom sheet of actions on phones).
- `Sheet`: a bottom sheet on compact (grip, swipe down, Back closes it), a 440px side sheet from medium up, a large dialog variant for Reference. It draws its own head (eyebrow, title or a control), scrolling content and pinned foot. A sheet never opens another sheet.

### Hero sheet

One scrolling page that reads like the printed character sheet (DESIGN.md → "Hero sheet"; mockups `HeroSheet`, `PhoneHeroSheet`, `PhoneSheet*` and friends).

- **Header and vitals.** Desktop: a two-row ledger (portrait, name, identity line, Edit, Sheet | Classic switch, ⋯; then the vitals as divided cells and five characteristic chips with Size, Speed, Disengage, Stability). Phone and tablet: the vitals scroll away with the header and only the current-section bar is pinned. Each vital (Stamina, Recoveries, Victories, the heroic resource, Surges) opens its own sheet with a stepper.
- **Sections**, in the printed sheet's order on desktop and the table's order on phones: Characteristics & resources, Equipment & kit, Conditions, Class features, Culture, Career & complication, Skills (read-only, "Show unknown" switch), Ancestry traits & perks, Abilities (book-style cards in usage groups, each group with a "Standard Maneuvers ⓘ" sheet), Titles & treasures, Projects, Notes and roll modifiers; Retinue and Other features only when the hero has them.
- **Nothing appears twice**; potency shows resolved inside ability text and as a reference on the Surges sheet.
- **Getting around.** Desktop: the notched section rail with scroll-spy. Phone and tablet: the current-section bar, a **Jump** button and menu, and a **Find** button that opens the Find sheet (matches per card; picking one scrolls there and highlights it).
- **Ability sheet**: the card (with Customize and Done, no tabs), "Customized" marked on the card, "Reset to default".
- **Element links** (ancestry, culture, career, class, complication, kit, title) open the **ElementSheet**.

### Hero editor

One continuous scroll in book order, with the hero sheet's navigation (decided 2026-11-26).

- **Sections:** Name & portrait (phones only; the header has it elsewhere), Think (questions and notes), Ancestry, Background (parts Culture, Career), Class (Class, then a part per level; levels below the current one with nothing open start collapsed), Complication (optional), Skills & languages, Options.
- Rail and Jump menu show each section's ✓ / ● / ○ mark and open count; pinned headings carry the pick (`ANCESTRY · DWARF ● 2 [Change]`); **Next open choice** in the rail and the Jump menu.
- **Picking is always a dialog** (`PickDialog`: list + ElementView preview, search, Random; a large dialog on desktop, a sheet on phones). Every pick is logged as the classic select dialogs do. Change reopens it.
- Identity in the header: portrait, name edited in place with name suggestions, identity line, folder button.
- `/hero/edit/:id/:page` URLs open the page scrolled to that section or part.

### Building blocks so far

Card (the one card frame), Sheet, Placeholder, Portrait (from the shared `TokenLogic`, as the classic token is), ElementView / ElementSheet, AbilityCard, FeatureCard (including read-only choices), StatTiles, Stepper, ValuePrompt, ConditionIcon, RollMark, rules-text glyphs (potencies and conditions), SectionHead, the scroll-page rail and current-section bar, PickDialog / ElementPicker, FindSheet, SectionJump. Details in DESIGN.md.

## To do

### Hero sheet and editor (placeholders to replace)

1. **Choice controls**: done for skill, language, perk, kit, class ability and option choices (`ChoiceControl` on `ChoiceLogic`) and for characteristics. Still to do: the Skills & languages section and the rarer choice types (ancestry and ancestry feature choices, companion, complication, domain, domain feature, item, retainer, skill cancel, summon, tagged feature, title, toggle), which keep a placeholder. Level up, respite and conditional features will reuse them.
2. **Dice roller** (below), for characteristic tests and the ability sheet.
3. **Progress**: an XP stepper with victories and respite; wealth and renown as values on the sheet; a **level-up sheet** (one list, choices first, opened straight from Level Up). Hero tokens are a party resource: not on the hero sheet (they appear in the dice roller's after-roll cards).
4. **Respite sheet**: its effects, the respite actions, choices made at a respite, then confirm.
5. **Conditional features sheet**: the kit damage-bonus choice and feature toggles.
6. **Titles, Treasures, Projects** sheets, from list rows, tags and a meter (the item, title and project cards are shared with the Library later).
7. **Editor Options**: sourcebooks, tutorial mode, extensions.
8. **Hero options, Customize hero, Rules reference** (the sheet's ⋯ menu and rules links).
9. Card bodies for the remaining feature types (summons, kit and domain choices, and similar).
10. **Retinue**: waits for the Library's monster cards.
11. The More menu (compact and medium) is still an Ant drawer; make it a Sheet.

### Dice roller

A new roll dialog that reuses `RollModal`'s maths (characteristics, edges and banes, condition warnings), extracted into a pure function in `src/logic/` with tests.

- **Look:** a dark, gold-framed centred dialog in both themes (phone: nearly full screen above the bottom nav; tablet 560px; desktop 600px). A header with the test or ability name and the formula; **two d10s**; the running formula ("2d10 + 2 Reason + 2 Strategy + 2 Edge"); the tier strip with the result highlighted.
- **Modifier cards** (68px tap targets, toggled on with a gold border and fill). Before the roll: Edge (tap again for a double edge), Bane, Assist, Skill (pre-selected when the hero has an applicable skill), Bonus (kit, item, title). After the roll: Hero token reroll (from the party's `heroTokens`), and Surges (power rolls only). Cards start on only when the data says they apply.
- **The result is decided first, then animated.** Never let an animation decide the result. Offer **"Enter physical dice"**.
- Animation is optional and last (three.js, lazy-loaded; `prefers-reduced-motion` skips it). Static dice first.
- The footer's primary button states the outcome: "Apply 5 damage", "Done".
- Mockups: `PhoneRollTest`, `PhoneRollPower`, `DeskRollTest`, `DeskRollPower`, `TabletRollPower`.

### Library

- Wide and medium: the list of groups and elements beside a detail pane (ElementView). Compact: the list as a page, the element as its own page.
- **Monster summary card** in the detail pane: name, level, organisation and role, EV, keyword tags, the five-stat strip, a one-line description, every ability listed (name, type, one-line summary); "View stat block" (a sheet) and "Add to Encounter" (primary). No roll buttons; it's for reading.
- Mockups: `Library`, `LibraryStatSheet`, `PhoneLibrary`.

### Session (encounter runner)

- **Top strip:** Round, Malice (stepper), Victories.
- **Turn order:** grouped Heroes / Director; each row a portrait disc, name, meta, a thin stamina meter and current stamina, with "acting" and "acted" states. Move the inline styles in `encounter-run-panel.tsx` into SCSS.
- **Acting combatant panel:** stamina (tap the number to type), temp stamina, conditions, this turn's actions, notes; "Stat block" opens the monster's sheet, whose abilities have roll buttons. On compact it's a bottom sheet with End Turn in its foot.
- **Director rolls:** the same dice roller, with Malice spends as its after-roll cards.
- Mockups: `Session`, `SessionStatSheet`, `PhoneSession`.

### Polish and upstream

- Check every screen at 390, 834 and 1440px wide, in both themes: tap targets ≥ 44px, contrast ≥ 4.5:1 (3:1 for large text, control edges and icons), visible focus rings, keyboard paths through the sidebar, sheets and dice roller.
- Hover-only popovers switch to click in the new UI.
- Not yet designed, so use the tokens and existing patterns: monster role colours, the tactical map.
- The home page gets its real redesign last.
- **Upstream:** PRs behind `options.newUI`, starting with the switch and theme, which only change the look.

## Open questions

- Should the setting also be offered on first launch (a one-time "Try the new UI" prompt), or only in Settings?
- Should three.js animation ship in the first dice version, or come after the static dialog?
- Does the fork deploy anywhere players use? If so, keep the source public (GPL).
